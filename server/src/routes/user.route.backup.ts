
import { Router } from "express";
import mongoose, { Types } from "mongoose";
import { z } from "zod";

import { authenticate, type AuthContext } from "../middlewares/auth.middleware";

const router = Router();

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

router.get("/me", authenticate, async (_req, res) => {
  const auth = res.locals.auth as AuthContext;

  if (!Types.ObjectId.isValid(auth.userId)) {
    res.status(401).json({
      success: false,
      message: "Invalid user identity.",
    });
    return;
  }

  const db = mongoose.connection.db;

  if (!db) {
    res.status(503).json({
      success: false,
      message: "Database is unavailable.",
    });
    return;
  }

  const user = await db.collection("user").findOne({
    _id: new Types.ObjectId(auth.userId),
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

router.patch("/me", authenticate, async (req, res) => {
  const auth = res.locals.auth as AuthContext;

  if (!Types.ObjectId.isValid(auth.userId)) {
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

  const db = mongoose.connection.db;

  if (!db) {
    res.status(503).json({
      success: false,
      message: "Database is unavailable.",
    });
    return;
  }

  const collection = db.collection("user");
  const userId = new Types.ObjectId(auth.userId);

  const existingUser = await collection.findOne({
    _id: userId,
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
    { _id: userId },
    {
      $set: {
        ...parsed.data,
        updatedAt: new Date(),
      },
    },
  );

  const updatedUser = await collection.findOne({
    _id: userId,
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
