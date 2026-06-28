import { Router } from "express";
import {
  getCustomer,
  getCustomerLedgerEntries,
  getCustomers,
  getCustomerStatement,
  patchCustomer,
  postCustomer,
  postCustomerPayment,
} from "../controllers/partyController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("customers.view"), getCustomers);
router.post("/", authenticate, authorize("customers.manage"), postCustomer);
router.get("/:id", authenticate, authorize("customers.view"), getCustomer);
router.patch("/:id", authenticate, authorize("customers.manage"), patchCustomer);
router.get("/:id/ledger", authenticate, authorize("customers.view"), getCustomerLedgerEntries);
router.get("/:id/statement", authenticate, authorize("customers.view"), getCustomerStatement);
router.post("/:id/payments", authenticate, authorize("customers.manage"), postCustomerPayment);

export default router;
