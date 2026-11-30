import { getCollection, type CollectionEntry } from 'astro:content';
import { specialWhat, upcomingSpecial, dateRange } from './business.mjs';
import { berlinIso } from './site.mjs';

export type Store = CollectionEntry<'stores'>;

export async function getStores(): Promise<Store[]> {
  return (await getCollection('stores')).sort((a, b) => a.data.order - b.data.order);
}

/** "Mo–Fr 10:00–18:00" style lines for compact places such as the footer. */
export const shortHours = (store: Store): string[] =>
  store.data.hours.map((h) => `${h.short} ${h.opens}–${h.closes}`);

/** The special hours a visitor should see (decision d103): not over yet on the build day (Berlin), starting within 60 days. The
 *  pages still render each entry's own dates and a small script hides one whose last day has passed, so a stale page reads correctly. */
export const specialHours = (store: Store) => upcomingSpecial(store.data.special, berlinIso(new Date()).slice(0, 10));

/** The entries as the pages show them (decision d103): dates and what happens, and the last day for the script that hides a passed one. */
export const specialRows = (store: Store) => specialHours(store).map((e) => ({ until: e.to, dates: dateRange(e.from, e.to), what: specialWhat(e) }));
