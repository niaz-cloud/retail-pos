import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import { getDashboardSnapshot } from "../services/dashboardService.js";

export const getDashboard = asyncHandler(async (req, res) => {
  const snapshot = await getDashboardSnapshot(req.user);

  res.json(
    apiResponse({
      data: snapshot,
    }),
  );
});
