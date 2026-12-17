const MAX_SAFE_CENTS = BigInt(Number.MAX_SAFE_INTEGER);

export function parseKshToCents(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? "").trim());
  if (!match) return null;

  const wholeKsh = BigInt(match[1]);
  const fractionalCents = BigInt((match[2] || "").padEnd(2, "0"));
  const cents = wholeKsh * 100n + fractionalCents;

  return cents <= MAX_SAFE_CENTS ? cents.toString() : null;
}

export function centsToKshInput(value) {
  const cents = toCentsBigInt(value);
  const wholeKsh = cents / 100n;
  const fractionalCents = String(cents % 100n).padStart(2, "0");

  return `${wholeKsh}.${fractionalCents}`;
}

export function formatCents(value) {
  const cents = toCentsBigInt(value);
  const isNegative = cents < 0n;
  const absoluteCents = isNegative ? -cents : cents;
  const wholeKsh = absoluteCents / 100n;
  const fractionalCents = String(absoluteCents % 100n).padStart(2, "0");
  const formattedWholeKsh = new Intl.NumberFormat("en-KE", {
    maximumFractionDigits: 0,
  }).format(wholeKsh);

  return `KSh ${isNegative ? "-" : ""}${formattedWholeKsh}.${fractionalCents}`;
}

function toCentsBigInt(value) {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isSafeInteger(value)) return BigInt(value);

  const normalized = String(value ?? "0").trim();
  if (!/^-?\d+$/.test(normalized)) return 0n;

  return BigInt(normalized);
}
