// The formatter: every German label of the opening hours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, closedLabel, dateRange, daysLabel, regularHours, shortLines, specialLine, specialWhat, upcomingSpecial } from '../scripts/hours.ts';

test('daysLabel: a range from three days, a list below, short and long', () => {
  assert.equal(daysLabel(['Mo', 'Di', 'Mi', 'Do', 'Fr']), 'Montag bis Freitag');
  assert.equal(daysLabel(['Di', 'Mi', 'Do', 'Fr']), 'Dienstag bis Freitag');
  assert.equal(daysLabel(['Sa']), 'Samstag');
  assert.equal(daysLabel(['Fr', 'Sa']), 'Freitag und Samstag');
  assert.equal(daysLabel(['Mo', 'So']), 'Montag und Sonntag');
  assert.equal(daysLabel(['Fr', 'Mo', 'Mi', 'Di']), 'Montag bis Mittwoch und Freitag');
  assert.equal(daysLabel(['Mo', 'Di', 'Mi', 'Do', 'Fr'], true), 'Mo–Fr');
  assert.equal(daysLabel(['Mo', 'So'], true), 'Mo, So');
  assert.equal(daysLabel([]), '');
});

const oldenburg = [{ days: ['Sa'], opens: '10:00', closes: '14:00' }, { days: ['Mo', 'Di', 'Mi', 'Do', 'Fr'], opens: '10:00', closes: '18:00' }];
const osnabrueck = [{ days: ['Di', 'Mi', 'Do', 'Fr'], opens: '10:00', closes: '18:00' }, { days: ['Sa'], opens: '10:00', closes: '14:00' }];

test('regular hours: week order, labels, English day names for schema.org', () => {
  assert.deepEqual(regularHours(oldenburg), [
    { label: 'Montag bis Freitag', short: 'Mo–Fr', days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '10:00', closes: '18:00' },
    { label: 'Samstag', short: 'Sa', days: ['Saturday'], opens: '10:00', closes: '14:00' },
  ]);
  assert.deepEqual(shortLines(oldenburg), ['Mo–Fr 10:00–18:00', 'Sa 10:00–14:00']);
});

test('closed days are the days no group lists', () => {
  assert.equal(closedLabel(oldenburg), 'Sonntag');
  assert.equal(closedLabel(osnabrueck), 'Montag und Sonntag');
  assert.equal(closedLabel([{ days: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], opens: '08:00', closes: '20:00' }]), '');
});

test('dateRange: one day, one month, two months, two years', () => {
  assert.equal(dateRange('2026-12-31', '2026-12-31'), '31.12.');
  assert.equal(dateRange('2026-12-24', '2026-12-26'), '24.–26.12.');
  assert.equal(dateRange('2026-12-30', '2027-01-02'), '30.12.2026–2.1.2027');
  assert.equal(dateRange('2026-11-28', '2026-12-02'), '28.11.–2.12.');
});

test('specialLine: closed or other hours, with or without a note', () => {
  assert.equal(specialLine({ from: '2026-12-24', to: '2026-12-26', closed: true, note: 'Weihnachten' }), '24.–26.12. geschlossen (Weihnachten)');
  assert.equal(specialLine({ from: '2026-12-31', to: '2026-12-31', closed: false, opens: '10:00', closes: '13:00', note: 'Silvester' }), '31.12. 10:00–13:00 Uhr (Silvester)');
  assert.equal(specialWhat({ from: '2026-12-31', to: '2026-12-31', closed: false, opens: '10:00', closes: '13:00' }), '10:00–13:00 Uhr');
  assert.equal(specialLine({ from: '2027-01-02', to: '2027-01-02', closed: true }), '2.1. geschlossen');
});

test('upcomingSpecial: not over yet and starting within 60 days, sorted', () => {
  const e = (from, to = from) => ({ from, to, closed: true });
  const list = [e('2027-02-01'), e('2026-12-24', '2026-12-26'), e('2026-11-01'), e('2026-11-29', '2026-12-01'), e('2027-01-29'), e('2027-01-30')];
  assert.deepEqual(upcomingSpecial(list, '2026-12-01').map((x) => x.from), ['2026-11-29', '2026-12-24', '2027-01-29', '2027-01-30']);
  assert.equal(addDays('2026-12-01', 60), '2027-01-30');
  assert.deepEqual(upcomingSpecial(list, '2026-12-01', 59).map((x) => x.from), ['2026-11-29', '2026-12-24', '2027-01-29']);
  assert.equal(addDays('2026-02-27', 2), '2026-03-01');
});
