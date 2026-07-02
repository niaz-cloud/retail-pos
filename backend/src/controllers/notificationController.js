import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService.js";

export const getNotifications = asyncHandler(async (req, res) => {
  const result = await listNotifications(req.user, req.query);
  res.json(apiResponse({ data: result.rows, meta: result.meta }));
});

export const readNotification = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead(req.params.id, req.user);
  res.json(apiResponse({ message: "Notification updated", data: notification }));
});

export const readAllNotifications = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsRead(req.user);
  res.json(apiResponse({ message: "Notifications marked as read", data: result }));
});

