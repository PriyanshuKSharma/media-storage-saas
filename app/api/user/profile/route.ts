import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureDriveSchema } from "@/lib/bootstrap";
import { isSubscriptionPlanId } from "@/lib/subscriptionPlans";

const VALID_THEMES = ["dark", "light", "christmas", "interactive"] as const;
const VALID_VISIBILITY = ["public", "private"] as const;

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDriveSchema();

    const profile = await prisma.userProfile.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        planId: "basic",
        theme: "dark",
        defaultVisibility: "private",
      },
    });

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Failed to load user profile:", error);
    return NextResponse.json(
      { error: "Failed to load user profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureDriveSchema();

    const body = (await request.json()) as {
      planId?: string;
      theme?: string;
      defaultVisibility?: string;
    };

    const updateData: {
      planId?: string;
      theme?: string;
      defaultVisibility?: string;
    } = {};

    if (body.planId && isSubscriptionPlanId(body.planId)) {
      updateData.planId = body.planId;
    }
    if (
      body.theme &&
      (VALID_THEMES as readonly string[]).includes(body.theme)
    ) {
      updateData.theme = body.theme;
    }
    if (
      body.defaultVisibility &&
      (VALID_VISIBILITY as readonly string[]).includes(body.defaultVisibility)
    ) {
      updateData.defaultVisibility = body.defaultVisibility;
    }

    const profile = await prisma.userProfile.upsert({
      where: { userId },
      update: updateData,
      create: {
        userId,
        planId: updateData.planId || "basic",
        theme: updateData.theme || "dark",
        defaultVisibility: updateData.defaultVisibility || "private",
      },
    });

    return NextResponse.json(profile);
  } catch (error) {
    console.error("Failed to update user profile:", error);
    return NextResponse.json(
      { error: "Failed to update user profile" },
      { status: 500 }
    );
  }
}
