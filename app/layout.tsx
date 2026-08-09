import type { Metadata, Viewport } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { AuthProvider } from "@/providers/auth-provider";
import { Toaster } from "@/components/ui/toast";
import { isClerkMode } from "@/lib/adapters";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  axes: ["opsz", "SOFT"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const CLERK_ENABLED = isClerkMode();

export const metadata: Metadata = {
  title: "MELA — One identity, every community",
  description:
    "MELA is the ecosystem that holds all your communities. Trade, connect, and grow. A single sovereign handle that travels with you across markets, creators, traders and builders.",
  authors: [{ name: "MELA" }],
};

export const viewport: Viewport = {
  themeColor: "#020203",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-[#020203] text-[var(--color-ink)] antialiased">
        {CLERK_ENABLED ? (
          <ClerkProvider
            appearance={{
              baseTheme: dark,
              variables: {
                colorPrimary: "#c9a86a",
                colorText: "#f4f1ea",
                colorBackground: "#0a090b",
                colorInputBackground: "#16120d",
                colorInputText: "#f4f1ea",
                colorNeutral: "#d9d4c7",
                borderRadius: "12px",
              },
            }}
          >
            <AuthProvider>
              {children}
              <Toaster />
            </AuthProvider>
          </ClerkProvider>
        ) : (
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        )}
      </body>
    </html>
  );
}
