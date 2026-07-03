"use client";

import Link from "next/link";
import { AlertTriangle, ClipboardList, FileSpreadsheet, Send, Upload } from "lucide-react";
import type { Role } from "@/lib/types";
import { ForbiddenPanel } from "../shell/PlatformShell";
import { usePlatform } from "../shell/PlatformContext";
import { translateStatus } from "./CockpitPage";

const cockpitByView = {
  "group-management": "/cockpits/group-management",
  "holding-leadership": "/cockpits/holding-leadership",
  "holding-business": "/cockpits/holding-business",
  "institution-leadership": "/cockpits/institution-leadership",
  "institution-business": "/cockpits/institution-business"
} as const;

export function WorkbenchPage({ expectedRole }: { expectedRole: Role }) {
  const { state, act } = usePlatform();
  if (!state) return null;
  if (state.role !== expectedRole) return <ForbiddenPanel current={state.role} required={expectedRole} />;
  const tasks = state.tasks.slice(0, 8);
  const warnings = state.warnings.slice(0, 5);
  const issues = state.validationIssues.slice(0, 5);

  return (
    <section className="workbench-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Workbench</p>
          <h2>{state.view.includes("business") ? "业务部门工作台" : "管理层工作台"}</h2>
          <span>{state.activeOrg} · 办理、审批、整改、填报和数据提交在此完成。</span>
        </div>
        <div className="heading-actions">
          <Link className="primary-btn" href={cockpitByView[state.view]}>进入业务驾驶舱</Link>
          <Link className="ghost-btn" href="/tasks">统一待办</Link>
        </div>
      </div>
      <div className="workbench-grid">
        <section className="module-panel">
          <h3><ClipboardList size={16} /> 待办任务</h3>
          <table className="data-table">
            <thead><tr><th>编号</th><th>事项</th><th>机构</th><th>状态</th><th>进度</th></tr></thead>
            <tbody>{tasks.map((item) => <tr key={item.id}><td>{item.id}</td><td>{item.title}</td><td>{item.org}</td><td>{translateStatus(item.status)}</td><td>{item.progress}%</td></tr>)}</tbody>
          </table>
          <div className="action-row">
            {state.role === "holding" && <button className="primary-btn" onClick={() => act("create-task")}><Send size={15} /> 下发报送任务</button>}
            {state.role === "institution" && state.tasks[0] && <button className="primary-btn" onClick={() => act("submit-reporting", state.tasks[0].id)}><Upload size={15} /> 提交报送</button>}
          </div>
        </section>
        <section className="module-panel">
          <h3><AlertTriangle size={16} /> 预警与整改</h3>
          <table className="data-table">
            <thead><tr><th>编号</th><th>指标</th><th>机构</th><th>状态</th><th>进度</th></tr></thead>
            <tbody>{warnings.map((item) => <tr key={item.id}><td>{item.id}</td><td>{item.indicator}</td><td>{item.org}</td><td>{translateStatus(item.status)}</td><td>{item.progress}%</td></tr>)}</tbody>
          </table>
          <div className="action-row"><Link className="ghost-btn" href="/risk/warnings">进入预警模块</Link><Link className="ghost-btn" href="/risk/remediation">整改反馈</Link></div>
        </section>
        <section className="module-panel">
          <h3><FileSpreadsheet size={16} /> 数据质量与并表差异</h3>
          <table className="data-table">
            <thead><tr><th>编号</th><th>问题</th><th>机构</th><th>状态</th></tr></thead>
            <tbody>{issues.map((item) => <tr key={item.id}><td>{item.id}</td><td>{item.issue}</td><td>{item.org}</td><td>{item.status}</td></tr>)}</tbody>
          </table>
          <div className="action-row"><Link className="ghost-btn" href="/validation">数据补正</Link><Link className="ghost-btn" href="/accounting/reconciliation">会计差异</Link></div>
        </section>
      </div>
    </section>
  );
}
