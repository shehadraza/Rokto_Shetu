
import mongoose, { Schema, Types } from "mongoose";

export type FundingStatus =
  | "pending"
  | "paid"
  | "failed"
  | "canceled";

export interface IFunding {
  _id: Types.ObjectId;
  donorId: Types.ObjectId;
  donorName: string;
  donorEmail: string;
  customerPhone: string;
  amount: number;
  currency: "BDT";
  tranId: string;
  valId: string | null;
  bankTranId: string | null;
  paymentMethod: "sslcommerz";
  status: FundingStatus;
  validatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const fundingSchema = new Schema<IFunding>(
  {
    donorId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    donorName: {
      type: String,
      required: true,
      trim: true,
    },

    donorEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 10,
      max: 500000,
    },

    currency: {
      type: String,
      enum: ["BDT"],
      default: "BDT",
      required: true,
    },

    tranId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    valId: {
      type: String,
      default: null,
    },

    bankTranId: {
      type: String,
      default: null,
    },

    paymentMethod: {
      type: String,
      enum: ["sslcommerz"],
      default: "sslcommerz",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "paid", "failed", "canceled"],
      default: "pending",
      required: true,
      index: true,
    },

    validatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "fundings",
  },
);

fundingSchema.index({
  donorId: 1,
  createdAt: -1,
});

fundingSchema.index({
  status: 1,
  createdAt: -1,
});

const Funding =
  (mongoose.models.Funding as
    | mongoose.Model<IFunding>
    | undefined) ??
  (mongoose.model(
    "Funding",
    fundingSchema,
  ) as mongoose.Model<IFunding>);

export default Funding;
