/** Lecture d'un relevé CSV : découpage, dates, montants et repérage des colonnes. */
import { isValidIsoDate } from './dates';
import type { TxKind } from './types';

/** Desjardins exporte en Windows-1252 ; d'autres outils en UTF-8. */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

function detectDelimiter(text: string): string {
  const count = (delimiter: string) => {
    let n = 0;
    let quoted = false;
    for (const c of text.slice(0, 5000)) {
      if (c === '"') quoted = !quoted;
      else if (c === delimiter && !quoted) n++;
    }
    return n;
  };
  return [';', ',', '\t'].reduce((best, d) => (count(d) > count(best) ? d : best));
}

/** Découpe un CSV en lignes de cellules (guillemets et retours à la ligne entre guillemets gérés). */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  const endRow = () => {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
    row = [];
    cell = '';
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (c === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else cell += c;
  }
  endRow();
  return rows;
}

/** ymd : 2026/12/31 · dmy : 31/12/2026 · mdy : 12/31/2026 */
export type DateFormat = 'ymd' | 'dmy' | 'mdy';

const pad = (s: string) => s.padStart(2, '0');

export function parseCsvDate(raw: string, format: DateFormat): string | null {
  const s = raw.trim();
  const m = format === 'ymd' ? s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/) : s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (!m) return null;
  const [a, b, c] = [m[1]!, m[2]!, m[3]!];
  const iso =
    format === 'ymd' ? `${a}-${pad(b)}-${pad(c)}` : format === 'dmy' ? `${c}-${pad(b)}-${pad(a)}` : `${c}-${pad(a)}-${pad(b)}`;
  return isValidIsoDate(iso) ? iso : null;
}

/**
 * Montant signé en cents : « 1 234,56 », « 1,234.56 », « -12.00 », « 12,00- », « (12.00) », « 12 $ ».
 * Retourne null si ce n'est pas un montant.
 */
export function parseCsvAmount(raw: string): number | null {
  let s = raw.replace(/[\s$]/g, '').replace('\u2212', '-');
  let sign = 1;
  if (/^\(.*\)$/.test(s)) {
    sign = -1;
    s = s.slice(1, -1);
  }
  if (/^[+-]/.test(s)) {
    if (s[0] === '-') sign = -sign;
    s = s.slice(1);
  } else if (/-$/.test(s)) {
    sign = -sign;
    s = s.slice(0, -1);
  }
  // Le dernier « , » ou « . » suivi de 1 ou 2 chiffres est la décimale ; les autres séparent les milliers.
  const m = s.match(/^(\d{1,3}(?:,\d{3})+|\d{1,3}(?:\.\d{3})+|\d+)(?:([.,])(\d{1,2}))?$/);
  if (!m) return null;
  const [, integer = '', decimalMark, decimals = ''] = m;
  if (decimalMark && integer.includes(decimalMark)) return null; // « 12.345.6 »
  return sign * (Number(integer.replace(/[.,]/g, '')) * 100 + Number(decimals.padEnd(2, '0')));
}

export interface ColumnMapping {
  date: number;
  dateFormat: DateFormat;
  description: number;
  /** single : une colonne de montants signés. split : retraits et dépôts séparés. */
  amountMode: 'single' | 'split';
  amount: number;
  /** Colonne unique : ce que veut dire un montant positif. */
  positiveIs: TxKind;
  withdrawal: number;
  deposit: number;
}

/** Une ligne du relevé, une fois comprise. */
export interface StatementLine {
  date: string;
  description: string;
  kind: TxKind;
  amountCents: number;
}

const cellAt = (row: readonly string[], col: number) => row[col] ?? '';

/** Lit une ligne avec les colonnes choisies. Null pour un titre, un total ou une ligne sans montant. */
export function readLine(row: readonly string[], m: ColumnMapping): StatementLine | null {
  const date = parseCsvDate(cellAt(row, m.date), m.dateFormat);
  if (!date) return null;

  let signed: number; // négatif = sortie
  if (m.amountMode === 'single') {
    const value = parseCsvAmount(cellAt(row, m.amount));
    if (value === null) return null;
    signed = m.positiveIs === 'income' ? value : -value;
  } else {
    const out = parseCsvAmount(cellAt(row, m.withdrawal)) ?? 0;
    const into = parseCsvAmount(cellAt(row, m.deposit)) ?? 0;
    signed = Math.abs(into) - Math.abs(out);
  }
  if (signed === 0) return null;
  return {
    date,
    description: cellAt(row, m.description).replace(/\s+/g, ' ').slice(0, 200),
    kind: signed < 0 ? 'expense' : 'income',
    amountCents: Math.abs(signed),
  };
}

