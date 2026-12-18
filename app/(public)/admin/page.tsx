import { P1Placeholder } from "../../../components/P1Placeholder";

export default function AdminPage() {
  return (
    <P1Placeholder
      title="Admin"
      intro="Review cases and manage reviewed reference entries (moderator, P1)."
      items={[
        "Moderators will see submitted case evidence only; only an administrator can grant moderator access.",
        "Confirming a case requires a reason, a source and a review expiry date.",
        "Every publication and reversal is written to the audit log.",
      ]}
    />
  );
}
