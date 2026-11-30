import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { loginSchema } from "./schema";
import { useLogin } from "./hooks";
import { useAuth } from "@/hooks/useAuth";
import { API_URL } from "@/lib/api";
import { forwardRef, InputHTMLAttributes, useEffect, useId, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { AuthOutletContext } from "@/components/layouts/auth-layout";
import AuthFrame from "./auth-frame";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });
  const login = useLogin();
  const auth = useAuth();
  const { branding, branded } = useOutletContext<AuthOutletContext>();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const error = searchParams.get("error");
    if (error) {
      toast.error(error);
    }
  }, [searchParams]);

  const google = auth.googleEnabled ? (
    <Button
      type="button"
      variant="secondary"
      className="w-full"
      onClick={() => {
        window.location.href = `${API_URL}/v1/auth/google/login`;
      }}
    >
      <GoogleIcon />
      Sign in with Google
    </Button>
  ) : null;

  const divider = (label: string) => (
    <div className="flex items-center gap-3 text-2xs font-medium uppercase tracking-wider text-fg-faint">
      <div className="h-px flex-1 bg-divider" />
      {label}
      <div className="h-px flex-1 bg-divider" />
    </div>
  );

  return (
    <form onSubmit={handleSubmit((v) => login.mutate(v))}>
      <AuthFrame
        title={branding?.signInTitle || "Sign in"}
        subtitle={branding?.signInSubtitle || "Manage buckets, keys, and cluster health."}
        notice={branding?.notice}
      >
        {/* Next to a brand panel, the password form leads and Google follows. */}
        {google && !branded ? (
          <>
            {google}
            {divider("or")}
          </>
        ) : null}

        <Field
          label="Username"
          error={errors.username?.message}
          type="text"
          placeholder="Enter your username"
          autoComplete="username"
          {...register("username")}
        />

        <Field
          label="Password"
          error={errors.password?.message}
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          {...register("password")}
        />

        <Button type="submit" variant="default" className="mt-1 w-full" loading={login.isPending}>
          {login.isPending ? "Signing in..." : "Sign In"}
        </Button>

        {google && branded ? (
          <>
            {divider("or continue with")}
            {google}
          </>
        ) : null}
      </AuthFrame>
    </form>
  );
}

type FieldProps = {
  label: string;
  error?: string;
} & InputHTMLAttributes<HTMLInputElement>;

const Field = forwardRef<HTMLInputElement, FieldProps>(
  ({ label, error, type, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const id = useId();
    const isPassword = type === "password";
    const inputType = isPassword && showPassword ? "text" : type;

    return (
      <div>
        <label htmlFor={id} className="mb-1.5 flex items-center gap-1 text-13 font-medium text-fg-dim">
          {label}
          <span className="text-error">*</span>
        </label>
        <div className="relative">
          <Input ref={ref} id={id} {...props} type={inputType} className={cn(isPassword && "pr-10")} />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-fg-faint transition-colors hover:text-fg"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          ) : null}
        </div>
        {error ? <p className="mt-1 text-xs text-error">{error}</p> : null}
      </div>
    );
  }
);

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#FFC107"
      d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
    />
    <path
      fill="#FF3D00"
      d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
    />
  </svg>
);
