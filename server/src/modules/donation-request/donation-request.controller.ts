
import type { Request, RequestHandler, Response } from "express";
import mongoose, { Types, type QueryFilter } from "mongoose";

import DonationRequest, {
  type IDonationRequest,
} from "./donation-request.model";

import {
  createDonationRequestSchema,
  donationListQuerySchema,
  updateDonationRequestSchema,
  updateDonationStatusSchema,
} from "./donation-request.schema";

interface CurrentUser {
  _id: Types.ObjectId;
  name?: string;
  email?: string;
  role?: string;
  status?: string;
}

interface AuthLocals {
  auth?: {
    userId?: string;
  };
}

function getAuthenticatedId(res: Response): string | null {
  const locals = res.locals as AuthLocals;
  const userId = locals.auth?.userId;

  return typeof userId === "string" && userId.length > 0
    ? userId
    : null;
}

function getRequestId(req: Request): string | null {
  const id = req.params.id;

  return typeof id === "string" && Types.ObjectId.isValid(id)
    ? id
    : null;
}

async function getCurrentUser(
  userId: string,
): Promise<CurrentUser | null> {
  if (!Types.ObjectId.isValid(userId)) {
    return null;
  }

  const database = mongoose.connection.db;

  if (!database) {
    throw new Error("Database is unavailable.");
  }

  const user = await database.collection("user").findOne({
    _id: new Types.ObjectId(userId),
  });

  return user as unknown as CurrentUser | null;
}

function sendError(
  res: Response,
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

function isActiveUser(
  user: CurrentUser | null,
): user is CurrentUser {
  return Boolean(user && user.status === "active");
}

function canViewRequests(role: string | undefined): boolean {
  return (
    role === "donor" ||
    role === "admin" ||
    role === "volunteer"
  );
}

// GET ALL DONATION REQUESTS
export const listDonationRequests: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const userId = getAuthenticatedId(res);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!isActiveUser(user)) {
      sendError(res, 403, "An active account is required.");
      return;
    }

    if (!canViewRequests(user.role)) {
      sendError(
        res,
        403,
        "You do not have permission to view donation requests.",
      );
      return;
    }

    const parsed = donationListQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      sendError(
        res,
        400,
        "Invalid donation request filters.",
        parsed.error.flatten().fieldErrors,
      );
      return;
    }

    const { status, page, limit } = parsed.data;

    const filter: QueryFilter<IDonationRequest> = {};

    if (user.role === "donor") {
      filter.requesterId = new Types.ObjectId(userId);
    }

    if (status) {
      filter.status = status;
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      DonationRequest.find(filter)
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

// GET SINGLE DONATION REQUEST
export const getDonationRequest: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const userId = getAuthenticatedId(res);
    const requestId = getRequestId(req);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    if (!requestId) {
      sendError(res, 400, "Invalid donation request ID.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!isActiveUser(user)) {
      sendError(res, 403, "An active account is required.");
      return;
    }

    if (!canViewRequests(user.role)) {
      sendError(
        res,
        403,
        "You do not have permission to view this request.",
      );
      return;
    }

    const filter: QueryFilter<IDonationRequest> = {
      _id: new Types.ObjectId(requestId),
    };

    if (user.role === "donor") {
      filter.requesterId = new Types.ObjectId(userId);
    }

    const donationRequest = await DonationRequest.findOne(
      filter,
    ).lean();

    if (!donationRequest) {
      sendError(res, 404, "Donation request not found.");
      return;
    }

    res.status(200).json({
      success: true,
      data: donationRequest,
    });
  } catch (error) {
    next(error);
  }
};

