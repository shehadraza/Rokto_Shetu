
import { Router } from "express";
import mongoose from "mongoose";

const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "ROKTO-SETU API is running."
      : "Database connection is unavailable.",
    data: {
      server: "running",
      database: databaseConnected ? "connected" : "disconnected",
    },
  });
});

export default healthRouter;
