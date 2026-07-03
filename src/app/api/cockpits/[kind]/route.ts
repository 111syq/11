import { NextResponse } from "next/server";
import { aggregateCockpit, allCockpitKinds } from "@/lib/cockpits";
import { getSessionContext, readState } from "@/lib/store";
import type { CockpitKind } from "@/lib/types";

export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (!allCockpitKinds.includes(kind as CockpitKind)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const context = await getSessionContext();
  const url = new URL(request.url);
  const filters = Object.fromEntries(url.searchParams.entries());
  return NextResponse.json(aggregateCockpit(await readState(), context.role, kind as CockpitKind, filters, context));
}
