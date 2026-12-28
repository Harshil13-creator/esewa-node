// Round decimal input half up, then keep all arithmetic in integer paisa.
export function toMinorUnits(value: number, field = "amount"): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${field} must be a finite, nonnegative number`);
  }
  const [coefficient, exponent = "0"] = value.toString().toLowerCase().split("e");
  const [whole, fraction = ""] = coefficient.split(".");
  const digits = BigInt(whole + fraction);
  const shift = Number(exponent) - fraction.length + 2;
  let minor: bigint;
  if (shift >= 0) {
    minor = digits * 10n ** BigInt(shift);
  } else {
    const divisor = 10n ** BigInt(-shift);
    minor = (digits + divisor / 2n) / divisor;
  }
  if (minor > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error(`${field} exceeds the supported amount range`);
  }
  return Number(minor);
}

export function formatMinorUnits(minor: number): string {
  if (!Number.isSafeInteger(minor) || minor < 0) {
    throw new Error("total amount exceeds the supported amount range");
  }
  const value = BigInt(minor);
  return `${value / 100n}.${(value % 100n).toString().padStart(2, "0")}`;
}
