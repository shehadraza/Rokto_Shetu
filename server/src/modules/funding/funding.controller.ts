
import type { RequestHandler, Response } from "express";
import mongoose, { Types } from "mongoose";
import { randomUUID } from "crypto";

import { env } from "../../config/env";
import Funding from "./funding.model";
import { createFundingSchema } from "./funding.schema";

interface CurrentUser {
  _id: Types.ObjectId;
  name?: string;
  email?: string;
  role?: string;
  status?: string;
  district?: string;
  upazila?: string;
}

interface SSLCommerzSessionResponse {
  status?: string;
  failedreason?: string;
  GatewayPageURL?: string;
  sessionkey?: string;
  error?: string;
  message?: string;
}

interface SSLCommerzValidationResponse {
  status?: string;
  tran_id?: string;
  val_id?: string;
  amount?: string;
  currency?: string;
  bank_tran_id?: string;
}

const SANDBOX_SESSION_URL =
  "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

const LIVE_SESSION_URL =
  "https://securepay.sslcommerz.com/gwprocess/v4/api.php";

const SANDBOX_VALIDATION_URL =
  "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

const LIVE_VALIDATION_URL =
  "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php";

function sendError(
  res: Response,
  statusCode: number,
  message: string,
): void {
  res.status(statusCode).json({
    success: false,
    message,
  });
}

function getAuthUserId(res: Response): string | null {
  const userId = res.locals.auth?.userId;

  return typeof userId === "string" ? userId : null;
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

function getClientUrl(): string {
  const clientUrl = env.CLIENT_URL
    .split(",")
    .map((url) => url.trim())
    .find(Boolean);

  if (!clientUrl) {
    throw new Error("CLIENT_URL is missing.");
  }

  return new URL(clientUrl).origin;
}

function getCallbackUrl(path: string): string {
  return new URL(path, env.SERVER_URL).toString();
}

function redirectToFunding(
  res: Response,
  result: "success" | "failed" | "canceled",
): void {
  const destination = new URL(
    "/dashboard/funding",
    getClientUrl(),
  );

  destination.searchParams.set("payment", result);

  res.redirect(303, destination.toString());
}

function getSSLCommerzCredentials(): {
  storeId: string;
  storePassword: string;
  sessionUrl: string;
  validationUrl: string;
} {
  const storeId = env.SSLCOMMERZ_STORE_ID;
  const storePassword = env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword) {
    throw new Error("SSLCommerz credentials are not configured.");
  }

  const isLive = env.SSLCOMMERZ_IS_LIVE;

  return {
    storeId,
    storePassword,
    sessionUrl: isLive
      ? LIVE_SESSION_URL
      : SANDBOX_SESSION_URL,
    validationUrl: isLive
      ? LIVE_VALIDATION_URL
      : SANDBOX_VALIDATION_URL,
  };
}

