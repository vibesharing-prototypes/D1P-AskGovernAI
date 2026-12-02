import { Chip, Tooltip, useTheme } from "@mui/material";
import LanguageIcon from "@diligentcorp/atlas-react-bundle/icons/Language";
import CheckedIcon from "@diligentcorp/atlas-react-bundle/icons/Checked";

// MVP entry point: web search is the only tool, so it sits in the composer as one
// toggle instead of a one-item Tools menu. Uses the Atlas selectable chip pattern
// (outlined chip + ChipPresets.selected + check icon) so on and off read differently
// by fill, icon and label, not by color alone.
export default function WebSearchToggleButton({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  const { presets: { ChipPresets } } = useTheme();

  return (
    <Tooltip
      title={enabled ? "Answers can include reputable public sources. Select to turn off." : "Include reputable public sources in answers"}
      placement="top"
    >
      <Chip
        variant="outlined"
        clickable
        role="button"
        aria-pressed={enabled}
        icon={enabled ? <CheckedIcon /> : <LanguageIcon />}
        label="Web search"
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        onFocus={(e) => e.stopPropagation()}
        sx={{ alignSelf: "center", ...(enabled && ChipPresets.selected.sx) }}
      />
    </Tooltip>
  );
}
