import { NextResponse, type NextRequest } from "next/server";
import type { PlatformView, Role } from "./lib/types";
import { cockpitRouteByView, legacyCockpitSections, roleByView } from "./lib/information-architecture";

const defaultView: Record<Role, PlatformView> = {
  group: "group-management",
  holding: "holding-leadership",
  institution: "institution-leadership"
};

function isRole(value: string | undefined): value is Role {
  return value === "group" || value === "holding" || value === "institution";
}

function isView(value: string | undefined): value is PlatformView {
  return value === "group-management" || value === "holding-leadership" || value === "holding-business" || value === "institution-leadership" || value === "institution-business";
}

export function proxy(request: NextRequest) {
  const legacy = request.nextUrl.pathname.match(/^\/cockpits\/(overview|risk|capital|accounting|tasks|warnings|data-quality)$/);
  if (!legacy) return NextResponse.next();
  const roleCookie = request.cookies.get("demoRole")?.value;
  const viewCookie = request.cookies.get("demoView")?.value;
  const role = isRole(roleCookie) ? roleCookie : "group";
  const view = isView(viewCookie) && roleByView[viewCookie] === role ? viewCookie : defaultView[role];
  const url = request.nextUrl.clone();
  url.pathname = cockpitRouteByView[view];
  url.search = `?section=${legacyCockpitSections[legacy[1] as keyof typeof legacyCockpitSections]}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: "/cockpits/:path*"
};
