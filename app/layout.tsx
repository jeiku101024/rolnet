import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/navigation/app-shell";
import { getSessionProfile } from "@/lib/auth/guards";
import { isSuperAdminSession } from "@/lib/superadmin/session";
import { ToastProvider } from "@/components/ui/toast";
import { themeScript } from "@/lib/theme/theme-script";
import { SaveFeedbackProvider } from "@/components/ui/save-feedback";
import "./globals.css";

export const metadata: Metadata = {
  title: "ROLNET Fleet Ledger",
  description: "Operations ledger for tricycle fleet records.",
  icons: {
    icon: "/brand/rolnet-icon.svg",
    apple: "/brand/apple-touch-icon.png",
  },
};

// Feature 027: draw under notches (content is padded by the safe-area insets) and let the on-screen
// keyboard shrink the layout so dialogs and forms can keep the focused field in view.
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

// The session is read from cookies, which is runtime data under Cache Components. Reading it inside
// a Suspense boundary keeps the html/body shell prerenderable and makes every page render at
// request time, so pages may read the clock (fleet date, report month) after their session check.
async function SessionShell({ children }: { children: ReactNode }) {
  const profile = await getSessionProfile();
  // Feature 035: the super admin has no profile; its shell shows only Sign out, no fleet navigation.
  const superAdmin = !profile && (await isSuperAdminSession());
  return <AppShell profile={profile} superAdmin={superAdmin}>{children}</AppShell>;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          <SaveFeedbackProvider>
            <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
              <SessionShell>{children}</SessionShell>
            </Suspense>
          </SaveFeedbackProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
