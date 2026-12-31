import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";
import { getAuth } from "./config/auth.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import chatbotRoutes from "./modules/chatbot/chatbot.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import donationRequestRoutes from "./modules/donationRequest/donationRequest.routes.js";
import fundingRoutes from "./modules/funding/funding.routes.js";
import userRoutes from "./modules/user/user.routes.js";
import { signAccessToken, type UserRole } from "./utils/jwt.js";

const app = express();

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// Issue JWT from active BetterAuth session
app.post("/api/auth/jwt", async (req, res) => {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session?.user) {
      res.status(401).json({ success: false, message: "Unauthorized: no active session" });
      return;
    }

    const token = signAccessToken({
      userId: session.user.id,
      email: session.user.email,
      role: ((session.user as { role?: UserRole }).role ?? "donor") as UserRole,
    });

    res.status(200).json({ success: true, token });
  } catch {
    res.status(401).json({ success: false, message: "Unauthorized: failed to issue token" });
  }
});

// Mount BetterAuth BEFORE express.json() so it handles its own body parsing
app.all("/api/auth/{*splat}", (req, res) => toNodeHandler(getAuth())(req, res));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/users", userRoutes);
app.use("/api/donation-requests", donationRequestRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/funding", fundingRoutes);
app.use("/api/chatbot", chatbotRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
