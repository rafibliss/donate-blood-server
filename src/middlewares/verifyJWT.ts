import type { NextFunction, Request, Response } from "express";
import { User } from "../modules/user/user.model.js";
import { verifyAccessToken } from "../utils/jwt.js";

export async function verifyJWT(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ success: false, message: "Unauthorized: missing token" });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ success: false, message: "Unauthorized: empty token" });
      return;
    }

    const payload = verifyAccessToken(token);
    const dbUser = await User.findById(payload.userId).lean();

    if (!dbUser) {
      res.status(401).json({ success: false, message: "Unauthorized: user not found" });
      return;
    }

    req.user = {
      id: String(dbUser._id),
      name: dbUser.name,
      email: dbUser.email,
      avatar: dbUser.avatar || dbUser.image || "",
      bloodGroup: dbUser.bloodGroup,
      district: dbUser.district,
      upazila: dbUser.upazila,
      role: dbUser.role ?? "donor",
      status: dbUser.status ?? "active",
    };

    next();
  } catch {
    res.status(401).json({ success: false, message: "Unauthorized: invalid or expired token" });
  }
}
