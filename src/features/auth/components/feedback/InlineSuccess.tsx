'use client';
// src/features/auth/components/feedback/InlineSuccess.tsx
// Inline positive confirmation line (Task 7), e.g. "Email verified" under
// a field. Polite role="status" so it is announced without interrupting.

import React from 'react';
import { InlineMessage, type InlineMessageProps } from './InlineMessage';

export type InlineSuccessProps = Omit<InlineMessageProps, 'tone'>;

export function InlineSuccess(props: InlineSuccessProps) {
  return <InlineMessage tone="success" {...props} />;
}

export default InlineSuccess;
