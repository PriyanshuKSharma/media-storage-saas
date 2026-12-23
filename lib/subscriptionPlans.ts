export const subscriptionPlanIds = ["basic", "pro", "enterprise"] as const;

export type SubscriptionPlanId = (typeof subscriptionPlanIds)[number];

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  name: string;
  quotaLabel: string;
  quotaBytes: number;
  price: {
    usd: number;
    inr: number;
  };
  infraBacking: string;
  description: string;
  features: string[];
  tone: "blue" | "purple" | "indigo";
  popular?: boolean;
}

/**
 * Verified real-world infrastructure rates (2026):
 * - Cloudinary: 1 credit = 1 GB storage OR 1 GB image bandwidth OR 2 GB paid video bandwidth OR 1,000 transformations.
 *   Free: $0 (25 credits), Plus: $99/mo ($89 annual, 225 credits ≈ $0.44/credit), Advanced: $249/mo ($224 annual, 600 credits ≈ $0.415/credit).
 * - Clerk Auth: Hobby $0 (50,000 MRUs free), Pro $25/mo ($20 annual, 50,000 MRUs then $0.02/MRU), Business $300/mo ($250 annual).
 * - Neon Postgres: Free $0, Launch $0.106/CU-hr + $0.35/GB-month, Scale $0.222/CU-hr + $0.35/GB-month.
 */
export const PROVIDER_RATES = {
  usdToInr: 84,
  cloudinary: {
    freeCredits: 25,
    plusMonthlyUsd: 99,
    plusCredits: 225,
    advancedMonthlyUsd: 249,
    advancedCredits: 600,
    effectiveUsdPerCredit: 0.44, // $99 / 225 credits
  },
  clerk: {
    freeMruLimit: 50000,
    proBaseMonthlyUsd: 25,
    businessBaseMonthlyUsd: 300,
    overagePerMruUsd: 0.02,
  },
  neon: {
    launchComputeUsdPerCuHr: 0.106,
    scaleComputeUsdPerCuHr: 0.222,
    storageUsdPerGbMonth: 0.35,
  },
} as const;

export const defaultSubscriptionPlanId: SubscriptionPlanId = "basic";

export const isSubscriptionPlanId = (
  value: unknown
): value is SubscriptionPlanId =>
  typeof value === "string" &&
  subscriptionPlanIds.includes(value as SubscriptionPlanId);

export const subscriptionPlans: SubscriptionPlan[] = [
  {
    id: "basic",
    name: "Basic",
    quotaLabel: "10 GB",
    quotaBytes: 10 * 1024 * 1024 * 1024,
    price: { usd: 0, inr: 0 },
    infraBacking: "Cloudinary Free (25 cr) · Clerk Hobby (50k MRU) · Neon Free",
    description:
      "Built on free-tier edge quotas—ideal for personal vaults and testing.",
    tone: "blue",
    features: [
      "10 GB Global & Personal Drive (shared 25-credit pool)",
      "Direct signed uploads up to 100 MB (videos) / 10 MB (docs)",
      "Cross-device sync via Neon Serverless Postgres",
      "Clerk multi-device auth with 1-hour inactivity guard",
      "Public /f/[id] share links & inline media preview",
      "Community & Help Center support",
    ],
  },
  {
    id: "pro",
    name: "Professional",
    quotaLabel: "100 GB",
    quotaBytes: 100 * 1024 * 1024 * 1024,
    price: { usd: 12, inr: 999 },
    infraBacking:
      "Cloudinary Plus ($99/225 cr pool) · Clerk Pro ($25 base) · Neon Launch ($0.106/CU-hr)",
    description:
      "Real-cost creator & team tier covering paid CDN bandwidth, transcoding, and HA Postgres.",
    tone: "purple",
    popular: true,
    features: [
      "100 GB managed vault + 2:1 boosted video CDN bandwidth",
      "20 MB images/docs & 2 GB max video upload tier",
      "Real-time Cloudinary + Clerk + Neon FinOps telemetry",
      "Multi-session account switching & MFA via Clerk Pro",
      "Always-warm Neon Launch Postgres metadata & backups",
      "AI Social Studio crops & automated folder permissions",
      "Priority email support (12h SLA)",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    quotaLabel: "1 TB+",
    quotaBytes: 1024 * 1024 * 1024 * 1024,
    price: { usd: 299, inr: 24999 },
    infraBacking:
      "Cloudinary Advanced ($249/600 cr) · Clerk Pro/Business SSO · Neon Scale ($0.222/CU-hr)",
    description:
      "Dedicated Cloudinary Advanced credits, enterprise SSO, and Neon Scale compute.",
    tone: "indigo",
    features: [
      "1 TB+ pooled storage & 600+ monthly Cloudinary credits",
      "Up to 4 GB video uploads + custom CNAME delivery domain",
      "Clerk Enterprise SSO / SAML, MFA & audit logs",
      "Neon Scale Postgres ($0.222/CU-hr + $0.35/GB-mo) HA",
      "Multi-org workspaces & role-based access control",
      "Dedicated account manager & 2h priority SLA",
    ],
  },
];

export function getSubscriptionPlan(id?: string | null): SubscriptionPlan {
  if (id && isSubscriptionPlanId(id)) {
    return (
      subscriptionPlans.find((plan) => plan.id === id) || subscriptionPlans[0]
    );
  }
  return subscriptionPlans[0];
}

export function formatPlanPrice(
  plan: SubscriptionPlan,
  currency: "usd" | "inr"
): string {
  if (currency === "inr") {
    return plan.price.inr === 0
      ? "₹0"
      : `₹${plan.price.inr.toLocaleString("en-IN")}`;
  }
  return plan.price.usd === 0
    ? "$0"
    : `$${plan.price.usd.toLocaleString("en-US")}`;
}
