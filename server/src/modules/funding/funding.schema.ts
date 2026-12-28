
import { z } from "zod";

export const createFundingSchema = z.object({
  amount: z.coerce
    .number()
    .finite("Amount must be a valid number.")
    .int("Amount must be a whole number.")
    .min(10, "Minimum funding amount is 10 BDT.")
    .max(500000, "Maximum funding amount is 500,000 BDT."),

  customerPhone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number.")
    .max(20, "Phone number cannot exceed 20 characters.")
    .regex(
      /^[+0-9][0-9+\-\s]{6,19}$/,
      "Please enter a valid phone number.",
    ),
}).strict();

export type CreateFundingInput = z.infer<
  typeof createFundingSchema
>;
