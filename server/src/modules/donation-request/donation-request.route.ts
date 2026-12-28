
import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware";

import {
  createDonationRequest,
  deleteDonationRequest,
  donateToRequest,
  getDonationRequest,
  listDonationRequests,
  updateDonationRequest,
  updateDonationStatus,
} from "./donation-request.controller";

import {
  listPublicDonationRequests,
} from "./public-donation-request.controller";

const router = Router();

// PUBLIC: No authentication required.
// GET /api/donation-requests/public
router.get("/public", listPublicDonationRequests);

// All routes below require JWT authentication.
router.use(authenticate);

// GET /api/donation-requests
router.get("/", listDonationRequests);

// POST /api/donation-requests
router.post("/", createDonationRequest);

// GET /api/donation-requests/:id
router.get("/:id", getDonationRequest);

// PATCH /api/donation-requests/:id
router.patch("/:id", updateDonationRequest);

// DELETE /api/donation-requests/:id
router.delete("/:id", deleteDonationRequest);

// PATCH /api/donation-requests/:id/status
router.patch("/:id/status", updateDonationStatus);

// POST /api/donation-requests/:id/donate
router.post("/:id/donate", donateToRequest);

export default router;
