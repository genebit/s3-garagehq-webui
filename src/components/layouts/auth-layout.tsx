import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useBranding } from "@/hooks/useBranding";
import { assetUrl, Branding, hasBrandPanel, readableOn } from "@/lib/branding";
import { APP_VERSION } from "@/lib/consts";
import garageLogo from "@/assets/garage-logo.svg";

export type AuthOutletContext = {
  branding: Branding | null;
  /** The brand panel is shown, so forms render without a card. */
  branded: boolean;
};

/**
 * The sign-in and registration pages. By default a centered card on the
 * dotted canvas; with a brand panel configured in branding.json (UI override
 * folder), a split layout with the organization's panel on the left.
 * `data-login-*` attributes are stable hooks for custom.css.
 */
const AuthLayout = () => {
  const auth = useAuth();
  const branding = useBranding();
  const { pathname } = useLocation();
  const branded = hasBrandPanel(branding);

  // branding.json can force the sign-in page's theme.
  useEffect(() => {
    const theme = branding?.theme;
    if (!theme) return;
    const html = document.documentElement;
    const wasDark = html.classList.contains("dark");
    html.classList.toggle("dark", theme === "dark");
    return () => {
      html.classList.toggle("dark", wasDark);
    };
  }, [branding?.theme]);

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

  const context: AuthOutletContext = { branding, branded };

  if (branded && branding) {
    return (
      <div
        data-login-page
        data-login-layout="split"
        className="fixed inset-0 grid overflow-y-auto bg-panel text-fg md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <BrandPanel branding={branding} />
        <div
          data-login-form-panel
          className="flex min-h-full flex-col items-center justify-center px-6 py-12"
        >
          <div className="w-full max-w-[340px]">
            <div className="mb-8 flex items-center gap-3 md:hidden">
              {branding.logo ? (
                <img src={assetUrl(branding.logo)} alt="" className="h-10 w-auto" />
              ) : null}
              <div className="min-w-0">
                {branding.organization ? (
                  <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.18em] text-fg-faint">
                    {branding.organization}
                  </p>
                ) : null}
                <p className="truncate text-lg font-semibold tracking-tight">
                  {branding.title || "Garage"}
                </p>
              </div>
            </div>
            <Outlet context={context} />
            {branding.footer ? (
              <p data-login-footer className="mt-8 text-center text-2xs text-fg-faint">
                {branding.footer}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-login-page data-login-layout="card" className="dot-canvas fixed inset-0 overflow-y-auto text-fg">
      <div className="flex min-h-full flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-[400px]">
          <div data-login-brand className="mb-6 flex items-center justify-center gap-2.5">
            <img src={assetUrl(branding?.logo) || garageLogo} alt="" className="h-8 w-auto" />
            <span className="flex items-baseline gap-1.5">
              <span className="text-lg font-semibold tracking-tight">Garage</span>
              <span className="text-xs font-medium text-fg-faint">Web UI v{APP_VERSION}</span>
            </span>
          </div>
          <Outlet context={context} />
          <p data-login-footer className="mt-6 text-center text-2xs text-fg-faint">
            {branding?.footer || "Self-hosted object storage, managed in one place."}
          </p>
        </div>
      </div>
    </div>
  );
};

/** The organization's side of the split sign-in page. */
const BrandPanel = ({ branding }: { branding: Branding }) => {
  const bg = branding.panelColor || "#0a0a0a";
  const fg = readableOn(bg);
  const rule = `color-mix(in srgb, ${fg} 18%, transparent)`;

  return (
    <aside
      data-login-brand-panel
      className="relative hidden min-h-full flex-col overflow-hidden md:flex"
      style={{
        color: fg,
        background: `linear-gradient(160deg, color-mix(in srgb, ${bg} 86%, white) 0%, ${bg} 45%, color-mix(in srgb, ${bg} 78%, black) 100%)`,
      }}
    >
      {branding.panelImage ? (
        <img
          src={assetUrl(branding.panelImage)}
          alt=""
          aria-hidden
          data-login-panel-image
          className="pointer-events-none absolute -bottom-32 -right-32 w-[620px] max-w-none select-none opacity-[0.07]"
        />
      ) : null}

      <div className="relative flex flex-1 flex-col justify-center px-12 py-12 lg:px-16">
        {branding.logo ? (
          <img
            data-login-logo
            src={assetUrl(branding.logo)}
            alt=""
            className="mb-8 h-20 w-auto self-start drop-shadow-lg"
          />
        ) : null}
        {branding.organization ? (
          <p
            data-login-organization
            className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-85"
          >
            {branding.organization}
          </p>
        ) : null}
        {branding.title ? (
          <h1 data-login-title className="mt-3 text-4xl font-semibold tracking-tight">
            {branding.title}
          </h1>
        ) : null}
        {branding.description ? (
          <>
            <div className="mt-6 h-px w-12" style={{ background: rule }} />
            <p data-login-description className="mt-6 max-w-sm text-sm leading-relaxed opacity-75">
              {branding.description}
            </p>
          </>
        ) : null}
      </div>

      {branding.panelNote || branding.panelNoteLogo ? (
        <div
          data-login-panel-note
          className="relative mx-12 mb-10 flex items-center gap-3 border-t pt-6 text-xs opacity-75 lg:mx-16"
          style={{ borderColor: rule }}
        >
          {branding.panelNoteLogo ? (
            <img src={assetUrl(branding.panelNoteLogo)} alt="" className="h-8 w-auto" />
          ) : null}
          {branding.panelNote ? <span>{branding.panelNote}</span> : null}
        </div>
      ) : null}
    </aside>
  );
};

export default AuthLayout;
