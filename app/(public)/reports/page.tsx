import { P1Placeholder } from "../../../components/P1Placeholder";

export default function ReportsPage() {
  return (
    <P1Placeholder
      title="Reports"
      intro="Submit a concern, follow a private case, or request a correction (member, P1)."
      items={[
        "Report volume contributes zero points — a single complaint can never change a score.",
        "Duplicate open cases for the same target are suppressed, and each case gets a private ID.",
        "Corrections are reviewed by a different reviewer, with an audit record kept.",
      ]}
    />
  );
}
