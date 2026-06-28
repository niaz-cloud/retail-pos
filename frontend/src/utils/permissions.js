export const canAccess = (user, permission) => {
  if (!user) return false;
  if (user.role === "Super Admin") return true;
  return user.permissions?.includes(permission) ?? false;
};

export const canAccessAny = (user, permissions = []) =>
  permissions.some((permission) => canAccess(user, permission));

export const getDefaultRoute = (user) => {
  if (!user) return "/login";

  if (user.role === "Cashier") return "/pos";
  if (user.role === "Manager") return "/reports";
  return "/";
};

export const getRoleWorkspace = (user) => {
  switch (user?.role) {
    case "Super Admin":
      return {
        label: "Network-wide control",
        description: "Manage staff, outlets, catalog, purchasing, inventory, accounts, and reporting.",
      };
    case "Admin":
      return {
        label: "Store administration",
        description: "Run sales, purchasing, customers, suppliers, inventory operations, and daily reporting.",
      };
    case "Manager":
      return {
        label: "Operational oversight",
        description: "Review inventory health, purchasing progress, supplier and customer records, and management reports.",
      };
    case "Cashier":
      return {
        label: "Checkout workspace",
        description: "Move quickly through billing, cart handling, pricing checks, and customer lookup.",
      };
    default:
      return {
        label: "Workspace",
        description: "Access the modules available to your assigned role.",
      };
  }
};
