/** Conscious Panel content (EDU-01–EDU-04). Client-safe shared data. */

export interface Lesson {
  slug: string;
  title: string;
  kind: string;
  example: string;
  warningSigns: string[];
  action: string;
  reviewedAt: string;
  tags: string[];
}

export const LESSONS: Lesson[] = [
  {
    slug: "check-donation-appeals",
    title: "Check a donation appeal before you pay",
    kind: "donation",
    example:
      "An appeal uses a story you have seen before under a different name, and the payment number is shared by unrelated appeals.",
    warningSigns: [
      "Same story text reused under a different beneficiary name.",
      "Pressure to pay immediately, before you can confirm details.",
    ],
    action:
      "Confirm the appeal with the named hospital or organisation using contact details you find separately — not from the appeal itself.",
    reviewedAt: "2026-12-18",
    tags: ["D1", "D2", "D3"],
  },
  {
    slug: "check-news-claims",
    title: "Check a news claim against reviewed sources",
    kind: "news",
    example:
      "A post says a university will close on 9 July, but the reviewed notice was about 8 July — a similar headline about a different date.",
    warningSigns: [
      "Dates, places or numbers differ from the original source.",
      "No publisher, date or original source is shown.",
    ],
    action:
      "Open the original source and compare the date, place and exact wording before sharing.",
    reviewedAt: "2026-12-18",
    tags: ["N1", "N2", "N3"],
  },
  {
    slug: "check-social-messages",
    title: "Check a social message that asks for a code",
    kind: "social",
    example:
      "@CampusAidHelp (not the listed @CampusAid) asks you to send a one-time code within ten minutes for a scholarship.",
    warningSigns: [
      "A handle that looks official but differs from the listed one.",
      "Any request to share an OTP / one-time code, especially with urgency.",
    ],
    action:
      "Never share the code. Contact the institution through a channel you already trust.",
    reviewedAt: "2026-12-18",
    tags: ["S1", "S2", "S3", "S4"],
  },
  {
    slug: "check-links",
    title: "Check a link before you open it",
    kind: "links",
    example:
      "A message links to a lookalike domain that differs by one letter from a payment brand you know.",
    warningSigns: [
      "The real hostname differs from the brand name shown in the message.",
      "A short link hides the final destination.",
    ],
    action:
      "Read the actual host name as plain text, then verify through the organisation's official site or app.",
    reviewedAt: "2026-12-18",
    tags: ["L1", "L2", "L3", "L4"],
  },
  {
    slug: "check-apps",
    title: "Check an app before you install it",
    kind: "apps",
    example:
      "An app uses a familiar name but lists a different publisher, and arrived through an unsolicited message.",
    warningSigns: [
      "Publisher or package ID does not match the official store listing.",
      "Someone urges you to install an external file or grant remote control.",
    ],
    action:
      "Find the app in the official store yourself and compare the publisher and package ID there.",
    reviewedAt: "2026-12-18",
    tags: ["A1", "A2", "A3", "A4"],
  },
  {
    slug: "verify-independent-source",
    title: "Verify through an independent source",
    kind: "general",
    example:
      "Any result can be inconclusive. That means Detectify could not check enough evidence — it is not a verdict of safe or fraud.",
    warningSigns: [
      "The only contact details come from the message you are checking.",
      "You are rushed to act before you can verify.",
    ],
    action:
      "Pause and confirm using contact details obtained separately from the sender.",
    reviewedAt: "2026-12-18",
    tags: [],
  },
];

export interface CyberTip {
  icon: "otp" | "link" | "channel" | "lock" | "pause" | "report";
  title: string;
  text: string;
}

/** Short cyber-security habits shown on the Conscious Panel. */
export const CYBER_TIPS: CyberTip[] = [
  {
    icon: "otp",
    title: "Never share a code",
    text: "OTP, PIN and password — no real bank, institution or support agent will ever ask for them. Anyone who does is attacking you.",
  },
  {
    icon: "link",
    title: "Read the real host name",
    text: "Look at the actual domain, not the logo or the text before it. A one-letter change (bkashh.com) is a different site.",
  },
  {
    icon: "channel",
    title: "Verify through a second channel",
    text: "If a message asks for money or data, confirm via a number or app you already trust — never the contact details inside the message.",
  },
  {
    icon: "lock",
    title: "A padlock is not a guarantee",
    text: "The lock only means the connection is encrypted. Scam sites use HTTPS too. Judge the domain and the claim, not the padlock.",
  },
  {
    icon: "pause",
    title: "Urgency means pause",
    text: "“Within 10 minutes”, “act now”, “account will close” are pressure tactics. Slow down and check independently.",
  },
  {
    icon: "report",
    title: "Report, then correct",
    text: "Report scam posts to the platform and warn the people who shared it. Forwarding an unchecked post spreads the harm.",
  },
];

