import { useAuth } from "@/hooks/useAuth";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import garageLogo from "@/assets/garage-logo.svg";
import { APP_VERSION } from "@/lib/consts";

const AuthLayout = () => {
  const auth = useAuth();
  const { pathname } = useLocation();

  if (auth.isLoading) {
    return null;
  }

  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const isRegister = pathname.endsWith("/register");

  // Force the registration screen during initial setup, and keep users off it
  // once at least one account exists.
  if (auth.needsSetup && !isRegister) {
    return <Navigate to="/auth/register" replace />;
  }
  if (!auth.needsSetup && isRegister) {
    return <Navigate to="/auth/login" replace />;
  }

  return (
    <div className="dot-canvas fixed inset-0 overflow-y-auto text-fg">
      <div className="flex min-h-full flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-6 flex items-center justify-center gap-2.5">
            <img src={garageLogo} alt="" className="h-8 w-8" />
            <span className="flex items-baseline gap-1.5">
              <span className="text-lg font-semibold tracking-tight">Garage</span>
              <span className="text-xs font-medium text-fg-faint">Web UI v{APP_VERSION}</span>
            </span>
          </div>
          <Outlet />
          <p className="mt-6 text-center text-2xs text-fg-faint">
            Self-hosted object storage, managed in one place.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
