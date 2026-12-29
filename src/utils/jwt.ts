import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export type UserRole = "donor" | "volunteer" | "admin";
export type UserStatus = "active" | "blocked";

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
}

export function verifyAccessToken(token: string): JwtPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string" || !decoded.userId || !decoded.email || !decoded.role) {
    throw new Error("Invalid token payload");
  }
  return {
    userId: String(decoded.userId),
    email: String(decoded.email),
    role: decoded.role as UserRole,
  };
}
