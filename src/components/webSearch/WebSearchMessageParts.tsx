import { useEffect, useState, type ReactNode } from "react";
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, Collapse, IconButton, Stack, Typography, useTheme } from "@mui/material";
import ExpandDownIcon from "@diligentcorp/atlas-react-bundle/icons/ExpandDown";
import { AIChatReasoningBlock, AIChatThinkingIndicator, AILoadingIndicator, AIChatToolCall, AIChatToolCallGroup } from "@diligentcorp/atlas-react-bundle";
import FileIcon from "@diligentcorp/atlas-react-bundle/icons/File";
import CheckedCircleIcon from "@diligentcorp/atlas-react-bundle/icons/CheckedCircle";
import SearchIcon from "@diligentcorp/atlas-react-bundle/icons/Search";
import DemoReasoning from "../demo/DemoReasoning.js";
import ToolCallGroup, { type ToolCallItem } from "./ToolCallGroup.js";
import LanguageIcon from "@diligentcorp/atlas-react-bundle/icons/Language";
import AICallout from "./AICallout.js";
import { useSmartAssist, separateOfferFlow } from "../../context/SmartAssistContext.js";
import type { ChatMessage, Source } from "../../data/mockData.js";
import type { RichBlock } from "../../data/hybrid-search.constants.js";
import RichAIMessageContent from "../RichAIMessageContent.js";
import SourcesBlock from "../SourcesBlock.js";
import { WEB_REASONING_STEP_MS, type ReasoningData, type ReasoningStepData, type ToolKind } from "../../data/web-search-scenario.js";

// Shared pieces of the web search flow, used by both chat surfaces
// (full overlay and docked panel).

// ─── Reasoning step details ───────────────────────────────────────────────────

function StepDetail({ step }: { step: ReasoningStepData }) {
  const { tokens: { semantic: { color } } } = useTheme();
  const muted = color.type.muted.value;
  return (
    <Stack gap="8px">
      {step.text && <Box component="span">{step.text}</Box>}
      {step.queries && (
        <Stack gap="6px">
          <Typography sx={{ fontSize: "13px", lineHeight: "18px", color: muted }}>Search terms sent</Typography>
          {step.queries.map((q) => (
            <Stack key={q} direction="row" gap="8px" alignItems="center">
              <Box sx={{ color: muted, display: "flex" }}><SearchIcon size="md" /></Box>
              <Box component="span">“{q}”</Box>
            </Stack>
          ))}
        </Stack>
      )}
      {step.pages && (
        <Stack gap="6px">
          {step.pages.map((p) => (
            <Stack key={p.title} direction="row" gap="8px" alignItems="flex-start">
              <Box sx={{ color: muted, display: "flex", mt: "2px" }}><LanguageIcon size="md" /></Box>
              <Box component="span">
                <Box component="span" sx={{ fontWeight: 600 }}>{p.site}</Box>
                {` · ${p.title}`}
              </Box>
            </Stack>
          ))}
        </Stack>
      )}
      {step.note && <Box component="span" sx={{ color: muted }}>{step.note}</Box>}
    </Stack>
  );
}

// Atlas keeps thinking and actions apart: thinking steps go in the AI content
// reasoning block, tool calls in a sibling "N tool calls" group below it.
// One row per tool call, as Claude makes them: each search query and each page
// fetched is its own call. One live index runs across both, in the order the AI
// worked. V1 follows the Atlas docs as written; V2 (compact) folds both blocks
// into one summary line once the answer lands.

type CallItem = ToolCallItem & { step: number; query?: string; page?: { site: string; title: string } };

function NoteLine({ note }: { note: string }) {
  const { tokens: { semantic: { color } } } = useTheme();
  return <Box component="span" sx={{ display: "block", mt: "4px", color: color.type.muted.value }}>{note}</Box>;
}

function QueryList({ queries }: { queries: string[] }) {
  const { tokens: { semantic: { color } } } = useTheme();
  return (
    <Stack gap="4px">
      <Typography sx={{ fontSize: "13px", lineHeight: "18px", color: color.type.muted.value }}>Search terms sent</Typography>
      {queries.map((q) => <Box key={q} component="span">“{q}”</Box>)}
    </Stack>
  );
}

