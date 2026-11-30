import { createEvent, fireEvent } from '@testing-library/react';

// A swipe the way a finger makes it (decision 052): down at `fromX`, five moves to `toX` over `ms` milliseconds,
// then up. Each event carries its time, so the swipe has a velocity. `toY` makes it go up or down as well.
export function swipe(element: Element, fromX: number, toX: number, { y = 300, toY = y, ms = 150 }: { y?: number; toY?: number; ms?: number } = {}) {
  const fire = (event: Event, time: number) => {
    Object.defineProperty(event, 'timeStamp', { value: time });
    fireEvent(element, event);
  };
  const steps = 5;
  fire(createEvent.touchStart(element, { touches: [{ clientX: fromX, clientY: y }] }), 1000);
  for (let step = 1; step <= steps; step += 1) {
    const point = { clientX: fromX + ((toX - fromX) * step) / steps, clientY: y + ((toY - y) * step) / steps };
    fire(createEvent.touchMove(element, { touches: [point] }), 1000 + (ms * step) / steps);
  }
  fire(createEvent.touchEnd(element, { changedTouches: [{ clientX: toX, clientY: toY }] }), 1000 + ms);
}
