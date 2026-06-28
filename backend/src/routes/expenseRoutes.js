import { Router } from "express";
import { getExpenses, postExpense } from "../controllers/accountingController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("expenses.view"), getExpenses);
router.post("/", authenticate, authorize("expenses.manage"), postExpense);

export default router;