function PageList({ pages, showSite }: { pages: { site: string; title: string }[]; showSite: boolean }) {
  return (
    <Stack gap="4px">
      {pages.map((p) => (
        <Box key={p.site + p.title} component="span">
          {showSite && <Box component="span" sx={{ fontWeight: 600 }}>{`${p.site} · `}</Box>}
          {p.title}
        </Box>
      ))}
    </Stack>
  );
}

/** One entry per tool call, as the AI makes them (each query, each page). Drives live timing. */
function expandCalls(steps: ReasoningStepData[]): CallItem[] {
  const calls: CallItem[] = [];
  steps.forEach((s, i) => {
    if (!s.tool) return;
    const own: CallItem[] = [];
    (s.queries ?? []).forEach((q) => own.push({ step: i, tool: "web_search", name: s.title, detail: null, query: q }));
    (s.pages ?? []).forEach((pg) => own.push({ step: i, tool: "web_fetch", name: s.title, detail: null, page: pg }));
    if (!own.length) own.push({ step: i, tool: s.tool, name: s.title, detail: <StepDetail step={s} /> });
    calls.push(...own);
  });
  return calls;
}

/** Same tool, one row: every search in one "Search the web" row, every page read in
 *  one read row, with all their queries or pages listed inside. Rows keep the order
 *  each tool was first used. */
function groupCalls(calls: CallItem[], steps: ReasoningStepData[], activeIdx: number | null): { rows: ToolCallItem[]; active: number | null } {
  const groups: { tool: ToolKind; items: CallItem[]; notes: string[] }[] = [];
  let active: number | null = null;
  calls.forEach((c, idx) => {
    let g = groups.findIndex((x) => x.tool === c.tool);
    if (g < 0) { groups.push({ tool: c.tool, items: [], notes: [] }); g = groups.length - 1; }
    groups[g].items.push(c);
    if (idx === activeIdx) active = g;
  });
  // A web step's note goes with the row of its last call.
  steps.forEach((s, i) => {
    const last = [...calls].reverse().find((c) => c.step === i);
    if (s.note && last && (last.query || last.page)) groups.find((g) => g.tool === last.tool)?.notes.push(s.note);
  });
  const rows = groups.map((g): ToolCallItem => {
    const queries = g.items.flatMap((c) => (c.query ? [c.query] : []));
    const pages = g.items.flatMap((c) => (c.page ? [c.page] : []));
    const sites = [...new Set(pages.map((p) => p.site))];
    const name = queries.length ? "Search the web" : pages.length ? (sites.length === 1 ? `Read ${sites[0]}` : "Read web pages") : g.items[0].name;
    const body = queries.length
      ? <QueryList queries={queries} />
      : pages.length
        ? <PageList pages={pages} showSite={sites.length > 1} />
        : <Stack gap="8px">{g.items.map((c, i) => <Box key={i}>{c.detail}</Box>)}</Stack>;
    return { tool: g.tool, name, detail: <>{body}{g.notes.map((n) => <NoteLine key={n} note={n} />)}</> };
  });
  return { rows, active };
}

// ─── V4 As built ──────────────────────────────────────────────────────────────
// What the Agentic Fabric stream supports today (Supervisor UI, AG-UI over SSE):
// - One ordered stream: thinking and tool calls render in the order they arrive,
//   so think → call → think stays visible. Each run of thinking is a reasoning
//   block; each run of calls is a tool group (a single call is a plain row).
// - Thinking arrives as free text (THINKING_*), with no step plan, so the block
//   has no step count, step titles or checkmarks.
// - Outside dev the BFF blanks TOOL_CALL_ARGS and TOOL_CALL_RESULT, so rows show
//   only a plain-language name mapped from the tool name, and a status. No
//   search terms, no page titles, nothing to expand.
// - Assumes reasoning and tool parts are saved with the message (today history
//   is text only), so blocks can be reopened after the answer.

const AS_BUILT_LABEL: Record<ToolKind, string> = {
  web_search: "Search the web",
  web_fetch: "Read a web page",
  file_read: "Read board materials",
};

const AS_BUILT_ICON: Record<ToolKind, ReactNode> = {
  web_search: <SearchIcon size="md" />,
  web_fetch: <LanguageIcon size="md" />,
  file_read: <FileIcon size="md" />,
};

type AsBuiltCall = { tool: ToolKind; running: boolean; count: number };
type AsBuiltSegment = { kind: "thinking"; text: string[] } | { kind: "tools"; calls: AsBuiltCall[] };

