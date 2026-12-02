// ─── AGAI web search demo: "Director Marcus Webb's wildfire season" ───────────
// Scripted, presentation-style flow that walks through the three jobs scoped
// in the AI UX journal's phase 2 (AI fit): J1 Look up (Automate), J2 Connect /
// disclosure-drift analysis (Augment), J3 Stay current (Inform).
//
// Content is grounded in the real director interview behind the journal
// (design-journal/agai-web-search.ai_ux_journal.md, evidence E7 — Michael
// Camuñez, Edison International / Capital Group, Nov 4 2026). Fru decided
// (2026-11-18) to keep the real scenario substance — wildfire mitigation plan
// disclosure drift, analyst consensus and outliers, "rate base" shorthand,
// daily news-clips feed — but fictionalize every identifying name: the
// director, the company, the regulator and the industry association are all
// invented. Do not use Michael's or Edison's real name here; the journal
// keeps him anonymized as "Director M" even internally.

import type { Source } from "./mockData.js";
import type { RichBlock } from "./hybrid-search.constants.js";
import { isDemoPath, type DemoStep, type DemoRailNote } from "./demo-agai-integration-usecases.js";
import type { ReasoningData } from "./web-search-scenario.js";

// Jobs that need the web go through the SAME proactive offer → one-time
// disclosure → visible-search mechanism already built for the admin SEC
// scenario (web-search-scenario.ts), not a parallel system. J1 doesn't need
// the web at all (the model's own knowledge is enough), so it has no entry
// here and never shows the offer.
export interface WsWebOfferConfig {
  /** Offer card title, written as a question. V1 keeps it as a quiet line once answered. */
  webOfferTitle: string;
  /** What the search will look for; shown above the privacy line in the offer. */
  webOfferDescription?: string;
  /** "I checked what I already have, it's not enough" — kept on the offer message. */
  offerReasoning: ReasoningData;
  offerContent: RichBlock[];
  /** Used when the admin has turned web search off: no offer to search. */
  offerContentNoWeb: RichBlock[];
  offerSources: Source[];
  /** Real search terms and pages read, shown live then kept as an audit trail. */
  answerReasoning: ReasoningData;
  answerContent: RichBlock[];
  answerSources: Source[];
  /** Used when web search is already on — skips the offer, searches directly. */
  directReasoning: ReasoningData;
  /** Answer when web search is already on; defaults to answerContent. */
  directContent?: RichBlock[];
  /** Sources for directContent when its numbering differs; defaults to answerSources. */
  directSources?: Source[];
  /** The director skips the offer and asks something else instead of "Not now".
   *  Answered from board materials only; the composer drops in this prompt
   *  while the offer is unanswered. */
  ignoreFollowUp?: { prompt: string; reasoning: ReasoningData; content: RichBlock[]; sources: Source[] };
}

export const WS_DEMO_START_PATH = "/director";

/** This script has fully replaced the Janice/AGAI-integration-usecases demo
 *  (Fru, 2026-11-19) — no separate /director/web-search space, and no
 *  fallback to Janice's persona anywhere the director demo is active. Same
 *  path match as isDemoPath so nothing in between (e.g. a book reader) falls
 *  back to the old script or avatar. */
export const isWsDemoPath = isDemoPath;

export const WS_DEMO_DIRECTOR = { name: "Marcus Webb", initials: "MW", id: "marcus-webb" };
const COMPANY = "Cascadia Electric & Power";
const REGULATOR = "the Cascadia Utilities Commission";
const TRADE_GROUP = "the Western Utilities Council";

export const WS_DEMO_THINKING_LABEL_MS = 1300;

// ─── Reasoning helpers ─────────────────────────────────────────────────────
// A reasoning line can carry the exact search terms, written into `detail`
// verbatim and prefixed "Searched:", so the step list stays the plain
// {title, detail} shape the rest of the demo machinery already renders —
// matching the phase-3 decision that search terms must be visible to the
// director (section G of the discovery doc, P11).

