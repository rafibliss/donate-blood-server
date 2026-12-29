import { Types } from "mongoose";
import { BLOOD_GROUPS, User, USER_STATUSES } from "./user.model.js";
import type { UserRole, UserStatus } from "../../utils/jwt.js";

const SAFE_USER_PROJECTION = "name email avatar image bloodGroup district upazila role status createdAt updatedAt";

export interface UpdateProfileInput {
  name?: string;
  avatar?: string;
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}

export interface SearchDonorsQuery {
  bloodGroup?: string;
  district?: string;
  upazila?: string;
}

export interface ListUsersQuery {
  status?: string;
  page?: number;
  limit?: number;
}

function createHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

function formatUser(user: Record<string, unknown>) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    avatar: (user.avatar as string) || (user.image as string) || "",
    bloodGroup: user.bloodGroup,
    district: user.district,
    upazila: user.upazila,
    role: (user.role as UserRole) ?? "donor",
    status: (user.status as UserStatus) ?? "active",
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function getUserById(userId: string) {
  if (!Types.ObjectId.isValid(userId)) {
    throw createHttpError("Invalid user ID", 400);
  }
  const user = await User.findById(userId).select(SAFE_USER_PROJECTION).lean();
  if (!user) {
    throw createHttpError("User not found", 404);
  }
  return formatUser(user as unknown as Record<string, unknown>);
}

export async function updateUserProfile(userId: string, input: UpdateProfileInput) {
  if (!Types.ObjectId.isValid(userId)) {
    throw createHttpError("Invalid user ID", 400);
  }

  const updateData: Record<string, string> = {};
  if (typeof input.name === "string" && input.name.trim()) updateData.name = input.name.trim();
  if (typeof input.avatar === "string") updateData.avatar = input.avatar.trim();
  if (typeof input.district === "string" && input.district.trim()) {
    updateData.district = input.district.trim();
  }
  if (typeof input.upazila === "string" && input.upazila.trim()) {
    updateData.upazila = input.upazila.trim();
  }
  if (typeof input.bloodGroup === "string" && input.bloodGroup.trim()) {
    if (!BLOOD_GROUPS.includes(input.bloodGroup as (typeof BLOOD_GROUPS)[number])) {
      throw createHttpError("Invalid blood group", 400);
    }
    updateData.bloodGroup = input.bloodGroup;
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: updateData },
    { new: true, runValidators: true }
  )
    .select(SAFE_USER_PROJECTION)
    .lean();

  if (!updated) {
    throw createHttpError("User not found", 404);
  }

  return formatUser(updated as unknown as Record<string, unknown>);
}

export async function searchActiveDonors(query: SearchDonorsQuery) {
  const filter: Record<string, unknown> = { status: "active" };

  if (query.bloodGroup) {
    if (!BLOOD_GROUPS.includes(query.bloodGroup as (typeof BLOOD_GROUPS)[number])) {
      throw createHttpError("Invalid blood group", 400);
    }
    filter.bloodGroup = query.bloodGroup;
  }
  if (query.district?.trim()) filter.district = query.district.trim();
  if (query.upazila?.trim()) filter.upazila = query.upazila.trim();

  const donors = await User.find(filter)
    .select("name email avatar image bloodGroup district upazila")
    .sort({ createdAt: -1 })
    .lean();

  return donors.map((d) => ({
    id: String(d._id),
    name: d.name,
    email: d.email,
    avatar: d.avatar || d.image || "",
    bloodGroup: d.bloodGroup,
    district: d.district,
    upazila: d.upazila,
  }));
}

export async function listUsers(query: ListUsersQuery) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (query.status) {
    if (!USER_STATUSES.includes(query.status as (typeof USER_STATUSES)[number])) {
      throw createHttpError("Invalid status filter", 400);
    }
    filter.status = query.status;
  }

  const [items, total] = await Promise.all([
    User.find(filter).select(SAFE_USER_PROJECTION).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return {
    users: items.map((u) => formatUser(u as unknown as Record<string, unknown>)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function updateUserStatus(userId: string, status: string) {
  if (!Types.ObjectId.isValid(userId)) {
    throw createHttpError("Invalid user ID", 400);
  }
  if (!USER_STATUSES.includes(status as (typeof USER_STATUSES)[number])) {
    throw createHttpError("Status must be 'active' or 'blocked'", 400);
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: { status } },
    { new: true, runValidators: true }
  )
    .select(SAFE_USER_PROJECTION)
    .lean();

  if (!updated) {
    throw createHttpError("User not found", 404);
  }

  return formatUser(updated as unknown as Record<string, unknown>);
}

export async function updateUserRole(userId: string, role: string) {
  if (!Types.ObjectId.isValid(userId)) {
    throw createHttpError("Invalid user ID", 400);
  }
  if (role !== "volunteer" && role !== "admin") {
    throw createHttpError("Role must be 'volunteer' or 'admin'", 400);
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { $set: { role } },
    { new: true, runValidators: true }
  )
    .select(SAFE_USER_PROJECTION)
    .lean();

  if (!updated) {
    throw createHttpError("User not found", 404);
  }

  return formatUser(updated as unknown as Record<string, unknown>);
}
