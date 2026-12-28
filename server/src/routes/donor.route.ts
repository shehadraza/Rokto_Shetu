
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";

const router = Router();

const searchSchema = z.object({
  bloodGroup: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .optional(),

  district: z.string().trim().min(1).max(100).optional(),

  upazila: z.string().trim().min(1).max(100).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

router.get("/search", async (req, res, next) => {
  try {
    const parsed = searchSchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid donor search filters.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const database = mongoose.connection.db;

    if (!database) {
      res.status(503).json({
        success: false,
        message: "Database is unavailable.",
      });
      return;
    }

    const { bloodGroup, district, upazila, page, limit } = parsed.data;

    const realFilter: Record<string, unknown> = {
      role: "donor",
      status: "active",
      bloodGroup: { $exists: true, $ne: null },
      district: { $exists: true, $ne: null },
      upazila: { $exists: true, $ne: null },
    };

    const demoFilter: Record<string, unknown> = {
      status: "active",
      isDemo: true,
    };

    if (bloodGroup) {
      realFilter.bloodGroup = bloodGroup;
      demoFilter.bloodGroup = bloodGroup;
    }

    if (district) {
      const districtRegex = {
        $regex: `^${escapeRegex(district)}$`,
        $options: "i",
      };

      realFilter.district = districtRegex;
      demoFilter.district = districtRegex;
    }

    if (upazila) {
      const upazilaRegex = {
        $regex: `^${escapeRegex(upazila)}$`,
        $options: "i",
      };

      realFilter.upazila = upazilaRegex;
      demoFilter.upazila = upazilaRegex;
    }

    const realCollection = database.collection("user");
    const demoCollection = database.collection("demoDonors");

    const [realTotal, demoTotal] = await Promise.all([
      realCollection.countDocuments(realFilter),
      demoCollection.countDocuments(demoFilter),
    ]);

    const total = realTotal + demoTotal;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const end = start + limit;

    // Real donors appear before demo donors.
    const realStart = Math.min(start, realTotal);
    const realEnd = Math.min(end, realTotal);
    const realSkip = realStart;
    const realTake = Math.max(0, realEnd - realStart);

    // Demo donor pagination starts after all real donors.
    const demoStart = Math.max(0, start - realTotal);
    const demoEnd = Math.max(0, end - realTotal);
    const demoSkip = demoStart;
    const demoTake = Math.max(0, demoEnd - demoStart);

    const [realDonors, demoDonors] = await Promise.all([
      realTake > 0
        ? realCollection
            .find(realFilter)
            .project({
              name: 1,
              image: 1,
              bloodGroup: 1,
              district: 1,
              upazila: 1,
            })
            .sort({ _id: 1 })
            .skip(realSkip)
            .limit(realTake)
            .toArray()
        : Promise.resolve([]),

      demoTake > 0
        ? demoCollection
            .find(demoFilter)
            .project({
              demoId: 1,
              name: 1,
              bloodGroup: 1,
              district: 1,
              upazila: 1,
            })
            .sort({ _id: 1 })
            .skip(demoSkip)
            .limit(demoTake)
            .toArray()
        : Promise.resolve([]),
    ]);

    const results = [
      ...realDonors.map((donor) => ({
        id: donor._id.toString(),
        name: donor.name ?? "Anonymous Donor",
        image: donor.image ?? null,
        bloodGroup: donor.bloodGroup,
        district: donor.district,
        upazila: donor.upazila,
        isDemo: false,
      })),

      ...demoDonors.map((donor) => ({
        id: String(donor.demoId),
        name: donor.name ?? "Demo Donor",
        image: null,
        bloodGroup: donor.bloodGroup,
        district: donor.district,
        upazila: donor.upazila,
        isDemo: true,
      })),
    ];

    res.status(200).json({
      success: true,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
      data: results,
    });
  } catch (error) {
    next(error);
  }
});
router.get("/:id", async (req, res, next) => {
  try {
    const donorId = req.params.id;

    const database = mongoose.connection.db;

    if (!database) {
      res.status(503).json({
        success: false,
        message: "Database is unavailable.",
      });
      return;
    }

    const realCollection = database.collection("user");
    const demoCollection = database.collection("demoDonors");

    let donor = null;
    let isDemo = false;

    if (mongoose.Types.ObjectId.isValid(donorId)) {
      donor = await realCollection.findOne(
        {
          _id: new mongoose.Types.ObjectId(donorId),
          role: "donor",
          status: "active",
          bloodGroup: { $exists: true, $ne: null },
          district: { $exists: true, $ne: null },
          upazila: { $exists: true, $ne: null },
        },
        {
          projection: {
            name: 1,
            image: 1,
            bloodGroup: 1,
            district: 1,
            upazila: 1,
          },
        },
      );
    } else if (/^bd-demo-\d+-[12]$/.test(donorId)) {
      donor = await demoCollection.findOne(
        {
          demoId: donorId,
          status: "active",
          isDemo: true,
        },
        {
          projection: {
            demoId: 1,
            name: 1,
            bloodGroup: 1,
            district: 1,
            upazila: 1,
          },
        },
      );

      isDemo = true;
    } else {
      res.status(400).json({
        success: false,
        message: "Invalid donor ID.",
      });
      return;
    }

    if (!donor) {
      res.status(404).json({
        success: false,
        message: "Donor not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        id: isDemo ? String(donor.demoId) : donor._id.toString(),
        name: donor.name ?? "Anonymous Donor",
        image: isDemo ? null : donor.image ?? null,
        bloodGroup: donor.bloodGroup,
        district: donor.district,
        upazila: donor.upazila,
        isDemo,
      },
    });
  } catch (error) {
    next(error);
  }
});
export default router;
