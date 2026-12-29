import type { NextFunction, Request, Response } from "express";
import {
  createDonationRequest,
  deleteDonationRequest,
  donateToRequest,
  getDonationRequestById,
  listAllDonationRequests,
  listMyDonationRequests,
  listPublicPendingRequests,
  updateDonationRequest,
  updateDonationStatus,
} from "./donationRequest.service.js";

function parseQuery(query: Request["query"]) {
  return {
    status: typeof query.status === "string" ? query.status : undefined,
    page: query.page ? Number(query.page) : 1,
    limit: query.limit ? Number(query.limit) : 10,
  };
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await createDonationRequest(req.user!, req.body ?? {});
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPublic(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await listPublicPendingRequests(parseQuery(req.query));
    res.status(200).json({ success: true, data: result.requests, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getMine(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await listMyDonationRequests(req.user!.id, parseQuery(req.query));
    res.status(200).json({ success: true, data: result.requests, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await listAllDonationRequests(parseQuery(req.query));
    res.status(200).json({ success: true, data: result.requests, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getDonationRequestById(String(req.params.id));
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function donate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await donateToRequest(String(req.params.id), req.user!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function changeStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = String(req.body?.status ?? "");
    const data = await updateDonationStatus(String(req.params.id), req.user!, status);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await updateDonationRequest(String(req.params.id), req.user!, req.body ?? {});
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await deleteDonationRequest(String(req.params.id), req.user!);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
