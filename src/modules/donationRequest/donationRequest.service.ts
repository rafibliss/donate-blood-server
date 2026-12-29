import { Types } from "mongoose";
import type { AuthUser } from "../../types/express.js";
import { BLOOD_GROUPS } from "../user/user.model.js";
import {
  DONATION_STATUSES,
  DonationRequest,
  type DonationStatus,
} from "./donationRequest.model.js";

function createHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = statusCode;
  return err;
}

function validateObjectId(id: string): void {
  if (!Types.ObjectId.isValid(id)) {
    throw createHttpError("Invalid donation request ID", 400);
  }
}

export interface CreateDonationRequestInput {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddressLine: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

export interface ListQuery {
  status?: string;
  page?: number;
  limit?: number;
}

function parsePagination(query: ListQuery) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  return { page, limit, skip: (page - 1) * limit };
}

export async function createDonationRequest(user: AuthUser, input: CreateDonationRequestInput) {
  const requiredFields: (keyof CreateDonationRequestInput)[] = [
    "recipientName",
    "recipientDistrict",
    "recipientUpazila",
    "hospitalName",
    "fullAddressLine",
    "bloodGroup",
    "donationDate",
    "donationTime",
    "requestMessage",
  ];

  for (const field of requiredFields) {
    if (!input[field] || !String(input[field]).trim()) {
      throw createHttpError(`Missing required field: ${field}`, 400);
    }
  }

  if (!BLOOD_GROUPS.includes(input.bloodGroup as (typeof BLOOD_GROUPS)[number])) {
    throw createHttpError("Invalid blood group", 400);
  }

  return DonationRequest.create({
    requesterId: new Types.ObjectId(user.id),
    requesterName: user.name,
    requesterEmail: user.email,
    recipientName: input.recipientName.trim(),
    recipientDistrict: input.recipientDistrict.trim(),
    recipientUpazila: input.recipientUpazila.trim(),
    hospitalName: input.hospitalName.trim(),
    fullAddressLine: input.fullAddressLine.trim(),
    bloodGroup: input.bloodGroup as (typeof BLOOD_GROUPS)[number],
    donationDate: input.donationDate.trim(),
    donationTime: input.donationTime.trim(),
    requestMessage: input.requestMessage.trim(),
    status: "pending",
  });
}

export async function listPublicPendingRequests(query: ListQuery) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { status: "pending" as const };

  const [requests, total] = await Promise.all([
    DonationRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    DonationRequest.countDocuments(filter),
  ]);

  return {
    requests,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function listMyDonationRequests(userId: string, query: ListQuery) {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = { requesterId: new Types.ObjectId(userId) };

  if (query.status) {
    if (!DONATION_STATUSES.includes(query.status as DonationStatus)) {
      throw createHttpError("Invalid status filter", 400);
    }
    filter.status = query.status;
  }

  const [requests, total] = await Promise.all([
    DonationRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    DonationRequest.countDocuments(filter),
  ]);

  return {
    requests,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function listAllDonationRequests(query: ListQuery) {
  const { page, limit, skip } = parsePagination(query);
  const filter: Record<string, unknown> = {};

  if (query.status) {
    if (!DONATION_STATUSES.includes(query.status as DonationStatus)) {
      throw createHttpError("Invalid status filter", 400);
    }
    filter.status = query.status;
  }

  const [requests, total] = await Promise.all([
    DonationRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    DonationRequest.countDocuments(filter),
  ]);

  return {
    requests,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function getDonationRequestById(id: string) {
  validateObjectId(id);
  const request = await DonationRequest.findById(id).lean();
  if (!request) {
    throw createHttpError("Donation request not found", 404);
  }
  return request;
}

export async function donateToRequest(id: string, donor: AuthUser) {
  validateObjectId(id);
  const request = await DonationRequest.findById(id);
  if (!request) {
    throw createHttpError("Donation request not found", 404);
  }

  if (String(request.requesterId) === donor.id) {
    throw createHttpError("You cannot donate to your own request", 400);
  }

  if (request.status !== "pending") {
    throw createHttpError("Only pending donation requests can be accepted", 400);
  }

  request.status = "inprogress";
  request.donorId = new Types.ObjectId(donor.id);
  request.donorName = donor.name;
  request.donorEmail = donor.email;

  await request.save();
  return request;
}

export async function updateDonationStatus(id: string, user: AuthUser, nextStatus: string) {
  validateObjectId(id);
  if (nextStatus !== "done" && nextStatus !== "canceled") {
    throw createHttpError("Status can only be changed to 'done' or 'canceled'", 400);
  }

  const request = await DonationRequest.findById(id);
  if (!request) {
    throw createHttpError("Donation request not found", 404);
  }

  const isOwner = String(request.requesterId) === user.id;
  const isStaff = user.role === "admin" || user.role === "volunteer";
  if (!isOwner && !isStaff) {
    throw createHttpError("Forbidden: insufficient permission to update status", 403);
  }

  if (request.status !== "inprogress") {
    throw createHttpError("Status can only transition from 'inprogress' to 'done' or 'canceled'", 400);
  }

  request.status = nextStatus;
  await request.save();
  return request;
}

export async function updateDonationRequest(
  id: string,
  user: AuthUser,
  input: Partial<CreateDonationRequestInput>
) {
  validateObjectId(id);
  const request = await DonationRequest.findById(id);
  if (!request) {
    throw createHttpError("Donation request not found", 404);
  }

  const isOwner = String(request.requesterId) === user.id;
  if (user.role !== "admin" && !isOwner) {
    throw createHttpError("Forbidden: only admin or request owner can edit", 403);
  }

  const editableFields: (keyof CreateDonationRequestInput)[] = [
    "recipientName",
    "recipientDistrict",
    "recipientUpazila",
    "hospitalName",
    "fullAddressLine",
    "bloodGroup",
    "donationDate",
    "donationTime",
    "requestMessage",
  ];

  for (const field of editableFields) {
    if (typeof input[field] === "string" && input[field]!.trim()) {
      if (field === "bloodGroup" && !BLOOD_GROUPS.includes(input[field]! as (typeof BLOOD_GROUPS)[number])) {
        throw createHttpError("Invalid blood group", 400);
      }
      (request as unknown as Record<string, string>)[field] = input[field]!.trim();
    }
  }

  await request.save();
  return request;
}

export async function deleteDonationRequest(id: string, user: AuthUser) {
  validateObjectId(id);
  const request = await DonationRequest.findById(id);
  if (!request) {
    throw createHttpError("Donation request not found", 404);
  }

  const isOwner = String(request.requesterId) === user.id;
  if (user.role !== "admin" && !isOwner) {
    throw createHttpError("Forbidden: only admin or request owner can delete", 403);
  }

  await request.deleteOne();
  return { deletedId: id };
}
