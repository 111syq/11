"use client";

import Link from "next/link";
import { useState } from "react";
import { Building2, Landmark, Network, ShieldCheck, Users } from "lucide-react";
import type { PlatformView, Role } from "@/lib/types";
import { usePlatform } from "../shell/PlatformContext";

const orgs = ["国际AMC", "上海浦发银行", "国泰海通证券", "上海农商银行"];

export function PortalHome({ mode = "root" }: { mode?: "root" | "group" | "holding" | "institution" }) {
  const { state, switchRole } = usePlatform();
  const [org, setOrg] = useState(state?.activeOrg && orgs.includes(state.activeOrg) ? state.activeOrg : "国际AMC");

  async function enter(role: Role, view: PlatformView, activeOrg?: string) {
    await switchRole(role, view, activeOrg);
  }

  if (mode === "holding") {
    return (
      <PortalFrame title="金控 / 国贸入口" subtitle="请选择领导层经营驾驶舱或业务部门工作台，权限由服务端视角控制。">
        <PortalCard icon={Landmark} title="领导层" desc="经营总览、机构对比、预算偏差、重点风险摘要。" meta="当前 Demo 身份：金控 / 国贸领导层" onEnter={() => enter("holding", "holding-leadership")} />
        <PortalCard icon={Network} title="业务部门" desc="报送进度、数据质量、超期任务、并表差异和业务模块办理入口。" meta="当前 Demo 身份：金控 / 国贸业务部门" onEnter={() => enter("holding", "holding-business")} />
      </PortalFrame>
    );
  }

  if (mode === "institution") {
    return (
      <PortalFrame title="下设金融机构入口" subtitle="先选择演示机构，再进入领导层或业务部门视角。">
        <div className="portal-org-picker">
          <span>当前机构</span>
          <select value={org} onChange={(event) => setOrg(event.target.value)}>
            {orgs.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <PortalCard icon={Building2} title="领导层" desc="本机构资产负债、收入利润、现金流、资本水平、风险与整改进展。" meta={`当前 Demo 身份：${org} 领导层`} onEnter={() => enter("institution", "institution-leadership", org)} />
        <PortalCard icon={Users} title="业务部门" desc="本期任务、待补正、数据质量、会计差异、预警回函和整改反馈。" meta={`当前 Demo 身份：${org} 业务部门`} onEnter={() => enter("institution", "institution-business", org)} />
      </PortalFrame>
    );
  }

  if (mode === "group") {
    return (
      <PortalFrame title="集团入口" subtitle="集团管理层默认进入经营驾驶舱，可穿透下设机构、风险和并表进度。">
        <PortalCard icon={ShieldCheck} title="集团管理层" desc="集团经营全景、机构贡献、预算执行、重大风险与三类并表进度。" meta="当前 Demo 身份：集团管理层" onEnter={() => enter("group", "group-management")} />
      </PortalFrame>
    );
  }

  return (
    <PortalFrame title="选择平台入口" subtitle="进入后仍保留左侧工具栏和顶部栏，门户、驾驶舱、工作台与业务模块共用同一 App Shell。">
      <Link className="portal-card" href="/portal/group">
        <ShieldCheck size={30} />
        <strong>集团</strong>
        <span>集团总部管理层视角，查看全集团经营与并表摘要。</span>
        <em>当前 Demo 身份：集团管理层</em>
        <b>进入平台</b>
      </Link>
      <Link className="portal-card" href="/portal/holding">
        <Landmark size={30} />
        <strong>金控 / 国贸</strong>
        <span>领导层与业务部门双视角，查看授权管理范围。</span>
        <em>当前 Demo 身份：金控 / 国贸</em>
        <b>进入平台</b>
      </Link>
      <Link className="portal-card" href="/portal/institution">
        <Building2 size={30} />
        <strong>下设金融机构</strong>
        <span>选择具体机构后进入领导层或业务部门。</span>
        <em>当前 Demo 身份：国际AMC 等机构</em>
        <b>进入平台</b>
      </Link>
    </PortalFrame>
  );
}

function PortalFrame({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="portal-page">
      <div className="portal-hero">
        <p className="eyebrow">Platform Portal</p>
        <h2>{title}</h2>
        <span>{subtitle}</span>
      </div>
      <div className="portal-grid">{children}</div>
    </section>
  );
}

function PortalCard({ icon: Icon, title, desc, meta, onEnter }: { icon: typeof ShieldCheck; title: string; desc: string; meta: string; onEnter: () => void }) {
  return (
    <button className="portal-card" onClick={onEnter}>
      <Icon size={30} />
      <strong>{title}</strong>
      <span>{desc}</span>
      <em>{meta}</em>
      <b>进入平台</b>
    </button>
  );
}