export interface QuizQuestion {
  id: string;
  kind: string;
  scenario: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ: QuizQuestion[] = [
  {
    id: "q-social-otp",
    kind: "social",
    scenario:
      "A contact says your scholarship will expire in ten minutes. They ask for the code sent to your phone. What do you do?",
    choices: [
      "Send the code quickly so you do not lose the scholarship",
      "Ask the same account to confirm that it is really them",
      "Contact the institution independently through a known channel",
    ],
    correctIndex: 2,
    explanation:
      "The third choice provides a separate channel of verification. Anyone can copy a profile or handle, and a real institution will never need your one-time code.",
  },
  {
    id: "q-donation-reuse",
    kind: "donation",
    scenario:
      "A donation story looks exactly like one you saw last month, but under a different person's name. What is the safest next step?",
    choices: [
      "Donate immediately because helping quickly matters most",
      "Confirm the appeal with the named hospital/organisation using separately found contact details",
      "Forward it to friends so more people can donate fast",
    ],
    correctIndex: 1,
    explanation:
      "Reused stories can happen with templates or family fundraising, so a match alone is not proof. Independent confirmation tells you whether this appeal itself is genuine.",
  },
  {
    id: "q-news-date",
    kind: "news",
    scenario:
      "A fact check says a campus closed on 8 July. A post claims it closed on 9 July. What should you conclude?",
    choices: [
      "The claim is proved false because the headline is similar",
      "The claim is unverified for 9 July until you check a source about that date",
      "Both dates must be true because schools often close",
    ],
    correctIndex: 1,
    explanation:
      "Similar wording about a different date is a different claim. Compare the original source for the exact date and place before deciding.",
  },
  {
    id: "q-link-host",
    kind: "links",
    scenario:
      "A message shows a payment brand logo, but the link's real host name is a one-letter lookalike domain. What do you do?",
    choices: [
      "Open it — the logo looks official",
      "Read the actual host name, do not open it, and verify via the official app/site",
      "Check only that the browser shows a padlock icon",
    ],
    correctIndex: 1,
    explanation:
      "A padlock only means the connection is encrypted; it says nothing about who owns the site. The real host name is the evidence to check.",
  },
  {
    id: "q-app-publisher",
    kind: "apps",
    scenario:
      "An app sent to you by message has a familiar name but a different publisher, and a file to install directly. What do you do?",
    choices: [
      "Install it because the name matches the official app",
      "Search the official store yourself and compare publisher and package ID",
      "Grant the permissions it asks for so it can finish installing",
    ],
    correctIndex: 1,
    explanation:
      "Matching names are easy to copy. The official store listing shows the real publisher and package ID, and unsolicited install files should not be trusted.",
  },
];

/** Pure quiz-progress logic (EDU-03/EDU-04), unit-tested in T07. */
export interface QuizProgress {
  /** Per-question first-attempt correctness, recorded once. */
  firstAttempt: Record<string, boolean>;
}

export function createQuizProgress(): QuizProgress {
  return { firstAttempt: {} };
}

export function answerQuestion(
  progress: QuizProgress,
  questionId: string,
  chosenIndex: number,
  correctIndex: number,
): QuizProgress {
  if (questionId in progress.firstAttempt) return progress;
  return {
    firstAttempt: {
      ...progress.firstAttempt,
      [questionId]: chosenIndex === correctIndex,
    },
  };
}

export function firstAttemptScore(progress: QuizProgress): number {
  return Object.values(progress.firstAttempt).filter(Boolean).length;
}

export function lessonForSignals(signalIds: string[], fallbackKind: string): Lesson {
  for (const id of signalIds) {
    const lesson = LESSONS.find((l) => l.tags.includes(id));
    if (lesson) return lesson;
  }
  return (
    LESSONS.find((l) => l.kind === fallbackKind) ??
    LESSONS.find((l) => l.slug === "verify-independent-source")!
  );
}
