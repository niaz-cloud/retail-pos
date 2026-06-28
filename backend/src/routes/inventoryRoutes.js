import { Router } from "express";
import {
  getInventoryHistory,
  getInventoryStock,
  getLowStockAlerts,
  postInventoryAdjustment,
  postWastage,
} from "../controllers/inventoryController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/stock", authenticate, authorize("inventory.view"), getInventoryStock);
router.get("/history", authenticate, authorize("inventory.view"), getInventoryHistory);
router.post("/adjustments", authenticate, authorize("inventory.manage"), postInventoryAdjustment);
router.post("/wastage", authenticate, authorize("inventory.manage"), postWastage);
router.get("/alerts/low-stock", authenticate, authorize("inventory.view"), getLowStockAlerts);

export default router;
