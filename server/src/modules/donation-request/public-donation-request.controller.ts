
import type { RequestHandler } from "express";
import mongoose, { type QueryFilter } from "mongoose";
import { z } from "zod";

import DonationRequest, {
  type IDonationRequest,
} from "./donation-request.model";

const publicDonationListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),

    bloodGroup: z
      .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
      .optional(),

    division: z.string().trim().max(100).optional(),
    district: z.string().trim().max(100).optional(),
    upazila: z.string().trim().max(100).optional(),

    status: z
      .enum(["pending", "inprogress", "done", "canceled"])
      .optional(),

    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
 
    })
  .strip();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sendError(
  res: Parameters<RequestHandler>[1],
  statusCode: number,
  message: string,
  errors?: unknown,
): void {
  res.status(statusCode).json({
    success: false,
    message,
    ...(errors === undefined ? {} : { errors }),
  });
}

export const listPublicDonationRequests: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!mongoose.connection.db) {
      sendError(res, 503, "Database is currently unavailable.");
      return;
    }

    const parsed = publicDonationListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      sendError(
        res,
        400,
        "Invalid donation request filters.",
        parsed.error.issues,
      );
      return;
    }

    const {
      search,
      bloodGroup,
      division,
      district,
      upazila,
      status,
      page,
      limit,
    } = parsed.data;

    const filter: QueryFilter<IDonationRequest> = {};

    // By default, show only requests that still need attention.
    if (status) {
      filter.status = status;
    } else {
      filter.status = { $in: ["pending", "inprogress"] };
    }

    if (bloodGroup) {
      filter.bloodGroup = bloodGroup;
    }

    if (division) {
      filter.recipientDivision = division;
    }

    if (district) {
      filter.recipientDistrict = district;
    }

    if (upazila) {
      filter.recipientUpazila = upazila;
    }

    if (search) {
      const safeSearch = new RegExp(escapeRegex(search), "i");

      filter.$or = [
        { recipientName: safeSearch },
        { hospitalName: safeSearch },
        { fullAddress: safeSearch },
        { recipientDistrict: safeSearch },
        { recipientUpazila: safeSearch },
      ];
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      DonationRequest.find(filter)
        .select(
          [
            "recipientName",
            "recipientDivision",
            "recipientDistrict",
            "recipientUpazila",
            "hospitalName",
            "fullAddress",
            "bloodGroup",
            "donationDate",
            "donationTime",
            "requestMessage",
            "status",
            "createdAt",
            "updatedAt",
          ].join(" "),
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      DonationRequest.countDocuments(filter),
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
      data,
    });
  } catch (error) {
    next(error);
  }
};
