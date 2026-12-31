import { expect, test } from 'bun:test';
import { Data, daysCounted, daysToRecap, entriesOf, fmt, merge, parseData, parseDay, parseQty, putEntry, runStats, setYearTotal, total } from './data';

const empty: Data = { entries: [], cats: [] };
const gym = (id: string, qty: number, date = '2027-01-02') => ({ id, cat: 'gym', year: 2027, qty, date, at: 1 });
const now = new Date(2027, 0, 7, 12);

test('formats and parses Brazilian numbers', () => {
  expect([fmt(1312.5), fmt(1234567), fmt(4), fmt(0)]).toEqual(['1.312,5', '1.234.567', '4', '0']);
  expect([parseQty('1.312,5'), parseQty('7,5'), parseQty('7.5'), parseQty('1.000')]).toEqual([1312.5, 7.5, 7.5, 1000]);
  expect([parseQty(''), parseQty('0'), parseQty('-1'), parseQty('abc')]).toEqual([null, null, null, null]);
});
test('accepts only real days that already happened', () => {
  expect(parseDay('01/01', 2027, now)).toBe('2027-01-01');
  expect(parseDay('07/01', 2027, now)).toBe('2027-01-07');
  expect(parseDay('08/01', 2027, now)).toBeNull();
  expect(parseDay('31/02', 2026, now)).toBeNull();
  expect(parseDay('29/02', 2028, new Date(2029, 0, 1))).toBe('2028-02-29');
});
test('counts days so far, or the whole past year', () => {
  expect([daysCounted(2027, now), daysCounted(2026, now), daysCounted(2024, now)]).toEqual([7, 365, 366]);
});
test('recap opens on 28 December and stays open', () => {
  expect(daysToRecap(2027, new Date(2027, 11, 27, 23, 59))).toBe(1);
  expect(daysToRecap(2027, new Date(2027, 11, 28, 0, 0))).toBe(0);
  expect(daysToRecap(2027, new Date(2028, 5, 1))).toBe(0);
  expect(daysToRecap(2027, new Date(2027, 0, 1))).toBe(361);
});
test('yearly total absorbs dated entries instead of double counting', () => {
  let d = putEntry(empty, gym('a', 3));
  d = setYearTotal(d, 'gym', 2027, 10) as Data;
  d = setYearTotal(d, 'gym', 2027, 12) as Data;
  expect(total(entriesOf(d, 'gym', 2027))).toBe(12);
  expect(d.entries.length).toBe(2);
  expect(setYearTotal(d, 'gym', 2027, 2)).toEqual({ dated: 3 });
  expect(total(entriesOf(d, 'gym', 2026))).toBe(0);
});
test('finds the longest and shortest run, the average and the best month', () => {
  const run = (id: string, qty: number, date: string) => ({ ...gym(id, qty, date), cat: 'run' });
  const r = runStats([run('c', 10.55, '2027-03-02'), run('a', 5, '2027-01-07'), run('b', 3.2, '2027-01-09'), run('d', 10.55, '2027-02-01')])!;
  expect([r.longest.date, r.shortest.date, r.count, fmt(r.average), r.bestMonth]).toEqual(['2027-02-01', '2027-01-09', 4, '7,3', 1]);
  expect(fmt(10.55, 2)).toBe('10,55');
  expect(runStats([])).toBeNull();
});
test('backup round-trips, merges without duplicates and rejects garbage', () => {
  const d = putEntry(empty, gym('a', 3));
  expect(merge(d, parseData(JSON.stringify(d)))).toEqual(d);
  expect(() => parseData('{"entries":[{"id":1}],"cats":[]}')).toThrow();
  expect(() => parseData('oi')).toThrow();
});
