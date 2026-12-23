"use client";

import { SignUp } from "@clerk/nextjs";
import AuthShell from "@/components/AuthShell";
import { useTheme } from "@/components/ThemeProvider";

export default function SignUpPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <AuthShell mode="sign-up">
      <SignUp
        appearance={{
          variables: {
            colorPrimary: "#4F46E5",
            colorBackground: isDark ? "#111114" : "#FFFFFF",
            colorText: isDark ? "#FAFAFA" : "#09090B",
            colorTextSecondary: isDark ? "#A1A1AA" : "#52525B",
            colorInputBackground: isDark ? "#18181B" : "#FAFAFA",
            colorInputText: isDark ? "#FAFAFA" : "#09090B",
            borderRadius: "0.75rem",
          },
          elements: {
            rootBox: "w-full",
            card: "w-full shadow-sm border border-zinc-200 dark:border-zinc-800 rounded-2xl",
            headerTitle: "text-lg font-semibold tracking-tight",
            headerSubtitle: "text-xs",
            formButtonPrimary:
              "bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-none normal-case",
            socialButtonsBlockButton:
              "border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 text-xs font-medium shadow-none",
            formFieldInput:
              "border border-zinc-200 dark:border-zinc-800 text-sm focus:ring-2 focus:ring-indigo-500/30",
            footerActionLink: "text-indigo-600 dark:text-indigo-400 font-medium",
          },
        }}
      />
    </AuthShell>
  );
}
