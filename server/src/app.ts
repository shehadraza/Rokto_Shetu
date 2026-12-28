
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dashboardRouter from "./modules/dashboard/dashboard.route";
import { env } from "./config/env";

import healthRouter from "./routes/health.route";
import authTestRouter from "./routes/auth-test.route";
import userRouter from "./routes/user.route";
import donorRouter from "./routes/donor.route";

import donationRequestRouter from "./modules/donation-request/donation-request.route";
import fundingRouter from "./modules/funding/funding.route";
import chatbotRouter from "./modules/chatbot/chatbot.route";

const app = express();

const allowedOrigins = env.CLIENT_URL
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to ROKTO-SETU API.",
  });
});

app.use("/api/health", healthRouter);
app.use("/api/chatbot", chatbotRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/auth-test", authTestRouter);
app.use("/api/users", userRouter);
app.use("/api/donors", donorRouter);
app.use("/api/donation-requests", donationRequestRouter);
app.use("/api/funding", fundingRouter);

export default app;
