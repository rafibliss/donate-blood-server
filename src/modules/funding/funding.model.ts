import { Schema, model, type Document, type Types } from "mongoose";

export const FUNDING_STATUSES = ["pending", "paid", "failed"] as const;
export type FundingStatus = (typeof FUNDING_STATUSES)[number];

export interface IFunding extends Document {
  userId: Types.ObjectId;
  userName: string;
  userEmail: string;
  amount: number;
  currency: string;
  stripeSessionId: string;
  status: FundingStatus;
  paidAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const fundingSchema = new Schema<IFunding>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true, trim: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, default: "usd", lowercase: true, trim: true },
    stripeSessionId: { type: String, required: true, unique: true, trim: true },
    status: { type: String, enum: FUNDING_STATUSES, default: "pending" },
    paidAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

export const Funding = model<IFunding>("Funding", fundingSchema);
