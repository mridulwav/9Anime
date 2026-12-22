const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// e.g. "a-hundred-percents-whnwv"
export function isValidSlug(value) {
  return (
    typeof value === "string" && value.length <= 200 && SLUG_PATTERN.test(value)
  );
}

// Numeric ids such as "5052"
export function isValidId(value) {
  return typeof value === "string" && /^[1-9]\d{0,14}$/.test(value);
}

// For free-text params such as a genre, studio name or user id
export function isValidName(value) {
  return (
    typeof value === "string" && value.trim().length > 0 && value.length <= 100
  );
}

// Returns the number, the fallback when the value is missing,
// or null when the value is invalid.
export function parseInteger(value, { fallback, min, max }) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;

  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max
    ? number
    : null;
}
export function isValidUuid(value) {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value)
  );
}
