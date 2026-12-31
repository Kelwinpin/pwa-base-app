export function isTrustedUrl(url: string | undefined, appUrl: string): boolean {
  if (!url) return false;
  try {
    return new URL(url).origin === new URL(appUrl).origin;
  } catch {
    return false;
  }
}

export function runOnlyOnTrustedOrigin(script: string, appUrl: string): string {
  return `
    if (window.location.origin === ${JSON.stringify(new URL(appUrl).origin)}) {
      ${script}
    }
    true;
  `;
}
