"use client";

import { SignIn } from "@clerk/nextjs";
import AuthShell from "@/components/AuthShell";
import { useTheme } from "@/components/ThemeProvider";
import { getClerkAppearance } from "@/lib/clerkAppearance";

export default function SignInPage() {
  const { isDark } = useTheme();

  return (
    <AuthShell mode="sign-in">
      <SignIn appearance={getClerkAppearance(isDark)} />
    </AuthShell>
  );
}
