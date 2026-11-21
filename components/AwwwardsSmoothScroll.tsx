'use client';

import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { motion, useMotionValue, useSpring } from 'motion/react';

declare global {
  interface Window {
    __hilalLenis?: Lenis;
  }
}

type CursorMode = 'default' | 'interactive' | 'media';

export function AwwwardsSmoothScroll() {
  const [cursorEnabled, setCursorEnabled] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorMode, setCursorMode] = useState<CursorMode>('default');
  const [cursorLabel, setCursorLabel] = useState('');

  const visibleRef = useRef(false);
  const modeRef = useRef<CursorMode>('default');
  const labelRef = useRef('');

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const ringX = useSpring(rawX, { stiffness: 360, damping: 30, mass: 0.4 });
  const ringY = useSpring(rawY, { stiffness: 360, damping: 30, mass: 0.4 });

  // Lenis buttery Awwwards inertia scroll on desktop fine-pointer only
  // (Touch devices keep native 120Hz hardware-accelerated momentum scrolling.)
  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia?.('(pointer: fine) and (hover: hover)').matches;
    if (reducedMotion || !finePointer) return;

    const lenis = new Lenis({
      duration: 0.78,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1.05,
    });

    window.__hilalLenis = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };

    const startRaf = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(raf);
      }
    };

    const stopRaf = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopRaf();
      } else {
        startRaf();
      }
    };

    startRaf();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      stopRaf();
      if (window.__hilalLenis === lenis) {
        delete window.__hilalLenis;
      }
      lenis.destroy();
    };
  }, []);

  // Desktop fine-pointer editorial magnetic cursor halo (zero per-pixel React state updates)
  useEffect(() => {
    const finePointer = window.matchMedia?.('(pointer: fine) and (hover: hover)').matches;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    const enableId = window.requestAnimationFrame(() => setCursorEnabled(true));

    const handleMove = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      if (!visibleRef.current) {
        visibleRef.current = true;
        setCursorVisible(true);
      }
    };

    const handleOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      let nextMode: CursorMode = 'default';
      let nextLabel = '';

      const mediaEl = target.closest<HTMLElement>('[data-cursor]');
      if (mediaEl) {
        nextMode = 'media';
        nextLabel = mediaEl.dataset.cursor || 'İNCELE';
      } else if (target.closest('a, button, input, select, textarea, [role="button"]')) {
        nextMode = 'interactive';
      }

      if (nextMode !== modeRef.current) {
        modeRef.current = nextMode;
        setCursorMode(nextMode);
      }
      if (nextLabel !== labelRef.current) {
        labelRef.current = nextLabel;
        setCursorLabel(nextLabel);
      }
    };

    const handleLeave = () => {
      if (visibleRef.current) {
        visibleRef.current = false;
        setCursorVisible(false);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerover', handleOver, { passive: true });
    document.addEventListener('pointerleave', handleLeave);

    return () => {
      window.cancelAnimationFrame(enableId);
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerover', handleOver);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, [rawX, rawY]);

  if (!cursorEnabled) return null;

  const isMedia = cursorMode === 'media';
  const isInteractive = cursorMode === 'interactive';
  const scale = isMedia ? 1 : isInteractive ? 0.59 : 0.32;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        x: ringX,
        y: ringY,
        translateX: '-50%',
        translateY: '-50%',
      }}
      animate={{
        scale,
        opacity: cursorVisible ? 1 : 0,
        backgroundColor: isMedia
          ? 'rgba(135, 18, 37, 0.88)'
          : isInteractive
            ? 'rgba(184, 27, 53, 0.14)'
            : 'rgba(184, 27, 53, 0.04)',
        borderColor: isMedia
          ? 'rgba(233, 209, 192, 0.85)'
          : isInteractive
            ? 'rgba(184, 27, 53, 0.72)'
            : 'rgba(168, 24, 48, 0.42)',
      }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed top-0 left-0 z-[95] hidden lg:flex w-[68px] h-[68px] items-center justify-center rounded-full border will-change-transform shadow-[0_8px_24px_-6px_rgba(135,18,37,0.35)]"
    >
      {isMedia && cursorLabel ? (
        <span className="text-[9px] font-semibold tracking-[0.14em] text-[#FFF8F2] select-none">
          {cursorLabel}
        </span>
      ) : (
        <span
          className={`rounded-full ${
            isInteractive ? 'w-2.5 h-2.5 bg-[#B81B35]' : 'w-2.5 h-2.5 bg-[#A81830]/75'
          }`}
        />
      )}
    </motion.div>
  );
}
