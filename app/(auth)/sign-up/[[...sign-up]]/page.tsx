"use client";

import { SignUp } from "@clerk/nextjs";
import AuthShell from "@/components/AuthShell";
import { useTheme } from "@/components/ThemeProvider";
import { getClerkAppearance } from "@/lib/clerkAppearance";

export default function SignUpPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <AuthShell mode="sign-up">
      <SignUp appearance={getClerkAppearance(isDark)} />
    </AuthShell>
  );
}
