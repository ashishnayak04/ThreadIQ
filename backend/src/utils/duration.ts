const UNITS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

/**
 * Parses a duration string such as `7d`, `15m`, `2h` into milliseconds.
 * Used to interpret JWT expiry env values at runtime.
 */
export function parseDurationToMs(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value.trim());
  if (!match) {
    throw new Error(`Invalid duration string: "${value}" (expected e.g. 15m, 7d)`);
  }
  const amount = Number(match[1]);
  const unit = match[2];
  if (!amount || unit === undefined || UNITS[unit] === undefined) {
    throw new Error(`Invalid duration string: "${value}"`);
  }
  return amount * UNITS[unit];
}
