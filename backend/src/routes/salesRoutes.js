import { Router } from "express";
import {
  createSale,
  getSale,
  getSaleReceipt,
  getSales,
  postSalePayment,
} from "../controllers/salesController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("sales.view"), getSales);
router.post("/", authenticate, authorize("sales.manage"), createSale);
router.get("/:id", authenticate, authorize("sales.view"), getSale);
router.post("/:id/payments", authenticate, authorize("sales.manage"), postSalePayment);
router.get("/:id/receipt", authenticate, authorize("sales.view"), getSaleReceipt);

export default router;
