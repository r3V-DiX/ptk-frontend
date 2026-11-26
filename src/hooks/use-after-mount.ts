'use client';

import { useEffect, useState } from 'react';

/** False on the first paint, true from the next frame. Lets CSS transitions run from their start value. */
export function useAfterMount(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return ready;
}
