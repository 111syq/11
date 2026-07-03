"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, FileSpreadsheet, RefreshCw, Send, Upload } from "lucide-react";
import { usePlatform } from "../shell/PlatformContext";
import { translateStatus } from "./CockpitPage";

export function ModulePage({ moduleKey }: { moduleKey: string }) {
  const { state, act } = usePlatform();
  const [title, setTitle] = useState("2026Q2 风险限额指标补充报送");
  const [org, setOrg] = useState("国际AMC");
  const rows = useMemo(() => {
    if (!state) return [];
    if (moduleKey.includes("accounting")) return state.accountingBatches.flatMap((b) => [...b.assets.map((a) => ({ id: b.id, title: a.item, org: b.period, status: b.status, type: "会计测算", progress: b.progress })), ...b.eliminations.map((e) => ({ id: b.id, title: e.item, org: b.period, status: e.status, type: "抵消分录", progress: b.progress }))]);
    if (moduleKey === "validation") return state.validationIssues.map((v) => ({ id: v.id, title: v.issue, org: v.org, status: v.status, type: "数据质量", progress: v.status === "已关闭" ? 100 : 45 }));
    if (moduleKey === "warnings" || moduleKey === "remediation") return state.warnings.map((w) => ({ id: w.id, title: w.indicator, org: w.org, status: w.status, type: "预警整改", progress: w.progress }));
    if (moduleKey === "recheck") return state.rechecks.map((r) => ({ id: r.id, title: r.indicator, org: r.org, status: r.status, type: "指标重检", progress: r.status === "approved" ? 100 : 55 }));
    if (moduleKey === "messages") return state.messages.map((m) => ({ id: m.id, title: m.title, org: m.recordType, status: m.read ? "已读" : "未读", type: "消息", progress: m.read ? 100 : 20 }));
    if (moduleKey === "audit") return state.audit.map((a) => ({ id: a.id, title: a.action, org: a.actor, status: a.recordId, type: "审计", progress: 100 }));
    return state.tasks.map((t) => ({ id: t.id, title: t.title, org: t.org, status: t.status, type: t.type, progress: t.progress }));
  }, [state, moduleKey]);

  if (!state) return null;
  const cockpitHref = `/cockpits/${state.view}`;
  return (
    <section>
      <div className="module-panel">
        <div className="module-heading">
          <div><p className="eyebrow">Business Module</p><h2>{moduleTitle(moduleKey)}</h2><span>业务办理、填报、审批和整改在模块内完成；经营驾驶舱仅展示摘要和分析。</span></div>
          <div className="action-row">
            <Link className="ghost-btn" href={cockpitHref}>返回经营驾驶舱</Link>
            {moduleKey === "tasks-new" && state.role === "holding" && (
              <>
                <input value={title} onChange={(event) => setTitle(event.target.value)} />
                <select value={org} onChange={(event) => setOrg(event.target.value)}><option>国际AMC</option><option>上海浦发银行</option><option>国泰海通证券</option></select>
                <button className="primary-btn" onClick={() => act("create-task", undefined, { title, org })}><Send size={15} /> 下发任务</button>
              </>
            )}
            {state.role === "institution" && <button className="primary-btn" onClick={() => act("create-recheck")}><RefreshCw size={15} /> 提交重检</button>}
            {state.role === "institution" && state.tasks[0] && <button className="primary-btn" onClick={() => act("submit-reporting", state.tasks[0].id)}><Upload size={15} /> 提交报送</button>}
            {(state.role === "holding" || state.role === "group") && moduleKey.includes("accounting") && <button className="primary-btn" onClick={() => act("accounting-next", state.accountingBatches[0]?.id)}><FileSpreadsheet size={15} /> 推进会计并表</button>}
            <a className="ghost-btn" href="/api/export"><Download size={15} /> 导出</a>
          </div>
        </div>
        <table className="data-table">
          <thead><tr><th>编号</th><th>事项</th><th>机构/对象</th><th>类型</th><th>状态</th><th>进度</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={`${row.type}-${row.id}-${row.title}`}><td>{row.id}</td><td>{row.title}</td><td>{row.org}</td><td>{row.type}</td><td>{translateStatus(row.status)}</td><td>{row.progress}%</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

function moduleTitle(key: string) {
  const titles: Record<string, string> = {
    tasks: "任务协同", "tasks-new": "新建并下发任务", reporting: "数据报送", validation: "数据校验与补正", thresholds: "指标阈值设置", monitoring: "指标监测", warnings: "风险预警处置", recheck: "指标重检申请", remediation: "整改闭环", capital: "资本并表", reports: "报告成果", messages: "消息中心", audit: "审计轨迹", "major-events": "重大风险事件", data: "数据管理", system: "系统管理"
  };
  return titles[key] || "业务模块";
}
