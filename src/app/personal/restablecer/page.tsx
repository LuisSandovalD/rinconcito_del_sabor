import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { AuthFormSkeleton } from "@/components/loading/public-loading";

export default function StaffResetPasswordPage() {
  return <AuthShell><Suspense fallback={<AuthFormSkeleton fields={1} />}><ResetPasswordForm /></Suspense></AuthShell>;
}