const AI_FIT_NOTE = (role: "Automate" | "Augment" | "Inform", why: string, screener: string, fallback: string): string =>
  `Role: ${role}. ${why} AI Design Screener: ${screener}. Non-AI fallback: ${fallback}`;

// ─── Step 1 — J1 Look up (Automate) ────────────────────────────────────────

const J1_RAIL: DemoRailNote = {
  source: "Model's own general knowledge — no board materials or web needed",
  today: [
    "Opens a consumer AI tool or a search engine on his phone, outside Boards.",
    "Asks a quick, slightly embarrassing question he'd rather not ask the CFO directly.",
  ],
  benefits: [
    AI_FIT_NOTE(
      "Automate",
      "Answers directly, no confirm step, no search — a term lookup is low-stakes, well-structured, and usually within the model's own knowledge.",
      "~13 AI : 1 neutral (not ambiguous, well-structured, errors cheap to fix, no expertise needed).",
      "Accepted: director reroutes to consumer AI outside Boards if this isn't answerable directly — not worth building a separate non-AI path.",
    ),
    "Director M's own words (E7.4): \"I can ask questions of AI that I would be maybe embarrassed to ask… it's the equivalent of Google.\"",
  ],
  possibleToday: false,
  useCases: [],
};

const STEP_1: DemoStep = {
  prompt: "Quick one — what's \"rate base\" actually mean?",
  threadTitle: "Rate base, quick check",
  reasoningIntro: "",
  // No reasoning trail at all — this doesn't need board materials or the web.
  reasoning: [],
  sources: [],
  richContent: [
    {
      type: "p",
      spans: [
        "Rate base is the value of the property a utility is allowed to earn a return on for regulators — mainly plant in service, less depreciation, plus working capital.",
      ],
    },
    {
      type: "p",
      spans: [
        `It's the number ${REGULATOR} uses to set what ${COMPANY} is allowed to charge, so a bigger, newer rate base (more capital investment) generally supports higher allowed revenue, within what regulators approve.`,
      ],
    },
  ],
  rail: J1_RAIL,
};

// ─── Step 2 — J2 Connect (Augment): disclosure drift ───────────────────────

const WILDFIRE_RESOLUTION_SOURCE = (index: number, page: "4" | "5"): Source => ({
  index,
  title: "Draft 10-Q — Wildfire mitigation risk factor",
  book: "Q3 2026 Board Book",
  page,
  documentId: "ws-draft-10q-wildfire",
  targetPage: page === "4" ? 2 : 3,
  module: "Books",
  chipData: "Q3 2026 Board Book",
  meetingDate: "Nov 5, 2026",
});

// Earlier board materials, so the answer can say what changed over time.
const Q2_10Q_SOURCE = (index: number): Source => ({
  index,
  title: "10-Q, Q2 2026 — Wildfire liability risk factor",
  book: "Q2 2026 Board Book",
  page: "12",
  module: "Books",
  chipData: "Q2 2026 Board Book",
  meetingDate: "Aug 6, 2026",
});
const RISK_DECK_SOURCE = (index: number): Source => ({
  index,
  title: "Risk committee deck — Wildfire liability update",
  book: "September 2026 Risk Committee Book",
  page: "7",
  module: "Books",
  chipData: "September 2026 Risk Committee Book",
  meetingDate: "Sep 17, 2026",
});
const J2_BOARD_SOURCES: Source[] = [
  WILDFIRE_RESOLUTION_SOURCE(1, "4"),
  WILDFIRE_RESOLUTION_SOURCE(2, "5"),
  Q2_10Q_SOURCE(3),
  RISK_DECK_SOURCE(4),
];

