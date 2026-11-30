import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const css = readFileSync(join(__dirname, 'globals.css'), 'utf8');

// Android's tap highlight is a rectangle, so rounded buttons lit up at their corners.
test('turn off the tap highlight and give buttons and links a pressed state instead', () => {
  expect(css).toMatch(/\*\s*\{\s*-webkit-tap-highlight-color:\s*transparent;/);
  expect(css).toMatch(/button,\s*\[role='button'\]\s*\{\s*-webkit-user-select:\s*none;\s*user-select:\s*none;/);
  expect(css).toMatch(/button:not\(:disabled\):active,\s*a:active,\s*\[role='button'\]:active\s*\{\s*filter:[^}]*transform: scale\(0\.97\)/);
});

test('press feedback starts at once, with no double-tap zoom delay (decision 052)', () => {
  expect(css).toMatch(/html\s*\{\s*touch-action: manipulation;/);
  expect(css).toMatch(/\[role='button'\]\s*\{\s*transition: transform 100ms ease-out;/);
});

test('make translucent materials solid when the phone asks for less transparency (decision 052)', () => {
  expect(css).toMatch(/\.material\s*\{[^}]*backdrop-filter: blur/);
  expect(css).toMatch(/prefers-reduced-transparency: reduce\)\s*\{\s*\.material\s*\{[^}]*backdrop-filter: none/);
  expect(css).not.toMatch(/slide-from-(right|left)/);
});

test('grow a menu out of its button, and only fade it with reduced motion (decision 052)', () => {
  expect(css).toMatch(/\.pop-from-trigger\s*\{\s*transform-origin: top right;/);
  expect(css).toMatch(/@starting-style\s*\{\s*\.pop-from-trigger\s*\{\s*opacity: 0;/);
  expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.pop-from-trigger\s*\{\s*transition: opacity/);
});

// 5.2.5: holding the + on the workout page picked it up as a draggable link.
test('never let a long press drag a link or image, or open the link menu', () => {
  expect(css).toMatch(/a,\s*img\s*\{\s*-webkit-user-drag:\s*none;\s*-webkit-touch-callout:\s*none;/);
  expect(css).toMatch(/\ba\s*\{\s*-webkit-user-select:\s*none;\s*user-select:\s*none;/);
});
