'use client';

import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export const TAB_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
};

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerListProps {
  children: ReactNode;
  className?: string;
  role?: string;
  'aria-label'?: string;
}

export function StaggerList({
  children,
  className,
  role,
  'aria-label': ariaLabel,
}: StaggerListProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      role={role}
      aria-label={ariaLabel}
      initial={prefersReducedMotion ? false : 'hidden'}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.045,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      variants={
        prefersReducedMotion
          ? undefined
          : {
              hidden: { opacity: 0, y: 10 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.24, ease: EASE_OUT_EXPO },
              },
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface SlidingTabPillProps {
  layoutId: string;
  className?: string;
}

export function SlidingTabPill({ layoutId, className }: SlidingTabPillProps) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={TAB_SPRING}
      aria-hidden="true"
      className={className}
    />
  );
}

interface InteractiveWalletTiltProps {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

/**
 * Pointer-reactive 3D tilt card with saffron-gold foil shimmer overlay.
 * Uses GPU-composited `transform` and `opacity` only, and disables tilt/shimmer
 * automatically when `prefers-reduced-motion: reduce` is enabled.
 */
export function InteractiveWalletTilt({
  children,
  className = '',
  maxTiltDeg = 7,
}: InteractiveWalletTiltProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawFoilX = useMotionValue(0);
  const rawFoilY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 24, mass: 0.6 });
  const foilX = useSpring(rawFoilX, { stiffness: 220, damping: 26 });
  const foilY = useSpring(rawFoilY, { stiffness: 220, damping: 26 });

  const tiltTransform = useMotionTemplate`perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  const foilTransform = useMotionTemplate`translate3d(${foilX}%, ${foilY}%, 0) rotate(18deg)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    const nx = (px - 0.5) * 2; // -1 to 1
    const ny = (py - 0.5) * 2; // -1 to 1

    rawRotateX.set(-ny * maxTiltDeg);
    rawRotateY.set(nx * maxTiltDeg);
    rawFoilX.set(nx * 28);
    rawFoilY.set(ny * 20);
  };

  const handleMouseEnter = () => {
    if (!prefersReducedMotion) {
      setHovered(true);
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawFoilX.set(0);
    rawFoilY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={
        prefersReducedMotion
          ? undefined
          : {
              transform: tiltTransform,
              transformStyle: 'preserve-3d',
            }
      }
      className={`relative will-change-transform ${className}`}
    >
      {children}

      {/* Moving saffron-gold foil shimmer overlay (transform + opacity only) */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        >
          <motion.div
            style={{
              transform: foilTransform,
              opacity: hovered ? 0.42 : 0,
              background:
                'linear-gradient(115deg, transparent 22%, rgba(224,164,68,0.12) 38%, rgba(255,228,163,0.42) 50%, rgba(224,164,68,0.12) 62%, transparent 78%)',
            }}
            className="absolute -inset-[45%] transition-opacity duration-300"
          />
        </div>
      )}
    </motion.div>
  );
}
