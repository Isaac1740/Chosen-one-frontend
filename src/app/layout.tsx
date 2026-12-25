import type { Metadata } from "next";
import { connection } from "next/server";
import { AuthProvider } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TheChosenOne", template: "%s · TheChosenOne" },
  description: "Production task workspace",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The CSP nonce (src/proxy.ts) can only be applied to pages rendered per request.
  await connection();
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