function asBuiltSegments(reasoning: ReasoningData, started: CallItem[], active: number | null, toolActive: number | null): AsBuiltSegment[] {
  const segs: AsBuiltSegment[] = [];
  const addThinking = (text: string) => {
    const last = segs[segs.length - 1];
    if (last?.kind === "thinking") last.text.push(text);
    else segs.push({ kind: "thinking", text: [text] });
  };
  if (reasoning.intro) addThinking(reasoning.intro);
  reasoning.steps.forEach((s, i) => {
    if (active !== null && i > active) return;
    if (!s.tool) return addThinking(s.text ?? s.title);
    let last = segs[segs.length - 1];
    if (last?.kind !== "tools") { last = { kind: "tools", calls: [] }; segs.push(last); }
    const run = last.calls;
    // Same tool, one row: repeated calls fold into the row that tool already has.
    started.forEach((c, idx) => {
      if (c.step !== i) return;
      const row = run.find((r) => r.tool === c.tool);
      if (row) { row.count += 1; row.running ||= idx === toolActive; }
      else run.push({ tool: c.tool, running: idx === toolActive, count: 1 });
    });
  });
  return segs;
}

/** Open while it's the part being streamed; closes when the stream moves on. */
function useOpenWhileCurrent(current: boolean) {
  const [open, setOpen] = useState(current);
  useEffect(() => setOpen(current), [current]);
  return [open, setOpen] as const;
}

function AsBuiltThinking({ text, current }: { text: string[]; current: boolean }) {
  const [open, setOpen] = useOpenWhileCurrent(current);
  return (
    <AIChatReasoningBlock
      label="Reasoning"
      description={text.join("\n\n")}
      slotProps={{
        root: { sx: { mb: "16px" } },
        label: { sx: { fontSize: "14px", lineHeight: "20px" } },
        collapse: { in: open },
        expandButton: { onClick: () => setOpen((v) => !v) },
        content: { sx: { maxWidth: "none", width: "100%", pl: "24px", pt: 0, pb: 0 } },
        description: { sx: { m: 0, fontSize: "14px", lineHeight: "20px", whiteSpace: "pre-line" } },
      }}
    />
  );
}

function AsBuiltTools({ calls, current }: { calls: AsBuiltCall[]; current: boolean }) {
  const [open, setOpen] = useOpenWhileCurrent(current);
  const rows = calls.map((c, i) => (
    <AIChatToolCall key={i} label={c.tool === "web_fetch" && c.count > 1 ? "Read web pages" : AS_BUILT_LABEL[c.tool]} icon={AS_BUILT_ICON[c.tool]} status={c.running ? "running" : "success"} />
  ));
  if (calls.length === 1) return <Box sx={{ mb: "16px" }}>{rows}</Box>;
  return (
    <AIChatToolCallGroup
      label={`${calls.length} tool calls`}
      status={calls.some((c) => c.running) ? "running" : "complete"}
      expanded={open}
      onExpandedChange={setOpen}
      // Atlas puts its 16px header gap on the root, so a collapsed group keeps an
      // empty 16px below it. Move that space inside the collapsing content.
      slotProps={{ root: { sx: { mb: "16px", gap: 0 } }, content: { sx: { pt: "16px" } } }}
    >
      {rows}
    </AIChatToolCallGroup>
  );
}

function AsBuiltProcess({ segments, live }: { segments: AsBuiltSegment[]; live: boolean }) {
  return (
    <>
      {segments.map((seg, i) => {
        const current = live && i === segments.length - 1;
        return seg.kind === "thinking"
          ? <AsBuiltThinking key={i} text={seg.text} current={current} />
          : <AsBuiltTools key={i} calls={seg.calls} current={current} />;
      })}
    </>
  );
}

// ─── V5 Steps with tools ──────────────────────────────────────────────────────
// One reasoning block (Atlas AI content reasoning) with the steps in the order
// the AI worked. Atlas only says tool calling mustn't show thinking, so a step
// that acts holds an Atlas tool call row; thinking steps stay plain text.
// A web search and the page reads right after it are one step with one
// "Search the web" row: a general description of what was searched and how many
// pages were read, not a row per query or per page. The pages themselves are
// already in the answer's sources.

const isWeb = (s: ReasoningStepData) => s.tool === "web_search" || s.tool === "web_fetch";

type V5Step = { title: string; from: number; to: number; parts: ReasoningStepData[] };

