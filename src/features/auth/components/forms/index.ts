// src/features/auth/components/forms/index.ts
// Auth input components (Task 3) — each builds on the shared control styles
// (inputStyles.ts) and the field anatomy primitives (../fields).
//
// FI-A5.2C-P2 (passwordless): the Task 4 password-experience UI
// (PasswordField, CapsLockIndicator, PasswordStrengthIndicator,
// PasswordRequirements) was deleted — Pentoolkit is passwordless, so no
// consumer remains.

export { AUTH_INPUT_CLASS, AUTH_TEXTAREA_CLASS, AUTH_CHECKBOX_CLASS, OTP_INPUT_CLASS } from './inputStyles';

export { AuthInput } from './AuthInput';
export type { AuthInputProps } from './AuthInput';

export { EmailField } from './EmailField';
export type { EmailFieldProps } from './EmailField';

export { BusinessEmailField } from './BusinessEmailField';

export { SearchField } from './SearchField';
export type { SearchFieldProps } from './SearchField';

export { TextareaField } from './TextareaField';
export type { TextareaFieldProps } from './TextareaField';

export { CheckboxField } from './CheckboxField';
export type { CheckboxFieldProps } from './CheckboxField';

export { SelectField } from './SelectField';
export type { SelectFieldProps, SelectOption } from './SelectField';

export { RememberMeField } from './RememberMeField';
