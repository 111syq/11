import { NextResponse } from "next/server";
import type { PlatformView, Role } from "@/lib/types";
import { roleForPlatformView } from "@/lib/store";

const defaultView: Record<Role, PlatformView> = {
  group: "group-management",
  holding: "holding-leadership",
  institution: "institution-leadership"
};

function isView(value: string | undefined): value is PlatformView {
  return value === "group-management" || value === "holding-leadership" || value === "holding-business" || value === "institution-leadership" || value === "institution-business";
}

export async function POST(request: Request) {
  const body = (await request.json()) as { role?: Role; view?: PlatformView; org?: string };
  if (body.role !== "group" && body.role !== "holding" && body.role !== "institution") return NextResponse.json({ error: "无效角色" }, { status: 400 });
  const view = isView(body.view) && roleForPlatformView(body.view) === body.role ? body.view : defaultView[body.role];
  const org = body.role === "institution" ? body.org || "国际AMC" : body.role === "holding" ? "金控公司 / 国资公司" : "上海国际集团";
  const response = NextResponse.json({ ok: true, role: body.role, view, org });
  response.cookies.set("demoRole", body.role, { sameSite: "lax", path: "/" });
  response.cookies.set("demoView", view, { sameSite: "lax", path: "/" });
  response.cookies.set("demoOrg", org, { sameSite: "lax", path: "/" });
  return response;
}
