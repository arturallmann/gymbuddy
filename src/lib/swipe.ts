// Sideways swipes: changing tabs and the calendar's month or week (decision 052, replacing 044 and 045).
// While the finger is down the content follows it; when it lifts, the content is thrown to where the
// finger was going and settles on a spring.
import { project } from './spring';

// The finger moves this far before the swipe decides between sideways and up or down.
export const LOCK_PX = 10;

// Finger samples from the last this many milliseconds give the velocity at release.
const VELOCITY_WINDOW_MS = 100;

export type Sample = { x: number; t: number };

// 'x' once a move is clearly sideways, 'y' once it is clearly up or down, null while still too short.
export function lockAxis(dx: number, dy: number): 'x' | 'y' | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < LOCK_PX) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
}

// The samples worth keeping after a new one: those from the last 100 ms.
export function recentSamples(samples: Sample[], next: Sample): Sample[] {
  return [...samples, next].filter((sample) => sample.t >= next.t - VELOCITY_WINDOW_MS);
}

// The finger's velocity in px per second over the kept samples; 0 when they span no time.
export function velocityOf(samples: Sample[]): number {
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last || last.t - first.t <= 0) return 0;
  return ((last.x - first.x) / (last.t - first.t)) * 1000;
}

// Where a released swipe goes: 1 for the next one, -1 for the one before, 0 to stay.
// The content is thrown from `offset` at `velocity` to where it would come to rest, then snaps to the
// nearest page: a slow drag past half the width and a quick flick both change it.
export function releaseTarget(offset: number, velocity: number, width: number, canSwipe: (direction: -1 | 1) => boolean): -1 | 0 | 1 {
  const rest = offset + project(velocity);
  if (Math.abs(rest) <= width / 2) return 0;
  const direction = rest < 0 ? 1 : -1;
  return canSwipe(direction) ? direction : 0;
}

// The tab next to `value` in `direction`, or null at either end.
export function tabAfter<T>(tabs: T[], value: T, direction: -1 | 1): T | null {
  const index = tabs.indexOf(value);
  if (index === -1) return null;
  return tabs[index + direction] ?? null;
}

// 1 when `to` comes after `from` in `tabs`, -1 when before, null when it is the same tab.
export function tabDirection<T>(tabs: T[], from: T, to: T): -1 | 1 | null {
  const a = tabs.indexOf(from);
  const b = tabs.indexOf(to);
  return a === b ? null : b > a ? 1 : -1;
}