function v5Steps(steps: ReasoningStepData[]): V5Step[] {
  const out: V5Step[] = [];
  steps.forEach((s, i) => {
    const last = out[out.length - 1];
    // Page reads straight after a search belong to that search.
    if (s.tool === "web_fetch" && last && last.parts.some((p) => p.tool === "web_search") && last.to === i - 1) {
      last.parts.push(s);
      last.to = i;
    } else out.push({ title: s.title, from: i, to: i, parts: [s] });
  });
  return out;
}

function V5ToolRow({ step, running }: { step: V5Step; running: boolean }) {
  const { tokens: { semantic: { color } } } = useTheme();
  const muted = color.type.muted.value;
  const [open, setOpen] = useOpenWhileCurrent(running);
  const first = step.parts[0];
  const tool: ToolKind = step.parts.some(isWeb) ? "web_search" : first.tool!;
  let detail: ReactNode;
  if (tool === "web_search") {
    const searched = step.parts.find((p) => p.searchSummary)?.searchSummary ?? step.parts.flatMap((p) => p.queries ?? [])[0];
    const pages = step.parts.flatMap((p) => p.pages ?? []).length;
    const notes = step.parts.map((p) => p.note).filter(Boolean);
    detail = (
      <Stack gap="4px">
        {searched && (
          <Box component="span">
            <Box component="span" sx={{ color: muted }}>Searched for </Box>
            {searched}
          </Box>
        )}
        {pages > 0 && <Box component="span" sx={{ color: muted }}>{`Read ${pages} ${pages === 1 ? "page" : "pages"}.${notes.length ? ` ${notes.join(" ")}` : ""}`}</Box>}
        {!pages && notes.length > 0 && <Box component="span" sx={{ color: muted }}>{notes.join(" ")}</Box>}
      </Stack>
    );
  } else {
    detail = first.text;
  }
  return (
    <AIChatToolCall
      label={AS_BUILT_LABEL[tool]}
      icon={AS_BUILT_ICON[tool]}
      status={running ? "running" : "success"}
      expanded={open}
      onExpandedChange={setOpen}
    >
      {detail}
    </AIChatToolCall>
  );
}

function V5Process({ reasoning, active }: { reasoning: ReasoningData; active: number | null }) {
  const steps = v5Steps(reasoning.steps);
  const activeStep = active === null ? null : steps.findIndex((s) => active >= s.from && active <= s.to);
  return (
    <DemoReasoning
      steps={steps.map((s, i) => ({
        title: s.title,
        detail: s.parts[0].tool ? <V5ToolRow step={s} running={i === activeStep} /> : s.parts[0].text ?? s.title,
      }))}
      intro={reasoning.intro}
      activeIndex={activeStep}
    />
  );
}

// ─── V6 Timeline ──────────────────────────────────────────────────────────────
// What Claude, ChatGPT and Glean converge on: one entry point per answer, with
// the Atlas reasoning title "Reasoning" while working (the steps aren't known in
// advance), then a summary of what was done once the answer lands
// ("Checked your board materials, searched the web and read 2 pages"). Opened, it's one chain in the order the AI worked:
// thinking steps and tool calls side by side at the same level, never nested and
// never split into two blocks. Live, steps appear as they happen and the current
// one is open; when the answer lands the chain folds back to the summary line.
// Built from the Atlas reasoning block (container, thinking steps) and Atlas
// tool call rows (actions), each tool call naming what it searched or read.

/** Title once the answer lands: what was done, built only from tool names and
 *  call counts, which the stream sends even when arguments are redacted. */
function v6Summary(steps: ReasoningStepData[], sources?: Source[]): string {
  const parts: string[] = [];
  // Board materials count when a board-reading tool ran or the answer cites a non-web source.
  const citesBoard = !!sources?.some((src) => src.module !== "Web");
  if (citesBoard || steps.some((s) => s.tool === "file_read")) parts.push("checked your board materials");
  if (steps.some((s) => s.tool === "web_search")) parts.push("searched the web");
  const pages = steps.reduce((n, s) => n + (s.pages?.length ?? 0), 0);
  if (pages) parts.push(`read ${pages} ${pages === 1 ? "page" : "pages"}`);
  if (!parts.length) return `Reasoning (${steps.length} ${steps.length === 1 ? "step" : "steps"})`;
  const text = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return text[0].toUpperCase() + text.slice(1);
}

