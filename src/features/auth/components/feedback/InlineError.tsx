'use client';
// src/features/auth/components/feedback/InlineError.tsx
// Inline field-level error (Task 7). Announced assertively (role="alert");
// used by AuthField's error slot, which also wires it into the field's
// single aria-describedby and sets aria-invalid on the control.

import React from 'react';
import { InlineMessage, type InlineMessageProps } from './InlineMessage';

export type InlineErrorProps = Omit<InlineMessageProps, 'tone'>;

export function InlineError(props: InlineErrorProps) {
  return <InlineMessage tone="error" {...props} />;
}

export default InlineError;
