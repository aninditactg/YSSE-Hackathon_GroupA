import { P1Placeholder } from "../../../components/P1Placeholder";

export default function HistoryPage() {
  return (
    <P1Placeholder
      title="History"
      intro="Open, rerun or delete your own saved results (owner only, P1)."
      items={[
        "Signed-in members will see only their own saved checks, by category and date.",
        "Saved snapshots store redacted results only — never raw inputs — and expire after 30 days.",
        "Rerunning a result opens a fresh form so you re-enter the evidence yourself.",
      ]}
    />
  );
}
