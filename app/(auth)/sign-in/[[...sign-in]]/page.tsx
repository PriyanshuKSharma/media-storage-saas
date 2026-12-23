"use client";

import { SignIn } from "@clerk/nextjs";
import AuthShell from "@/components/AuthShell";
import { useTheme } from "@/components/ThemeProvider";
import { getClerkAppearance } from "@/lib/clerkAppearance";

export default function SignInPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <AuthShell mode="sign-in">
      <SignIn appearance={getClerkAppearance(isDark)} />
    </AuthShell>
  );
}
