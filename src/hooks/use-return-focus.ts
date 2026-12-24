import { useRef } from "react";

/** For each open dialog, what had the focus before it, nearest first. */
const openers = new WeakMap<Element, Element[]>();

/**
 * Radix gives focus back to its own trigger only. Our dialogs and sheets open
 * from state, so they remember what had the focus and return to it. A dialog
 * opened from another one, which closes meanwhile, returns to that one's opener.
 */
export function useReturnFocus() {
  const chain = useRef<Element[]>([]);
  return {
    onOpenAutoFocus: (e: Event) => {
      const from = document.activeElement;
      const parent = from?.closest("[role=dialog],[role=alertdialog]");
      chain.current = [...(from ? [from] : []), ...((parent && openers.get(parent)) ?? [])];
      if (e.currentTarget instanceof Element) openers.set(e.currentTarget, chain.current);
    },
    onCloseAutoFocus: (e: Event) => {
      // Leave it alone when something else took the focus meanwhile.
      if (document.activeElement !== document.body) return;
      const el = chain.current.find((x): x is HTMLElement => x instanceof HTMLElement && x.isConnected && x !== document.body);
      if (!el) return;
      e.preventDefault();
      el.focus();
    },
  };
}
