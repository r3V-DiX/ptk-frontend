'use client';
// src/features/targets/components/overview/CountValue.tsx
// A number that counts up on first paint. The animated text is hidden from assistive tech; the final value is read instead.

import { useCountUp } from '@/hooks/use-count-up';
import { safeCount } from './overview-helpers';

interface CountValueProps {
    value: number;
    suffix?: string;
    durationMs?: number;
    delayMs?: number;
}

export function CountValue({ value, suffix = '', durationMs = 900, delayMs = 0 }: CountValueProps) {
    const final = safeCount(value);
    const shown = useCountUp(final, durationMs, delayMs);
    return (
        <>
            <span aria-hidden="true">{shown}{suffix}</span>
            <span className="sr-only">{final}{suffix}</span>
        </>
    );
}
