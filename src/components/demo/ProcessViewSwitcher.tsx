import { FormControl, ListItemText, MenuItem, Select } from "@mui/material";
import { useSmartAssist, type ProcessView } from "../../context/SmartAssistContext.js";

// Prototype version switcher in the full screen chat header (Atlas Dropdown).
// Changes how an answer shows the AI's work; already-sent answers re-render too,
// so the same conversation can be compared in both versions.
const VERSIONS: { value: ProcessView; label: string; description: string }[] = [
  { value: "atlas", label: "V1 Atlas", description: "Reasoning and tool calls as separate blocks, per the Atlas docs" },
  { value: "compact", label: "V2 Compact", description: "Folds into one summary line once the answer lands" },
  { value: "combined", label: "V3 Nested reasoning", description: "Every step, tool calls included, inside the reasoning block" },
  { value: "asbuilt", label: "V4 As built", description: "What the Agentic Fabric stream supports today: stream order, no call details" },
  { value: "steps", label: "V5 Steps with tools", description: "One reasoning block in true order; tool steps hold one tool call row" },
  { value: "timeline", label: "V6 Timeline", description: "One summary line; opened, thinking and tool calls in one chain, in order" },
];

export default function ProcessViewSwitcher() {
  const { processView, setProcessView } = useSmartAssist();
  return (
    <FormControl>
      <Select
        value={processView}
        onChange={(e) => setProcessView(e.target.value as ProcessView)}
        inputProps={{ "aria-label": "Prototype version" }}
        renderValue={(v) => VERSIONS.find((x) => x.value === v)?.label}
        MenuProps={{ anchorOrigin: { vertical: "bottom", horizontal: "right" }, transformOrigin: { vertical: "top", horizontal: "right" } }}
        sx={{ minWidth: 200 }}
      >
        {VERSIONS.map((v) => (
          <MenuItem key={v.value} value={v.value}>
            <ListItemText primary={v.label} secondary={v.description} />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
