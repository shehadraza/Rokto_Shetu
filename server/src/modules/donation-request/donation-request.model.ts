
import mongoose, { Schema, Types } from "mongoose";

export interface IDonationRequest {
  _id: Types.ObjectId;
  requesterId: Types.ObjectId;
  requesterName: string;
  requesterEmail: string;

  recipientName: string;
  recipientDivision: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;

  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;

  status: "pending" | "inprogress" | "done" | "canceled";

  donorId: Types.ObjectId | null;
  donorName: string | null;
  donorEmail: string | null;

  createdAt: Date;
  updatedAt: Date;
}

const donationRequestSchema = new Schema<IDonationRequest>(
  {
    requesterId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    requesterName: {
      type: String,
      required: true,
      trim: true,
    },

    requesterEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    recipientName: {
      type: String,
      required: true,
      trim: true,
    },

    recipientDivision: {
      type: String,
      required: true,
      trim: true,
    },

    recipientDistrict: {
      type: String,
      required: true,
      trim: true,
    },

    recipientUpazila: {
      type: String,
      required: true,
      trim: true,
    },

    hospitalName: {
      type: String,
      required: true,
      trim: true,
    },

    fullAddress: {
      type: String,
      required: true,
      trim: true,
    },

    bloodGroup: {
      type: String,
      required: true,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },

    donationDate: {
      type: String,
      required: true,
    },

    donationTime: {
      type: String,
      required: true,
    },

    requestMessage: {
      type: String,
      default: "",
      trim: true,
    },

    status: {
      type: String,
      enum: ["pending", "inprogress", "done", "canceled"],
      default: "pending",
      required: true,
      index: true,
    },

    donorId: {
      type: Schema.Types.ObjectId,
      default: null,
    },

    donorName: {
      type: String,
      default: null,
    },

    donorEmail: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "donationRequests",
  },
);

donationRequestSchema.index({
  requesterId: 1,
  createdAt: -1,
});

donationRequestSchema.index({
  status: 1,
  createdAt: -1,
});

const DonationRequest =
  (mongoose.models.DonationRequest as
    | mongoose.Model<IDonationRequest>
    | undefined) ??
  (mongoose.model(
    "DonationRequest",
    donationRequestSchema,
  ) as mongoose.Model<IDonationRequest>);

export default DonationRequest;
