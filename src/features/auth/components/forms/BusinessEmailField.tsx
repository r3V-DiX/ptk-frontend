'use client';
// src/features/auth/components/forms/BusinessEmailField.tsx
// Enterprise-signup email preset (AU-3 §6.20 "Business email"): label
// "Business email" and a hint noting company-domain expectations. No
// domain validation lives here — that is auth/business logic and stays
// out of scope this sprint; the hint is informational only.

import { EmailField, type EmailFieldProps } from './EmailField';

export function BusinessEmailField({ hint = 'Use a company email — personal domains are not eligible for enterprise plans.', ...props }: EmailFieldProps) {
  return <EmailField label="Business email" hint={hint} {...props} />;
}

export default BusinessEmailField;
