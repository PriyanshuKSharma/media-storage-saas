export const USD_TO_INR = 84;

export interface PlanDefinition {
  id: "basic" | "pro" | "enterprise";
  name: string;
  quotaLabel: string;
  quotaBytes: number;
  priceInr: number;
  priceUsd: number;
}

const GB = 1024 * 1024 * 1024;

export const PLANS: PlanDefinition[] = [
  {
    id: "basic",
    name: "Basic",
    quotaLabel: "10 GB",
    quotaBytes: 10 * GB,
    priceInr: 0,
    priceUsd: 0,
  },
  {
    id: "pro",
    name: "Professional",
    quotaLabel: "100 GB",
    quotaBytes: 100 * GB,
    priceInr: 999,
    priceUsd: 12,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    quotaLabel: "1 TB",
    quotaBytes: 1024 * GB,
    priceInr: 24999,
    priceUsd: 299,
  },
];

export function getPlan(id?: string | null): PlanDefinition {
  return PLANS.find((p) => p.id === id) || PLANS[0];
}

export function formatBytes(bytes: number): string {
  const n = Number(bytes) || 0;
  if (n <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(
    units.length - 1,
    Math.floor(Math.log(n) / Math.log(1024))
  );
  const val = n / Math.pow(1024, idx);
  return `${val >= 100 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatMoney(
  amountInr: number,
  currency: "INR" | "USD" = "INR"
): string {
  const safe = Number(amountInr) || 0;
  if (currency === "USD") {
    const usd = safe / USD_TO_INR;
    return `$${usd.toLocaleString("en-US", {
      minimumFractionDigits: usd < 100 ? 2 : 0,
      maximumFractionDigits: usd < 100 ? 2 : 0,
    })}`;
  }
  return `₹${Math.round(safe).toLocaleString("en-IN")}`;
}
