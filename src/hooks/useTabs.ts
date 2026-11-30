'use client';

import { useState } from 'react';
import { tabAfter, tabDirection } from '@/lib/swipe';
import { useSwipe } from './useSwipe';

// The chosen tab of a page with tabs. A tap on a tab or a sideways swipe changes it (decision 052): the panel
// follows the finger, and a new panel comes in from the side of the tab it belongs to.
// Spread `swipe` on the page and give the panel `ref={panel}`.
export function useTabs<T extends string>(tabs: { value: T }[], initial: T) {
  const [tab, setTab] = useState<T>(initial);
  const values = tabs.map((item) => item.value);
  const { handlers, panel, enter } = useSwipe({
    onSwipe: (direction) => {
      const next = tabAfter(values, tab, direction);
      if (next) setTab(next);
    },
    canSwipe: (direction) => tabAfter(values, tab, direction) !== null,
    panelKey: tab,
  });
  const changeTab = (next: T) => {
    const direction = tabDirection(values, tab, next);
    if (!direction) return;
    enter(direction);
    setTab(next);
  };
  return { tab, changeTab, swipe: handlers, panel };
}
