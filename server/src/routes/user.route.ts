
import { Router } from "express";
import mongoose, { Types } from "mongoose";
import { z } from "zod";

import {
  authenticate,
  type AuthContext,
} from "../middlewares/auth.middleware";

const router = Router();

const ROLES = ["admin", "donor", "volunteer"] as const;
const STATUSES = ["active", "blocked"] as const;

const profileSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
      .optional(),
    district: z.string().trim().min(2).max(100).optional(),
    upazila: z.string().trim().min(2).max(100).optional(),
    image: z.string().url().nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one profile field is required.",
  });

const userListSchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(ROLES).optional(),
  status: z.enum(STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const roleSchema = z
  .object({
    role: z.enum(ROLES),
  })
  .strict();

const statusSchema = z
  .object({
    status: z.enum(STATUSES),
  })
  .strict();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getDatabase() {
  return mongoose.connection.db;
}

function getUserId(res: import("express").Response): string | null {
  const auth = res.locals.auth as AuthContext | undefined;

  return typeof auth?.userId === "string" &&
    Types.ObjectId.isValid(auth.userId)
    ? auth.userId
    : null;
}

async function requireAdmin(
  res: import("express").Response,
) {
  const userId = getUserId(res);

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return null;
  }

  const database = getDatabase();

  if (!database) {
    res.status(503).json({
      success: false,
      message: "Database is unavailable.",
    });
    return null;
  }

  const user = await database.collection("user").findOne({
    _id: new Types.ObjectId(userId),
  });

  if (!user || user.status !== "active") {
    res.status(403).json({
      success: false,
      message: "An active account is required.",
    });
    return null;
  }

  if (user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Administrator permission is required.",
    });
    return null;
  }

  return {
    database,
    userId,
  };
}

