import type { Request, Response } from "express";
import {
  confirmFundingSession,
  createCheckoutSession,
  getPaidFundings,
} from "./funding.service.js";

function getStatusCode(error: unknown): number {
  if (typeof error === "object" && error !== null && "statusCode" in error) {
    const code = (error as { statusCode?: unknown }).statusCode;
    if (typeof code === "number") return code;
  }
  return 500;
}

export async function createCheckoutSessionController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const amount = Number(req.body?.amount);
    const result = await createCheckoutSession({
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      amount,
    });

    res.status(201).json({ success: true, url: result.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create checkout session";
    res.status(getStatusCode(error)).json({ success: false, message });
  }
}

export async function confirmFundingController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const sessionId = typeof req.body?.sessionId === "string" ? req.body.sessionId : "";
    const record = await confirmFundingSession(sessionId);

    res.status(200).json({ success: true, data: record });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to confirm funding";
    res.status(getStatusCode(error)).json({ success: false, message });
  }
}

export async function getPaidFundingsController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const rawPage = req.query.page ? Number(req.query.page) : undefined;
    const rawLimit = req.query.limit ? Number(req.query.limit) : undefined;

    const result = await getPaidFundings({
      page: rawPage,
      limit: rawLimit,
    });

    res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch funding records";
    res.status(getStatusCode(error)).json({ success: false, message });
  }
}
