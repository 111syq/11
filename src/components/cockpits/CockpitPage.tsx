"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Download,
  X
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CockpitKind, CockpitPayload } from "@/lib/types";
import { usePlatform } from "../shell/PlatformContext";

export function CockpitPage({ kind }: { kind: CockpitKind }) {
  const { state } = usePlatform();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [payload, setPayload] = useState<CockpitPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState<CockpitPayload["list"][number] | null>(null);
  const [drill, setDrill] = useState("");

  const query = useMemo(() => Object.fromEntries(params.entries()), [params]);
  const qs = params.toString();

  async function load() {
    setLoading(true);
    const response = await fetch(`/api/cockpits/${kind}${qs ? `?${qs}` : ""}`, { cache: "no-store" });
    setPayload(await response.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [kind, qs]);

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  }

  function resetFilters() {
    router.push(pathname);
  }

  if (!state) return null;
  return (
    <OperatingCockpit
      payload={payload}
      loading={loading}
      query={query}
      setFilter={setFilter}
      resetFilters={resetFilters}
      drawer={drawer}
      setDrawer={setDrawer}
      drill={drill}
      setDrill={setDrill}
    />
  );
}

function OperatingCockpit({
  payload,
  loading,
  query,
  setFilter,
  resetFilters,
  drawer,
  setDrawer,
  drill,
  setDrill
}: {
  payload: CockpitPayload | null;
  loading: boolean;
  query: Record<string, string>;
  setFilter: (key: string, value: string) => void;
  resetFilters: () => void;
  drawer: CockpitPayload["list"][number] | null;
  setDrawer: (row: CockpitPayload["list"][number] | null) => void;
  drill: string;
  setDrill: (value: string) => void;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const title = payload?.title || "经营驾驶舱";

  function drillKpi(kpi: CockpitPayload["kpis"][number]) {
    if (kpi.route.startsWith("/cockpits")) setDrill(`${kpi.label} · 构成与来源`);
    else router.push(kpi.route);
  }

  return (
    <section className="operating-cockpit" data-testid="operating-cockpit">
      <div className="tech-bg" />
      <div className="operating-top">
        <div>
          <p className="eyebrow">Operating Intelligence</p>
          <h2>{title}</h2>
          <span>{payload?.subtitle || "正在加载经营聚合数据"}</span>
        </div>
        <div className="operating-actions">
          <Link className="neon-btn" href={`/workbench/${payload?.role || "group"}`}>返回工作台</Link>
          <a className="neon-btn" href={`/api/export?kind=${payload?.kind || "group-management"}`}><Download size={15} /> 导出</a>
        </div>
      </div>

      <div className="operating-filters">
        <label>期间<select value={query.period || "2026Q2"} onChange={(event) => setFilter("period", event.target.value)}><option>2026Q2</option><option>2026Q1</option><option>2025Q4</option><option>2025Q3</option></select></label>
        <label>机构<select value={query.organization || ""} onChange={(event) => setFilter("organization", event.target.value)}><option value="">全部机构</option><option>国际AMC</option><option>上海浦发银行</option><option>国泰海通证券</option><option>上海农商银行</option></select></label>
        <label>业务板块<select value={query.businessSegment || ""} onChange={(event) => setFilter("businessSegment", event.target.value)}><option value="">全部板块</option><option>银行</option><option>证券</option><option>AMC</option><option>资管</option></select></label>
        <label>指标类型<select value={query.indicatorType || ""} onChange={(event) => setFilter("indicatorType", event.target.value)}><option value="">全部指标</option><option value="profit">利润</option><option value="capital">资本</option><option value="budget">预算</option><option value="risk">风险</option></select></label>
        <label>风险等级<select value={query.riskLevel || ""} onChange={(event) => setFilter("riskLevel", event.target.value)}><option value="">全部等级</option><option value="red">红灯/风险</option><option value="yellow">黄灯/偏差</option><option value="green">正常</option></select></label>
        <button className="neon-btn" onClick={resetFilters}>重置</button>
        <button className={`neon-btn ${saved ? "saved" : ""}`} onClick={() => setSaved(true)}>{saved ? "已保存视图" : "保存常用视图"}</button>
      </div>

      {loading || !payload ? <DashboardSkeleton /> : (
        <>
          <div className="operating-kpis">
            {payload.kpis.map((kpi) => (
              <button className={`op-kpi tone-${kpi.tone}`} key={kpi.id} onClick={() => drillKpi(kpi)}>
                <span>{kpi.label}</span>
                <strong>{kpi.value}<small>{kpi.unit}</small></strong>
                <em>{kpi.delta}</em>
                <MiniSpark values={kpi.spark} />
              </button>
            ))}
          </div>

          <div className="operating-grid">
            <section className="tech-panel span-5">
              <h3>收入利润趋势</h3>
              <div className="chart-box">
                <ResponsiveContainer>
                  <LineChart data={payload.charts.line}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(24,244,255,.16)" />
                    <XAxis dataKey="name" tick={{ fill: "#9bdfff", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#9bdfff", fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#18f4ff" strokeWidth={3} dot={{ r: 5 }} onClick={() => setDrill("趋势节点 · 收入利润明细")} />
                    <Line type="monotone" dataKey="value2" stroke="#7c5cff" strokeWidth={3} dot={{ r: 5 }} onClick={() => setDrill("趋势节点 · 利润来源")} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="tech-panel span-4 panorama">
              <h3>经营全景</h3>
              <div className="orb-map">
                {(payload.analysis?.rankings || []).slice(0, 4).map((item, index) => (
                  <button key={item.id} className={`orb orb-${index}`} onClick={() => setDrill(`${item.org} · 机构经营画像`)}>
                    <strong>{item.org.replace("上海", "")}</strong>
                    <span>{item.value}{item.unit}</span>
                  </button>
                ))}
              </div>
            </section>
            <section className="tech-panel span-3">
              <h3>业务结构分析</h3>
              <div className="chart-box compact">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={payload.charts.donut} dataKey="value" innerRadius={48} outerRadius={82} onClick={(row) => setDrill(`${row.name} · 板块贡献`)}>
                      {payload.charts.donut.map((entry) => <Cell fill={entry.tone} key={entry.name} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="tech-panel span-5">
              <h3>机构对比与利润贡献</h3>
              <div className="chart-box">
                <ResponsiveContainer>
                  <BarChart data={payload.charts.bar}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(24,244,255,.16)" />
                    <XAxis dataKey="name" tick={{ fill: "#9bdfff", fontSize: 12 }} />
                    <YAxis tick={{ fill: "#9bdfff", fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#18f4ff" radius={[8, 8, 0, 0]} onClick={(row) => setDrill(`${row.name} · 机构经营画像`)} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="tech-panel span-4">
              <h3>预算执行</h3>
              <div className="budget-list">
                {payload.analysis?.budget.map((item) => (
                  <button key={item.org} onClick={() => setDrill(`${item.org} · 预算偏差说明`)}>
                    <span>{item.org}</span><b>{item.actual}%</b><em className={item.deviation < 0 ? "warn" : ""}>{item.deviation > 0 ? "+" : ""}{item.deviation}pct</em>
                  </button>
                ))}
              </div>
            </section>
            <section className="tech-panel span-3">
              <h3>异常提示</h3>
              <div className="anomaly-list">
                {payload.analysis?.anomalies.map((item) => (
                  <Link key={item.id} href={item.route} className={`anomaly ${item.level}`}>
                    <strong>{item.title}</strong>
                    <span>{item.org}</span>
                    <small>{item.summary}</small>
                  </Link>
                ))}
              </div>
            </section>
            <section className="tech-panel span-8">
              <h3>{drill || "逐级下钻明细"}</h3>
              <table className="dark-table">
                <thead><tr><th>编号</th><th>事项</th><th>机构</th><th>类型</th><th>状态</th><th>进度</th></tr></thead>
                <tbody>
                  {payload.list.map((row) => (
                    <tr key={`${row.type}-${row.id}`} onClick={() => setDrawer(row)}>
                      <td>{row.id}</td><td>{row.title}</td><td>{row.org}</td><td>{row.type}</td><td><StatusBadge status={row.status} severity={row.severity} /></td><td><Progress value={row.progress} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="tech-panel span-4">
              <h3>业务模块跳转</h3>
              <div className="drill-links">
                {payload.analysis?.drillRoutes.map((item) => <Link href={item.route} key={item.label}><strong>{item.label}</strong><span>{item.note}</span></Link>)}
              </div>
            </section>
          </div>
        </>
      )}
      <DetailDrawer row={drawer} onClose={() => setDrawer(null)} />
    </section>
  );
}

function MiniSpark({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return <div className="mini-spark">{values.map((v, i) => <b style={{ height: `${Math.max(18, (v / max) * 42)}px` }} key={i} />)}</div>;
}

function Progress({ value }: { value: number }) {
  return <div className="progress"><span style={{ width: `${value}%` }} /><em>{value}%</em></div>;
}

function StatusBadge({ status, severity }: { status: string; severity?: string }) {
  const tone = severity === "red" || severity === "高" || status.includes("退回") ? "red" : severity === "yellow" || severity === "orange" || status.includes("待") ? "orange" : status.includes("approved") || status.includes("已关闭") ? "green" : "blue";
  return <span className={`status-badge ${tone}`}>{translateStatus(status)}</span>;
}

function DetailDrawer({ row, onClose }: { row: CockpitPayload["list"][number] | null; onClose: () => void }) {
  if (!row) return null;
  return (
    <div className="drawer-mask" onClick={onClose}>
      <aside className="detail-drawer" onClick={(event) => event.stopPropagation()}>
        <button className="drawer-close" onClick={onClose}><X size={18} /></button>
        <p className="eyebrow">业务详情</p>
        <h2>{row.title}</h2>
        <StatusBadge status={row.status} severity={row.severity} />
        <div className="drawer-section"><strong>基本信息</strong><p>编号：{row.id}</p><p>机构：{row.org}</p><p>类型：{row.type}</p><Progress value={row.progress} /></div>
        <div className="drawer-section"><strong>流程时间线</strong><p>当前节点：{translateStatus(row.status)}</p><p>处理要求：查看附件、意见、审计轨迹并按角色执行下一步。</p></div>
        <div className="drawer-section"><strong>附件与审计</strong><p>附件：说明材料.pdf、测算底稿.xlsx</p><p>审计：打开详情抽屉已记录为一次业务穿透查看。</p></div>
        <Link className="primary-btn" href={detailRoute(row)}>进入对应业务模块</Link>
      </aside>
    </div>
  );
}

function detailRoute(row: CockpitPayload["list"][number]) {
  if (row.type.includes("预警") || row.severity === "red") return `/risk/warnings?record=${row.id}`;
  if (row.type.includes("任务") || row.type.includes("报送")) return `/tasks?record=${row.id}`;
  if (row.type.includes("质量")) return `/validation?record=${row.id}`;
  if (row.type.includes("会计")) return `/accounting/reconciliation?record=${row.id}`;
  if (row.type.includes("重检")) return `/risk/recheck?record=${row.id}`;
  return `/reports?record=${row.id}`;
}

function DashboardSkeleton() {
  return <div className="dashboard-skeleton"><div /><div /><div /><div /></div>;
}

export function translateStatus(status: string) {
  const dict: Record<string, string> = {
    issued: "已下发", submitted: "已提交", returned: "退回补正", approved: "已审批", closed: "已关闭", coordinating: "协调中", resubmitted: "重新提交",
    assigned: "已分派", explained: "已回函", plan_submitted: "方案已提交", holding_reviewed: "金控已审核", group_supervising: "集团督办", tracking: "持续跟踪", recovered: "恢复绿灯",
    collection: "采集中", validation: "校验中", elimination: "抵消中", calculated: "已测算", locked: "已锁定", published: "已发布", archived: "已归档"
  };
  return dict[status] || status;
}
