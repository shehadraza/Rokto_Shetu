
import { z } from "zod";

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const DONATION_STATUSES = [
  "pending",
  "inprogress",
  "done",
  "canceled",
] as const;

const requiredText = (label: string, max = 200) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} cannot exceed ${max} characters.`);

export const createDonationRequestSchema = z.object({
  recipientName: requiredText("Recipient name", 100),

  recipientDivision: requiredText("Recipient division", 100),

  recipientDistrict: requiredText("Recipient district", 100),

  recipientUpazila: requiredText("Recipient upazila", 100),

  hospitalName: requiredText("Hospital name", 150),

  fullAddress: requiredText("Full address", 500),

  bloodGroup: z.enum(BLOOD_GROUPS),

  donationDate: z.iso.date(),

  donationTime: z
    .string()
    .regex(
      /^([01]\d|2[0-3]):[0-5]\d$/,
      "Donation time must use HH:mm format.",
    ),

  requestMessage: z
    .string()
    .trim()
    .max(1000, "Request message cannot exceed 1000 characters.")
    .default(""),
}).strict();

export const updateDonationRequestSchema =
  createDonationRequestSchema.partial().strict();

export const updateDonationStatusSchema = z.object({
  status: z.enum(DONATION_STATUSES),
}).strict();

export const donationListQuerySchema = z.object({
  status: z.enum(DONATION_STATUSES).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),
}).strict();

export type CreateDonationRequestInput = z.infer<
  typeof createDonationRequestSchema
>;

export type UpdateDonationRequestInput = z.infer<
  typeof updateDonationRequestSchema
>;
