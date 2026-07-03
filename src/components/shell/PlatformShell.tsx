"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  ClipboardList,
  Database,
  FileSpreadsheet,
  FileText,
  Gauge,
  Home,
  LayoutDashboard,
  Lock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  Workflow
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DemoState, PlatformView, Role } from "@/lib/types";
import { cockpitRouteByView, navigationBlueprint, roleByView, workbenchRouteByView, type NavigationItemKind } from "@/lib/information-architecture";
import { PlatformContext, type PlatformState } from "./PlatformContext";

type MenuItem = { href: string; label: string; icon: LucideIcon };

const roleHome: Record<Role, string> = { group: "/workbench/group", holding: "/workbench/holding", institution: "/workbench/institution" };
const roleNames: Record<Role, string> = { group: "集团总部", holding: "金控 / 国贸", institution: "下设金融机构" };
const defaultView: Record<Role, PlatformView> = { group: "group-management", holding: "holding-leadership", institution: "institution-leadership" };
const viewLabels: Record<PlatformView, string> = {
  "group-management": "集团管理层",
  "holding-leadership": "金控领导层",
  "holding-business": "金控业务部门",
  "institution-leadership": "机构领导层",
  "institution-business": "机构业务部门"
};
const menuIcons: Record<NavigationItemKind, LucideIcon> = {
  cockpit: LayoutDashboard,
  workbench: Home,
  todo: ClipboardList,
  task: ClipboardList,
  data: Database,
  risk: AlertTriangle,
  capital: Gauge,
  accounting: FileSpreadsheet,
  warning: Workflow,
  major: Bell,
  report: FileText,
  system: ShieldCheck
};

function moduleBreadcrumb(pathname: string) {
  if (pathname.startsWith("/tasks")) return "任务协同";
  if (pathname.startsWith("/validation") || pathname.startsWith("/reporting")) return "数据报送与校验";
  if (pathname.startsWith("/risk/monitoring") || pathname.startsWith("/risk/recheck") || pathname.startsWith("/risk/thresholds")) return "风险并表管理";
  if (pathname.startsWith("/risk/warnings") || pathname.startsWith("/risk/remediation")) return "预警与整改";
  if (pathname.startsWith("/capital")) return "资本并表管理";
  if (pathname.startsWith("/accounting")) return "会计并表管理";
  if (pathname.startsWith("/major-events")) return "重大风险事件";
  if (pathname.startsWith("/reports")) return "报告汇总";
  if (pathname.startsWith("/data")) return "数据管理";
  if (pathname.startsWith("/system") || pathname.startsWith("/audit")) return "系统管理";
  if (pathname.startsWith("/portal")) return "入口选择";
  return "平台首页";
}

function menuFor(role: Role, view: PlatformView): MenuItem[] {
  return navigationBlueprint(role, view).map((item) => ({ href: item.href, label: item.label, icon: menuIcons[item.kind] }));
}

