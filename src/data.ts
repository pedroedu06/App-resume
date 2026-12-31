export type Entry = { id: string; cat: string; year: number; qty: number; date: string; at: number; name?: string };
export type CustomCategory = { id: string; name: string; one: string; many: string; at: number };
export type Data = { entries: Entry[]; cats: CustomCategory[] };
export type Category = {
  id: string; name: string; one: string; many: string; bg: string; ink: string; pop: string;
  decimal?: boolean; list?: boolean; custom?: boolean;
  /** Each entry is one event worth comparing (a run), so there is no yearly total to type in. */
  each?: boolean;
  /** A strong year in this category. Only used to pick the "mode" story. */
  goal?: number; mode?: string;
  fact?: (qty: number, days: number) => string;
};

export const INK = '#17110b';
export const YELLOW = '#ffd23f';
export const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const round = (n: number) => Math.round(n * 100) / 100;

/** Brazilian number format, at most one decimal place unless told otherwise. */
export function fmt(n: number, digits = 1): string {
  const p = 10 ** digits, [int, dec] = String(Math.round(n * p) / p).split('.');
  return int.replace(/\B(?=(\d{3})+$)/g, '.') + (dec ? ',' + dec : '');
}

/** Parses "1.312,5", "7,5" and "7.5". Returns null for anything that is not a usable amount. */
export function parseQty(raw: string): number | null {
  const n = Number(raw.trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return n > 0 && n <= 1e6 ? round(n) : null;
}

const BUILT_IN: Category[] = [
  { id: 'gym', name: 'Academia', one: 'ida', many: 'idas', bg: '#ff6a45', ink: INK, pop: YELLOW, goal: 150, mode: 'Modo maromba',
    fact: (q, d) => (q >= d ? 'Todo santo dia. Descanso também conta, viu?' : `Uma ida a cada ${fmt(d / q)} dias.`) },
  { id: 'run', name: 'Corrida', one: 'km', many: 'km', decimal: true, each: true, bg: '#ff9d3d', ink: INK, pop: '#ffffff', goal: 300, mode: 'Modo pé na rua' },
  { id: 'claude', name: 'Trabalho no Claude', one: 'hora', many: 'horas', decimal: true, bg: '#ffb8d2', ink: INK, pop: '#ff6a45', goal: 400, mode: 'Modo IA ligada',
    fact: q => (q >= 24 ? `Dá ${fmt(q / 24)} dias inteiros, sem parar nem para dormir.` : 'Ainda não fechou um dia inteiro. Ano que vem tem mais.') },
  { id: 'valorant', name: 'Valorant', one: 'vitória', many: 'vitórias', bg: '#8f1230', ink: '#ffffff', pop: YELLOW, goal: 150, mode: 'Modo competitivo',
    fact: q => `Com uns 35 minutos por partida, só as vitórias somam ${fmt((q * 35) / 60)} horas.` },
  { id: 'fortnite', name: 'Fortnite', one: 'vitória', many: 'vitórias', bg: '#2450e0', ink: '#ffffff', pop: YELLOW, goal: 60, mode: 'Modo último em pé',
    fact: q => `Com até 99 rivais por partida, são até ${fmt(q * 99)} jogadores que ficaram para trás.` },
  { id: 'games', name: 'Jogos zerados', one: 'jogo', many: 'jogos', list: true, bg: '#35cfb4', ink: INK, pop: '#ffffff', goal: 12, mode: 'Modo história' },
];
const EXTRA_COLORS = ['#c9b6ff', '#f0e04a', '#8ad6ff', '#f4efe4'];

export const categories = (data: Data): Category[] => [
  ...BUILT_IN,
  ...[...data.cats].sort((a, b) => a.at - b.at).map((c, i): Category => ({
    ...c, custom: true, bg: EXTRA_COLORS[i % EXTRA_COLORS.length], ink: INK, pop: '#ff6a45',
    fact: (q, d) => `Média de ${fmt(q / Math.max(1, d / 30.4))} por mês.`,
  })),
];

export const unit = (c: Category, q: number) => (q === 1 ? c.one : c.many);
export const entriesOf = (data: Data, cat: string, year: number) => data.entries.filter(e => e.cat === cat && e.year === year);
export const total = (list: Entry[]) => round(list.reduce((s, e) => s + e.qty, 0));
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// --- Dates. Stored as local YYYY-MM-DD, shown as DD/MM.
const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const lastDay = (year: number, now = new Date()) => (now.getFullYear() === year ? iso(now) : `${year}-12-31`);
export const dayMonth = (date: string) => date.slice(5).split('-').reverse().join('/');
/** The recap of a year opens on this day of December, and stays open. */
export const RELEASE_DAY = 28;
export function daysToRecap(year: number, now = new Date()): number {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((Date.UTC(year, 11, RELEASE_DAY) - today) / 864e5));
}
export function daysCounted(year: number, now = new Date()): number {
  const [y, m, d] = lastDay(year, now).split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(year, 0, 1)) / 864e5) + 1;
}
/** Reads "DD/MM" within a year. Returns null when it is not a real day or has not happened yet. */
export function parseDay(text: string, year: number, now = new Date()): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})$/.exec(text.trim());
  if (!m) return null;
  const d = new Date(year, +m[2] - 1, +m[1]);
  if (d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1]) return null;
  return iso(d) <= lastDay(year, now) ? iso(d) : null;
}

