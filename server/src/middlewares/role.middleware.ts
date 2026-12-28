
import type { Request, Response, NextFunction } from "express";
import mongoose, { Types } from "mongoose";

import type { AuthContext } from "./auth.middleware";

export async function requireAdmin(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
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

  try {
    const user = await database.collection("user").findOne(
      {
        _id: new Types.ObjectId(auth.userId),
      },
      {
        projection: {
          role: 1,
          status: 1,
        },
      },
    );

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

    if (user.role !== "admin") {
      res.status(403).json({
        success: false,
        message: "Admin permission is required.",
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
}