function V6Process({ reasoning, active, sources }: { reasoning: ReasoningData; active: number | null; sources?: Source[] }) {
  const live = active !== null;
  const shown = live ? reasoning.steps.slice(0, active + 1) : reasoning.steps;
  const [open, setOpen] = useOpenWhileCurrent(live);
  const [openItem, setOpenItem] = useState<number | null>(active);
  useEffect(() => setOpenItem(active), [active]);
  const toggle = (i: number) => (expanded: boolean) => setOpenItem(expanded ? i : null);
  const { tokens: { semantic: { color } } } = useTheme();
  // Atlas tool call labels are 12px muted, reasoning step titles 14px default.
  // One chain needs one style, so tool rows take the step title style.
  const rowLabel = { sx: { fontSize: "14px", lineHeight: "20px", fontWeight: 600, color: color.type.default.value } };
  return (
    <AIChatReasoningBlock
      label={live ? "Reasoning" : v6Summary(shown, sources)}
      description={reasoning.intro}
      slotProps={{
        root: { sx: { mb: "16px" } },
        label: { sx: { fontSize: "14px", lineHeight: "20px" } },
        collapse: { in: open },
        expandButton: { onClick: () => setOpen((v) => !v) },
        content: { sx: { maxWidth: "none", width: "100%", pl: "24px", pt: 0, pb: 0, gap: "16px" } },
        description: { sx: { m: 0, fontSize: "14px", lineHeight: "20px" } },
      }}
    >
      {shown.map((s, i) =>
        s.tool ? (
          <AIChatToolCall
            key={s.title + i}
            label={s.title}
            icon={AS_BUILT_ICON[s.tool]}
            status={i === active ? "running" : "success"}
            expanded={openItem === i}
            onExpandedChange={toggle(i)}
            slotProps={{ label: rowLabel }}
          >
            <StepDetail step={s} />
          </AIChatToolCall>
        ) : (
          <Accordion key={s.title + i} expanded={openItem === i} onChange={(_, e) => toggle(i)(e)}>
            <AccordionSummary
              expandIcon={<ExpandDownIcon size="md" />}
              sx={{
                minHeight: 0,
                p: 0,
                flexDirection: "row",
                justifyContent: "flex-start",
                gap: "8px",
                // Chevron right after the title, like the Atlas tool call rows beside it.
                "& .MuiAccordionSummary-content": { alignItems: "center", gap: "8px", m: 0, flexGrow: 0 },
                "& h3": { m: 0, fontSize: "14px", lineHeight: "20px", fontWeight: 600 },
                "& .MuiAccordionSummary-expandIconWrapper": { m: 0, transform: "none" },
                "&.Mui-expanded .MuiAccordionSummary-expandIconWrapper": { transform: "rotate(180deg)" },
              }}
            >
              {i === active ? <AILoadingIndicator size="md" /> : <CheckedCircleIcon size="md" />}
              <h3>{s.title}</h3>
            </AccordionSummary>
            <AccordionDetails sx={{ padding: "16px 0 0 !important", fontSize: "14px", lineHeight: "20px" }}>
              {s.text ?? s.title}
            </AccordionDetails>
          </Accordion>
        ),
      )}
    </AIChatReasoningBlock>
  );
}

