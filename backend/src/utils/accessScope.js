import { ApiError } from "./ApiError.js";

export const isSuperAdmin = (user) => user?.role === "Super Admin";

export const ensureUserHasOutlet = (user) => {
  if (!user?.outletId) {
    throw new ApiError(403, "Your account is not assigned to an outlet");
  }

  return user.outletId;
};

export const resolveScopedOutletId = (user, requestedOutletId) => {
  if (isSuperAdmin(user)) {
    return requestedOutletId ?? null;
  }

  const userOutletId = ensureUserHasOutlet(user);

  if (requestedOutletId && requestedOutletId !== userOutletId) {
    throw new ApiError(403, "You do not have access to the selected outlet");
  }

  return userOutletId;
};

export const scopeQueryToOutlet = (query, user) => {
  const outletId = resolveScopedOutletId(user, query?.outletId);

  return {
    ...query,
    ...(outletId ? { outletId } : {}),
  };
};

export const enforceOutletAccess = (
  user,
  outletId,
  { allowGlobal = false, message = "You do not have access to this resource" } = {},
) => {
  if (isSuperAdmin(user)) {
    return;
  }

  const userOutletId = ensureUserHasOutlet(user);

  if (allowGlobal && !outletId) {
    return;
  }

  if (outletId !== userOutletId) {
    throw new ApiError(403, message);
  }
};