// Peer utilities are invented, like every other name in this script.
const PEER_A = "Pacific Crest Utilities";
const PEER_B = "Bayline Energy";
const PEER_A_SHORT = "Pacific Crest";
const PEER_B_SHORT = "Bayline";
// Source numbers depend on the path: the direct answer also cites the risk deck
// (4), so the numbers after the board books start one later there.
const J2_DISCLOSURE_POLICY_SOURCE = (index: number): Source => ({
  index,
  title: "Disclosure policy — Risk factor and loss estimate disclosures",
  book: "Resource Center",
  page: "3",
  module: "Resource Center",
  chipData: "Disclosure policy",
  published: "Mar 12, 2026",
  deepLink: "/director/resource-center",
});
const J2_WEB_SOURCES = (first: number): Source[] => [
  {
    index: first,
    title: `${PEER_A} — 10-Q, Q3 2026, wildfire risk factors`,
    module: "Web",
    webType: "document",
    site: "sec.gov",
    chipData: `${PEER_A} 10-Q, Q3 2026`,
    url: "https://www.sec.gov/cgi-bin/browse-edgar",
    published: "Nov 4, 2026",
    snippet: "Wildfire liability, inverse condemnation and the state wildfire fund, as described in the latest quarterly filing.",
  },
  {
    index: first + 1,
    title: `${PEER_B} — 10-Q, Q3 2026, wildfire risk factors`,
    module: "Web",
    webType: "document",
    site: "sec.gov",
    chipData: `${PEER_B} 10-Q, Q3 2026`,
    url: "https://www.sec.gov/cgi-bin/browse-edgar",
    published: "Nov 6, 2026",
    snippet: "Wildfire loss estimate, the method behind it, and the state wildfire fund's capacity.",
  },
  {
    index: first + 2,
    title: "California utilities widen wildfire risk disclosures as state fund faces pressure",
    module: "Web",
    webType: "news",
    site: "westcoastenergynews.com",
    chipData: "Utilities widen wildfire disclosures",
    url: "https://www.westcoastenergynews.com/utilities/wildfire-liability-disclosures-2026",
    published: "Nov 9, 2026",
    snippet: "Several utilities now warn investors that one major fire could use up the state wildfire fund, and some add the method behind their loss estimates.",
  },
  {
    index: first + 3,
    title: "Wildfire fund — claims capacity and annual report",
    module: "Web",
    webType: "page",
    site: "cascadia-wildfirefund.gov",
    chipData: "Wildfire fund capacity",
    url: "https://www.cascadia-wildfirefund.gov/about/capacity",
    published: "Oct 28, 2026",
    snippet: "The fund's claims-paying capacity is shared by all participating utilities, and a single large fire could reduce it for the rest of the year.",
  },
];
const J2_WEB_SOURCES_DIRECT = J2_WEB_SOURCES(6);
const J2_WEB_SOURCES_ANSWER = J2_WEB_SOURCES(5);

const J2_RAIL: DemoRailNote = {
  source: "Board materials (draft 10-Q, Q2 board book, risk committee deck) + web (other utilities' latest 10-Qs)",
  today: [
    "Reads other utilities' filings by hand, or asks Legal to pull them and compare the wording.",
    "No side-by-side view of peer language exists today (Director M's stated real pain point).",
  ],
  benefits: [
    AI_FIT_NOTE(
      "Augment",
      "Drafts the comparison; the director reviews it before relying on it — this is legally sensitive, not a direct-answer task.",
      "~10 Manual : 3-4 AI (ambiguous, needs expertise and precision, legally/socially accountable) — a Manual-leaning score here supports Augment, not Automate: AI drafts, the director finishes the judgment.",
      "Status quo: the director (or Legal) does this comparison by hand when AI is off — not a new path to build.",
    ),
    "Director M's own words (E7.6): \"What's the 10% of the Q that's different? … That's the essence of a director's judgment… lawsuits are filed over this stuff.\"",
    "Standard citations are the review mechanism here — no separate \"draft\" label on the answer (Fru, phase 3 decision).",
  ],
  possibleToday: false,
  useCases: [],
};

