import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Read-only health endpoint. Returns service status without leaking secrets.
 */
export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "restorunt",
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
