export function getClerkAppearance(isDark: boolean) {
  return {
    variables: {
      colorPrimary: "#6366F1",
      colorBackground: isDark ? "#13131A" : "#FFFFFF",
      colorText: isDark ? "#F4F4F5" : "#09090B",
      colorTextSecondary: isDark ? "#A1A1AA" : "#52525B",
      colorTextOnPrimaryBackground: "#FFFFFF",
      colorInputBackground: isDark ? "#1B1B24" : "#FAFAFA",
      colorInputText: isDark ? "#F4F4F5" : "#09090B",
      colorNeutral: isDark ? "#E4E4E7" : "#18181B",
      borderRadius: "0.75rem",
      fontSize: "0.875rem",
    },
    elements: {
      rootBox: "w-full max-w-full",
      cardBox:
        "w-full max-w-full shadow-xl shadow-black/20 dark:shadow-black/50 rounded-2xl overflow-hidden",
      card: isDark
        ? "w-full max-w-full bg-[#13131A] border border-zinc-800/90 rounded-2xl p-5 sm:p-7 shadow-none"
        : "w-full max-w-full bg-white border border-zinc-200 rounded-2xl p-5 sm:p-7 shadow-none",
      headerTitle: isDark
        ? "text-lg sm:text-xl font-semibold tracking-tight !text-zinc-50"
        : "text-lg sm:text-xl font-semibold tracking-tight !text-zinc-950",
      headerSubtitle: isDark
        ? "text-xs sm:text-sm !text-zinc-400"
        : "text-xs sm:text-sm !text-zinc-600",
      socialButtonsBlockButton: isDark
        ? "!bg-[#1D1D26] hover:!bg-[#272733] !border !border-zinc-700/90 !text-zinc-100 h-11 rounded-xl shadow-none transition-colors"
        : "!bg-white hover:!bg-zinc-50 !border !border-zinc-300 !text-zinc-900 h-11 rounded-xl shadow-none transition-colors",
      socialButtonsBlockButtonText: isDark
        ? "!text-zinc-100 font-medium text-sm"
        : "!text-zinc-900 font-medium text-sm",
      dividerLine: isDark ? "!bg-zinc-800" : "!bg-zinc-200",
      dividerText: isDark ? "!text-zinc-400 text-xs" : "!text-zinc-500 text-xs",
      formFieldLabel: isDark
        ? "!text-zinc-200 text-xs font-medium mb-1"
        : "!text-zinc-800 text-xs font-medium mb-1",
      formFieldInput: isDark
        ? "!bg-[#1B1B24] !border !border-zinc-700/90 !text-zinc-100 placeholder:!text-zinc-500 h-10 rounded-xl text-sm focus:!border-indigo-500 focus:!ring-2 focus:!ring-indigo-500/30"
        : "!bg-zinc-50 !border !border-zinc-300 !text-zinc-950 placeholder:!text-zinc-400 h-10 rounded-xl text-sm focus:!border-indigo-500 focus:!ring-2 focus:!ring-indigo-500/25",
      formFieldInputShowPasswordButton: isDark
        ? "!text-zinc-400 hover:!text-zinc-100"
        : "!text-zinc-500 hover:!text-zinc-900",
      formButtonPrimary:
        "!bg-indigo-600 hover:!bg-indigo-500 !text-white h-10 rounded-xl text-sm font-medium shadow-none normal-case transition-colors",
      footer: isDark
        ? "!bg-[#0F0F15] border-t border-zinc-800/80"
        : "!bg-zinc-50/80 border-t border-zinc-200/80",
      footerActionText: isDark
        ? "!text-zinc-400 text-xs"
        : "!text-zinc-600 text-xs",
      footerActionLink: isDark
        ? "!text-indigo-400 hover:!text-indigo-300 font-semibold text-xs"
        : "!text-indigo-600 hover:!text-indigo-500 font-semibold text-xs",
      identityPreviewText: isDark ? "!text-zinc-100" : "!text-zinc-900",
      identityPreviewEditButton: isDark
        ? "!text-indigo-400 hover:!text-indigo-300"
        : "!text-indigo-600 hover:!text-indigo-500",
      formResendCodeLink: isDark
        ? "!text-indigo-400 hover:!text-indigo-300"
        : "!text-indigo-600 hover:!text-indigo-500",
      alertText: isDark ? "!text-red-300 text-xs" : "!text-red-700 text-xs",
    },
  };
}
