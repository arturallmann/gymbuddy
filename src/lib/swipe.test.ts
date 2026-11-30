import { describe, expect, test } from 'vitest';
import { lockAxis, recentSamples, releaseTarget, tabAfter, tabDirection, velocityOf } from './swipe';

describe('lockAxis', () => {
  test('wait until the finger has moved 10 px, then pick the axis it moved more on', () => {
    expect(lockAxis(6, 4)).toBeNull();
    expect(lockAxis(-12, 5)).toBe('x');
    expect(lockAxis(8, -14)).toBe('y');
  });
});

describe('velocityOf', () => {
  test('give px per second over the kept samples, and 0 without time between them', () => {
    expect(velocityOf([{ x: 300, t: 1000 }, { x: 200, t: 1100 }])).toBe(-1000);
    expect(velocityOf([{ x: 300, t: 1000 }])).toBe(0);
    expect(velocityOf([])).toBe(0);
  });

  test('keep only the last 100 ms, so a pause before lifting the finger means no throw', () => {
    const kept = recentSamples([{ x: 300, t: 0 }, { x: 100, t: 50 }], { x: 100, t: 400 });
    expect(kept).toEqual([{ x: 100, t: 400 }]);
    expect(velocityOf(kept)).toBe(0);
  });
});

describe('releaseTarget', () => {
  const always = () => true;

  test('change on a slow drag past half the width, stay on a short one', () => {
    expect(releaseTarget(-200, 0, 360, always)).toBe(1);
    expect(releaseTarget(200, 0, 360, always)).toBe(-1);
    expect(releaseTarget(-120, 0, 360, always)).toBe(0);
  });

  test('change on a quick flick over a short distance', () => {
    expect(releaseTarget(-40, -800, 360, always)).toBe(1);
  });

  test('stay when the finger throws it back toward where it started', () => {
    expect(releaseTarget(-150, 300, 360, always)).toBe(0);
  });

  test('stay at the first or last tab', () => {
    expect(releaseTarget(-300, -2000, 360, (direction) => direction === -1)).toBe(0);
  });
});

describe('tabAfter', () => {
  const tabs = ['progress', 'about', 'notes'];

  test('give the next tab or the one before', () => {
    expect(tabAfter(tabs, 'about', 1)).toBe('notes');
    expect(tabAfter(tabs, 'about', -1)).toBe('progress');
  });

  test('stop at either end', () => {
    expect(tabAfter(tabs, 'notes', 1)).toBeNull();
    expect(tabAfter(tabs, 'progress', -1)).toBeNull();
  });
});

describe('tabDirection', () => {
  test('tell which way a tab change goes', () => {
    const tabs = ['progress', 'about', 'notes'];
    expect(tabDirection(tabs, 'progress', 'notes')).toBe(1);
    expect(tabDirection(tabs, 'notes', 'about')).toBe(-1);
    expect(tabDirection(tabs, 'about', 'about')).toBeNull();
  });
});