// What the board materials say, stated objectively, with how it changed over time.
const J2_BOARD_SUMMARY: RichBlock[] = [
  { type: "p", spans: ["Here's how your board materials describe your wildfire liability:"] },
  {
    type: "list",
    items: [
      ["Your Q3 draft 10-Q says you can be held liable for wildfire damage under inverse condemnation, even without negligence. ", { cite: 1 }],
      ["It also says insurance and the state wildfire fund may not cover every loss. ", { cite: 1 }],
      ["It estimates losses from the 2025 fire season at $180–240 million, up from $150–200 million in the Q2 10-Q. ", { cite: 2 }, " ", { cite: 3 }],
      ["The September risk committee deck uses the same estimate and says the method behind it hasn't changed. ", { cite: 4 }],
    ],
  },
];

// Peer comparison, as in Figma: one bullet per topic, then where the director's language differs.
// `doc` is the disclosure policy's source number; the peer filings and news follow it.
const j2Comparison = (doc: number, a: number, b: number, news: number, fund: number): RichBlock[] => [
  { type: "p", spans: [`Here's how your draft 10-Q compares with the latest 10-Qs from ${PEER_A} and ${PEER_B}:`] },
  {
    type: "list",
    items: [
      [`Liability without negligence: all three name inverse condemnation. ${PEER_A_SHORT} adds that it may seek rate recovery for uncovered costs. `, { cite: 1 }, " ", { cite: a }],
      [`Loss estimate: you give a range without the method behind it, which your disclosure policy says to state. ${PEER_A_SHORT} gives no range, and ${PEER_B_SHORT} gives a range and its method. `, { cite: 2 }, " ", { cite: doc }, " ", { cite: a }, " ", { cite: b }],
      ["State wildfire fund: your wording hasn't changed since Q2, but both peers add that one major fire could use up the fund, recent news says the same, and the fund's own page says one fire could reduce its capacity. ", { cite: 3 }, " ", { cite: a }, " ", { cite: b }, " ", { cite: news }, " ", { cite: fund }],
    ],
  },
  { type: "p", spans: ["Where your language differs: you give a loss range without the method behind it, and you don't mention that the state wildfire fund could run out."] },
];
const J2_COMPARISON = j2Comparison(5, 6, 7, 8, 9);
const J2_COMPARISON_ANSWER = j2Comparison(4, 5, 6, 7, 8);

const STEP_2: DemoStep = {
  prompt: "How are the other California utilities describing their wildfire liability in their latest 10-Qs? I want to see where our language is drifting from theirs.",
  threadTitle: "Wildfire liability language vs peers",
  reasoningIntro: "I'll check how your board materials describe wildfire liability, then search the web for other California utilities' latest 10-Qs and compare the wording.",
  // The real reasoning trail (offer + full search) lives in J2_WEB_OFFER
  // below and renders via MessageReasoning/WebSearchOfferCard, not this flat
  // DemoStep path — kept empty so the two don't both render.
  reasoning: [],
  sources: [...J2_BOARD_SOURCES, J2_DISCLOSURE_POLICY_SOURCE(5), ...J2_WEB_SOURCES_DIRECT],
  // Web search already on: one answer with the board summary, then the comparison.
  richContent: [...J2_BOARD_SUMMARY, ...J2_COMPARISON],
  rail: J2_RAIL,
};

const J2_READ_STEP = {
  title: "Read your board materials",
  tool: "file_read" as const,
  text: "Read the wildfire liability sections of your Q3 draft 10-Q, the Q2 10-Q and the September risk committee deck.",
};
const J2_SEARCH_STEPS = [
  {
    title: "Search the web",
    tool: "web_search" as const,
    searchSummary: "other California utilities' latest 10-Q wildfire liability language",
    queries: ["California utility 10-Q Q3 2026 wildfire liability risk factor", "California utilities inverse condemnation wildfire fund 10-Q 2026"],
  },
  {
    title: "Read web pages",
    tool: "web_fetch" as const,
    pages: J2_WEB_SOURCES_ANSWER.map((s) => ({ site: s.site!, title: s.title })),
    note: `Found the latest 10-Qs from ${PEER_A} and ${PEER_B}, a recent news report and the state wildfire fund's page.`,
  },
  { title: "Compare the language", text: "Compared how each filing describes liability without negligence, the loss estimate and the state wildfire fund." },
];

