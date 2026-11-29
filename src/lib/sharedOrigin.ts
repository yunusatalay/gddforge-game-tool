/**
 * The shared Pages domain this copy runs on, or null. On `<user>.github.io`
 * and `<group>.gitlab.io` every Pages site of that account or group shares one
 * browser origin, so their scripts can read this app's localStorage (drafts
 * and AI keys).
 */
export function sharedPagesDomain(hostname: string): "github.io" | "gitlab.io" | null {
  const h = hostname.toLowerCase().replace(/\.$/, "");
  if (h.endsWith(".github.io")) return "github.io";
  if (h.endsWith(".gitlab.io")) return "gitlab.io";
  return null;
}

export function onSharedOrigin(hostname: string): boolean {
  return sharedPagesDomain(hostname) !== null;
}
