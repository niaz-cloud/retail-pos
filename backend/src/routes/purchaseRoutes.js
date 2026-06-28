import { Router } from "express";
import {
  getPurchase,
  getPurchases,
  postPurchase,
  postPurchaseGrn,
  postPurchaseReturn,
} from "../controllers/purchaseController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("purchases.view"), getPurchases);
router.post("/", authenticate, authorize("purchases.manage"), postPurchase);
router.get("/:id", authenticate, authorize("purchases.view"), getPurchase);
router.post("/:id/grn", authenticate, authorize("purchases.manage"), postPurchaseGrn);
router.post("/:id/returns", authenticate, authorize("purchases.manage"), postPurchaseReturn);

export default router;