const J2_WEB_OFFER: WsWebOfferConfig = {
  webOfferTitle: "Search the web for peer filings?",
  webOfferDescription: "I'll look for the latest 10-Q wildfire disclosures from other California utilities.",
  offerReasoning: {
    intro: "I'll check your board materials first.",
    steps: [J2_READ_STEP],
  },
  offerContent: [
    ...J2_BOARD_SUMMARY,
    { type: "p", spans: ["Your board materials don't include other utilities' filings, so I can't compare your language with theirs from what's in Diligent alone."] },
  ],
  offerContentNoWeb: [
    ...J2_BOARD_SUMMARY,
    { type: "p", spans: ["Your board materials don't include other utilities' filings, so I can't compare your language with theirs."] },
  ],
  offerSources: J2_BOARD_SOURCES,
  answerReasoning: { intro: STEP_2.reasoningIntro, steps: [J2_READ_STEP, ...J2_SEARCH_STEPS] },
  // After the offer the board summary is already on screen just above, so the
  // web answer doesn't repeat it (the acknowledgement line is added on accept).
  answerContent: J2_COMPARISON_ANSWER,
  answerSources: [WILDFIRE_RESOLUTION_SOURCE(1, "4"), WILDFIRE_RESOLUTION_SOURCE(2, "5"), Q2_10Q_SOURCE(3), J2_DISCLOSURE_POLICY_SOURCE(4), ...J2_WEB_SOURCES_ANSWER],
  directSources: STEP_2.sources,
  directContent: STEP_2.richContent,
  directReasoning: { intro: STEP_2.reasoningIntro, steps: [J2_READ_STEP, ...J2_SEARCH_STEPS] },
  ignoreFollowUp: {
    prompt: "Leave the peers for now. What changed in our own wording between the Q2 10-Q and the Q3 draft?",
    reasoning: {
      intro: "I'll compare the two filings in your board materials.",
      steps: [{ title: "Compare your Q2 10-Q and Q3 draft", tool: "file_read", text: "Read the wildfire liability sections of both filings and the September risk committee deck." }],
    },
    content: [
      { type: "p", spans: ["Between your Q2 10-Q and the Q3 draft, one thing changed:"] },
      {
        type: "list",
        items: [
          ["The loss estimate for the 2025 fire season went up from $150–200 million to $180–240 million. ", { cite: 2 }, " ", { cite: 3 }],
          ["Liability without negligence is worded the same in both. ", { cite: 1 }],
          ["The state wildfire fund is worded the same in both. ", { cite: 3 }],
          ["The September risk committee deck says the method behind the estimate hasn't changed. ", { cite: 4 }],
        ],
      },
    ],
    sources: J2_BOARD_SOURCES,
  },
};

// ─── Step 3 — J3 Stay current (Inform) ─────────────────────────────────────

