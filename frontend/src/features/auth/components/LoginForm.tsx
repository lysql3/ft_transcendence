import { useState } from "react";
import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoginSchema, type LoginFormData } from "@/features/auth/schemas/auth";
import { Link } from "react-router-dom";
import { useEmailAuthSubmit } from "../hooks/useEmailAuthSubmit";
import { GitHubSignInButton } from "./GitHubSignInButton";

const linkClass =
  "text-accent underline underline-offset-4 transition-colors duration-(--duration) hover:text-accent/80";

const serverErrorFields: Record<string, "email" | "password"> = {
  INVALID_EMAIL: "email",
  INVALID_PASSWORD: "password",
};

export function LoginForm({ className }: { className?: string }) {
  const [isGitHubSubmitting, setIsGitHubSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isValid },
  } = useForm<LoginFormData>({
    mode: "onTouched",
    resolver: zodResolver(LoginSchema),
  });


  const onSubmit = useEmailAuthSubmit<LoginFormData>({
    endpoint: "/api/auth/sign-in/email",
    failureMessage: "Unable to log in",
    getPayload: (data) => ({ email: data.email, password: data.password }),
    errorFields: serverErrorFields,
    clearErrors,
    setError,
  });

  return (
    <Card
      variant="solid"
      corners
      className={`flex flex-col ${className ?? ""}`}
    >
      <CardHeader className="flex items-center justify-center pb-2">
        <Logo />
      </CardHeader>
      <CardContent className="flex-1">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4"
        >
          <Input
            label="Email:"
            type="email"
            id="email"
            autoComplete="email"
            placeholder="Enter your email"
            {...register("email")}
            error={errors.email?.message}
          />

          <Input
            label="Password:"
            type="password"
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...register("password")}
            error={errors.password?.message}
          />

          <Button
            type="submit"
            variant="solid"
            size="lg"
            loading={isSubmitting}
            disabled={!isValid || isGitHubSubmitting}
            className="mt-2 w-full"
          >
            Log in
          </Button>
          <GitHubSignInButton
            label="Continue with GitHub"
            disabled={isSubmitting}
            onStart={() => clearErrors("root")}
            onError={(message) => setError("root", { type: "server", message })}
            onLoadingChange={setIsGitHubSubmitting}
          />
          {errors.root?.message && (
            <p role="alert" className="text-center text-xs text-destructive">
              {errors.root.message}
            </p>
          )}
        </form>
      </CardContent>
      <CardFooter className="flex flex-col justify-center">
        <p className="text-center text-xs text-muted-foreground">
          Forgot your password?{" "}
          <Link to="/forgot-password" className={linkClass}>
            Reset it
          </Link>
        </p>

        <p className="text-center text-xs text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/signup" className={linkClass}>
            Sign up
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
