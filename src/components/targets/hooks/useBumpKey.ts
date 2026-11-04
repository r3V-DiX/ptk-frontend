'use client';

import { useState } from 'react';

/** Returns a number that increments each time `value` changes (0 until then), for replaying a CSS bump. */
export function useBumpKey(value: number | null): number {
    const [prev, setPrev] = useState(value);
    const [bump, setBump] = useState(0);
    if (prev !== value) {
        setPrev(value);
        if (prev !== null) setBump(b => b + 1);
    }
    return bump;
}
