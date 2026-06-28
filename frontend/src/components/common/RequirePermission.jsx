import { Navigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { canAccess } from "../../utils/permissions.js";

export function RequirePermission({ permission, children }) {
  const { user } = useAuth();

  if (!canAccess(user, permission)) {
    return <Navigate to="/forbidden" replace />;
  }

  return children;
}
