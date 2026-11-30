'use client';

import { useLayoutEffect, useRef, useState } from 'react';

type Tab<T extends string> = { value: T; label: string };

// A row of tabs above a page's content (decision 042). The page shows the panel of the chosen tab;
// its panel uses `tabPanelProps()` so screen readers connect the two.
// One bar under the chosen tab slides to the next one (decision 052), so the eye follows the change.
export default function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number; row: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const chosen = list.current?.querySelector<HTMLElement>('[aria-selected="true"]');
      if (chosen) setBar({ left: chosen.offsetLeft, width: chosen.offsetWidth, row: list.current?.offsetWidth || 1 });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [value, tabs.length]);

  return (
    <div ref={list} role="tablist" aria-label={label} className="relative flex border-b border-line-strong">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          id={`tab-${tab.value}`}
          aria-selected={tab.value === value}
          aria-controls={`panel-${tab.value}`}
          onClick={() => onChange(tab.value)}
          className={`flex-auto px-1 pb-2.5 pt-2 text-sm font-medium transition-colors ${
            tab.value === value ? 'text-ink' : 'text-muted'
          }`}
        >
          {tab.label}
        </button>
      ))}
      {bar && (
        <span
          aria-hidden
          className="absolute -bottom-px left-0 h-0.5 w-full origin-left rounded-full bg-primary transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${bar.left}px) scaleX(${bar.width / bar.row})` }}
        />
      )}
    </div>
  );
}

// The props of the panel that belongs to the tab `value`.
export function tabPanelProps(value: string) {
  return { role: 'tabpanel', id: `panel-${value}`, 'aria-labelledby': `tab-${value}` } as const;
}