// CREATE DONATION REQUEST
export const createDonationRequest: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const userId = getAuthenticatedId(res);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!isActiveUser(user)) {
      sendError(res, 403, "An active account is required.");
      return;
    }

    if (user.role !== "donor") {
      sendError(
        res,
        403,
        "Only donors can create donation requests.",
      );
      return;
    }

    if (!user.name || !user.email) {
      sendError(
        res,
        400,
        "Your profile name and email are required.",
      );
      return;
    }

    const parsed = createDonationRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      sendError(
        res,
        400,
        "Invalid donation request information.",
        parsed.error.flatten().fieldErrors,
      );
      return;
    }

    const donationRequest = await DonationRequest.create({
      ...parsed.data,
      requesterId: new Types.ObjectId(userId),
      requesterName: user.name,
      requesterEmail: user.email,
      status: "pending",
      donorId: null,
      donorName: null,
      donorEmail: null,
    });

    res.status(201).json({
      success: true,
      message: "Donation request created successfully.",
      data: donationRequest,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE DONATION REQUEST
export const updateDonationRequest: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const userId = getAuthenticatedId(res);
    const requestId = getRequestId(req);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    if (!requestId) {
      sendError(res, 400, "Invalid donation request ID.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!isActiveUser(user)) {
      sendError(res, 403, "An active account is required.");
      return;
    }

    if (user.role !== "donor" && user.role !== "admin") {
      sendError(
        res,
        403,
        "You cannot edit donation requests.",
      );
      return;
    }

    const parsed = updateDonationRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      sendError(
        res,
        400,
        "Invalid donation request information.",
        parsed.error.flatten().fieldErrors,
      );
      return;
    }

    if (Object.keys(parsed.data).length === 0) {
      sendError(
        res,
        400,
        "Provide at least one field to update.",
      );
      return;
    }

    const filter: QueryFilter<IDonationRequest> = {
      _id: new Types.ObjectId(requestId),
    };

    if (user.role === "donor") {
      filter.requesterId = new Types.ObjectId(userId);
      filter.status = "pending";
    }

    const updated = await DonationRequest.findOneAndUpdate(
      filter,
      { $set: parsed.data },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!updated) {
      sendError(
        res,
        404,
        "Editable donation request not found.",
      );
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation request updated successfully.",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE DONATION REQUEST
export const deleteDonationRequest: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const userId = getAuthenticatedId(res);
    const requestId = getRequestId(req);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    if (!requestId) {
      sendError(res, 400, "Invalid donation request ID.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!isActiveUser(user)) {
      sendError(res, 403, "An active account is required.");
      return;
    }

    if (user.role !== "donor" && user.role !== "admin") {
      sendError(
        res,
        403,
        "You cannot delete donation requests.",
      );
      return;
    }

    const filter: QueryFilter<IDonationRequest> = {
      _id: new Types.ObjectId(requestId),
    };

    if (user.role === "donor") {
      filter.requesterId = new Types.ObjectId(userId);
      filter.status = "pending";
    }

    const deleted = await DonationRequest.findOneAndDelete(filter);

    if (!deleted) {
      sendError(
        res,
        404,
        "Deletable donation request not found.",
      );
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation request deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE DONATION STATUS
export const updateDonationStatus: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const userId = getAuthenticatedId(res);
    const requestId = getRequestId(req);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    if (!requestId) {
      sendError(res, 400, "Invalid donation request ID.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!isActiveUser(user)) {
      sendError(res, 403, "An active account is required.");
      return;
    }

    if (!canViewRequests(user.role)) {
      sendError(
        res,
        403,
        "You cannot update donation status.",
      );
      return;
    }

    const parsed = updateDonationStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      sendError(
        res,
        400,
        "Invalid donation status.",
        parsed.error.flatten().fieldErrors,
      );
      return;
    }

    const filter: QueryFilter<IDonationRequest> = {
      _id: new Types.ObjectId(requestId),
    };

    if (user.role === "donor") {
      if (
        parsed.data.status !== "done" &&
        parsed.data.status !== "canceled"
      ) {
        sendError(
          res,
          403,
          "Donors can only mark an in-progress request as done or canceled.",
        );
        return;
      }

      filter.requesterId = new Types.ObjectId(userId);
      filter.status = "inprogress";
    }

    const updated = await DonationRequest.findOneAndUpdate(
      filter,
      { $set: { status: parsed.data.status } },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!updated) {
      sendError(
        res,
        404,
        "Donation request not found or status transition is not allowed.",
      );
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation status updated successfully.",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// ACCEPT / DONATE TO A REQUEST
export const donateToRequest: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const userId = getAuthenticatedId(res);
    const requestId = getRequestId(req);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    if (!requestId) {
      sendError(res, 400, "Invalid donation request ID.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!isActiveUser(user)) {
      sendError(res, 403, "An active account is required.");
      return;
    }

    if (user.role !== "donor") {
      sendError(
        res,
        403,
        "Only donors can respond to donation requests.",
      );
      return;
    }

    if (!user.name || !user.email) {
      sendError(
        res,
        400,
        "Your profile name and email are required.",
      );
      return;
    }

    const filter: QueryFilter<IDonationRequest> = {
      _id: new Types.ObjectId(requestId),
      status: "pending",
      requesterId: {
        $ne: new Types.ObjectId(userId),
      },
    };

    const updated = await DonationRequest.findOneAndUpdate(
      filter,
      {
        $set: {
          status: "inprogress",
          donorId: new Types.ObjectId(userId),
          donorName: user.name,
          donorEmail: user.email,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!updated) {
      sendError(
        res,
        404,
        "This request is unavailable or has already been accepted.",
      );
      return;
    }

    res.status(200).json({
      success: true,
      message: "You have accepted this donation request.",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
