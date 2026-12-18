'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT_EXPO } from './MotionPrimitives';

/**
 * Instant, non-blocking top hairline saffron-gold progress shimmer bar.
 * Animates smoothly for ~550ms on initial load and route transitions, then fades
 * out cleanly without ever blocking interaction or visibility.
 */
export function CinematicLoader() {
  const pathname = usePathname() || '/';
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    setRunKey((k) => k + 1);
    setVisible(true);

    const durationMs = prefersReducedMotion ? 160 : 550;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, durationMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [pathname, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={`route-shimmer-${runKey}`}
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.22, ease: 'easeOut' } }}
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden"
        >
          <motion.div
            initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: prefersReducedMotion ? 0.12 : 0.52,
              ease: EASE_OUT_EXPO,
            }}
            style={{ transformOrigin: '0% 50%' }}
            className="relative h-full w-full bg-gradient-to-r from-[#8C2D19] via-[#E0A444] to-[#C88A2E] dark:from-[#B8432A] dark:via-[#F3C669] dark:to-[#E0A444]"
          >
            {!prefersReducedMotion && (
              <span className="hairline-shimmer-sweep absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFF6DC]/90 to-transparent" />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