export function PlatformShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<PlatformState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("platform-sidebar-collapsed") === "1");
  }, []);

  async function refresh() {
    setLoading(true);
    const response = await fetch("/api/state", { cache: "no-store" });
    setState((await response.json()) as PlatformState);
    setLoading(false);
  }

  async function act(action: string, id?: string, payload?: Record<string, string>) {
    setError("");
    const response = await fetch("/api/actions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, id, payload }) });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error || "操作失败");
      return;
    }
    setState(json);
  }

  async function switchRole(role: Role, view = defaultView[role], org?: string) {
    await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role, view, org }) });
    await refresh();
    router.push(view.includes("business") ? workbenchRouteByView[view] : cockpitRouteByView[view]);
  }

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("platform-sidebar-collapsed", next ? "1" : "0");
  }

  useEffect(() => {
    refresh();
  }, []);

  const role = state?.role || "group";
  const view = state?.view || defaultView[role];
  const menus = useMemo(() => menuFor(role, view), [role, view]);
  const unread = state?.messages.filter((m) => !m.read).length || 0;
  const currentCockpit = cockpitRouteByView[view];
  const currentWorkbench = workbenchRouteByView[view];
  const breadcrumbRole = role === "group" ? "集团" : role === "holding" ? "金控/国贸" : state?.activeOrg || "下设金融机构";
  const breadcrumbView = view === "group-management" ? "管理层" : view.includes("leadership") ? "领导层" : "业务部门";
  const activeSurface = pathname.startsWith("/cockpits") ? (view.includes("business") ? "业务驾驶舱" : "经营驾驶舱") : pathname.startsWith("/workbench") ? "业务工作台" : moduleBreadcrumb(pathname);

  return (
    <PlatformContext.Provider value={{ state, loading, refresh, act, switchRole, error }}>
      <div className={`platform-shell ${collapsed ? "is-collapsed" : ""}`}>
        <aside className="platform-sidebar" data-testid="platform-sidebar">
          <div className="sidebar-brand">
            <div className="brand-logo">合</div>
            {!collapsed && <div><strong>集团并表</strong><span>Consolidation Suite</span></div>}
          </div>
          <button className="sidebar-toggle" onClick={toggleCollapsed} aria-label="折叠侧栏">
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
          <nav className="sidebar-menu">
            {menus.map((item) => {
              const active = pathname === item.href || (pathname.startsWith("/cockpits") && item.href === currentCockpit);
              const Icon = item.icon;
              return (
                <div className="menu-block" key={item.href}>
                  <Link className={`menu-link ${active ? "active" : ""}`} href={item.href} title={item.label}>
                    <Icon size={17} />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                </div>
              );
            })}
          </nav>
        </aside>
        <section className="platform-stage">
          <header className="platform-header" data-testid="platform-header">
            <div className="header-left">
              <button className="mobile-menu"><Menu size={18} /></button>
              <div>
                <div className="breadcrumb">{breadcrumbRole} &gt; {breadcrumbView} &gt; {activeSurface}</div>
                <h1>上海国际集团并表管理平台</h1>
              </div>
            </div>
            <div className="header-tools">
              <div className="mode-switch" aria-label="驾驶舱与工作台切换">
                <Link className={pathname.startsWith("/cockpits") ? "active" : ""} href={currentCockpit}>驾驶舱</Link>
                <Link className={pathname.startsWith("/workbench") ? "active" : ""} href={currentWorkbench}>工作台</Link>
              </div>
              <label className="global-search"><Search size={15} /><input placeholder="搜索任务、预警、指标、报告" /></label>
              <select value={view} onChange={(event) => {
                const nextView = event.target.value as PlatformView;
                switchRole(roleByView[nextView], nextView, state?.activeOrg);
              }}>
                <option value="group-management">集团管理层</option>
                <option value="holding-leadership">金控 / 国贸领导层</option>
                <option value="holding-business">金控 / 国贸业务部门</option>
                <option value="institution-leadership">金融机构领导层</option>
                <option value="institution-business">金融机构业务部门</option>
              </select>
              <select value={role} onChange={(event) => switchRole(event.target.value as Role)}>
                <option value="group">集团</option>
                <option value="holding">金控 / 国贸</option>
                <option value="institution">下设金融机构</option>
              </select>
              <Link className="message-chip" href="/messages"><Bell size={15} />{unread}</Link>
            </div>
          </header>
          <main className="platform-content">
            {error && <div className="toast-error">{error}</div>}
            {!state && <div className="skeleton-page"><div /><div /><div /></div>}
            {state && children}
          </main>
        </section>
      </div>
    </PlatformContext.Provider>
  );
}

export function ForbiddenPanel({ current, required }: { current: Role; required?: Role }) {
  return (
    <div className="forbidden-panel">
      <Lock size={34} />
      <h2>403 无权限访问</h2>
      <p>当前角色为 {roleNames[current]}，不能访问 {required ? roleNames[required] : "该页面"}。</p>
      <Link className="primary-btn" href={roleHome[current]}>返回当前工作台</Link>
    </div>
  );
}
