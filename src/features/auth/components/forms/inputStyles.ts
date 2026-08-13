// src/features/auth/components/forms/inputStyles.ts
// Single source of truth for auth control styling — every input
// component reuses these classes so no component re-declares them
// (CLAUDE.md rule: no duplicated CSS). Built exclusively from design
// tokens via the @theme bridge (globals.css):
//   h-11                      → 44px target (AU-4 §5.2)
//   rounded-md / border-border → --radius-md / --border-default
//   bg-input / text-foreground → --bg-input / --text-primary
//   text-sm                   → 14px (matches --text-base)
//   placeholder:text-muted-foreground → --text-muted
// Focus is not duplicated here — the global :focus-visible rule
// (foundation-utilities.css) already draws the app-wide indigo ring;
// this adds only a border-color affordance (focus:border-accent-foreground).

export const AUTH_INPUT_CLASS = [
  'h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground',
  'placeholder:text-muted-foreground',
  'transition-colors duration-150 ease-out',
  'focus:border-accent-foreground',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

/** Multi-line variant (AU-4 §5.11): vertical resize allowed, roomier padding. */
export const AUTH_TEXTAREA_CLASS = [
  AUTH_INPUT_CLASS,
  'min-h-28 resize-y py-2.5 leading-relaxed',
].join(' ');

/** Native checkbox (AU-4 §5.10) — accent-color ties the check to the indigo accent. */
export const AUTH_CHECKBOX_CLASS = 'h-4 w-4 cursor-pointer accent-[var(--accent-primary)]';

/**
 * OTP digit box (FI-A4 Task 1). Square, center-aligned, large digit — the
 * reusable code-entry control (components/otp/OtpVerification.tsx) applies it
 * to every one of its {length} boxes so the boxes and the standard inputs share
 * the same token language (--radius-md, --border-default, --bg-input, etc.).
 * Same focus/disabled affordances as AUTH_INPUT_CLASS; `tabular-nums` keeps the
 * digits from jittering as the code is typed.
 */
export const OTP_INPUT_CLASS = [
  'h-12 w-11 rounded-md border border-border bg-input text-center text-lg font-semibold text-foreground',
  'tabular-nums',
  'transition-colors duration-150 ease-out',
  'focus:border-accent-foreground',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');
