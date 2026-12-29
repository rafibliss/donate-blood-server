import type { NextFunction, Request, Response } from "express";
import { getDashboardStats } from "./dashboard.service.js";

export async function getStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await getDashboardStats();
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
