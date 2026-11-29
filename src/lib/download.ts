/** Hands a file to the browser's own download. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking right away can cancel a download that hasn't started yet.
  setTimeout(() => URL.revokeObjectURL(url), 40_000);
}