const J3_WEB_SOURCES: Source[] = [
  {
    index: 2,
    title: `${REGULATOR} — Wildfire Mitigation Plan docket, vote scheduled`,
    module: "Web",
    webType: "document",
    site: "cascadia-puc.gov",
    chipData: "Wildfire Mitigation Plan — vote scheduled",
    url: "https://www.cascadia-puc.gov/dockets/wildfire-mitigation-2026",
    published: "Nov 10, 2026",
    snippet: "The Commission's vote on the proposed decision is now scheduled, after being pending since mid-October.",
  },
  {
    index: 3,
    title: "Analyst note: two downgrades cite wildfire liability exposure",
    module: "Web",
    webType: "news",
    site: "marketwatch.com",
    chipData: "Analyst note, Nov 2026",
    url: "https://www.marketwatch.com/",
    published: "Nov 10, 2026",
    snippet: "Two sell-side analysts moved to Hold this week, both citing wildfire liability exposure; three others kept Buy ratings unchanged.",
  },
  {
    index: 4,
    title: `${TRADE_GROUP} — federal wildfire liability fund proposal, updated position`,
    module: "Web",
    webType: "page",
    site: "westernutilities.org",
    chipData: "Federal liability fund — updated position",
    url: "https://www.westernutilities.org/policy/wildfire-liability-fund",
    published: "Nov 12, 2026",
    snippet: "The council updated its position paper on a federal wildfire liability backstop fund, after member utilities raised concerns about state-level patchwork rules.",
  },
];

const J3_RAIL: DemoRailNote = {
  source: `Web (${REGULATOR}, analyst coverage, ${TRADE_GROUP}) — the admin's source list for the whole site, set up once, not re-asked per question`,
  today: [
    "Runs his own AI agents outside Boards to track public filings, analyst reports and press coverage (E7.1).",
    "Another director (2024 research, E9.2) reads 2-3 hours a day to stay on top of industry news.",
  ],
  benefits: [
    AI_FIT_NOTE(
      "Inform",
      "Surfaces what's new since he last checked; he decides what to open — pull, not push.",
      "~12-13 AI : 1 neutral (repetitive, well-structured, time-consuming by hand) — strongly AI, but the role stays Inform, not Automate: deciding what's \"news-worthy\" and pushing it would overwhelm him, which the evidence explicitly warns against.",
      "Status quo: his own outside tools and feeds when this is off.",
    ),
    "Director M's own words (E7.12): \"It's not like I want to receive reports. I just want them there.\"",
    "On-demand \"ask AI to draft something from this\" is a separate, later Augment-role feature — not shown here (flagged in phase 2, out of scope for this screen).",
  ],
  possibleToday: false,
  useCases: [],
};

const STEP_3: DemoStep = {
  prompt: "Anything new on the wildfire front since I last checked?",
  threadTitle: "What's new — wildfire and related coverage",
  reasoningIntro: "I'll check your board materials, then search the web for anything new since your last session.",
  // The real reasoning trail (offer + full search) lives in J3_WEB_OFFER
  // below and renders via MessageReasoning/WebSearchOfferCard, not this flat
  // DemoStep path — kept empty so the two don't both render.
  reasoning: [],
  // Board materials ground the answer (what the director last saw), the web says what changed since.
  sources: [WILDFIRE_RESOLUTION_SOURCE(1, "4"), ...J3_WEB_SOURCES],
  richContent: [
    {
      type: "p",
      spans: [
        `Your Q3 2026 board book still describes ${REGULATOR}'s Wildfire Mitigation Plan as a pending proposed decision. `,
        { cite: 1 },
      ],
    },
    { type: "p", spans: ["Three things changed since your last session, listed without prioritization:"] },
    {
      type: "list",
      items: [
        [`${REGULATOR}'s Wildfire Mitigation Plan vote is now scheduled, after being a pending proposed decision since October. `, { cite: 2 }],
        ["Two sell-side analysts moved to Hold this week, citing wildfire liability exposure. Three others kept Buy ratings unchanged. That's worth a look if you want the outlier view before the vote. ", { cite: 3 }],
        [`${TRADE_GROUP} updated its position on a federal wildfire liability backstop fund. `, { cite: 4 }],
      ],
    },
    { type: "p", spans: ["Nothing here needs action from you today — this is what's changed, for you to open if and when you want to."] },
  ],
  rail: J3_RAIL,
};

