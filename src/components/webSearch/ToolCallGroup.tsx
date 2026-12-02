import { useEffect, useState, type ReactNode } from "react";
import { Box, CircularProgress, Collapse, IconButton, Stack, Typography, useTheme } from "@mui/material";
import SearchIcon from "@diligentcorp/atlas-react-bundle/icons/Search";
import LanguageIcon from "@diligentcorp/atlas-react-bundle/icons/Language";
import FileIcon from "@diligentcorp/atlas-react-bundle/icons/File";
import ExpandDownIcon from "@diligentcorp/atlas-react-bundle/icons/ExpandDown";
import type { ToolKind } from "../../data/web-search-scenario.js";

// Atlas AI tool calling (Figma "Tool calling", Confluence "AI tool calling").
// Not yet built in Atlas React, so composed here from Atlas icons, tokens and
// MUI primitives. A sibling of the AI content reasoning block, never nested in it.
//
// Group: "N tool calls" header with a spinner while any call runs; open while
// running, collapsed to one reopenable row once every call has finished.
// Rows: tool icon, plain-language name, chevron; each row expands on its own.
// The running row is open so its details show live; finished rows collapse.

const TOOL_ICON: Record<ToolKind, ReactNode> = {
  web_search: <SearchIcon size="md" />,
  web_fetch: <LanguageIcon size="md" />,
  file_read: <FileIcon size="md" />,
};

export interface ToolCallItem {
  tool: ToolKind;
  name: string;
  detail: ReactNode;
}

function ChevronButton({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
  return (
    <IconButton
      size="small"
      aria-expanded={open}
      aria-label={label}
      onClick={onClick}
      sx={{ p: "2px", borderRadius: "8px", "& svg": { transition: "transform 120ms ease", transform: open ? "rotate(180deg)" : "none" } }}
    >
      <ExpandDownIcon size="md" />
    </IconButton>
  );
}

export default function ToolCallGroup({
  calls,
  activeIndex,
  initialOpen = false,
}: {
  /** Calls made so far, in order. Calls not started yet aren't passed. */
  calls: ToolCallItem[];
  /** Index of the call in progress, or null when no call is running. */
  activeIndex: number | null;
  /** Open the group when it mounts, even if no call is running. */
  initialOpen?: boolean;
}) {
  const { tokens: { semantic: { color } } } = useTheme();
  const running = activeIndex !== null;
  const [groupOpen, setGroupOpen] = useState(running || initialOpen);
  const [openRows, setOpenRows] = useState<Set<number>>(new Set(running ? [activeIndex] : []));

  // The running call is open; finished calls collapse; the group collapses when all are done.
  useEffect(() => {
    setOpenRows(new Set(activeIndex !== null ? [activeIndex] : []));
    setGroupOpen(activeIndex !== null || initialOpen);
  }, [activeIndex]);

  if (!calls.length) return null;
  const label = `${calls.length} tool ${calls.length === 1 ? "call" : "calls"}`;
  const toggleRow = (i: number) =>
    setOpenRows((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });

  return (
    <Box sx={{ mb: "16px" }} role="group" aria-label={label}>
      <Stack direction="row" alignItems="center" gap="8px" sx={{ minHeight: "24px" }}>
        <Typography component="span" sx={{ fontSize: "14px", lineHeight: "20px", fontWeight: 600, color: color.type.default.value }}>
          {label}
        </Typography>
        {running ? (
          <CircularProgress size={16} thickness={5} aria-label="Running" sx={{ color: color.type.muted.value }} />
        ) : (
          <ChevronButton open={groupOpen} label={groupOpen ? "Hide tool calls" : "Show tool calls"} onClick={() => setGroupOpen((v) => !v)} />
        )}
      </Stack>
      <Collapse in={groupOpen}>
        <Stack
          gap="12px"
          sx={{ mt: "16px", pl: "16px", borderLeft: "1px solid", borderColor: color.outline.default.value }}
        >
          {calls.map((call, i) => {
            const isRunning = i === activeIndex;
            const open = openRows.has(i);
            return (
              <Box key={call.name + i}>
                <Stack direction="row" alignItems="center" gap="8px">
                  <Box sx={{ display: "flex", color: color.type.default.value }}>{TOOL_ICON[call.tool]}</Box>
                  <Typography
                    component="h3"
                    sx={{ m: 0, fontSize: "14px", lineHeight: "20px", fontWeight: 600, color: isRunning ? color.type.muted.value : color.type.default.value }}
                  >
                    {call.name}
                  </Typography>
                  <ChevronButton open={open} label={open ? `Hide ${call.name} details` : `Show ${call.name} details`} onClick={() => toggleRow(i)} />
                </Stack>
                <Collapse in={open}>
                  <Box sx={{ pt: "8px", pl: "28px", fontSize: "14px", lineHeight: "20px", color: color.type.default.value }}>
                    {call.detail}
                  </Box>
                </Collapse>
              </Box>
            );
          })}
        </Stack>
      </Collapse>
    </Box>
  );
}
