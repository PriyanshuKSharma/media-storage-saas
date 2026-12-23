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
  description: string;
  features: string[];
  tone: "blue" | "purple" | "indigo";
  popular?: boolean;
}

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
    quotaLabel: "25 GB",
    quotaBytes: 25 * 1024 * 1024 * 1024,
    price: { usd: 0, inr: 0 },
    description: "Perfect for individuals, creators, and small teams.",
    tone: "blue",
    features: [
      "25 GB Global & Personal Drive",
      "1 Connected Drive Source",
      "Direct Signed Uploads up to 100 MB",
      "Public /f/[id] Shareable Links",
      "Basic FinOps Storage Analytics",
      "Community Support",
    ],
  },
  {
    id: "pro",
    name: "Professional",
    quotaLabel: "2 TB",
    quotaBytes: 2 * 1024 * 1024 * 1024 * 1024,
    price: { usd: 4, inr: 370 },
    description: "Scaling media & file operations with advanced automation.",
    tone: "purple",
    popular: true,
    features: [
      "2 TB Pooled Cloud Vault Storage",
      "Unlimited Connected Drives & URL Imports",
      "Advanced Cost Intelligence & Telemetry",
      "Priority Email Support",
      "Custom Folder Permissions & Sharing",
      "Automated Backups & 30-Day Trash Recovery",
      "AI Social Studio & Auto-MP4 Compression",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    quotaLabel: "Unlimited",
    quotaBytes: 50 * 1024 * 1024 * 1024 * 1024,
    price: { usd: 199, inr: 16000 },
    description: "Enterprise-grade security, governance, and global scale.",
    tone: "indigo",
    features: [
      "Everything in Professional",
      "Multi-Org Workspace Management",
      "Unlimited Active Drives & Folders",
      "Dedicated Account Manager",
      "Custom SLA & Priority Support",
      "SSO & SAML Integration",
      "Advanced Role-Based Access Control",
      "Compliance Auditing & Webhook Automation",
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
