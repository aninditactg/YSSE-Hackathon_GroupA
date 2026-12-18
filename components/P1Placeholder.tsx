import Link from "next/link";

/** Honest P1 placeholder (SRS §01.1): no fake functionality before the pilot gate. */
export function P1Placeholder({
  title,
  intro,
  items,
}: {
  title: string;
  intro: string;
  items: string[];
}) {
  return (
    <main className="container">
      <h1>{title}</h1>
      <p className="lede">{intro}</p>
      <div className="card">
        <p>
          <strong>Status: planned for the P1 pilot.</strong> The P0 demo does not
          collect accounts, reports or moderation data, and the matching API
          endpoints return <code>501 P1_NOT_IMPLEMENTED</code> until the pilot
          controls (sign-in, consent, retention, review) are ready.
        </p>
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          Meanwhile, guest checks work without signing in on the{" "}
          <Link href="/donation">donation</Link>, <Link href="/news">news</Link>,{" "}
          <Link href="/social">social</Link> and{" "}
          <Link href="/risk-zone">Risk Zone</Link> pages.
        </p>
      </div>
    </main>
  );
}
