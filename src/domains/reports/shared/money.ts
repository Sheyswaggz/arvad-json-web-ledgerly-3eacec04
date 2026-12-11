// The minor unit of a currency, as the platform's number formatting knows it, so a column kept in minor units reads
// in whole units whichever currency it holds.

/** An ISO 4217 code: three capital letters. */
export const isCurrencyCode = (code: unknown): code is string =>
  typeof code === "string" && /^[A-Z]{3}$/.test(code);

/** The decimal places of a currency's minor unit: 2 for USD, 0 for JPY, 3 for BHD; 2 for a code it does not know. */
export function minorDigitsOf(currency: string): number {
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}
