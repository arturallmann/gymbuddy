import { describe, expect, test } from 'vitest';
import { SETTLE, isSettled, project, rubberband, springAt } from './spring';

describe('springAt', () => {
  test('start where it is, with the velocity it was given', () => {
    const start = springAt(-120, 800, 0, SETTLE);
    expect(start.x).toBeCloseTo(-120);
    expect(start.v).toBeCloseTo(800);
  });

  test('settle at the target without overshoot when critically damped', () => {
    let crossed = false;
    for (let t = 0; t <= 1; t += 1 / 120) {
      if (springAt(-120, 0, t, SETTLE).x > 0.01) crossed = true;
    }
    expect(crossed).toBe(false);
    expect(isSettled(springAt(-120, 0, 1, SETTLE))).toBe(true);
  });

  test('overshoot once and settle when it may bounce', () => {
    const bouncy = { dampingRatio: 0.8, response: 0.3 };
    const samples = Array.from({ length: 120 }, (_, i) => springAt(-100, 0, i / 120, bouncy).x);
    expect(Math.max(...samples)).toBeGreaterThan(0);
    expect(isSettled(springAt(-100, 0, 1.5, bouncy))).toBe(true);
  });

  test('match its own velocity: the position changes as fast as the velocity says', () => {
    const dt = 1e-4;
    for (const spring of [SETTLE, { dampingRatio: 0.8, response: 0.3 }]) {
      const a = springAt(-80, 300, 0.1, spring);
      const b = springAt(-80, 300, 0.1 + dt, spring);
      expect((b.x - a.x) / dt).toBeCloseTo(a.v, 0);
    }
  });
});

describe('project', () => {
  test('throw a fast flick much further than a slow one, and no throw at rest', () => {
    expect(project(0)).toBe(0);
    expect(project(1000)).toBeCloseTo(499);
    expect(project(-200)).toBeCloseTo(-99.8);
  });
});

describe('rubberband', () => {
  test('follow less and less the further past the edge', () => {
    const near = rubberband(20, 360);
    const far = rubberband(200, 360);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(20);
    expect(far / 200).toBeLessThan(near / 20);
    expect(rubberband(-200, 360)).toBeCloseTo(-far);
  });

  test('never pass the edge by more than the element itself, however far the finger goes', () => {
    expect(rubberband(10_000, 360)).toBeLessThan(360);
    expect(rubberband(100, 0)).toBe(0);
  });
});