const strip = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Propose les colonnes d'après les titres s'il y en a, sinon d'après le contenu. Null si aucune date trouvée. */
export function guessMapping(rows: readonly string[][], isCreditCard: boolean): ColumnMapping | null {
  const width = Math.max(0, ...rows.map((r) => r.length));
  const cols = Array.from({ length: width }, (_, i) => i);
  const sample = rows.slice(0, 200);
  const values = (col: number, from: readonly string[][]) => from.map((r) => cellAt(r, col)).filter((v) => v !== '');

  // Date : la colonne et le format qui fonctionnent sur le plus de lignes.
  let date = -1;
  let dateFormat: DateFormat = 'ymd';
  let best = 0;
  for (const col of cols) {
    for (const format of ['ymd', 'dmy', 'mdy'] as const) {
      const hits = values(col, sample).filter((v) => parseCsvDate(v, format)).length;
      if (hits > best) [best, date, dateFormat] = [hits, col, format];
    }
  }
  if (date < 0) return null;

  const data = sample.filter((r) => parseCsvDate(cellAt(r, date), dateFormat));
  const firstRow = sample[0]!;
  const header = data.includes(firstRow) ? null : firstRow.map(strip);
  const byTitle = (re: RegExp) => header?.findIndex((h) => re.test(h)) ?? -1;

  // Montants : colonnes où tout est un montant avec décimales.
  const amountCols = cols.filter((col) => {
    const v = values(col, data);
    return col !== date && v.length > 0 && v.every((x) => /[.,]\d{2}\D*$/.test(x) && parseCsvAmount(x) !== null);
  });

  // Description : la colonne de texte la plus variée, de préférence après la date.
  const textScore = (col: number) => new Set(values(col, data).filter((v) => /\p{L}/u.test(v))).size + (col > date ? 0.5 : 0);
  const textCols = cols.filter((c) => c !== date && !amountCols.includes(c));
  const titledDescription = byTitle(/descri|libelle|detail|marchand/);
  const description =
    titledDescription >= 0 ? titledDescription : textCols.reduce((a, b) => (textScore(b) > textScore(a) ? b : a), textCols[0] ?? 0);

  let withdrawal = byTitle(/retrait|debit|withdraw/);
  let deposit = byTitle(/depot|credit|deposit/);
  if (withdrawal < 0 || deposit < 0) {
    // Retraits et dépôts : deux colonnes dont une seule est remplie à chaque ligne.
    withdrawal = deposit = -1;
    for (const a of amountCols) {
      const b = amountCols.find((x) => x > a && data.every((r) => (cellAt(r, a) === '') !== (cellAt(r, x) === '')));
      if (b !== undefined) {
        [withdrawal, deposit] = [a, b];
        break;
      }
    }
  }
  const split = withdrawal >= 0 && deposit >= 0;

  const titledAmount = byTitle(/montant|amount/);
  const balance = byTitle(/solde|balance/);
  const amount = titledAmount >= 0 ? titledAmount : (amountCols.find((c) => c !== balance) ?? amountCols[0] ?? 0);
  // Aucun montant négatif : c'est une liste d'achats, donc des sorties.
  const hasNegative = values(amount, data).some((v) => (parseCsvAmount(v) ?? 0) < 0);

  return {
    date,
    dateFormat,
    description,
    amountMode: split ? 'split' : 'single',
    amount,
    positiveIs: isCreditCard || !hasNegative ? 'expense' : 'income',
    withdrawal: split ? withdrawal : amount,
    deposit: split ? deposit : amount,
  };
}

/**
 * Desjardins n'entoure pas toujours ses textes de guillemets : une virgule dans une description
 * ajoute alors une cellule et décale les montants. On recolle ces morceaux à la description.
 */
export function realignRows(rows: readonly string[][], description: number): string[][] {
  const widths = new Map<number, number>();
  for (const r of rows) widths.set(r.length, (widths.get(r.length) ?? 0) + 1);
  const usual = [...widths].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0])[0];

  return rows.map((row) => {
    const extra = row.length - usual;
    if (extra <= 0) return row;
    const pieces = row.slice(description + 1, description + 1 + extra);
    // Une cellule vide ou un montant ne vient pas d'une description coupée.
    if (pieces.length < extra || pieces.some((p) => p === '' || parseCsvAmount(p) !== null)) return row;
    const text = [cellAt(row, description), ...pieces].join(', ');
    return [...row.slice(0, description), text, ...row.slice(description + 1 + extra)];
  });
}

/** Découpe un relevé et propose ses colonnes. Null si aucune date trouvée. */
export function readStatement(text: string, isCreditCard: boolean): { rows: string[][]; mapping: ColumnMapping } | null {
  const raw = parseCsv(text);
  const first = guessMapping(raw, isCreditCard);
  if (!first) return null;
  const rows = realignRows(raw, first.description);
  return { rows, mapping: guessMapping(rows, isCreditCard) ?? first };
}

/** Nom affiché d'une colonne : son titre, ou un exemple de contenu. */
export function columnLabels(rows: readonly string[][], mapping: Pick<ColumnMapping, 'date' | 'dateFormat'>): string[] {
  const width = Math.max(0, ...rows.map((r) => r.length));
  const first = rows[0] ?? [];
  const hasHeader = !parseCsvDate(cellAt(first, mapping.date), mapping.dateFormat);
  return Array.from({ length: width }, (_, col) => {
    const title = hasHeader ? cellAt(first, col) : '';
    const example = rows.slice(hasHeader ? 1 : 0).map((r) => cellAt(r, col)).find((v) => v !== '');
    const text = title || (example ? `ex. ${example}` : 'vide');
    return `${col + 1} · ${text.length > 32 ? `${text.slice(0, 31)}…` : text}`;
  });
}
