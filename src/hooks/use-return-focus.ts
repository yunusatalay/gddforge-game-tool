import { useRef } from "react";

/**
 * Radix gives focus back to its own trigger only. Our dialogs and sheets open
 * from state, so they remember what had the focus and return to it.
 */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null);
  return {
    onOpenAutoFocus: () => { opener.current = document.activeElement; },
    onCloseAutoFocus: (e: Event) => {
      const el = opener.current;
      // Leave it alone when the opener is gone or something else took the focus meanwhile.
      if (!(el instanceof HTMLElement) || !el.isConnected || document.activeElement !== document.body) return;
      e.preventDefault();
      el.focus();
    },
  };
}
