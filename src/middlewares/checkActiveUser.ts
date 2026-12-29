import type { NextFunction, Request, Response } from "express";

export function checkActiveUser(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  if (req.user.status === "blocked") {
    res.status(403).json({
      success: false,
      message: "Forbidden: blocked users cannot perform this action",
    });
    return;
  }

  next();
}
