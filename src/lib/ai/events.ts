/** Lets any AI feature open the settings dialog mounted once in the page. */

const OPEN = "gddforge:open-ai-settings";

export function openAiSettings(): void {
  try {
    window.dispatchEvent(new Event(OPEN));
  } catch {
    /* non-browser */
  }
}

export function onOpenAiSettings(fn: () => void): () => void {
  window.addEventListener(OPEN, fn);
  return () => window.removeEventListener(OPEN, fn);
}

const QUICK = "gddforge:open-quick-connect";

/** Opens the quick "connect a free key" dialog for help while writing. */
export function openQuickConnect(): void {
  try {
    window.dispatchEvent(new Event(QUICK));
  } catch {
    /* non-browser */
  }
}

export function onOpenQuickConnect(fn: () => void): () => void {
  window.addEventListener(QUICK, fn);
  return () => window.removeEventListener(QUICK, fn);
}

const WRITE_CONNECTED = "gddforge:write-connected";

/** A key was connected from the writing-help dialog (not from settings). */
export function notifyWriteConnected(): void {
  try {
    window.dispatchEvent(new Event(WRITE_CONNECTED));
  } catch {
    /* non-browser */
  }
}

export function onWriteConnected(fn: () => void): () => void {
  window.addEventListener(WRITE_CONNECTED, fn);
  return () => window.removeEventListener(WRITE_CONNECTED, fn);
}
