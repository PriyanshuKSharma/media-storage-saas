import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { getSubscriptionPlan } from "@/lib/subscriptionPlans";

function parseCsvEnv(value?: string): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export interface AdminContext {
  userId: string | null;
  email: string | null;
  displayName: string | null;
  isAdmin: boolean;
  canBootstrapAdmin: boolean;
}

/**
 * Checks whether the current signed-in user has Admin privileges via:
 *  1. ADMIN_USER_IDS or ADMIN_EMAILS environment variables
 *  2. Clerk publicMetadata.role === "admin"
 *  3. Neon PostgreSQL UserProfile.role === "admin"
 *
 * If zero admins exist in the database AND no env-var allowlist is set,
 * `canBootstrapAdmin` is returned as true so the startup founder can claim
 * Admin access cleanly on first login.
 */
export async function resolveAdminContext(): Promise<AdminContext> {
  const { userId } = await auth();
  if (!userId) {
    return {
      userId: null,
      email: null,
      displayName: null,
      isAdmin: false,
      canBootstrapAdmin: false,
    };
  }

  await ensureDriveSchema();

  const clerkUser = await currentUser().catch(() => null);
  const email =
    clerkUser?.emailAddresses?.[0]?.emailAddress?.toLowerCase() || null;
  const displayName =
    clerkUser?.fullName ||
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ") ||
    clerkUser?.username ||
    email?.split("@")[0] ||
    null;

  const envAdminIds = parseCsvEnv(process.env.ADMIN_USER_IDS);
  const envAdminEmails = parseCsvEnv(process.env.ADMIN_EMAILS);
  const hasEnvAllowlist = envAdminIds.length > 0 || envAdminEmails.length > 0;

  const clerkRole = (clerkUser?.publicMetadata as { role?: string } | undefined)
    ?.role;

  const isEnvAdmin =
    envAdminIds.includes(userId.toLowerCase()) ||
    (email !== null && envAdminEmails.includes(email)) ||
    clerkRole === "admin";

  const [profile, adminCount] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId } }),
    prisma.userProfile.count({ where: { role: "admin" } }),
  ]);

  const isDbAdmin = profile?.role === "admin";
  const isAdmin = isEnvAdmin || isDbAdmin;

  // Keep DB profile synced if user is an env/Clerk admin
  if (isEnvAdmin && (!profile || profile.role !== "admin")) {
    await prisma.userProfile
      .upsert({
        where: { userId },
        update: {
          role: "admin",
          ...(email ? { email } : {}),
          ...(displayName ? { displayName } : {}),
        },
        create: {
          userId,
          email,
          displayName,
          role: "admin",
          planId: "basic",
          theme: "dark",
          defaultVisibility: "private",
        },
      })
      .catch(() => {});
  }

  const canBootstrapAdmin = !isAdmin && !hasEnvAllowlist && adminCount === 0;

  return {
    userId,
    email,
    displayName,
    isAdmin,
    canBootstrapAdmin,
  };
}

export async function getUserStorageStatus(userId: string): Promise<{
  planId: string;
  usedBytes: number;
  effectiveQuotaBytes: number;
  customQuotaBytes: number | null;
  isSuspended: boolean;
  role: string;
}> {
  await ensureDriveSchema();

  const [profile, items] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId } }),
    prisma.vaultItem.findMany({
      where: { userId, isTrashed: false },
      select: { compressedSize: true },
    }),
  ]);

  const plan = getSubscriptionPlan(profile?.planId || "basic");
  const customQuotaBytes =
    profile?.customQuotaBytes && Number(profile.customQuotaBytes) > 0
      ? Number(profile.customQuotaBytes)
      : null;

  const effectiveQuotaBytes = customQuotaBytes ?? plan.quotaBytes;
  const usedBytes = items.reduce(
    (sum, item) => sum + (Number(item.compressedSize) || 0),
    0
  );

  return {
    planId: plan.id,
    usedBytes,
    effectiveQuotaBytes,
    customQuotaBytes,
    isSuspended: Boolean(profile?.isSuspended),
    role: profile?.role || "user",
  };
}
