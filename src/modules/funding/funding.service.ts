import Stripe from "stripe";
import { env } from "../../config/env.js";
import { Funding } from "./funding.model.js";

function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("Missing STRIPE_SECRET_KEY environment variable");
  }
  return new Stripe(secretKey);
}

interface CreateCheckoutInput {
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
}

export async function createCheckoutSession(input: CreateCheckoutInput) {
  const { userId, userName, userEmail, amount } = input;

  if (!Number.isFinite(amount) || amount <= 0) {
    const err = new Error("Amount must be a positive number") as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const unitAmount = Math.round(amount * 100);
  if (unitAmount < 50) {
    const err = new Error("Minimum funding amount is $0.50 USD") as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const stripe = getStripeClient();
  const normalizedAmount = unitAmount / 100;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: userEmail,
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: "Blood Donation Fund",
            description: `Support blood donation initiatives by ${userName}`,
          },
          unit_amount: unitAmount,
        },
        quantity: 1,
      },
    ],
    metadata: {
      userId,
      userName,
      userEmail,
    },
    success_url: `${env.CLIENT_URL}/funding?status=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.CLIENT_URL}/funding?status=canceled`,
  });

  if (!session.url) {
    throw new Error("Failed to create Stripe checkout session URL");
  }

  await Funding.create({
    userId,
    userName,
    userEmail,
    amount: normalizedAmount,
    currency: "usd",
    stripeSessionId: session.id,
    status: "pending",
  });

  return { url: session.url };
}

export async function confirmFundingSession(sessionId: string) {
  const trimmedSessionId = sessionId.trim();
  if (!trimmedSessionId) {
    const err = new Error("sessionId is required") as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const existing = await Funding.findOne({ stripeSessionId: trimmedSessionId });
  if (!existing) {
    const err = new Error("Funding record not found") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  if (existing.status === "paid") {
    return existing;
  }

  const stripe = getStripeClient();
  const session = await stripe.checkout.sessions.retrieve(trimmedSessionId);

  if (session.payment_status !== "paid") {
    const err = new Error("Payment has not been completed") as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const updated = await Funding.findOneAndUpdate(
    { stripeSessionId: trimmedSessionId, status: { $ne: "paid" } },
    { $set: { status: "paid", paidAt: new Date() } },
    { new: true }
  );

  if (updated) {
    return updated;
  }

  return Funding.findOne({ stripeSessionId: trimmedSessionId });
}

interface GetFundingQuery {
  page?: number;
  limit?: number;
}

export async function getPaidFundings(query: GetFundingQuery) {
  const filter = { status: "paid" as const };
  const hasPagination =
    typeof query.page === "number" &&
    Number.isInteger(query.page) &&
    query.page > 0 &&
    typeof query.limit === "number" &&
    Number.isInteger(query.limit) &&
    query.limit > 0;

  if (hasPagination) {
    const page = query.page as number;
    const limit = Math.min(query.limit as number, 100);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Funding.find(filter)
        .select("userName amount paidAt createdAt")
        .sort({ paidAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Funding.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  const items = await Funding.find(filter)
    .select("userName amount paidAt createdAt")
    .sort({ paidAt: -1, createdAt: -1 })
    .lean();

  return { items };
}
