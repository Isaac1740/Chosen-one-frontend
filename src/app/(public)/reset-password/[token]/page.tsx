import type { Metadata } from "next";
import { AcceptInvitationForm } from "../../accept-invitation/[token]/AcceptInvitationForm";

export const metadata: Metadata = {
  title: "Choose a new password",
  // SEC-033: the token is in the URL, so never send it on as a referrer.
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({ params }: PageProps<"/reset-password/[token]">) {
  const { token } = await params;
  return <AcceptInvitationForm token={token} reset />;
}
