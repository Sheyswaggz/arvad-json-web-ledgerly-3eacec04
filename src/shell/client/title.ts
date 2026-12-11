import { useEffect } from "react";
import { APP } from "../../generated/config";

/**
 * Every page's document title names the page (WCAG 2.4.2): its heading, then the app. It follows navigation and
 * a record's title arriving after load. A public page keeps the fuller head the server wrote for its URL.
 */
export function useDocumentTitle() {
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const canonical = document.querySelector<HTMLLinkElement>("link[rel=canonical]");
      if (canonical && canonical.href === `${location.origin}${location.pathname}`) return;
      const heading = (
        document.querySelector("main h1") ?? document.querySelector("h1")
      )?.textContent?.trim();
      const next = heading && heading !== APP.name ? `${heading} · ${APP.name}` : APP.name;
      if (document.title !== next) document.title = next;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    update();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
}
