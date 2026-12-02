import { useState, type ReactElement, type ReactNode } from "react";
import { Avatar, Box, Stack, Tooltip, Typography, useTheme } from "@mui/material";
import BookIcon from "@diligentcorp/atlas-react-bundle/icons/Book";
import DocumentIcon from "@diligentcorp/atlas-react-bundle/icons/Document";
import LanguageIcon from "@diligentcorp/atlas-react-bundle/icons/Language";
import NewsAnalyticsIcon from "@diligentcorp/atlas-react-bundle/icons/NewsAnalytics";
import PdfFileIcon from "@diligentcorp/atlas-react-bundle/icons/PdfFile";
import { sourceKind, type Source } from "../../data/mockData.js";

/** Icon for a source's type: globe, news, PDF, book or document. */
export function SourceTypeIcon({ source }: { source: Source }): ReactElement {
  switch (sourceKind(source)) {
    case "news":
      return <NewsAnalyticsIcon size="md" aria-hidden />;
    case "document":
      return <PdfFileIcon size="md" aria-hidden />;
    case "book":
      return <BookIcon size="md" aria-hidden />;
    case "doc":
      return <DocumentIcon size="md" aria-hidden />;
    default:
      return <LanguageIcon size="md" aria-hidden />;
  }
}

// No inverse-muted type token exists for the dark tooltip surface (only type.inverse), so soften the inherited colour with opacity.
const mutedOpacity = 0.8;

function Clamp({ lines, children, ...rest }: { lines: number; children: ReactNode; variant: "textSm" | "textMd"; emphasis?: boolean; muted?: boolean }) {
  const { emphasis, muted, variant } = rest;
  return (
    <Typography
      variant={variant}
      sx={({ tokens }) => ({
        color: "inherit",
        opacity: muted ? mutedOpacity : 1,
        fontWeight: emphasis ? tokens.semantic.fontWeight.emphasis.value : undefined,
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        WebkitLineClamp: lines,
        overflow: "hidden",
        overflowWrap: "anywhere",
      })}
    >
      {children}
    </Typography>
  );
}

function Favicon({ source }: { source: Source }) {
  const [failed, setFailed] = useState(false);
  return (
    <Avatar
      variant="rounded"
      alt=""
      src={failed || !source.site ? undefined : `https://www.google.com/s2/favicons?domain=${source.site}&sz=32`}
      imgProps={{ onError: () => setFailed(true) }}
      sx={({ tokens }) => ({
        width: tokens.semantic.iconSize.md.value,
        height: tokens.semantic.iconSize.md.value,
        flexShrink: 0,
        backgroundColor: "transparent",
        color: "inherit",
      })}
    >
      <SourceTypeIcon source={source} />
    </Avatar>
  );
}

function TooltipBody({ source }: { source: Source }) {
  const kind = sourceKind(source);
  const isWeb = kind === "page" || kind === "news" || kind === "document";
  const excerptLines = Number(useTheme().tokens.component.tooltip.content.lineClamp.value);

  if (isWeb) {
    return (
      <Stack gap={0.5}>
        {source.site && (
          <Stack direction="row" alignItems="center" gap={1}>
            <Favicon source={source} />
            <Clamp variant="textSm" muted lines={1}>{source.site}</Clamp>
          </Stack>
        )}
        <Clamp variant="textMd" emphasis lines={2}>{source.title}</Clamp>
        {source.published && <Clamp variant="textSm" muted lines={1}>Published {source.published}</Clamp>}
        {source.snippet && (
          <Clamp variant="textSm" lines={excerptLines}>{source.snippet}</Clamp>
        )}
      </Stack>
    );
  }

  const heading = kind === "book" && source.book ? `${source.book} – ${source.title}` : source.title;
  const dateRow =
    kind === "book"
      ? source.meetingDate && `Meeting ${source.meetingDate}`
      : source.published && `Published ${source.published}`;
  return (
    <Stack gap={0.5}>
      <Clamp variant="textMd" emphasis lines={2}>{heading}</Clamp>
      {source.page && <Clamp variant="textMd" muted lines={1}>Page {source.page}</Clamp>}
      {dateRow && <Clamp variant="textMd" muted lines={1}>{dateRow}</Clamp>}
    </Stack>
  );
}

/**
 * Hover and focus tooltip for a citation chip, shaped by the source type.
 * Web types link to the page in a new tab; books and documents call `onOpen`.
 */
export function SourceTooltip({
  source,
  children,
  onOpen,
}: {
  source: Source;
  children: ReactElement;
  onOpen?: () => void;
}) {
  const kind = sourceKind(source);
  const isWeb = kind === "page" || kind === "news" || kind === "document";

  const content = isWeb ? (
    <Box
      component="a"
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      sx={{ display: "block", color: "inherit", textDecoration: "none" }}
    >
      <TooltipBody source={source} />
    </Box>
  ) : (
    <Box
      component={onOpen ? "button" : "div"}
      type={onOpen ? "button" : undefined}
      onClick={onOpen}
      sx={{
        display: "block",
        width: "100%",
        p: 0,
        border: 0,
        background: "none",
        font: "inherit",
        color: "inherit",
        textAlign: "left",
        cursor: onOpen ? "pointer" : "default",
      }}
    >
      <TooltipBody source={source} />
    </Box>
  );

  return (
    <Tooltip
      title={content}
      placement="top"
      enterDelay={300}
      leaveDelay={150}
    >
      {children}
    </Tooltip>
  );
}
