import { Router } from "express";
import {
  createSale,
  getPosContext,
  getSale,
  getSaleInvoicePdf,
  getSaleReceipt,
  getSales,
  postSalePayment,
} from "../controllers/salesController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("sales.view"), getSales);
router.get("/context", authenticate, authorize("sales.manage"), getPosContext);
router.post("/", authenticate, authorize("sales.manage"), createSale);
router.get("/:id", authenticate, authorize("sales.view"), getSale);
router.post("/:id/payments", authenticate, authorize("sales.manage"), postSalePayment);
router.get("/:id/receipt", authenticate, authorize("sales.view"), getSaleReceipt);
router.get("/:id/invoice.pdf", authenticate, authorize("sales.view"), getSaleInvoicePdf);

export default router;
