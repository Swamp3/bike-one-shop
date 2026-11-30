// Pure helpers of the `hit` check (tools/checks/hit.mjs), kept apart so test/hit.test.mjs can run them without a browser.

/** A link that would leave the browser for another app (mail client, phone, a maps app): the check never clicks one (owner rule).
 *  maps.apple.com opens Apple Maps on Apple devices, Google Maps links can open the Google Maps app on a phone. */
export const opensApp = (href) => /^(mailto|tel|sms|facetime|callto|whatsapp|intent|maps|comgooglemaps):/i.test(href ?? '') || /^https?:\/\/(maps\.apple\.com|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|goo\.gl\/maps|maps\.app\.goo\.gl)([/?#]|$)/i.test(href ?? '');

// "Straße Nr, PLZ Ort", URL-encoded as encodeURIComponent writes it
const ROUTE_ADDRESS = /^[^,&=?#]+ \d+[a-z]?, \d{5} [^,&=?#]+$/;

/** What is wrong with a mailto:, tel: or maps route href, or null. They are only validated, never activated.
 *  Routes (decision d102): exactly https://www.google.com/maps/dir/?api=1&destination=<address> or https://maps.apple.com/?daddr=<address>. */
export function contactHrefProblem(href) {
  const route = /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=([^&#\s]+)$/.exec(href) ?? /^https:\/\/maps\.apple\.com\/\?daddr=([^&#\s]+)$/.exec(href);
  if (route) { let a = ''; try { a = decodeURIComponent(route[1]); } catch { /* malformed below */ } return ROUTE_ADDRESS.test(a) && encodeURIComponent(a) === route[1] ? null : `malformed route address in ${href}`; }
  if (opensApp(href) && !/^(mailto|tel):/i.test(href)) return `a maps link that is not a route link of the agreed shape: ${href}`;
  if (/^mailto:/i.test(href)) return /^mailto:[^\s@?#,;]+@[^\s@?#,;]+\.[a-z]{2,}$/i.test(href) ? null : `malformed mailto: ${href}`;
  if (/^tel:/i.test(href)) return /^tel:\+[1-9][0-9]{6,14}$/.test(href) ? null : `malformed tel: ${href} (want +, country code, digits only)`;
  return null;
}

/** The non-local requests that were not aborted by the test (a request counts once per time it was seen). */
export function notAborted(foreign, failed) {
  const left = [...failed];
  return foreign.filter((url) => { const i = left.indexOf(url); if (i < 0) return true; left.splice(i, 1); return false; });
}
