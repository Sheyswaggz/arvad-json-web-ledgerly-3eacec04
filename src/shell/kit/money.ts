import type { MoneyFormat } from "../api/registry-types";

/**
 * A stat's figure as money: the stored number moved down by the field's minor digits, in the currency's symbol
 * ("$12,400"). A whole amount prints without decimals, any other with the currency's own.
 */
export function moneyFormat({ currency, minorDigits }: MoneyFormat): (n: number) => string {
  const whole = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  const exact = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const scale = 10 ** minorDigits;
  return (n) => {
    // Integer arithmetic decides wholeness, so 1240050 cents is never read as a whole 12400.5 after rounding.
    const units = Math.round(n);
    return units % scale === 0 ? whole.format(units / scale) : exact.format(units / scale);
  };
}
