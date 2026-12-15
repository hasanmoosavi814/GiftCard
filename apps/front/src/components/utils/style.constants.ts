export const FOCUS_STYLE =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export const BUTTON_STYLE = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-sm px-5 text-base font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_STYLE}`;

export const MAIN_BUTTON_STYLE =
  "bg-primary text-primary-foreground hover:bg-mid-primary";

export const QUIET_BUTTON_STYLE =
  "border border-darkest-gray text-primary hover:bg-light-gray";

export const TEXT_LINK_STYLE = `rounded-sm font-medium underline underline-offset-4 ${FOCUS_STYLE}`;

export const PANEL_STYLE =
  "rounded-theme flex flex-col gap-4 border border-border-gray p-5 md:p-6";

export const PANEL_TITLE_STYLE = "text-xl font-bold";