async function validateSSLTransaction(
  valId: string,
): Promise<SSLCommerzValidationResponse | null> {
  const credentials = getSSLCommerzCredentials();

  const validationUrl = new URL(credentials.validationUrl);

  validationUrl.searchParams.set("val_id", valId);
  validationUrl.searchParams.set("store_id", credentials.storeId);
  validationUrl.searchParams.set(
    "store_passwd",
    credentials.storePassword,
  );
  validationUrl.searchParams.set("v", "1");
  validationUrl.searchParams.set("format", "json");

  const response = await fetch(validationUrl, {
    method: "GET",
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as SSLCommerzValidationResponse;
}

async function verifyAndMarkPaid(
  valId: string,
  expectedTranId?: string,
): Promise<boolean> {
  const transaction = await validateSSLTransaction(valId);

  if (!transaction) {
    return false;
  }

  if (
    transaction.status !== "VALID" &&
    transaction.status !== "VALIDATED"
  ) {
    return false;
  }

  if (!transaction.tran_id || !transaction.amount) {
    return false;
  }

  if (expectedTranId && transaction.tran_id !== expectedTranId) {
    return false;
  }

  if (transaction.currency !== "BDT") {
    return false;
  }

  const funding = await Funding.findOne({
    tranId: transaction.tran_id,
  });

  if (!funding) {
    return false;
  }

  const verifiedAmount = Number(transaction.amount);

  if (
    !Number.isFinite(verifiedAmount) ||
    verifiedAmount !== funding.amount
  ) {
    return false;
  }

  if (funding.currency !== "BDT") {
    return false;
  }

  if (funding.status === "paid") {
    return true;
  }

  if (funding.status !== "pending") {
    return false;
  }

  const updatedFunding = await Funding.findOneAndUpdate(
    {
      _id: funding._id,
      status: "pending",
    },
    {
      $set: {
        status: "paid",
        valId: transaction.val_id || valId,
        bankTranId: transaction.bank_tran_id || null,
        validatedAt: new Date(),
      },
    },
    {
      new: true,
    },
  );

  return Boolean(updatedFunding);
}

export const createFunding: RequestHandler = async (
  req,
  res,
): Promise<void> => {
  let fundingId: Types.ObjectId | null = null;

  try {
    const userId = getAuthUserId(res);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!user || user.status !== "active") {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    if (user.role !== "donor") {
      sendError(res, 403, "Only donors can make a funding payment.");
      return;
    }

    if (!user.name || !user.email) {
      sendError(res, 400, "Your profile name and email are required.");
      return;
    }

    const parsed = createFundingSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid funding information.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { amount, customerPhone } = parsed.data;
    const credentials = getSSLCommerzCredentials();

    const tranId = `RS-${randomUUID()}`;

    const funding = await Funding.create({
      donorId: user._id,
      donorName: user.name,
      donorEmail: user.email,
      customerPhone,
      amount,
      currency: "BDT",
      tranId,
      paymentMethod: "sslcommerz",
      status: "pending",
    });

    fundingId = funding._id as Types.ObjectId;

    const formData = new URLSearchParams();

    formData.set("store_id", credentials.storeId);
    formData.set("store_passwd", credentials.storePassword);

    formData.set("total_amount", String(amount));
    formData.set("currency", "BDT");
    formData.set("tran_id", tranId);

    formData.set(
      "success_url",
      getCallbackUrl("/api/funding/success"),
    );

    formData.set(
      "fail_url",
      getCallbackUrl("/api/funding/fail"),
    );

    formData.set(
      "cancel_url",
      getCallbackUrl("/api/funding/cancel"),
    );

    formData.set(
      "ipn_url",
      getCallbackUrl("/api/funding/ipn"),
    );

    formData.set("cus_name", user.name);
    formData.set("cus_email", user.email);
    formData.set("cus_phone", customerPhone);

    formData.set(
      "cus_add1",
      user.upazila || user.district || "Not Applicable",
    );

    formData.set(
      "cus_city",
      user.district || "Not Applicable",
    );

    formData.set("cus_country", "Bangladesh");

    formData.set("shipping_method", "NO");
    formData.set("product_name", "ROKTO-SETU Funding");
    formData.set("product_category", "Donation");
    formData.set("product_profile", "non-physical-goods");

    console.info("Starting SSLCommerz payment session.", {
      tranId,
      amount,
      currency: "BDT",
      mode: env.SSLCOMMERZ_IS_LIVE ? "live" : "sandbox",
    });

    const response = await fetch(credentials.sessionUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
      signal: AbortSignal.timeout(20000),
    });

    const responseText = await response.text();

    let session: SSLCommerzSessionResponse;

    try {
      session = JSON.parse(responseText) as SSLCommerzSessionResponse;
    } catch {
      console.error("SSLCommerz returned an invalid JSON response.", {
        tranId,
        httpStatus: response.status,
        contentType: response.headers.get("content-type"),
      });

      await Funding.updateOne(
        {
          _id: funding._id,
          status: "pending",
        },
        {
          $set: {
            status: "failed",
          },
        },
      );

      sendError(
        res,
        502,
        "Unable to initialize the payment session. Please try again.",
      );
      return;
    }

    if (
      !response.ok ||
      session.status !== "SUCCESS" ||
      !session.GatewayPageURL
    ) {
      console.error("SSLCommerz session initialization failed.", {
        tranId,
        httpStatus: response.status,
        gatewayStatus: session.status || "Not provided",
        reason: (
          session.failedreason ||
          session.error ||
          session.message ||
          "No reason provided by gateway."
        ).slice(0, 500),
      });

      await Funding.updateOne(
        {
          _id: funding._id,
          status: "pending",
        },
        {
          $set: {
            status: "failed",
          },
        },
      );

      sendError(
        res,
        502,
        "Unable to initialize the payment session. Please try again.",
      );
      return;
    }

    console.info("SSLCommerz payment session created successfully.", {
      tranId,
    });

    res.status(201).json({
      success: true,
      message: "Payment session created successfully.",
      data: {
        paymentUrl: session.GatewayPageURL,
        tranId,
      },
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown server error";

    console.error("Funding payment initialization error.", {
      message: errorMessage,
      fundingId: fundingId?.toString() || null,
    });

    if (fundingId) {
      try {
        await Funding.updateOne(
          {
            _id: fundingId,
            status: "pending",
          },
          {
            $set: {
              status: "failed",
            },
          },
        );
      } catch (updateError: unknown) {
        console.error("Could not update failed funding record.", {
          message:
            updateError instanceof Error
              ? updateError.message
              : "Unknown database error",
        });
      }
    }

    sendError(
      res,
      500,
      "Unable to create the funding payment.",
    );
  }
};

export const paymentSuccess: RequestHandler = async (
  req,
  res,
): Promise<void> => {
  try {
    const valId = String(req.body?.val_id || req.query.val_id || "");
    const tranId = String(req.body?.tran_id || req.query.tran_id || "");

    if (!valId || !tranId) {
      redirectToFunding(res, "failed");
      return;
    }

    const verified = await verifyAndMarkPaid(valId, tranId);

    redirectToFunding(
      res,
      verified ? "success" : "failed",
    );
  } catch {
    redirectToFunding(res, "failed");
  }
};

export const paymentFail: RequestHandler = async (
  req,
  res,
): Promise<void> => {
  try {
    const tranId = String(req.body?.tran_id || "");

    if (tranId) {
      await Funding.updateOne(
        {
          tranId,
          status: "pending",
        },
        {
          $set: {
            status: "failed",
          },
        },
      );
    }

    redirectToFunding(res, "failed");
  } catch {
    redirectToFunding(res, "failed");
  }
};

export const paymentCancel: RequestHandler = async (
  req,
  res,
): Promise<void> => {
  try {
    const tranId = String(req.body?.tran_id || "");

    if (tranId) {
      await Funding.updateOne(
        {
          tranId,
          status: "pending",
        },
        {
          $set: {
            status: "canceled",
          },
        },
      );
    }

    redirectToFunding(res, "canceled");
  } catch {
    redirectToFunding(res, "canceled");
  }
};

export const paymentIpn: RequestHandler = async (
  req,
  res,
): Promise<void> => {
  try {
    const valId = String(req.body?.val_id || "");
    const tranId = String(req.body?.tran_id || "");

    if (!valId || !tranId) {
      sendError(res, 400, "Invalid payment notification.");
      return;
    }

    const verified = await verifyAndMarkPaid(valId, tranId);

    if (!verified) {
      sendError(res, 400, "Payment verification failed.");
      return;
    }

    res.status(200).json({
      success: true,
      message: "Payment notification verified.",
    });
  } catch {
    sendError(res, 500, "Unable to process payment notification.");
  }
};

export const listMyFundings: RequestHandler = async (
  _req,
  res,
): Promise<void> => {
  try {
    const userId = getAuthUserId(res);

    if (!userId) {
      sendError(res, 401, "Authentication required.");
      return;
    }

    const user = await getCurrentUser(userId);

    if (!user || user.status !== "active") {
      sendError(res, 403, "Your account is not active.");
      return;
    }

    const fundings = await Funding.find({
      donorId: user._id,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .select(
        "amount currency tranId paymentMethod status validatedAt createdAt",
      )
      .lean();

    res.status(200).json({
      success: true,
      message: "Funding history retrieved successfully.",
      data: fundings,
    });
  } catch {
    sendError(res, 500, "Unable to retrieve funding history.");
  }
};
