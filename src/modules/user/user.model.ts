import { Schema, model, type Document } from "mongoose";
import type { UserRole, UserStatus } from "../../utils/jwt.js";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const USER_ROLES = ["donor", "volunteer", "admin"] as const;
export const USER_STATUSES = ["active", "blocked"] as const;

export interface IUser extends Document {
  name: string;
  email: string;
  image?: string;
  avatar?: string;
  bloodGroup: (typeof BLOOD_GROUPS)[number];
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: { type: String, default: "" },
    avatar: { type: String, default: "" },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    district: { type: String, required: true, trim: true },
    upazila: { type: String, required: true, trim: true },
    role: { type: String, enum: USER_ROLES, default: "donor" },
    status: { type: String, enum: USER_STATUSES, default: "active" },
  },
  {
    collection: "user",
    timestamps: true,
    strict: false,
  }
);

export const User = model<IUser>("User", userSchema);
