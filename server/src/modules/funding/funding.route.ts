
import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware";

import {
  createFunding,
  listMyFundings,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIpn,
} from "./funding.controller";

const router = Router();

// SSLCommerz callbacks: authentication is not required.
// These endpoints verify transactions with SSLCommerz.
router.post("/success", paymentSuccess);
router.post("/fail", paymentFail);
router.post("/cancel", paymentCancel);
router.post("/ipn", paymentIpn);

// Authenticated funding endpoints.
router.use(authenticate);

// POST /api/funding
router.post("/", createFunding);

// GET /api/funding/my
router.get("/my", listMyFundings);

export default router;
