'use client';
// src/features/auth/components/feedback/InlineWarning.tsx
// Inline caution line (Task 7), e.g. "This will log you out of other
// devices" — consequences that are not errors. Polite role="status".

import React from 'react';
import { InlineMessage, type InlineMessageProps } from './InlineMessage';

export type InlineWarningProps = Omit<InlineMessageProps, 'tone'>;

export function InlineWarning(props: InlineWarningProps) {
  return <InlineMessage tone="warning" {...props} />;
}

export default InlineWarning;
