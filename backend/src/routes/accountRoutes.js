import { Router } from "express";
import {
  getAccounts,
  getExpenses,
  getIncomes,
  getLedger,
  postAccount,
  postExpense,
  postIncome,
  postTransfer,
} from "../controllers/accountingController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("accounts.view"), getAccounts);
router.post("/", authenticate, authorize("accounts.manage"), postAccount);
router.get("/ledger", authenticate, authorize("accounts.view"), getLedger);
router.get("/journals", authenticate, authorize("accounts.view"), getLedger);
router.post("/transfers", authenticate, authorize("accounts.manage"), postTransfer);
router.get("/expenses", authenticate, authorize("expenses.view"), getExpenses);
router.post("/expenses", authenticate, authorize("expenses.manage"), postExpense);
router.get("/incomes", authenticate, authorize("accounts.view"), getIncomes);
router.post("/incomes", authenticate, authorize("accounts.manage"), postIncome);

export default router;
