import { CopyButton } from "@/components/ui/CopyButton";
import { FormField } from "@/components/ui/FormField";
import type { Invitation } from "@/lib/api";

/** The link is shown once: only its hash is stored (SEC-030). */
export function InvitationLink({
  invitation,
  reset,
}: {
  invitation: Invitation;
  /** A password reset link rather than an invitation. */
  reset?: boolean;
}) {
  return (
    <div className="grid gap-3">
      <p className="text-sm break-words text-body">
        Send this link to {invitation.user.name} yourself; no email is sent. It will not be shown
        again.{reset && " It works once, for 24 hours."}
      </p>
      <FormField
        label={reset ? "Reset link" : "Invitation link"}
        readOnly
        value={invitation.invitation_link}
        onFocus={(event) => event.target.select()}
      />
      <CopyButton key={invitation.invitation_link} text={invitation.invitation_link} />
    </div>
  );
}
