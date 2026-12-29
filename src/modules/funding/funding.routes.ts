import { Router } from "express";
import { verifyJWT } from "../../middlewares/verifyJWT.js";
import {
  confirmFundingController,
  createCheckoutSessionController,
  getPaidFundingsController,
} from "./funding.controller.js";

const router = Router();

router.post("/create-checkout-session", verifyJWT, createCheckoutSessionController);
router.post("/confirm", verifyJWT, confirmFundingController);
router.get("/", verifyJWT, getPaidFundingsController);

export default router;
