import type { Metadata } from "next";
import { Manrope, IBM_Plex_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/ThemeProvider";
import SessionActivityGuard from "@/components/SessionActivityGuard";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Nebula Vault — Global Cloud Drive by Nebula",
    template: "%s | Nebula Vault",
  },
  description:
    "Global personal and team cloud drive by Nebula. Direct 100 MB edge uploads, nested folders, FinOps storage costing, and AI-cropped social media studio.",
  icons: {
    icon: "/nebula-logo.svg",
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('nv-theme');
    if (t !== 'light') document.documentElement.classList.add('dark');
    if (t === 'christmas') document.documentElement.classList.add('theme-christmas');
    if (t === 'interactive') document.documentElement.classList.add('theme-interactive');
    if (t) document.documentElement.dataset.theme = t;
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        suppressHydrationWarning
        className={`${manrope.variable} ${ibmPlexMono.variable} dark`}
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        </head>
        <body className="font-sans antialiased min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA]">
          <ThemeProvider>
            <SessionActivityGuard />
            {children}
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
