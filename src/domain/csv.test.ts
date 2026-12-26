import { describe, expect, it } from 'vitest';
import { columnLabels, decodeCsv, guessMapping, parseCsv, parseCsvAmount, parseCsvDate, readLine, readStatement } from './csv';

// Relevés inventés, dans la forme d'AccèsD : pas de titres, retrait et dépôt séparés, solde à la fin.
const CHEQUING = parseCsv(
  [
    '"Caisse Exemple","000000","EOP","2026/12/02",00001,"Achat / MAXI #1234","",45.67,"","","","","",954.33',
    '"Caisse Exemple","000000","EOP","2026/12/03",00002,"Dépôt direct / PAIE","","",500.00,"","","","",1454.33',
    '"Caisse Exemple","000000","EOP","2026/12/04",00003,"Achat / ""CHEZ"" TEST, MTL","",12.00,"","","","","",1442.33',
  ].join('\r\n'),
);

describe('parseCsv', () => {
  it('gère guillemets, virgules internes, lignes vides et point-virgule', () => {
    expect(CHEQUING).toHaveLength(3);
    expect(CHEQUING[2]![5]).toBe('Achat / "CHEZ" TEST, MTL');
    expect(parseCsv('\uFEFFDate;Montant\n\n2026-12-01;"1 234,56"\n')).toEqual([
      ['Date', 'Montant'],
      ['2026-12-01', '1 234,56'],
    ]);
  });

  it('lit le Windows-1252 et l’UTF-8', () => {
    expect(decodeCsv(new Uint8Array([0x44, 0xe9, 0x70, 0xf4, 0x74]).buffer)).toBe('Dépôt');
    expect(decodeCsv(new TextEncoder().encode('Dépôt').buffer as ArrayBuffer)).toBe('Dépôt');
  });
});

describe('readStatement', () => {
  // Forme réelle d'AccèsD (données inventées) : textes sans guillemets, solde en 15e colonne.
  const row = (seq: number, text: string, out: string, into: string) =>
    `Caisse Exemple,000000,EOP,2026/12/02,${seq},${text},"",${out || '""'},${into || '""'},"","","","","",100.00,""`;

  it('recolle une description coupée par une virgule : la sortie reste une sortie', () => {
    const s = readStatement(
      [row(1, 'Achat /CAFE TEST, MTL', '12.00', ''), row(2, 'Achat /MAXI', '45.67', ''), row(3, 'Paie /TEST', '', '500.00')].join('\n'),
      false,
    )!;
    expect(s.rows.map((r) => readLine(r, s.mapping))).toMatchObject([
      { description: 'Achat /CAFE TEST, MTL', kind: 'expense', amountCents: 1200 },
      { kind: 'expense', amountCents: 4567 },
      { kind: 'income', amountCents: 50000 },
    ]);
  });

  it('ne recolle pas une cellule vide en trop', () => {
    const s = readStatement('2026-12-01,LYFT,18.50\n2026-12-02,OPUS,10.00\n2026-12-03,FIZZ,32.83,', true)!;
    expect(readLine(s.rows[2]!, s.mapping)).toMatchObject({ description: 'FIZZ', amountCents: 3283 });
  });

  it('refuse un fichier sans date', () => {
    expect(readStatement('bonjour,ceci', false)).toBeNull();
    expect(readStatement('', false)).toBeNull();
  });
});

describe('dates et montants', () => {
  it('lit les trois formats et refuse une date impossible', () => {
    expect(parseCsvDate('2026/12/02', 'ymd')).toBe('2026-12-02');
    expect(parseCsvDate('2/12/2026', 'dmy')).toBe('2026-12-02');
    expect(parseCsvDate('12-02-2026', 'mdy')).toBe('2026-12-02');
    expect(parseCsvDate('2026/02/30', 'ymd')).toBeNull();
  });

  it.each([
    ['45.67', 4567],
    ['1 234,56', 123456],
    ['1\u00a0234,56 $', 123456],
    ['1,234.56', 123456],
    ['1.234,56', 123456],
    ['1,234', 123400],
    ['12,5', 1250],
    ['-12.00', -1200],
    ['12,00-', -1200],
    ['(12.00)', -1200],
    ['0.29', 29],
  ])('lit « %s »', (raw, cents) => expect(parseCsvAmount(raw)).toBe(cents));

  it.each(['', 'abc', '12.345.6', '2026/12/02'])('refuse « %s »', (raw) => expect(parseCsvAmount(raw)).toBeNull());
});

describe('guessMapping', () => {
  it('trouve les colonnes AccèsD sans titres', () => {
    const m = guessMapping(CHEQUING, false)!;
    expect(m).toMatchObject({ date: 3, dateFormat: 'ymd', description: 5, amountMode: 'split', withdrawal: 7, deposit: 8 });
    expect(CHEQUING.map((r) => readLine(r, m))).toEqual([
      { date: '2026-12-02', description: 'Achat / MAXI #1234', kind: 'expense', amountCents: 4567 },
      { date: '2026-12-03', description: 'Dépôt direct / PAIE', kind: 'income', amountCents: 50000 },
      { date: '2026-12-04', description: 'Achat / "CHEZ" TEST, MTL', kind: 'expense', amountCents: 1200 },
    ]);
  });

  it('utilise les titres et saute la ligne de titres', () => {
    const rows = parseCsv('Date;Description;Montant;Solde\n13/12/2026;FIZZ;-32,83;100,00\n14/12/2026;PAIE;200,00;300,00');
    const m = guessMapping(rows, false)!;
    expect(m).toMatchObject({ date: 0, dateFormat: 'dmy', description: 1, amountMode: 'single', amount: 2, positiveIs: 'income' });
    expect(readLine(rows[0]!, m)).toBeNull();
    expect(readLine(rows[1]!, m)).toMatchObject({ kind: 'expense', amountCents: 3283 });
    expect(columnLabels(rows, m)[1]).toBe('2 · Description');
  });

  it('carte de crédit : un montant positif est un achat, un négatif un paiement', () => {
    const rows = parseCsv('2026-12-01,LYFT,18.50\n2026-12-05,PAIEMENT CAISSE,-300.00');
    const m = guessMapping(rows, true)!;
    expect(rows.map((r) => readLine(r, m)?.kind)).toEqual(['expense', 'income']);
  });

  it('retraits seulement : des sorties, sans confondre avec le solde', () => {
    const rows = parseCsv('2026/12/01,"MAXI",45.67,,954.33\n2026/12/02,"OPUS",10.00,,944.33');
    const m = guessMapping(rows, false)!;
    expect(rows.map((r) => readLine(r, m))).toMatchObject([
      { kind: 'expense', amountCents: 4567 },
      { kind: 'expense', amountCents: 1000 },
    ]);
  });

  it('retourne null sans colonne de date', () => {
    expect(guessMapping([['a', 'b']], false)).toBeNull();
    expect(guessMapping([], false)).toBeNull();
  });
});
