import { Schema, model, type Document, type Types } from "mongoose";
import { BLOOD_GROUPS } from "../user/user.model.js";

export const DONATION_STATUSES = ["pending", "inprogress", "done", "canceled"] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export interface IDonationRequest extends Document {
  requesterId: Types.ObjectId;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddressLine: string;
  bloodGroup: (typeof BLOOD_GROUPS)[number];
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationStatus;
  donorId?: Types.ObjectId;
  donorName?: string;
  donorEmail?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const donationRequestSchema = new Schema<IDonationRequest>(
  {
    requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    requesterName: { type: String, required: true, trim: true },
    requesterEmail: { type: String, required: true, lowercase: true, trim: true },
    recipientName: { type: String, required: true, trim: true },
    recipientDistrict: { type: String, required: true, trim: true },
    recipientUpazila: { type: String, required: true, trim: true },
    hospitalName: { type: String, required: true, trim: true },
    fullAddressLine: { type: String, required: true, trim: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    donationDate: { type: String, required: true, trim: true },
    donationTime: { type: String, required: true, trim: true },
    requestMessage: { type: String, required: true, trim: true },
    status: { type: String, enum: DONATION_STATUSES, default: "pending", index: true },
    donorId: { type: Schema.Types.ObjectId, ref: "User" },
    donorName: { type: String, trim: true },
    donorEmail: { type: String, lowercase: true, trim: true },
  },
  { timestamps: true }
);

export const DonationRequest = model<IDonationRequest>("DonationRequest", donationRequestSchema);
