"use client";
import { useEffect, useRef, useState, type HTMLAttributes } from "react";

/**
 * Props for an overlay body that scrolls: once its content overflows (long
 * copy, 200% text), it becomes a named, focusable region so keyboard users
 * can scroll it. A body that fits stays out of the tab order.
 */
export function useScrollableRegion<T extends HTMLElement>(labelledBy: string) {
  const ref = useRef<T>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScrollable(el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
    update();
    const observer = new ResizeObserver(update);
    const observeAll = () => {
      observer.observe(el);
      for (const child of el.children) observer.observe(child);
    };
    observeAll();
    // Collections (React Aria lists) replace their children after mount; observe the new ones too.
    const children = new MutationObserver(() => {
      observeAll();
      update();
    });
    children.observe(el, { childList: true });
    return () => {
      observer.disconnect();
      children.disconnect();
    };
  }, []);
  const props: HTMLAttributes<T> = scrollable
    ? { role: "region", tabIndex: 0, "aria-labelledby": labelledBy }
    : {};
  return { ref, props };
}
