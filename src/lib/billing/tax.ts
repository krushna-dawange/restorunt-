/**
 * Precise monetary arithmetic.
 *
 * All money is handled as INTEGER minor units (e.g. paise/cents) to avoid
 * floating-point drift. Never use floats for currency.
 */

export type MinorUnit = number;

export const TAX_ROUNDING_HALF_UP = "half-up" as const;

/**
 * Round a minor-unit amount half-up (the conventional ledger rounding).
 * Input must be an integer minor-unit amount; rate is a percentage (e.g. 18 for 18%).
 */
export function roundHalfUp(value: number): number {
  return value >= 0 ? Math.floor(value + 0.5) : Math.ceil(value - 0.5);
}

/**
 * Tax on `amount` at `ratePercent`.
 * Returns integer minor units. Rate may be fractional (e.g. 2.5).
 */
export function calculateTax(amount: MinorUnit, ratePercent: number): MinorUnit {
  if (!Number.isInteger(amount)) {
    throw new Error("amount must be an integer number of minor units");
  }
  if (!Number.isFinite(ratePercent)) {
    throw new Error("ratePercent must be finite");
  }
  return roundHalfUp((Math.abs(amount) * ratePercent) / 100) * Math.sign(amount);
}

/**
 * Total = subtotal + tax (integer minor units).
 */
export function addTax(subtotal: MinorUnit, tax: MinorUnit): MinorUnit {
  if (!Number.isInteger(subtotal) || !Number.isInteger(tax)) {
    throw new Error("subtotal and tax must be integer minor units");
  }
  return subtotal + tax;
}

/**
 * Split an amount across n equal parts; each part is integer minor units.
 * The remainder goes to the first parts (deterministic).
 */
export function splitEvenly(amount: MinorUnit, parts: number): MinorUnit[] {
  if (!Number.isInteger(amount) || !Number.isInteger(parts) || parts < 1) {
    throw new Error("amount must be an integer minor-unit amount and parts >= 1");
  }
  const base = Math.floor(amount / parts);
  const remainder = amount - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < remainder ? 1 : 0));
}
