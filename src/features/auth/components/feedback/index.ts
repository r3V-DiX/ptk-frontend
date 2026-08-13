// src/features/auth/components/feedback/index.ts
// Feedback components (Task 7) — inline one-line messages, block-level
// form alerts, validation summaries, empty states, and compact field
// success/loading indicators. All pure presentation: tokens only, no
// validation or auth logic.

export { InlineMessage } from './InlineMessage';
export type { InlineMessageProps, InlineTone } from './InlineMessage';

export { InlineError } from './InlineError';
export type { InlineErrorProps } from './InlineError';

export { InlineSuccess } from './InlineSuccess';
export type { InlineSuccessProps } from './InlineSuccess';

export { InlineWarning } from './InlineWarning';
export type { InlineWarningProps } from './InlineWarning';

export { FormAlert } from './FormAlert';
export type { FormAlertProps, FormAlertVariant } from './FormAlert';

export { ValidationSummary } from './ValidationSummary';
export type { ValidationSummaryProps, ValidationError } from './ValidationSummary';

export { EmptyFieldState } from './EmptyFieldState';
export type { EmptyFieldStateProps } from './EmptyFieldState';

export { FieldSuccess } from './FieldSuccess';
export type { FieldSuccessProps } from './FieldSuccess';

export { FieldLoading } from './FieldLoading';
export type { FieldLoadingProps } from './FieldLoading';
