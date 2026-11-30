// Pure helpers of the `hit` check (tools/checks/hit.mjs), kept apart so test/hit.test.mjs can run them without a browser.

/** A link that would leave the browser for another app (mail client, phone): the check never clicks one (owner rule). */
export const opensApp = (href) => /^(mailto|tel|sms|facetime|callto|whatsapp|intent):/i.test(href ?? '');

/** What is wrong with a mailto: or tel: href, or null. Both are only validated, never activated. */
export function contactHrefProblem(href) {
  if (/^mailto:/i.test(href)) return /^mailto:[^\s@?#,;]+@[^\s@?#,;]+\.[a-z]{2,}$/i.test(href) ? null : `malformed mailto: ${href}`;
  if (/^tel:/i.test(href)) return /^tel:\+[1-9][0-9]{6,14}$/.test(href) ? null : `malformed tel: ${href} (want +, country code, digits only)`;
  return null;
}

/** The non-local requests that were not aborted by the test (a request counts once per time it was seen). */
export function notAborted(foreign, failed) {
  const left = [...failed];
  return foreign.filter((url) => { const i = left.indexOf(url); if (i < 0) return true; left.splice(i, 1); return false; });
}
