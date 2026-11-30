'use client';

import { useCallback, useLayoutEffect, useRef, type TouchEvent } from 'react';
import { SETTLE, isSettled, rubberband, springAt } from '@/lib/spring';
import { LOCK_PX, lockAxis, recentSamples, releaseTarget, velocityOf, type Sample } from '@/lib/swipe';

// A swipe that starts in a text field or in something that scrolls sideways belongs to that element.
function ownsSwipe(target: EventTarget | null): boolean {
  for (let node = target instanceof Element ? target : null; node; node = node.parentElement) {
    if (node.matches('input, textarea, select')) return true;
    const overflow = getComputedStyle(node).overflowX;
    if ((overflow === 'auto' || overflow === 'scroll') && node.scrollWidth > node.clientWidth) return true;
  }
  return false;
}

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type Gesture = { startX: number; startY: number; base: number; axis: 'x' | 'y' | null; samples: Sample[] };
// How the next panel comes in: from `from` px with `velocity`, fading in when no finger threw it.
type Entrance = { from: number; velocity: number; fade: boolean };

type Options = {
  // Called with 1 for the next one (a swipe to the left) and -1 for the one before.
  onSwipe: (direction: -1 | 1) => void;
  // False at the first or last tab, so the panel rubber-bands instead (default: always true).
  canSwipe?: (direction: -1 | 1) => boolean;
  // Changes whenever another panel shows, such as the tab or the shown month.
  panelKey: string;
};

// A sideways swipe that moves a panel with the finger (decision 052). Spread `handlers` on the page and give
// the panel `ref={panel}`. While the finger is down the panel follows it 1:1, with resistance where there is
// nothing more; on release it is thrown on to the next panel or springs back, at the finger's speed.
// A settling panel can be caught again mid-flight. `enter(direction)` brings the next panel in from its side
// after a tap, such as on a tab or an arrow.
export function useSwipe({ onSwipe, canSwipe = () => true, panelKey }: Options) {
  const element = useRef<HTMLElement | null>(null);
  // What is on screen now: the panel's offset and velocity, and the running spring.
  const shown = useRef({ x: 0, v: 0, frame: 0 });
  const gesture = useRef<Gesture | null>(null);
  const entrance = useRef<Entrance | null>(null);

  const width = () => element.current?.offsetWidth || window.innerWidth;

  const write = useCallback((x: number, fade: boolean) => {
    shown.current.x = x;
    const el = element.current;
    if (!el) return;
    el.style.transform = x === 0 ? '' : `translate3d(${x}px, 0, 0)`;
    el.style.opacity = fade && x !== 0 ? String(Math.max(0, 1 - Math.abs(x) / ((el.offsetWidth || window.innerWidth) * 0.5))) : '';
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(shown.current.frame);
    shown.current.frame = 0;
  }, []);

  // Springs the panel from `from` px to its place, starting at `velocity` px per second.
  const settle = useCallback(
    (from: number, velocity: number, fade = false) => {
      stop();
      if (from === 0 && velocity === 0) return write(0, false);
      let start: number | null = null;
      const frame = (now: number) => {
        start ??= now;
        const state = springAt(from, velocity, (now - start) / 1000, SETTLE);
        shown.current.v = state.v;
        if (isSettled(state)) {
          shown.current.frame = 0;
          shown.current.v = 0;
          return write(0, false);
        }
        write(state.x, fade);
        shown.current.frame = requestAnimationFrame(frame);
      };
      shown.current.frame = requestAnimationFrame(frame);
    },
    [stop, write],
  );

  // A new panel comes in from where the gesture or the tap left it.
  useLayoutEffect(() => {
    const next = entrance.current;
    entrance.current = null;
    stop();
    if (next && !reducedMotion()) {
      write(next.from, next.fade);
      settle(next.from, next.velocity, next.fade);
    } else {
      write(0, false);
    }
  }, [panelKey, settle, stop, write]);

  useLayoutEffect(() => stop, [stop]);

  const track = (x: number, y: number, t: number) => {
    const g = gesture.current;
    if (!g) return;
    const dx = x - g.startX;
    g.axis ??= lockAxis(dx, y - g.startY);
    if (g.axis !== 'x') return;
    g.samples = recentSamples(g.samples, { x, t });
    const raw = g.base + dx - Math.sign(dx) * LOCK_PX;
    write(canSwipe(raw < 0 ? 1 : -1) ? raw : rubberband(raw, width()), false);
  };

  const release = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const x = shown.current.x;
    if (g.axis !== 'x') return settle(x, shown.current.v);
    const velocity = velocityOf(g.samples);
    const direction = releaseTarget(x, velocity, width(), canSwipe);
    if (direction === 0) return settle(x, velocity);
    stop();
    // The next panel takes over where the finger left this one, as if they sat side by side.
    entrance.current = { from: x + direction * width(), velocity, fade: false };
    onSwipe(direction);
  };

  const handlers = {
    // The browser keeps scrolling up and down; sideways moves come to the swipe.
    style: { touchAction: 'pan-y' } as const,
    onTouchStart: (event: TouchEvent) => {
      const point = event.touches[0];
      if (!point || event.touches.length !== 1 || ownsSwipe(event.target)) {
        gesture.current = null;
        return;
      }
      // Catch a settling panel where it is now, instead of letting it finish first.
      stop();
      gesture.current = {
        startX: point.clientX,
        startY: point.clientY,
        base: shown.current.x,
        axis: null,
        samples: [{ x: point.clientX, t: event.timeStamp }],
      };
    },
    onTouchMove: (event: TouchEvent) => {
      const point = event.touches[0];
      if (point) track(point.clientX, point.clientY, event.timeStamp);
    },
    onTouchEnd: (event: TouchEvent) => {
      const point = event.changedTouches[0];
      if (point) track(point.clientX, point.clientY, event.timeStamp);
      release();
    },
    onTouchCancel: () => release(),
  };

  const panel = useCallback((el: HTMLElement | null) => {
    element.current = el;
  }, []);

  // After a tap: the new panel comes in from the side it belongs to, a short way, fading in.
  // A panel a swipe just threw keeps the entrance the swipe gave it.
  const enter = (direction: -1 | 1) => {
    entrance.current ??= { from: direction * Math.min(width() * 0.3, 120), velocity: 0, fade: true };
  };

  return { handlers, panel, enter };
}
