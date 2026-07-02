import { z } from "zod";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import {
  createOutlet,
  createRole,
  createUser,
  getOutletById,
  getUserById,
  listOutlets,
  listPermissions,
  listRoles,
  listUsers,
  updateOutlet,
  updateRole,
  updateUser,
  updateUserStatus,
} from "../services/organizationService.js";
import { sanitizeUser, sanitizeUsers } from "../utils/serializers.js";

const outletSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  address: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  logoUrl: z.string().url().optional().nullable(),
  managerName: z.string().optional().nullable(),
});

const roleSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  permissionCodes: z.array(z.string()).default([]),
});

const userSchema = z.object({
  roleId: z.string().min(1),
  outletId: z.string().optional().nullable(),
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  avatarUrl: z.string().url().optional().nullable(),
  password: z.string().min(6).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
});

const statusSchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]),
});

export const getOutlets = asyncHandler(async (req, res) => {
  const result = await listOutlets(req.query, req.user);
  res.json(apiResponse({ data: result.rows, meta: result.pagination }));
});

export const postOutlet = asyncHandler(async (req, res) => {
  const outlet = await createOutlet(outletSchema.parse(req.body));
  res.status(201).json(apiResponse({ message: "Outlet created successfully", data: outlet }));
});

export const getOutlet = asyncHandler(async (req, res) => {
  const outlet = await getOutletById(req.params.id, req.user);
  res.json(apiResponse({ data: outlet }));
});

export const patchOutlet = asyncHandler(async (req, res) => {
  const outlet = await updateOutlet(req.params.id, outletSchema.partial().parse(req.body), req.user);
  res.json(apiResponse({ message: "Outlet updated successfully", data: outlet }));
});

export const getRoles = asyncHandler(async (req, res) => {
  const rows = await listRoles();
  res.json(apiResponse({ data: rows }));
});

export const postRole = asyncHandler(async (req, res) => {
  const row = await createRole(roleSchema.parse(req.body));
  res.status(201).json(apiResponse({ message: "Role created successfully", data: row }));
});

export const patchRole = asyncHandler(async (req, res) => {
  const row = await updateRole(req.params.id, roleSchema.partial().parse(req.body));
  res.json(apiResponse({ message: "Role updated successfully", data: row }));
});

export const getPermissions = asyncHandler(async (req, res) => {
  const rows = await listPermissions();
  res.json(apiResponse({ data: rows }));
});

export const getUsers = asyncHandler(async (req, res) => {
  const result = await listUsers(req.query);
  res.json(apiResponse({ data: sanitizeUsers(result.rows), meta: result.pagination }));
});

export const postUser = asyncHandler(async (req, res) => {
  const payload = userSchema.extend({ password: z.string().min(6) }).parse(req.body);
  const row = await createUser(payload);
  res.status(201).json(apiResponse({ message: "User created successfully", data: sanitizeUser(row) }));
});

export const getUser = asyncHandler(async (req, res) => {
  const row = await getUserById(req.params.id);
  res.json(apiResponse({ data: sanitizeUser(row) }));
});

export const patchUser = asyncHandler(async (req, res) => {
  const row = await updateUser(req.params.id, userSchema.partial().parse(req.body));
  res.json(apiResponse({ message: "User updated successfully", data: sanitizeUser(row) }));
});

export const patchUserStatus = asyncHandler(async (req, res) => {
  const payload = statusSchema.parse(req.body);
  const row = await updateUserStatus(req.params.id, payload.status);
  res.json(apiResponse({ message: "User status updated successfully", data: sanitizeUser(row) }));
});