function AnswerProcess({ reasoning, active, sources }: { reasoning: ReasoningData; active: number | null; sources?: Source[] }) {
  const { processView } = useSmartAssist();
  const { tokens: { semantic: { color } } } = useTheme();
  const steps = reasoning.steps;
  const live = active !== null;
  const calls = expandCalls(steps);
  const callsInActive = live ? calls.filter((c) => c.step === active).length : 0;

  // Calls inside one live step go out one after another across the step's time.
  const [sub, setSub] = useState(0);
  useEffect(() => {
    setSub(0);
    if (!live || callsInActive <= 1) return;
    const timers = Array.from({ length: callsInActive - 1 }, (_, j) =>
      setTimeout(() => setSub(j + 1), ((j + 1) * WEB_REASONING_STEP_MS) / callsInActive),
    );
    return () => timers.forEach(clearTimeout);
  }, [active, live, callsInActive]);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // V3 (nested reasoning): every step, tool calls included, inside the reasoning block.
  if (processView === "combined") {
    return (
      <DemoReasoning
        steps={steps.map((s) => ({ title: s.title, detail: <StepDetail step={s} /> }))}
        intro={reasoning.intro}
        activeIndex={active}
      />
    );
  }

  // V5 (steps with tools): one reasoning block, tool steps hold a tool call row.
  if (processView === "steps") return <V5Process reasoning={reasoning} active={active} />;
  // V6 (timeline): one summary line; opened, thinking and tool calls in one chain.
  if (processView === "timeline") return <V6Process reasoning={reasoning} active={active} sources={sources} />;

  const thinking = steps.map((s, i) => ({ s, i })).filter(({ s }) => !s.tool);
  const activeStep = live ? steps[active] : undefined;

  // Thinking: the active step if it's a thinking step; otherwise how many are done.
  const thinkingActive = live && activeStep && !activeStep.tool ? thinking.findIndex((t) => t.i === active) : null;
  const thinkingDone = live && thinkingActive === null ? thinking.filter((t) => t.i < active).length : undefined;

  // Tools: only calls that have started are shown, as Atlas adds a row per call.
  const started = live
    ? calls.filter((c, idx) => c.step < active || (c.step === active && idx - calls.findIndex((x) => x.step === active) <= sub))
    : calls;
  const toolActive = live && activeStep?.tool ? started.length - 1 : null;

  // V4 (as built): the stream in order, with what production sends today.
  if (processView === "asbuilt") {
    return <AsBuiltProcess segments={asBuiltSegments(reasoning, started, active, toolActive)} live={live} />;
  }

  const reasoningBlock = (open: boolean) =>
    (thinking.length > 0 || reasoning.intro) && (
      <DemoReasoning
        steps={thinking.map(({ s }) => ({ title: s.title, detail: <StepDetail step={s} /> }))}
        intro={reasoning.intro}
        activeIndex={thinkingActive}
        completed={thinkingDone}
        initialOpen={open}
      />
    );
  const grouped = groupCalls(started, steps, toolActive);
  const toolGroup = (open: boolean) => <ToolCallGroup calls={grouped.rows} activeIndex={grouped.active} initialOpen={open} />;

  // V1 (Atlas), and V2 while working: two sibling blocks, each collapsing on its own.
  if (live || processView === "atlas") return <>{reasoningBlock(false)}{toolGroup(false)}</>;

  // V2 (compact), finished: one line that opens both blocks, already expanded.
  const parts = [
    thinking.length ? `Reasoning (${thinking.length} ${thinking.length === 1 ? "step" : "steps"})` : reasoning.intro ? "Reasoning" : null,
    grouped.rows.length ? `${grouped.rows.length} tool ${grouped.rows.length === 1 ? "call" : "calls"}` : null,
  ].filter(Boolean);
  if (!parts.length) return null;
  return (
    <Box sx={{ mb: "16px" }}>
      <Stack direction="row" alignItems="center" gap="8px" sx={{ minHeight: "24px" }}>
        <Typography component="span" sx={{ fontSize: "14px", lineHeight: "20px", fontWeight: 600, color: color.type.default.value }}>
          {parts.join(" · ")}
        </Typography>
        <IconButton
          size="small"
          aria-expanded={summaryOpen}
          aria-label={summaryOpen ? "Hide how this answer was made" : "Show how this answer was made"}
          onClick={() => setSummaryOpen((v) => !v)}
          sx={{ p: "2px", borderRadius: "8px", "& svg": { transition: "transform 120ms ease", transform: summaryOpen ? "rotate(180deg)" : "none" } }}
        >
          <ExpandDownIcon size="md" />
        </IconButton>
      </Stack>
      <Collapse in={summaryOpen} unmountOnExit>
        <Box sx={{ pt: "16px", "& > *:last-child": { mb: 0 } }}>
          {reasoningBlock(true)}
          {toolGroup(true)}
        </Box>
      </Collapse>
    </Box>
  );
}

/** Reasoning and tool calls kept on an answer as an audit trail (collapsed). */
export function MessageReasoning({ msg }: { msg: ChatMessage }) {
  if (!msg.reasoning) return null;
  return <AnswerProcess reasoning={msg.reasoning} active={null} sources={msg.sources} />;
}

/** Live reasoning and tool calls while a scripted web search answer is generating; otherwise the default indicator. */
export function PendingReasoning({ fallbackLabel = "Thinking" }: { fallbackLabel?: string }) {
  const { reasoningPending } = useSmartAssist();
  if (!reasoningPending) return <AIChatThinkingIndicator label={fallbackLabel} />;
  return <AnswerProcess reasoning={reasoningPending} active={reasoningPending.active} />;
}

