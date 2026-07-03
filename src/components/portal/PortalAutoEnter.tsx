"use client";

import { useEffect } from "react";
import type { PlatformView, Role } from "@/lib/types";
import { usePlatform } from "../shell/PlatformContext";

export function PortalAutoEnter({ role, view, org }: { role: Role; view: PlatformView; org?: string }) {
  const { switchRole } = usePlatform();

  useEffect(() => {
    switchRole(role, view, org);
  }, []);

  return (
    <section className="portal-page">
      <div className="portal-hero">
        <p className="eyebrow">Loading View</p>
        <h2>正在进入平台视角</h2>
        <span>系统正在写入服务端 Session 并进入对应驾驶舱或工作台。</span>
      </div>
    </section>
  );
}
