import { ReactNode } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AuthOutletContext } from "@/components/layouts/auth-layout";
import { accentVars } from "@/lib/branding";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Below the form, e.g. branding.json's notice. */
  notice?: string;
};

/** Frames a sign-in or registration form: a layer card by default, a plain
 * heading next to the brand panel. branding.json's accent recolors the
 * primary button. */
const AuthFrame = ({ title, subtitle, children, notice }: Props) => {
  const { branded, branding } = useOutletContext<AuthOutletContext>();
  const style = branding?.accent ? accentVars(branding.accent) : undefined;

  const noticeEl = notice ? (
    <p data-login-notice className="text-13 leading-relaxed text-fg-faint">
      {notice}
    </p>
  ) : null;

  if (branded) {
    return (
      <div data-login-form style={style as React.CSSProperties}>
        <h2 data-login-heading className="text-2xl font-semibold tracking-tight text-fg">
          {title}
        </h2>
        <p data-login-subtitle className="mt-1 text-13 text-fg-faint">
          {subtitle}
        </p>
        <div className="mt-6 flex flex-col gap-4">{children}</div>
        {noticeEl ? <div className="mt-6 border-t border-divider pt-5">{noticeEl}</div> : null}
      </div>
    );
  }

  return (
    <Card data-login-card style={style as React.CSSProperties}>
      <CardHeader className="block">
        <CardTitle data-login-heading className="text-sm text-fg">
          {title}
        </CardTitle>
        <CardDescription data-login-subtitle className="text-13">
          {subtitle}
        </CardDescription>
      </CardHeader>
      <CardContent data-login-form className="flex flex-col gap-4 p-5">
        {children}
        {noticeEl ? <div className="border-t border-divider pt-4">{noticeEl}</div> : null}
      </CardContent>
    </Card>
  );
};

export default AuthFrame;
