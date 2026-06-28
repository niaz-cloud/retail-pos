import { Router } from "express";
import {
  getSupplier,
  getSupplierLedgerEntries,
  getSuppliers,
  getSupplierStatement,
  patchSupplier,
  postSupplier,
  postSupplierPayment,
} from "../controllers/partyController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("suppliers.view"), getSuppliers);
router.post("/", authenticate, authorize("suppliers.manage"), postSupplier);
router.get("/:id", authenticate, authorize("suppliers.view"), getSupplier);
router.patch("/:id", authenticate, authorize("suppliers.manage"), patchSupplier);
router.get("/:id/ledger", authenticate, authorize("suppliers.view"), getSupplierLedgerEntries);
router.get("/:id/statement", authenticate, authorize("suppliers.view"), getSupplierStatement);
router.post("/:id/payments", authenticate, authorize("suppliers.manage"), postSupplierPayment);

export default router;
