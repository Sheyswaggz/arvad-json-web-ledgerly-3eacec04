// Money is an integer count of a currency's minor units (cents, pence, yen) everywhere: in tables, in API
// payloads and in every sum. Only these helpers turn it into text and back, and only `percentOf` and
// `multiply` round, half away from zero, once per step.

/** The ISO 4217 currencies the domain prices in, each with its minor-unit exponent. */
export const CURRENCIES = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  CAD: 2,
  AUD: 2,
  NZD: 2,
  CHF: 2,
  SEK: 2,
  NOK: 2,
  DKK: 2,
  SGD: 2,
  INR: 2,
  ZAR: 2,
  BRL: 2,
  MXN: 2,
  JPY: 0,
} as const;
export type CurrencyCode = keyof typeof CURRENCIES;
export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];

/** The largest amount any value may hold: it fits a 32-bit integer column, and stays exact after a multiplication. */
export const MAX_MINOR = 1_000_000_000;

/** The largest unit price a line takes, so price times quantity stays inside the safe integer range. */
export const MAX_UNIT_PRICE = 100_000_000;

export const isCurrency = (code: string): code is CurrencyCode => Object.hasOwn(CURRENCIES, code);

/** The currency's minor-unit exponent; an unknown code counts as two decimals. */
export const exponentOf = (code: string): number => (isCurrency(code) ? CURRENCIES[code] : 2);

/** Divides and rounds half away from zero, in integers only. */
export function divideRounded(numerator: number, denominator: number): number {
  if (denominator <= 0 || !Number.isInteger(denominator))
    throw new RangeError("denominator must be a positive integer");
  const sign = numerator < 0 ? -1 : 1;
  const n = Math.abs(numerator);
  const q = Math.floor(n / denominator);
  const r = n - q * denominator;
  return sign * (r * 2 >= denominator ? q + 1 : q);
}

/** A share in basis points (1 % = 100) of an amount, rounded once. */
export const percentOf = (minor: number, basisPoints: number): number =>
  divideRounded(minor * basisPoints, 10_000);

/** A unit price times a quantity of up to two decimals, rounded once to the minor unit. */
export function multiply(unitMinor: number, quantity: number): number {
  const hundredths = Math.round(quantity * 100);
  return divideRounded(unitMinor * hundredths, 100);
}

/** The exact sum of amounts; throws past the bound, so an overflow never reaches a table. */
export function sumMinor(values: readonly number[]): number {
  let total = 0;
  for (const v of values) {
    if (!Number.isInteger(v)) throw new RangeError(`${v} is not a whole number of minor units`);
    total += v;
  }
  if (!Number.isSafeInteger(total)) throw new RangeError("sum out of range");
  return total;
}

/**
 * Splits an amount over weights so the parts add up to it exactly: each part is the floor of its share, and the
 * units left over go to the largest remainders, the earliest first on a tie. Zero weights take nothing; with no
 * positive weight the whole amount goes to the first part.
 */
export function allocate(total: number, weights: readonly number[]): number[] {
  if (!weights.length) return [];
  const sign = total < 0 ? -1 : 1;
  const amount = Math.abs(total);
  const sum = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (sum === 0) return weights.map((_, i) => (i === 0 ? total : 0));
  const parts = weights.map((w) => {
    const exact = (amount * Math.max(0, w)) / sum;
    return { floor: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = amount - parts.reduce((s, p) => s + p.floor, 0);
  const order = parts
    .map((p, i) => ({ i, rest: p.rest }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  const out = parts.map((p) => p.floor);
  for (const { i } of order) {
    if (left <= 0) break;
    if ((weights[i] ?? 0) <= 0) continue;
    out[i]! += 1;
    left -= 1;
  }
  return out.map((v) => v * sign);
}

/** Minor units as a decimal number of major units, for display and for the PDF only. */
export const toMajor = (minor: number, currency: string): number =>
  minor / 10 ** exponentOf(currency);

/**
 * Text a person typed ("1,250.5", "12", "0.99") as minor units, read digit by digit so no float rounding enters;
 * null for anything else, a negative, more decimals than the currency has, or more than the bound.
 */
export function parseAmount(text: string, currency: string): number | null {
  const exponent = exponentOf(currency);
  const cleaned = text.trim().replace(/[\s,]/g, "");
  const match = /^(\d{1,12})(?:\.(\d*))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1]!;
  const fraction = match[2] ?? "";
  if (fraction.length > exponent) return null;
  const minor = Number(whole) * 10 ** exponent + Number(fraction.padEnd(exponent, "0") || "0");
  return minor <= MAX_MINOR ? minor : null;
}

const formatters = new Map<string, Intl.NumberFormat>();

/** An amount in its currency for people: "$1,250.50", "¥12,000". */
export function formatMoney(minor: number, currency: string, locale = "en-US"): string {
  const key = `${locale}|${currency}`;
  let f = formatters.get(key);
  if (!f) {
    const exponent = exponentOf(currency);
    f = isCurrency(currency)
      ? new Intl.NumberFormat(locale, {
          style: "currency",
          currency,
          currencyDisplay: "narrowSymbol",
          minimumFractionDigits: exponent,
          maximumFractionDigits: exponent,
        })
      : new Intl.NumberFormat(locale, {
          minimumFractionDigits: exponent,
          maximumFractionDigits: exponent,
        });
    formatters.set(key, f);
  }
  return f.format(toMajor(minor, currency));
}

/** An amount as plain digits with its code, for documents whose fonts lack a currency's symbol: "USD 1,250.50". */
export function formatMoneyCode(minor: number, currency: string, locale = "en-US"): string {
  const exponent = exponentOf(currency);
  const digits = new Intl.NumberFormat(locale, {
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  }).format(toMajor(minor, currency));
  return `${currency} ${digits}`;
}

/** Basis points as a percentage for people: 2000 → "20%", 825 → "8.25%". */
export const formatRate = (basisPoints: number): string =>
  `${(basisPoints / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;