const J3_WEB_OFFER: WsWebOfferConfig = {
  webOfferTitle: "Search the web for what's changed?",
  offerReasoning: {
    intro: "I'll check what's saved for this board, then let you know if I need to go further.",
    steps: [
      { title: "Check your tracked sources", text: "Checked what's saved for this board from your last session — I don't have anything newer without searching the web again." },
    ],
  },
  offerContent: [
    {
      type: "p",
      spans: [
        "I don't have anything newer than your last session without checking the web. I can search the web for what's changed.",
      ],
    },
  ],
  offerContentNoWeb: [
    {
      type: "p",
      spans: ["I don't have anything newer than your last session in your board materials."],
    },
  ],
  offerSources: [],
  answerReasoning: {
    intro: STEP_3.reasoningIntro,
    steps: [
      { title: "Check your board materials", tool: "file_read", text: "Read the wildfire mitigation risk factor in your Q3 2026 board book, page 4. It still describes the vote as pending." },
      {
        title: "Check the regulator's docket",
        tool: "web_search",
        queries: ["Cascadia Utilities Commission Wildfire Mitigation Plan docket vote"],
        pages: [{ site: J3_WEB_SOURCES[0].site!, title: J3_WEB_SOURCES[0].title }],
        note: "The vote, pending since October, is now scheduled.",
      },
      {
        title: "Check analyst coverage",
        tool: "web_search",
        queries: ["Cascadia Electric Power analyst rating wildfire liability November 2026"],
        pages: [{ site: J3_WEB_SOURCES[1].site!, title: J3_WEB_SOURCES[1].title }],
        note: "Two downgrades this week, both citing wildfire liability.",
      },
      {
        title: "Check the trade association",
        tool: "web_search",
        queries: ["Western Utilities Council federal wildfire liability fund position"],
        pages: [{ site: J3_WEB_SOURCES[2].site!, title: J3_WEB_SOURCES[2].title }],
        note: "Updated its position on the federal wildfire liability fund.",
      },
    ],
  },
  answerContent: STEP_3.richContent,
  answerSources: STEP_3.sources,
  ignoreFollowUp: {
    prompt: "Where did we leave the mitigation plan vote in the last board book?",
    reasoning: {
      intro: "I'll check your latest board book.",
      steps: [{ title: "Check your board materials", tool: "file_read", text: "Read the wildfire mitigation risk factor in your Q3 2026 board book, page 4." }],
    },
    content: [
      {
        type: "p",
        spans: [`Your Q3 2026 board book describes ${REGULATOR}'s Wildfire Mitigation Plan as a pending proposed decision, with no vote date yet. `, { cite: 1 }],
      },
    ],
    sources: [WILDFIRE_RESOLUTION_SOURCE(1, "4")],
  },
  directReasoning: {
    intro: "I'll check your board materials, then search the web for anything new since your last session.",
    steps: [
      { title: "Check your board materials", tool: "file_read", text: "Read the wildfire mitigation risk factor in your Q3 2026 board book, page 4. It still describes the vote as pending." },
      {
        title: "Check the regulator's docket",
        tool: "web_search",
        queries: ["Cascadia Utilities Commission Wildfire Mitigation Plan docket vote"],
        pages: [{ site: J3_WEB_SOURCES[0].site!, title: J3_WEB_SOURCES[0].title }],
        note: "The vote, pending since October, is now scheduled.",
      },
      {
        title: "Check analyst coverage",
        tool: "web_search",
        queries: ["Cascadia Electric Power analyst rating wildfire liability November 2026"],
        pages: [{ site: J3_WEB_SOURCES[1].site!, title: J3_WEB_SOURCES[1].title }],
        note: "Two downgrades this week, both citing wildfire liability.",
      },
      {
        title: "Check the trade association",
        tool: "web_search",
        queries: ["Western Utilities Council federal wildfire liability fund position"],
        pages: [{ site: J3_WEB_SOURCES[2].site!, title: J3_WEB_SOURCES[2].title }],
        note: "Updated its position on the federal wildfire liability fund.",
      },
    ],
  },
};

