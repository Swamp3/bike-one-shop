// Check `business` (pure node, no build needed): the website uses the company and store facts of business-data/ and nothing beside them (d103).
//  (a) src/lib/business.mjs and every src/content/stores/*.json are byte-equal to business-data/dist/website (synced copies: npm run data:sync,
//      or make data-sync at the repository root), and no other file sits in src/content/stores/,
//  (b) the legal texts carry the facts of business-data: the Impressum the court, the register number, the VAT ID, the managing director and the
//      company e-mail, the Datenschutz the company name, the managing director and the e-mail. The check only reports; the lawyer's text is never
//      rewritten, so a changed fact is changed there by hand.
import fs from 'node:fs';
import path from 'node:path';
import { COMPANY } from '../../src/lib/business.mjs';
import { isMain, report, ROOT } from '../lib/dist.mjs';

const have = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);

/** Synced files that differ from business-data/dist/website: ['src/lib/business.mjs: ...']. */
export function syncProblems(distDir, root = ROOT) {
  const problems = [];
  const one = (from, rel) => {
    const src = path.join(distDir, from), to = path.join(root, rel);
    if (!fs.existsSync(src)) return problems.push(`business-data/dist/website/${from} is missing: run make data-sync`);
    if (!fs.existsSync(to)) return problems.push(`${rel} is missing: run npm run data:sync`);
    if (!fs.readFileSync(src).equals(fs.readFileSync(to))) problems.push(`${rel} differs from business-data/dist/website/${from} (a synced copy, never edited by hand): run make data-sync`);
  };
  one('business.mjs', 'src/lib/business.mjs');
  const want = have(path.join(distDir, 'stores'));
  for (const f of want) one(`stores/${f}`, `src/content/stores/${f}`);
  for (const f of have(path.join(root, 'src/content/stores'))) if (!want.includes(f)) problems.push(`src/content/stores/${f} is no file of business-data/dist/website/stores: run make data-sync and delete it`);
  return problems;
}

// Markdown to the words a reader sees (line-break backslashes, bold, autolink brackets), on one line
const words = (md) => md.replace(/\\$/gm, ' ').replace(/\*\*|__/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ');

/** What the legal texts lack of the company facts: ['impressum.md lacks the VAT ID DE...']. */
export function legalProblems(company, texts) {
  const need = {
    impressum: [['the register court', company.registerCourt], ['the register number', company.registerNumber], ['the VAT ID', company.vatId], ['the managing director', company.managingDirector], ['the e-mail', company.email]],
    datenschutz: [['the company name', company.legalName], ['the managing director', company.managingDirector], ['the e-mail', company.email]],
  };
  return Object.entries(need).flatMap(([page, list]) => list.filter(([, value]) => !words(texts[page] ?? '').includes(value)).map(([what, value]) => `${page}.md lacks ${what} of business-data/data/company.json ("${value}"): the lawyer's text is not rewritten, change it by hand`));
}

export function run(distDir = path.join(ROOT, '../business-data/dist/website'), root = ROOT) {
  const legal = (page) => { const f = path.join(root, 'src/content/legal', `${page}.md`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; };
  const problems = [...syncProblems(distDir, root), ...legalProblems(COMPANY, { impressum: legal('impressum'), datenschutz: legal('datenschutz') })];
  return { problems, note: `${have(path.join(root, 'src/content/stores')).length} store files and business.mjs equal to business-data/dist, company facts in both legal texts` };
}

if (isMain(import.meta.url)) { const { problems, note } = run(); process.exit(report('business', problems, note)); }
