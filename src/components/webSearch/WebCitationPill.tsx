import { Box, useTheme } from "@mui/material";
import ExternalLinkIcon from "@diligentcorp/atlas-react-bundle/icons/ExternalLink";
import type { Source } from "../../data/mockData.js";
import { SourceTooltip } from "../sources/SourceTooltip.js";

// Inline web citation. Unlike board-material citations (numbered badge → preview
// panel), a web citation shows the domain only (never the page title) with an
// external-link mark and opens the page in a new browser tab. Hover or focus shows
// the source-type tooltip (SourceTooltip). The chip itself stays the keyboard link.

export default function WebCitationPill({ source }: { source: Source }) {
  const { tokens: { semantic: { color } } } = useTheme();

  return (
    <SourceTooltip source={source}>
      <Box
        component="a"
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Source: ${source.site}, ${source.title}. Opens in a new tab.`}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: "3px",
          height: "18px",
          px: "6px",
          mx: "2px",
          borderRadius: "9999px",
          backgroundColor: color.action.secondary.variant.value,
          color: color.action.secondary.onSecondary.value,
          fontSize: "11px",
          lineHeight: 1,
          fontWeight: 500,
          letterSpacing: "0.2px",
          verticalAlign: "middle",
          textDecoration: "none",
          whiteSpace: "nowrap",
          transition: "background-color 0.1s ease, box-shadow 0.1s ease",
          "&:hover, &:focus-visible": {
            backgroundColor: color.action.secondary.hoverFill.value,
            boxShadow: `inset 0 0 0 1px ${color.action.secondary.outline.value}`,
          },
          "& svg": { width: "12px", height: "12px", flexShrink: 0 },
        }}
      >
        {source.site}
        <ExternalLinkIcon size="md" />
      </Box>
    </SourceTooltip>
  );
}