// Keyed by index into WS_DEMO_STEPS (0 = J2, 1 = J3). J1 (index 2) has no
// entry — it never shows the web-search offer.
export const WS_WEB_OFFERS: Partial<Record<number, WsWebOfferConfig>> = {
  0: J2_WEB_OFFER,
  1: J3_WEB_OFFER,
};

// Opens with the peer-filings comparison (J2), the same question as the Figma
// proactive-offer screens, because it compares board materials with external
// sources (Fru, 2026-11-27). Then what's changed (J3), then the quick term
// lookup (J1) as an aside — never the cold open (Fru, 2026-11-18).
export const WS_DEMO_STEPS: DemoStep[] = [STEP_2, STEP_3, STEP_1];

function normalise(text: string): string {
  return text.trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ").replace(/[?.]+$/, "");
}

const WS_STEP_BY_PROMPT = new Map(WS_DEMO_STEPS.map((s, i) => [normalise(s.prompt), i]));

/** Index of the scripted web-search step whose prompt matches `text` exactly, or -1. */
/** Index of the step whose offer-skipping follow-up this is, or -1. */
export function matchWsIgnoreFollowUp(text: string): number {
  const t = normalise(text);
  for (const [i, cfg] of Object.entries(WS_WEB_OFFERS)) if (cfg?.ignoreFollowUp && normalise(cfg.ignoreFollowUp.prompt) === t) return Number(i);
  return -1;
}

export function matchWsDemoStep(text: string): number {
  return WS_STEP_BY_PROMPT.get(normalise(text)) ?? -1;
}

// ─── Intro and summary copy ─────────────────────────────────────────────────

export const WS_DEMO_INTRO_1 = {
  name: WS_DEMO_DIRECTOR.name,
  role: "Independent director",
  bullets: [
    `Independent director at ${COMPANY}, a regulated utility. Lawyer by training, "an extensive user of agentic AI" outside board work.`,
    "Today, none of his boards has web search turned on inside Diligent — he keeps public-information research entirely outside the product.",
    "Three jobs, scoped in the AI UX journal's phase 2: comparing his own board materials with outside sources (J2, Augment), staying current between meetings (J3, Inform), and quick term lookups (J1, Automate).",
    "This flow shows all three, back to back — starting with how peers word their wildfire liability, not with a trivial lookup.",
  ],
};

export const WS_DEMO_INTRO_2 = {
  headline: "Three different jobs, three different AI roles — not one on/off switch.",
  steps: [
    "A legally sensitive comparison of his board materials with peers' filings — AI drafts it, he reviews before relying on it.",
    "Staying on top of a slow-moving regulatory story between meetings — AI surfaces what changed, he decides what to open.",
    "A quick, slightly embarrassing shorthand question, along the way — answered directly, no review step.",
  ],
  footer: "Same feature, same web search toggle — three different levels of AI involvement, chosen in phase 2 of the AI UX journal, not by guesswork.",
};

export const WS_DEMO_SUMMARY_PATH = "/demo/web-search/summary";

export const WS_DEMO_SUMMARY = {
  rows: [
    { step: 1, question: "Wildfire liability language vs. peers", source: "Books + Web" },
    { step: 2, question: "What's new since I last checked?", source: "Books + Web" },
    { step: 3, question: "What's \"rate base\" mean?", source: "Model's own knowledge" },
  ].map((r, i) => ({ ...r, possibleToday: WS_DEMO_STEPS[i].rail.possibleToday })),
  lines: [
    "One feature, three jobs, three AI roles — Automate, Augment, Inform — each one chosen against evidence, not applied uniformly.",
    "Every web citation is visible and clickable; the director verifies before relying on anything legally sensitive.",
  ],
  ask: "Next: test this with real board material and a real director, then come back to close the loop in phase 6.",
};
