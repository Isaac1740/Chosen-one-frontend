import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { AuthProvider } from "@/lib/auth";
import { THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TheChosenOne", template: "%s · TheChosenOne" },
  description: "Production task workspace",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The CSP nonce (src/proxy.ts) can only be applied to pages rendered per request.
  await connection();
  const chosen = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = chosen === "light" || chosen === "dark" ? chosen : undefined;
  return (
    <html lang="en" data-theme={theme}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
