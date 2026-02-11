import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface PublicOnlyRouteProps {
  children: ReactNode;
}

const PublicOnlyRoute = ({ children }: PublicOnlyRouteProps) => {
  const { user, loading, roles } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If already logged in, redirect to appropriate dashboard
  if (user) {
    if (roles.includes("admin")) {
      return <Navigate to="/admin" replace />;
    } else if (roles.includes("account_manager")) {
      return <Navigate to="/account-manager" replace />;
    } else if (roles.includes("repair_shop")) {
      return <Navigate to="/dashboard" replace />;
    } else {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children}</>;
};

export default PublicOnlyRoute;