// --- Yearly total: one undated entry per category and year holds what the dated entries do not cover.
export const totalId = (cat: string, year: number) => `total-${cat}-${year}`;
export function setYearTotal(data: Data, cat: string, year: number, wanted: number): Data | { dated: number } {
  const id = totalId(cat, year);
  const rest = data.entries.filter(e => e.id !== id);
  const dated = total(rest.filter(e => e.cat === cat && e.year === year));
  if (wanted < dated) return { dated };
  const qty = round(wanted - dated);
  return { ...data, entries: qty ? [...rest, { id, cat, year, qty, date: '', at: Date.now() }] : rest };
}
export const putEntry = (data: Data, entry: Entry): Data => ({ ...data, entries: [...data.entries.filter(e => e.id !== entry.id), entry] });
export const dropEntry = (data: Data, id: string): Data => ({ ...data, entries: data.entries.filter(e => e.id !== id) });
export const dropCategory = (data: Data, id: string): Data => ({ entries: data.entries.filter(e => e.cat !== id), cats: data.cats.filter(c => c.id !== id) });

/** Validates saved data and pasted backups. Throws when the text is not one of ours. */
export function parseData(text: string): Data {
  const d = JSON.parse(text);
  const str = (v: unknown) => typeof v === 'string';
  const okEntry = (e: any) => e && str(e.id) && str(e.cat) && Number.isInteger(e.year) && Number.isFinite(e.qty) && e.qty > 0
    && (e.date === '' || /^\d{4}-\d{2}-\d{2}$/.test(e.date)) && Number.isFinite(e.at) && (e.name === undefined || str(e.name));
  const okCat = (c: any) => c && str(c.id) && str(c.name) && str(c.one) && str(c.many) && Number.isFinite(c.at);
  if (!d || !Array.isArray(d.entries) || !Array.isArray(d.cats) || !d.entries.every(okEntry) || !d.cats.every(okCat)) throw new Error('invalid data');
  return { entries: d.entries, cats: d.cats };
}
/** Adds a backup to what is already here. The same id is the same record, so importing twice changes nothing. */
export function merge(a: Data, b: Data): Data {
  const join = <T extends { id: string }>(x: T[], y: T[]) => [...new Map([...x, ...y].map(i => [i.id, i])).values()];
  return { entries: join(a.entries, b.entries), cats: join(a.cats, b.cats) };
}

export type RunStats = { count: number; average: number; longest: Entry; shortest: Entry; bestMonth: number; bestMonthKm: number };
/** Ties go to the earliest date. Returns null when there is nothing to compare. */
export function runStats(list: Entry[]): RunStats | null {
  const runs = list.filter(e => e.date).sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at);
  if (!runs.length) return null;
  const km = Array<number>(12).fill(0);
  for (const r of runs) km[+r.date.slice(5, 7) - 1] += r.qty;
  const bestMonthKm = Math.max(...km);
  return {
    count: runs.length, average: total(runs) / runs.length,
    longest: runs.reduce((a, b) => (b.qty > a.qty ? b : a)), shortest: runs.reduce((a, b) => (b.qty < a.qty ? b : a)),
    bestMonth: km.indexOf(bestMonthKm), bestMonthKm: round(bestMonthKm),
  };
}

export function monthlyRecords(data: Data, year: number): number[] {
  const per = Array<number>(12).fill(0);
  for (const e of data.entries) if (e.year === year && e.date) per[+e.date.slice(5, 7) - 1]++;
  return per;
}