// ADMIN: GET ALL USERS
router.get("/", authenticate, async (req, res, next) => {
  try {
    const admin = await requireAdmin(res);

    if (!admin) return;

    const parsed = userListSchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid user filters.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { search, role, status, page, limit } = parsed.data;

    const filter: Record<string, unknown> = {};

    if (role) filter.role = role;
    if (status) filter.status = status;

    if (search) {
      const searchRegex = {
        $regex: escapeRegex(search),
        $options: "i",
      };

      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
      ];
    }

    const collection = admin.database.collection("user");
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      collection
        .find(filter)
        .project({
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          status: 1,
          bloodGroup: 1,
          district: 1,
          upazila: 1,
          createdAt: 1,
          updatedAt: 1,
        })
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),

      collection.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      success: true,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
      data: users.map((user) => ({
        id: user._id.toString(),
        name: user.name ?? "",
        email: user.email ?? "",
        image: user.image ?? null,
        role: user.role ?? "donor",
        status: user.status ?? "active",
        bloodGroup: user.bloodGroup ?? null,
        district: user.district ?? null,
        upazila: user.upazila ?? null,
        createdAt: user.createdAt ?? null,
        updatedAt: user.updatedAt ?? null,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// ADMIN: UPDATE USER ROLE
router.patch("/:id/role", authenticate, async (req, res, next) => {
  try {
    const admin = await requireAdmin(res);

    if (!admin) return;

    const targetId = req.params.id;

    if (
      typeof targetId !== "string" ||
      !Types.ObjectId.isValid(targetId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
      return;
    }

    if (targetId === admin.userId) {
      res.status(403).json({
        success: false,
        message: "You cannot change your own administrator role.",
      });
      return;
    }

    const parsed = roleSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid user role.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const collection = admin.database.collection("user");
    const objectId = new Types.ObjectId(targetId);

    const target = await collection.findOne({
      _id: objectId,
    });

    if (!target) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    if (
  target.role === "admin" &&
  target.status === "active" &&
  parsed.data.role !== "admin"
) {
  const otherActiveAdmins = await collection.countDocuments({
    role: "admin",
    status: "active",
    _id: { $ne: objectId },
  });

  if (otherActiveAdmins === 0) {
    res.status(409).json({
      success: false,
      message: "The last active administrator cannot be demoted.",
    });
    return;
  }
}

    await collection.updateOne(
      { _id: objectId },
      {
        $set: {
          role: parsed.data.role,
          updatedAt: new Date(),
        },
      },
    );

    const updatedUser = await collection.findOne({
      _id: objectId,
    });

    res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: {
        id: updatedUser?._id.toString(),
        name: updatedUser?.name ?? "",
        email: updatedUser?.email ?? "",
        role: updatedUser?.role ?? "donor",
        status: updatedUser?.status ?? "active",
      },
    });
  } catch (error) {
    next(error);
  }
});

// ADMIN: ACTIVATE / BLOCK USER
router.patch("/:id/status", authenticate, async (req, res, next) => {
  try {
    const admin = await requireAdmin(res);

    if (!admin) return;

    const targetId = req.params.id;

    if (
      typeof targetId !== "string" ||
      !Types.ObjectId.isValid(targetId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
      return;
    }

    if (targetId === admin.userId) {
      res.status(403).json({
        success: false,
        message: "You cannot change your own account status.",
      });
      return;
    }

    const parsed = statusSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid account status.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const collection = admin.database.collection("user");
    const objectId = new Types.ObjectId(targetId);

    const target = await collection.findOne({
      _id: objectId,
    });

    if (!target) {
      res.status(404).json({
        success: false,
        message: "User not found.",
      });
      return;
    }

    if (
      target.role === "admin" &&
      target.status === "active" &&
      parsed.data.status === "blocked"
    ) {
      const otherActiveAdmins = await collection.countDocuments({
        role: "admin",
        status: "active",
        _id: { $ne: objectId },
      });

      if (otherActiveAdmins === 0) {
        res.status(409).json({
          success: false,
          message: "The last active administrator cannot be blocked.",
        });
        return;
      }
    }

    await collection.updateOne(
      { _id: objectId },
      {
        $set: {
          status: parsed.data.status,
          updatedAt: new Date(),
        },
      },
    );

    const updatedUser = await collection.findOne({
      _id: objectId,
    });

    res.status(200).json({
      success: true,
      message:
        parsed.data.status === "active"
          ? "User account activated successfully."
          : "User account blocked successfully.",
      data: {
        id: updatedUser?._id.toString(),
        name: updatedUser?.name ?? "",
        email: updatedUser?.email ?? "",
        role: updatedUser?.role ?? "donor",
        status: updatedUser?.status ?? "active",
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET MY PROFILE
router.get("/me", authenticate, async (_req, res) => {
  const userId = getUserId(res);

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Invalid user identity.",
    });
    return;
  }

  const db = getDatabase();

  if (!db) {
    res.status(503).json({
      success: false,
      message: "Database is unavailable.",
    });
    return;
  }

  const user = await db.collection("user").findOne({
    _id: new Types.ObjectId(userId),
  });

  if (!user) {
    res.status(404).json({
      success: false,
      message: "User profile not found.",
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      id: user._id.toString(),
      name: user.name ?? "",
      email: user.email,
      image: user.image ?? null,
      bloodGroup: user.bloodGroup ?? null,
      district: user.district ?? null,
      upazila: user.upazila ?? null,
      role: user.role ?? "donor",
      status: user.status ?? "active",
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  });
});

// UPDATE MY PROFILE
router.patch("/me", authenticate, async (req, res) => {
  const userId = getUserId(res);

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Invalid user identity.",
    });
    return;
  }

  const parsed = profileSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid profile information.",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const db = getDatabase();

  if (!db) {
    res.status(503).json({
      success: false,
      message: "Database is unavailable.",
    });
    return;
  }

  const collection = db.collection("user");
  const objectId = new Types.ObjectId(userId);

  const existingUser = await collection.findOne({
    _id: objectId,
  });

  if (!existingUser) {
    res.status(404).json({
      success: false,
      message: "User profile not found.",
    });
    return;
  }

  if (existingUser.status !== "active") {
    res.status(403).json({
      success: false,
      message: "Your account is blocked or inactive.",
    });
    return;
  }

  await collection.updateOne(
    { _id: objectId },
    {
      $set: {
        ...parsed.data,
        updatedAt: new Date(),
      },
    },
  );

  const updatedUser = await collection.findOne({
    _id: objectId,
  });

  if (!updatedUser) {
    res.status(404).json({
      success: false,
      message: "Updated profile could not be retrieved.",
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: {
      id: updatedUser._id.toString(),
      name: updatedUser.name ?? "",
      email: updatedUser.email,
      image: updatedUser.image ?? null,
      bloodGroup: updatedUser.bloodGroup ?? null,
      district: updatedUser.district ?? null,
      upazila: updatedUser.upazila ?? null,
      role: updatedUser.role ?? "donor",
      status: updatedUser.status ?? "active",
      updatedAt: updatedUser.updatedAt,
    },
  });
});

export default router;
