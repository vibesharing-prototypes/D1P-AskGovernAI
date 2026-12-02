// MVP composer scope. Hidden, not deleted: flip a flag to bring a control back.
export const COMPOSER_FEATURES = {
  attachFile: false,
  // Auto-scoping answers to the open book ("This book" chip). Not in the MVP.
  bookScope: false,
  voiceInput: false,
  // Tools menu items other than web search (also gates the "/" skills menu).
  searchScopeTool: false,
  skillsTool: false,
  insightsTool: false,
  // How web search is turned on:
  // "direct" = a single Web search toggle button in the composer (MVP),
  // "menu"   = the Tools menu with a Search the web switch inside.
  webSearchEntry: "direct" as "direct" | "menu",
};

export const hasOtherTools =
  COMPOSER_FEATURES.searchScopeTool || COMPOSER_FEATURES.skillsTool || COMPOSER_FEATURES.insightsTool;

// Prototype chrome outside the composer. Hidden, not deleted.
export const PROTOTYPE_FEATURES = {
  // Replaced by the version switcher in the full screen chat header.
  presentationNotes: false,
  // Regenerate action (and its divider) under each AI answer. Not confirmed for the MVP.
  regenerate: false,
};
