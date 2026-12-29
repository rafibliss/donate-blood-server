import type { NextFunction, Request, Response } from "express";
import {
  getUserById,
  listUsers,
  searchActiveDonors,
  updateUserProfile,
  updateUserRole,
  updateUserStatus,
} from "./user.service.js";

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await getUserById(req.user!.id);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, avatar, bloodGroup, district, upazila } = req.body ?? {};
    const user = await updateUserProfile(req.user!.id, {
      name,
      avatar,
      bloodGroup,
      district,
      upazila,
    });
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function searchDonors(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bloodGroup = typeof req.query.bloodGroup === "string" ? req.query.bloodGroup : undefined;
    const district = typeof req.query.district === "string" ? req.query.district : undefined;
    const upazila = typeof req.query.upazila === "string" ? req.query.upazila : undefined;

    const donors = await searchActiveDonors({ bloodGroup, district, upazila });
    res.status(200).json({ success: true, data: donors });
  } catch (err) {
    next(err);
  }
}

export async function getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 10;

    const result = await listUsers({ status, page, limit });
    res.status(200).json({ success: true, data: result.users, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function changeUserStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status = String(req.body?.status ?? "");
    const user = await updateUserStatus(String(req.params.id), status);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function changeUserRole(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const role = String(req.body?.role ?? "");
    const user = await updateUserRole(String(req.params.id), role);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}
