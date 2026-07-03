import { NextResponse } from "next/server";
import { getSessionContext, readState, visibleState } from "@/lib/store";

export async function GET() {
  const context = await getSessionContext();
  return NextResponse.json(visibleState(await readState(), context.role, context));
}
