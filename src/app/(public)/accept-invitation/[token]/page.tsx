import type { Metadata } from "next";
import { AcceptInvitationForm } from "./AcceptInvitationForm";

export const metadata: Metadata = {
  title: "Set your password",
  // SEC-033: the token is in the URL, so never send it on as a referrer.
  referrer: "no-referrer",
};

export default async function AcceptInvitationPage({
  params,
}: PageProps<"/accept-invitation/[token]">) {
  const { token } = await params;
  return <AcceptInvitationForm token={token} />;
}
