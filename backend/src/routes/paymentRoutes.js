import { Router } from "express";
import { getPayments } from "../controllers/paymentController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("payments.view"), getPayments);

export default router;