// ─── Offer card ───────────────────────────────────────────────────────────────

/** In-answer offer to search the web when board materials don't have the answer. */
export function WebSearchOfferCard({ msg }: { msg: ChatMessage }) {
  const { tokens: { semantic: { color } } } = useTheme();
  const { respondToWebOffer, isGenerating, orgWebSearchEnabled, processView } = useSmartAssist();
  if (!msg.webOffer) return null;
  // Admin turned web search off: drop offers that haven't been answered yet.
  if (!orgWebSearchEnabled && msg.webOffer === "pending") return null;
  const title = msg.webOfferTitle ?? "Search the web for the SEC rules?";

  if (msg.webOffer !== "pending") {
    // V1 (Claude's native pattern): the offer's question stays as a quiet line and
    // only the buttons go, whatever the director did. A click adds their reply
    // bubble below (and the AI acknowledges it); ignoring adds nothing more.
    if (separateOfferFlow(processView)) {
      return (
        <Typography sx={{ mt: "12px", fontSize: "14px", lineHeight: "20px", color: color.type.muted.value }}>
          {title}
        </Typography>
      );
    }
    // V2/V3: the answer continues in place, and every outcome leaves a marker in it.
    // Declined and ignored read the same: neither led to a search.
    return (
      <Typography role="status" sx={{ mt: "12px", fontSize: "13px", lineHeight: "18px", color: color.type.muted.value }}>
        {msg.webOffer === "accepted" ? "Searched the web." : "Web search wasn't used."}
      </Typography>
    );
  }

  // Atlas AI Callout: tertiary action first, primary last (Figma: Deny · Accept).
  return (
    <AICallout
      aria-label="Search the web"
      aria-live="polite"
      title={title}
      actions={
        <>
          <Button variant="text" size="xsmall" disabled={isGenerating} onClick={() => respondToWebOffer(msg.id, false)}>
            Not now
          </Button>
          <Button variant="contained" size="xsmall" disabled={isGenerating} onClick={() => respondToWebOffer(msg.id, true)}>
            Search the web
          </Button>
        </>
      }
    >
      {msg.webOfferDescription ? `${msg.webOfferDescription} ` : ""}Only the search terms leave Diligent. Your board materials and this conversation stay private.
    </AICallout>
  );
}

// ─── Continue in place (V2/V3) ────────────────────────────────────────────────

/** Answer blocks, with the offer acknowledgement in front in V1 only. */
export function useAnswerBlocks(msg: ChatMessage): RichBlock[] | undefined {
  const { processView } = useSmartAssist();
  if (!msg.richContent) return undefined;
  return separateOfferFlow(processView) && msg.offerAck ? [{ type: "p", spans: [msg.offerAck] }, ...msg.richContent] : msg.richContent;
}

/** True when a message renders inside its offer message instead of on its own. */
export function useRendersInPlace(msg: ChatMessage): boolean {
  const { processView } = useSmartAssist();
  return !separateOfferFlow(processView) && !!msg.continuesOffer;
}

/** V2/V3: the web part of the answer, rendered inside the offer message below its marker. */
export function OfferContinuation({ msg, bodyFontSize }: { msg: ChatMessage; bodyFontSize?: string }) {
  const { processView, messages, isGenerating, continuingOfferId } = useSmartAssist();
  if (separateOfferFlow(processView) || msg.webOffer !== "accepted") return null;
  if (isGenerating && continuingOfferId === msg.id) return <Box sx={{ mt: "16px" }}><PendingReasoning /></Box>;
  const next = messages.find((m) => m.continuesOffer === msg.id);
  if (!next) return null;
  return (
    <Box sx={{ mt: "16px" }}>
      <MessageReasoning msg={next} />
      {next.richContent && <RichAIMessageContent blocks={next.richContent} sources={next.sources} messageId={next.id} bodyFontSize={bodyFontSize} />}
      {next.sources && next.sources.length > 0 && <SourcesBlock sources={next.sources} messageId={next.id} />}
    </Box>
  );
}

/** The answer's rich content, with the V1-only acknowledgement in front. */
export function AnswerBlocks({ msg, bodyFontSize }: { msg: ChatMessage; bodyFontSize?: string }) {
  const blocks = useAnswerBlocks(msg);
  if (!blocks) return null;
  return <RichAIMessageContent blocks={blocks} sources={msg.sources} messageId={msg.id} bodyFontSize={bodyFontSize} />;
}
