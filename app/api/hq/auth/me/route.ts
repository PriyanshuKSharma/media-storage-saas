import { NextResponse } from "next/server";
import { getAdminSession, isUsingDefaultCredentials } from "@/lib/hq/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    id: session.id,
    email: session.email,
    name: session.name,
    role: session.role,
    permissions: session.permissions,
    defaultCredentialsWarning: isUsingDefaultCredentials(),
    databaseConfigured: Boolean(process.env.DATABASE_URL),
  });
}
