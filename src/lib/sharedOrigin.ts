/**
 * True on a `<user>.github.io` address. Every Pages site of that account shares
 * one browser origin, so their scripts can read this app's localStorage
 * (drafts and AI keys).
 */
export function onSharedGithubOrigin(hostname: string): boolean {
  return /\.github\.io$/i.test(hostname);
}
