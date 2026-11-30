// The `business` check (d103): synced copies equal to business-data/dist, the company facts in the legal texts, and the pages read the copy.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { legalProblems, run, syncProblems } from '../tools/checks/business.mjs';

const company = { legalName: 'BikeOne GmbH', registerCourt: 'Amtsgericht Oldenburg', registerNumber: 'HRB 1', vatId: 'DE1', managingDirector: 'A B', email: 'i@x.de' };
const impressum = '**BikeOne GmbH**\n\n**Ust-ID**:  DE1\\\nEingetragen\\\n**Registernummer**:  HRB 1\\\n**Registergericht**: Amtsgericht Oldenburg\n\n**E-Mail**: <i@x.de>\n\n**Geschäftsführender Gesellschafter**\\\nA B\n';
const datenschutz = 'BikeOne GmbH\\\nE-Mail: i@x.de\\\nGeschäftsführer: A B\n';

test('legalProblems: nothing when both texts carry the facts, one line per missing fact otherwise', () => {
  assert.deepEqual(legalProblems(company, { impressum, datenschutz }), []);
  assert.deepEqual(legalProblems(company, { impressum: impressum.replace('HRB 1', 'HRB 2'), datenschutz }).map((p) => p.split(' of ')[0]), ['impressum.md lacks the register number']);
  assert.equal(legalProblems(company, { impressum: impressum.replace('DE1', 'DE2'), datenschutz: datenschutz.replace('A B', 'C D') }).length, 2);
  assert.equal(legalProblems(company, {}).length, 8);
});

test('syncProblems: missing, different and surplus files are named', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'business-'));
  const dist = path.join(dir, 'dist'), root = path.join(dir, 'site');
  fs.mkdirSync(path.join(dist, 'stores'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'business.mjs'), 'a');
  fs.writeFileSync(path.join(dist, 'stores/x.json'), '{}');
  assert.equal(syncProblems(dist, root).length, 2);
  fs.mkdirSync(path.join(root, 'src/lib'), { recursive: true });
  fs.mkdirSync(path.join(root, 'src/content/stores'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src/lib/business.mjs'), 'b');
  fs.writeFileSync(path.join(root, 'src/content/stores/x.json'), '{}');
  fs.writeFileSync(path.join(root, 'src/content/stores/old.json'), '{}');
  assert.match(syncProblems(dist, root).join('\n'), /business\.mjs differs.*\n.*old\.json is no file/);
  fs.writeFileSync(path.join(root, 'src/lib/business.mjs'), 'a');
  fs.rmSync(path.join(root, 'src/content/stores/old.json'));
  assert.deepEqual(syncProblems(dist, root), []);
  fs.rmSync(dir, { recursive: true });
});

test('the site as committed passes', () => assert.deepEqual(run().problems, []));
