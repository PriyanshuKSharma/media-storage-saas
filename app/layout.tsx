import type { Metadata } from "next";
import { Manrope, IBM_Plex_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/ThemeProvider";
import SessionActivityGuard from "@/components/SessionActivityGuard";
import VisitTracker from "@/components/VisitTracker";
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
    var raw = localStorage.getItem('nv-theme') || 'dark';
    var fest = localStorage.getItem('nv-festival') || 'none';
    if (raw === 'christmas') { raw = 'dark'; fest = 'christmas'; }
    var parts = raw.split('+');
    var t = parts[0] || 'dark';
    if (parts[1]) fest = parts[1];
    var isLight = t === 'light' || t === 'paper' || t === 'glacier' || t === 'mint';
    var root = document.documentElement;
    root.classList.toggle('dark', !isLight);
    if (t === 'paper') root.classList.add('theme-paper');
    if (t === 'glacier') root.classList.add('theme-glacier');
    if (t === 'mint') root.classList.add('theme-mint');
    if (t === 'interactive') root.classList.add('theme-interactive');
    if (fest === 'christmas') root.classList.add('festival-christmas');
    root.dataset.theme = t;
    root.dataset.festival = fest;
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
            <VisitTracker />
            {children}
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
