
import type { Request, Response, NextFunction } from "express";
import mongoose, { Types } from "mongoose";

import DonationRequest from "../donation-request/donation-request.model";
import Funding from "../funding/funding.model";
import type { AuthContext } from "../../middlewares/auth.middleware";

type UserRole = "admin" | "donor" | "volunteer";

type DashboardUser = {
  _id: Types.ObjectId;
  name?: string;
  email?: string;
  role?: string;
  status?: string;
};

export async function getDashboardSummary(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const auth = res.locals.auth as AuthContext | undefined;

    if (!auth?.userId || !Types.ObjectId.isValid(auth.userId)) {
      res.status(401).json({
        success: false,
        message: "Valid authentication is required.",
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

    const userId = new Types.ObjectId(auth.userId);

    const user = (await database.collection("user").findOne(
      { _id: userId },
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          status: 1,
        },
      },
    )) as DashboardUser | null;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "User account was not found.",
      });
      return;
    }

    if (user.status !== "active") {
      res.status(403).json({
        success: false,
        message: "Your account is blocked or inactive.",
      });
      return;
    }

    const role = user.role?.toLowerCase() as UserRole;

    if (!["admin", "donor", "volunteer"].includes(role)) {
      res.status(403).json({
        success: false,
        message: "Your account does not have dashboard access.",
      });
      return;
    }

    const requestFields =
      "recipientName recipientDistrict recipientUpazila hospitalName bloodGroup donationDate donationTime status donorName donorEmail createdAt";

    if (role === "donor") {
      const filter = { requesterId: userId };

      const [
        totalRequests,
        pendingRequests,
        inProgressRequests,
        completedRequests,
        canceledRequests,
        recentRequests,
      ] = await Promise.all([
        DonationRequest.countDocuments(filter),
        DonationRequest.countDocuments({
          ...filter,
          status: "pending",
        }),
        DonationRequest.countDocuments({
          ...filter,
          status: "inprogress",
        }),
        DonationRequest.countDocuments({
          ...filter,
          status: "done",
        }),
        DonationRequest.countDocuments({
          ...filter,
          status: "canceled",
        }),
        DonationRequest.find(filter)
          .sort({ createdAt: -1 })
          .limit(3)
          .select(requestFields)
          .lean(),
      ]);

      res.status(200).json({
        success: true,
        data: {
          user: {
            name: user.name,
            email: user.email,
            role,
            status: user.status,
          },
          statistics: {
            totalRequests,
            pendingRequests,
            inProgressRequests,
            completedRequests,
            canceledRequests,
          },
          recentRequests,
        },
      });

      return;
    }

    const usersCollection = database.collection("user");

    const [
      totalUsers,
      totalDonors,
      totalVolunteers,
      totalAdmins,
      totalRequests,
      pendingRequests,
      inProgressRequests,
      completedRequests,
      canceledRequests,
      fundingTotals,
      recentRequests,
    ] = await Promise.all([
      usersCollection.countDocuments(),
      usersCollection.countDocuments({ role: "donor" }),
      usersCollection.countDocuments({ role: "volunteer" }),
      usersCollection.countDocuments({ role: "admin" }),
      DonationRequest.countDocuments(),
      DonationRequest.countDocuments({ status: "pending" }),
      DonationRequest.countDocuments({ status: "inprogress" }),
      DonationRequest.countDocuments({ status: "done" }),
      DonationRequest.countDocuments({ status: "canceled" }),
      Funding.aggregate([
        {
          $match: {
            status: "paid",
            currency: "BDT",
          },
        },
        {
          $group: {
            _id: null,
            totalFunding: {
              $sum: "$amount",
            },
          },
        },
      ]),
      DonationRequest.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select(requestFields)
        .lean(),
    ]);

    const totalFunding = Number(
      fundingTotals[0]?.totalFunding ?? 0,
    );

    res.status(200).json({
      success: true,
      data: {
        user: {
          name: user.name,
          email: user.email,
          role,
          status: user.status,
        },
        statistics: {
          totalUsers,
          totalDonors,
          totalVolunteers,
          totalAdmins,
          totalRequests,
          pendingRequests,
          inProgressRequests,
          completedRequests,
          canceledRequests,
          totalFunding,
        },
        recentRequests,
      },
    });
  } catch (error) {
    next(error);
  }
}
