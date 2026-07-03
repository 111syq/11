import type { CockpitKind, CockpitPayload, DemoState, OperatingMetric, PlatformView, Role, SessionContext } from "./types";

type LegacyCockpitKind = Exclude<CockpitKind, PlatformView>;

const names: Record<CockpitKind, Record<Role, string>> = {
  overview: { group: "集团综合驾驶舱", holding: "组织实施总览", institution: "本机构综合驾驶舱" },
  risk: { group: "集团风险驾驶舱", holding: "风险执行驾驶舱", institution: "风险报送驾驶舱" },
  capital: { group: "集团资本驾驶舱", holding: "资本执行驾驶舱", institution: "资本报送驾驶舱" },
  accounting: { group: "集团会计驾驶舱", holding: "会计关账驾驶舱", institution: "会计报送驾驶舱" },
  tasks: { group: "集团任务驾驶舱", holding: "机构报送驾驶舱", institution: "我的任务驾驶舱" },
  warnings: { group: "集团预警驾驶舱", holding: "整改协调驾驶舱", institution: "预警整改驾驶舱" },
  "data-quality": { group: "集团数据质量驾驶舱", holding: "数据质量驾驶舱", institution: "数据质量自检驾驶舱" },
  "group-management": { group: "集团管理层驾驶舱", holding: "集团管理层驾驶舱", institution: "集团管理层驾驶舱" },
  "holding-leadership": { group: "金控 / 国贸领导层驾驶舱", holding: "金控 / 国贸领导层驾驶舱", institution: "金控 / 国贸领导层驾驶舱" },
  "holding-business": { group: "金控 / 国贸业务部门驾驶舱", holding: "金控 / 国贸业务部门驾驶舱", institution: "金控 / 国贸业务部门驾驶舱" },
  "institution-leadership": { group: "金融机构领导层驾驶舱", holding: "金融机构领导层驾驶舱", institution: "金融机构领导层驾驶舱" },
  "institution-business": { group: "金融机构业务部门驾驶舱", holding: "金融机构业务部门驾驶舱", institution: "金融机构业务部门驾驶舱" }
};

export const cockpitKinds: LegacyCockpitKind[] = ["overview", "risk", "capital", "accounting", "tasks", "warnings", "data-quality"];
export const operatingCockpitKinds: PlatformView[] = ["group-management", "holding-leadership", "holding-business", "institution-leadership", "institution-business"];
export const allCockpitKinds: CockpitKind[] = [...cockpitKinds, ...operatingCockpitKinds];

function scopeState(state: DemoState, role: Role): DemoState & { role: Role } {
  if (role === "institution") {
    const org = "国际AMC";
    return {
      ...state,
      role,
      tasks: state.tasks.filter((item) => item.org === org),
      rechecks: state.rechecks.filter((item) => item.org === org),
      warnings: state.warnings.filter((item) => item.org === org),
      validationIssues: state.validationIssues.filter((item) => item.org === org),
      messages: state.messages.filter((item) => item.role === role),
      audit: state.audit.filter((item) => item.detail.includes(org) || item.recordId === "SYS")
    };
  }
  if (role === "holding") {
    return { ...state, role, messages: state.messages.filter((item) => item.role === role), audit: state.audit.filter((item) => item.action !== "集团最终审批") };
  }
  return { ...state, role, messages: state.messages.filter((item) => item.role === role) };
}

function pct(done: number, total: number) {
  return total ? Math.round((done / total) * 100) : 0;
}

function filterState(base: DemoState & { role: Role }, query: Record<string, string>) {
  const org = query.org || "";
  const status = query.status || "";
  const topic = query.topic || "";
  return {
    ...base,
    tasks: base.tasks.filter((item) => (!org || item.org === org) && (!status || item.status === status) && (!topic || item.type === topic)),
    warnings: base.warnings.filter((item) => (!org || item.org === org) && (!status || item.status === status)),
    rechecks: base.rechecks.filter((item) => (!org || item.org === org) && (!status || item.status === status)),
    validationIssues: base.validationIssues.filter((item) => (!org || item.org === org) && (!status || item.status === status))
  };
}

export function aggregateCockpit(state: DemoState, role: Role, kind: CockpitKind, query: Record<string, string>, context?: Partial<SessionContext>): CockpitPayload {
  if (operatingCockpitKinds.includes(kind as PlatformView)) return aggregateOperatingCockpit(state, role, kind as PlatformView, query, context);
  const scoped = filterState(scopeState(state, role), query);
  const red = scoped.warnings.filter((w) => w.level === "red").length;
  const yellow = scoped.warnings.filter((w) => w.level === "yellow").length;
  const closed = scoped.warnings.filter((w) => w.status === "closed").length;
  const taskDone = scoped.tasks.filter((t) => ["submitted", "approved", "closed"].includes(t.status)).length;
  const riskTasks = scoped.tasks.filter((t) => t.type === "risk");
  const riskTaskDone = riskTasks.filter((t) => ["submitted", "approved", "closed"].includes(t.status)).length;
  const issuesOpen = scoped.validationIssues.filter((i) => i.status !== "已关闭" && i.status !== "已修复").length;
  const accounting = scoped.accountingBatches[0];
  const orgCount = scoped.orgs.filter((o) => o.scope === "institution").length;

  const common = {
    kind,
    title: names[kind][role],
    subtitle: role === "group" ? "全集团穿透、审阅、督办与发布" : role === "holding" ? "组织实施、校验协调、整改汇总" : "本机构报送、反馈、补正与整改",
    role,
    filters: query,
    timeline: [
      ...scoped.rechecks.flatMap((r) => r.timeline.slice(-1)),
      ...scoped.warnings.flatMap((w) => w.timeline.slice(-1)),
      ...(accounting?.timeline.slice(-2) || [])
    ].slice(0, 6)
  };

  const list = [
    ...scoped.warnings.map((w) => ({ id: w.id, title: w.indicator, org: w.org, status: w.status, type: "预警", progress: w.progress, severity: w.level })),
    ...scoped.rechecks.map((r) => ({ id: r.id, title: r.indicator, org: r.org, status: r.status, type: "重检", progress: r.status === "approved" ? 100 : r.status === "coordinating" ? 65 : 35 })),
    ...scoped.tasks.map((t) => ({ id: t.id, title: t.title, org: t.org, status: t.status, type: "任务", progress: t.progress })),
    ...scoped.validationIssues.map((v) => ({ id: v.id, title: v.issue, org: v.org, status: v.status, type: "质量", progress: v.status === "已关闭" ? 100 : v.status === "已修复" ? 80 : 35, severity: v.severity }))
  ];

  const bar = [
    { name: "国际AMC", value: scoped.warnings.filter((w) => w.org === "国际AMC").length + scoped.validationIssues.filter((v) => v.org === "国际AMC").length, extra: 78 },
    { name: "浦发银行", value: scoped.warnings.filter((w) => w.org === "上海浦发银行").length + scoped.validationIssues.filter((v) => v.org === "上海浦发银行").length, extra: 72 },
    { name: "国泰海通", value: scoped.warnings.filter((w) => w.org === "国泰海通证券").length + scoped.validationIssues.filter((v) => v.org === "国泰海通证券").length, extra: 63 },
    { name: "农商银行", value: scoped.warnings.filter((w) => w.org === "上海农商银行").length + scoped.validationIssues.filter((v) => v.org === "上海农商银行").length, extra: 65 }
  ];
  const line = [
    { name: "2025Q3", value: 68, value2: 88 },
    { name: "2025Q4", value: 72, value2: 91 },
    { name: "2026Q1", value: 76, value2: 93 },
    { name: "2026Q2", value: pct(taskDone, scoped.tasks.length), value2: accounting?.progress || 62 }
  ];

  const packs: Record<LegacyCockpitKind, CockpitPayload["kpis"]> = {
    overview: [
      { id: "orgs", label: "纳入并表机构", value: orgCount, unit: "家", delta: "+0", tone: "blue", route: "/tasks", spark: [3, 3, 4, orgCount] },
      { id: "warnings", label: "风险预警数量", value: scoped.warnings.length, unit: "条", delta: `红${red}/黄${yellow}`, tone: "red", route: "/risk/warnings", spark: [2, 3, 2, scoped.warnings.length] },
      { id: "capital", label: "资本缺口机构", value: scoped.warnings.filter((w) => w.indicator.includes("资本")).length, unit: "家", delta: "需关注", tone: "orange", route: "/capital", spark: [1, 1, 2, 1] },
      { id: "accounting", label: "会计并表完成率", value: accounting?.progress || 0, unit: "%", delta: "+6pct", tone: "cyan", route: "/accounting/calculation", spark: [42, 48, 56, accounting?.progress || 0] },
      { id: "events", label: "重大风险事件", value: red, unit: "起", delta: "集团督办", tone: "red", route: "/major-events", spark: [0, 1, 1, red] },
      { id: "reports", label: "待审阅报告", value: scoped.reports.filter((r) => r.status === "reviewing").length, unit: "份", delta: "本周", tone: "green", route: "/reports", spark: [1, 2, 1, 1] }
    ],
    risk: [
      { id: "red", label: "红灯指标", value: red, unit: "项", delta: "+1", tone: "red", route: "/risk/warnings", spark: [1, 2, 1, red] },
      { id: "yellow", label: "黄灯指标", value: yellow, unit: "项", delta: "持平", tone: "orange", route: "/risk/monitoring", spark: [2, 1, 2, yellow] },
      { id: "recheck", label: "待处理重检", value: scoped.rechecks.filter((r) => r.status !== "approved").length, unit: "件", delta: "流程中", tone: "blue", route: "/risk/recheck", spark: [1, 1, 2, scoped.rechecks.length] },
      { id: "rate", label: "风险报送完成率", value: pct(riskTaskDone, riskTasks.length || scoped.tasks.length), unit: "%", delta: "+4pct", tone: "green", route: "/reporting", spark: [54, 62, 70, pct(riskTaskDone, riskTasks.length || scoped.tasks.length)] }
    ],
    capital: [
      { id: "car", label: "集团资本充足率", value: "13.6", unit: "%", delta: "+0.3pct", tone: "green", route: "/capital", spark: [12, 12.8, 13.1, 13.6] },
      { id: "core", label: "核心一级资本", value: "10.9", unit: "%", delta: "稳定", tone: "blue", route: "/capital", spark: [10, 10.4, 10.8, 10.9] },
      { id: "gap", label: "资本缺口", value: scoped.warnings.filter((w) => w.indicator.includes("资本")).length, unit: "项", delta: "待补充", tone: "orange", route: "/capital", spark: [0, 1, 1, 1] },
      { id: "budget", label: "预算执行率", value: 87, unit: "%", delta: "-2pct", tone: "cyan", route: "/capital", spark: [78, 82, 89, 87] }
    ],
    accounting: [
      { id: "tasks", label: "并表任务", value: scoped.tasks.filter((t) => t.type === "accounting").length, unit: "项", delta: "本期", tone: "blue", route: "/accounting/tasks", spark: [1, 2, 2, 1] },
      { id: "close", label: "关账完成率", value: accounting?.progress || 0, unit: "%", delta: "+8pct", tone: "green", route: "/accounting/close", spark: [35, 46, 55, accounting?.progress || 0] },
      { id: "match", label: "未匹配交易", value: accounting?.eliminations.filter((e) => e.status !== "已匹配").length || 0, unit: "笔", delta: "需确认", tone: "orange", route: "/accounting/reconciliation", spark: [3, 2, 2, 1] },
      { id: "adjust", label: "抵消调整", value: accounting?.adjustments.length || 0, unit: "条", delta: "已生成", tone: "cyan", route: "/accounting/elimination", spark: [1, 2, 2, accounting?.adjustments.length || 0] }
    ],
    tasks: [
      { id: "all", label: "本期任务总数", value: scoped.tasks.length, unit: "项", delta: "+4", tone: "blue", route: "/tasks", spark: [2, 3, 4, scoped.tasks.length] },
      { id: "todo", label: "待报送/补正", value: scoped.tasks.filter((t) => t.status === "issued" || t.status === "returned").length, unit: "项", delta: "需催办", tone: "orange", route: "/tasks", spark: [3, 2, 2, 2] },
      { id: "review", label: "审核中任务", value: scoped.tasks.filter((t) => t.status === "submitted").length, unit: "项", delta: "金控复核", tone: "cyan", route: "/validation", spark: [1, 1, 2, 2] },
      { id: "done", label: "已完成任务", value: taskDone, unit: "项", delta: "+2", tone: "green", route: "/reporting", spark: [1, 2, 2, taskDone] }
    ],
    warnings: [
      { id: "redwarn", label: "红灯预警", value: red, unit: "条", delta: "集团督办", tone: "red", route: "/risk/warnings", spark: [1, 2, 1, red] },
      { id: "newwarn", label: "新增预警", value: scoped.warnings.filter((w) => w.status === "assigned").length, unit: "条", delta: "待回函", tone: "orange", route: "/risk/warnings", spark: [0, 1, 1, 1] },
      { id: "remed", label: "整改中事项", value: scoped.warnings.filter((w) => w.status === "tracking").length, unit: "项", delta: "持续跟踪", tone: "blue", route: "/risk/remediation", spark: [1, 1, 2, 1] },
      { id: "closed", label: "已关闭事项", value: closed, unit: "项", delta: "闭环率", tone: "green", route: "/risk/remediation", spark: [0, 0, 1, closed] }
    ],
    "data-quality": [
      { id: "batches", label: "接入批次数", value: 18 + scoped.tasks.length, unit: "批", delta: "+3", tone: "blue", route: "/validation", spark: [12, 15, 17, 22] },
      { id: "pass", label: "质量通过率", value: 100 - issuesOpen * 8, unit: "%", delta: "+5pct", tone: "green", route: "/validation", spark: [74, 80, 84, 100 - issuesOpen * 8] },
      { id: "issues", label: "质量问题", value: scoped.validationIssues.length, unit: "条", delta: `待整${issuesOpen}`, tone: "orange", route: "/validation", spark: [5, 4, 3, scoped.validationIssues.length] },
      { id: "etl", label: "ETL成功率", value: 96, unit: "%", delta: "稳定", tone: "cyan", route: "/validation", spark: [90, 92, 94, 96] }
    ]
  };

  return {
    mode: "consolidation",
    ...common,
    kpis: packs[kind as LegacyCockpitKind],
    charts: {
      bar,
      line,
      donut: [
        { name: "风险", value: scoped.warnings.length, tone: "#E5484D" },
        { name: "任务", value: scoped.tasks.length, tone: "#1458D4" },
        { name: "质量", value: scoped.validationIssues.length, tone: "#F59E0B" }
      ]
    },
    list: list.slice(0, 12)
  };
}

function roleForView(view: PlatformView): Role {
  if (view === "group-management") return "group";
  if (view.startsWith("holding")) return "holding";
  return "institution";
}

function sum(rows: OperatingMetric[], key: keyof Pick<OperatingMetric, "asset" | "liability" | "equity" | "revenue" | "profit" | "cashFlow" | "investmentReturn">) {
  return Math.round(rows.reduce((total, item) => total + Number(item[key]), 0));
}

function avg(rows: OperatingMetric[], key: keyof Pick<OperatingMetric, "roe" | "capitalAdequacy" | "coreTierOne" | "budgetRate" | "riskScore">) {
  return rows.length ? Number((rows.reduce((total, item) => total + Number(item[key]), 0) / rows.length).toFixed(1)) : 0;
}

function metricScope(state: DemoState, view: PlatformView, query: Record<string, string>, activeOrg?: string) {
  const period = query.period || "2026Q2";
  const organization = query.organization || query.org || "";
  const segment = query.businessSegment || query.topic || "";
  const indicatorType = query.indicatorType || "";
  const riskLevel = query.riskLevel || "";
  const institutionOrg = activeOrg || organization || "国际AMC";
  let rows = state.operatingMetrics.filter((item) => item.period === period);
  if (view.startsWith("institution")) rows = rows.filter((item) => item.org === institutionOrg);
  else if (organization) rows = rows.filter((item) => item.org === organization);
  if (segment) rows = rows.filter((item) => item.segment === segment);
  if (indicatorType === "risk") rows = rows.filter((item) => item.riskScore >= 70 || item.status === "risk");
  if (indicatorType === "budget") rows = rows.filter((item) => item.budgetRate < 95 || item.status === "budget-deviation");
  if (indicatorType === "capital") rows = rows.filter((item) => item.capitalAdequacy < 12.2);
  if (indicatorType === "profit") rows = rows.filter((item) => item.profit > 0);
  if (riskLevel) {
    rows = rows.filter((item) => {
      if (riskLevel === "red") return item.status === "risk" || item.riskScore >= 80;
      if (riskLevel === "yellow") return item.status === "warning" || item.status === "budget-deviation";
      return item.status === "normal";
    });
  }
  return { period, rows };
}

function warningScope(state: DemoState, view: PlatformView, activeOrg?: string) {
  if (view.startsWith("institution")) return state.warnings.filter((item) => item.org === (activeOrg || "国际AMC"));
  return state.warnings;
}

function taskScope(state: DemoState, view: PlatformView, activeOrg?: string) {
  if (view.startsWith("institution")) return state.tasks.filter((item) => item.org === (activeOrg || "国际AMC"));
  return state.tasks;
}

function aggregateByPeriod(state: DemoState, view: PlatformView, activeOrg?: string) {
  const source = view.startsWith("institution") ? state.operatingMetrics.filter((item) => item.org === (activeOrg || "国际AMC")) : state.operatingMetrics;
  return ["2025Q3", "2025Q4", "2026Q1", "2026Q2"].map((period) => {
    const rows = source.filter((item) => item.period === period);
    return { name: period, value: sum(rows, "revenue"), value2: sum(rows, "profit") };
  });
}

function businessRoute(type: string, id?: string) {
  if (type.includes("风险") || type.includes("红灯")) return `/risk/warnings${id ? `?record=${id}` : ""}`;
  if (type.includes("任务") || type.includes("报送")) return `/tasks${id ? `?record=${id}` : ""}`;
  if (type.includes("质量") || type.includes("补正")) return `/validation${id ? `?record=${id}` : ""}`;
  if (type.includes("会计")) return `/accounting/reconciliation${id ? `?record=${id}` : ""}`;
  if (type.includes("报告")) return `/reports${id ? `?record=${id}` : ""}`;
  return "/reports";
}

function operatingKpis(view: PlatformView, rows: OperatingMetric[], warnings: DemoState["warnings"], tasks: DemoState["tasks"], state: DemoState): CockpitPayload["kpis"] {
  const red = warnings.filter((item) => item.level === "red").length;
  const yellow = warnings.filter((item) => item.level === "yellow" || item.level === "orange").length;
  const done = tasks.filter((item) => ["submitted", "approved", "closed"].includes(item.status)).length;
  const taskRate = pct(done, tasks.length);
  const reportRate = pct(state.reports.filter((item) => ["reviewing", "approved", "archived"].includes(item.status)).length, state.reports.length);
  const overdue = tasks.filter((item) => item.status === "issued" || item.status === "returned").length;
  const qualityOpen = state.validationIssues.filter((item) => item.status !== "已关闭" && item.status !== "已修复").length;
  const common = [
    { id: "asset", label: view.includes("business") ? "本期报送机构" : "资产规模", value: view.includes("business") ? rows.length : sum(rows, "asset"), unit: view.includes("business") ? "家" : "亿元", delta: "+4.8%", tone: "cyan" as const, route: `/cockpits/${view}?drill=asset`, spark: [72, 78, 86, Math.max(1, sum(rows, "asset") / 100)] },
    { id: "revenue", label: view.includes("business") ? "已完成机构" : "营业收入", value: view.includes("business") ? done : sum(rows, "revenue"), unit: view.includes("business") ? "家" : "亿元", delta: "+6.1%", tone: "blue" as const, route: `/cockpits/${view}?drill=revenue`, spark: [48, 54, 61, Math.max(1, sum(rows, "revenue") / 10)] },
    { id: "profit", label: view.includes("business") ? "待报送/补正" : "净利润", value: view.includes("business") ? overdue : sum(rows, "profit"), unit: view.includes("business") ? "项" : "亿元", delta: rows.some((item) => item.status === "budget-deviation") ? "有偏差" : "+3.7%", tone: rows.some((item) => item.status !== "normal") ? "orange" as const : "green" as const, route: `/cockpits/${view}?drill=profit`, spark: [21, 28, 31, Math.max(1, sum(rows, "profit"))] },
    { id: "cash", label: view.includes("business") ? "数据质量通过率" : "经营性现金流", value: view.includes("business") ? 100 - qualityOpen * 8 : sum(rows, "cashFlow"), unit: view.includes("business") ? "%" : "亿元", delta: view.includes("business") ? "按校验问题" : "+2.5%", tone: "cyan" as const, route: businessRoute("质量"), spark: [68, 74, 80, view.includes("business") ? 100 - qualityOpen * 8 : Math.max(1, sum(rows, "cashFlow"))] },
    { id: "investment", label: view === "holding-business" || view === "institution-business" ? "校验问题数量" : "投资收益", value: view.includes("business") ? qualityOpen : sum(rows, "investmentReturn"), unit: view.includes("business") ? "条" : "亿元", delta: "结构可钻取", tone: view.includes("business") && qualityOpen ? "orange" as const : "blue" as const, route: businessRoute("质量"), spark: [12, 14, 15, Math.max(1, view.includes("business") ? qualityOpen : sum(rows, "investmentReturn"))] },
    { id: "capital", label: view.includes("business") ? "风险异常指标" : "资本充足率", value: view.includes("business") ? red + yellow : avg(rows, "capitalAdequacy"), unit: view.includes("business") ? "项" : "%", delta: red ? "红灯需处理" : "稳健", tone: red ? "red" as const : "green" as const, route: businessRoute("风险"), spark: [10, 11, 12, Math.max(1, avg(rows, "capitalAdequacy"))] },
    { id: "budget", label: view.includes("business") ? "超期任务" : "预算完成率", value: view.includes("business") ? overdue : avg(rows, "budgetRate"), unit: view.includes("business") ? "项" : "%", delta: "偏差可下钻", tone: overdue ? "orange" as const : "green" as const, route: `/cockpits/${view}?drill=budget`, spark: [82, 86, 91, Math.max(1, avg(rows, "budgetRate"))] },
    { id: "risk", label: view.includes("business") ? "待生成报告" : "重点风险指标", value: view.includes("business") ? state.reports.filter((item) => item.status === "draft" || item.status === "generated").length : red + yellow, unit: view.includes("business") ? "份" : "项", delta: red ? `红${red}/黄${yellow}` : "正常", tone: red ? "red" as const : "orange" as const, route: businessRoute("风险"), spark: [1, 2, 2, red + yellow] }
  ];
  if (view === "group-management") {
    return [
      ...common.slice(0, 8),
      { id: "equity", label: "所有者权益", value: sum(rows, "equity"), unit: "亿元", delta: "+3.2%", tone: "blue", route: `/cockpits/${view}?drill=equity`, spark: [30, 35, 38, Math.max(1, sum(rows, "equity") / 10)] },
      { id: "core", label: "核心一级资本", value: avg(rows, "coreTierOne"), unit: "%", delta: "稳中有升", tone: "green", route: `/cockpits/${view}?drill=capital`, spark: [8, 9, 10, avg(rows, "coreTierOne")] },
      { id: "orgs", label: "纳入并表机构", value: rows.length, unit: "家", delta: "4家", tone: "cyan", route: "/tasks", spark: [3, 4, 4, rows.length] },
      { id: "accounting", label: "会计并表完成率", value: state.accountingBatches[0]?.progress || 0, unit: "%", delta: "业务模块办理", tone: "green", route: "/accounting/calculation", spark: [35, 48, 62, state.accountingBatches[0]?.progress || 0] }
    ];
  }
  if (view === "holding-leadership") return [...common, { id: "org-count", label: "下属机构数量", value: rows.length, unit: "家", delta: "授权范围", tone: "cyan", route: "/tasks", spark: [4, 4, 4, rows.length] }, { id: "report", label: "报告提交完成率", value: reportRate, unit: "%", delta: "本期", tone: "green", route: "/reports", spark: [46, 58, 72, reportRate] }];
  if (view === "institution-leadership") return common.concat([{ id: "roe", label: "净资产收益率", value: avg(rows, "roe"), unit: "%", delta: "同比提升", tone: "green", route: `/cockpits/${view}?drill=roe`, spark: [4, 5, 6, avg(rows, "roe")] }, { id: "remediation", label: "整改完成率", value: pct(warnings.filter((item) => item.status === "closed" || item.status === "recovered").length, warnings.length), unit: "%", delta: "预警闭环", tone: "blue", route: "/risk/remediation", spark: [18, 42, 58, pct(warnings.filter((item) => item.status === "closed" || item.status === "recovered").length, warnings.length)] }]);
  return common.concat([{ id: "avg", label: "机构平均完成率", value: taskRate, unit: "%", delta: "任务口径", tone: "green", route: "/tasks", spark: [42, 55, 70, taskRate] }, { id: "accounting-gap", label: "会计报送差异", value: state.accountingBatches[0]?.eliminations.filter((item) => item.status !== "已匹配").length || 0, unit: "项", delta: "跳转差异", tone: "orange", route: "/accounting/reconciliation", spark: [1, 1, 2, 1] }]);
}

function aggregateOperatingCockpit(state: DemoState, role: Role, view: PlatformView, query: Record<string, string>, context?: Partial<SessionContext>): CockpitPayload {
  const requiredRole = roleForView(view);
  if (role !== requiredRole) {
    return {
      kind: view,
      mode: "operating",
      title: "403 无权限访问",
      subtitle: "当前服务端角色不能访问该经营驾驶舱",
      role,
      view,
      activeOrg: context?.activeOrg,
      filters: query,
      kpis: [],
      charts: { bar: [], line: [], donut: [] },
      list: [],
      analysis: { rankings: [], anomalies: [], budget: [], drillRoutes: [] },
      timeline: []
    };
  }
  const activeOrg = context?.activeOrg || query.organization || "国际AMC";
  const { period, rows } = metricScope(state, view, query, activeOrg);
  const warnings = warningScope(state, view, activeOrg);
  const tasks = taskScope(state, view, activeOrg);
  const bar = rows.map((item) => ({ name: item.org.replace("上海", ""), value: item.profit, extra: item.budgetRate }));
  const line = aggregateByPeriod(state, view, activeOrg);
  const bySegment = rows.reduce<Record<string, number>>((acc, item) => ({ ...acc, [item.segment]: (acc[item.segment] || 0) + item.asset }), {});
  const anomalies = [
    ...rows.filter((item) => item.status !== "normal").map((item) => ({ id: item.id, title: item.status === "risk" ? "经营风险高位" : "预算执行偏差", org: item.org, level: item.status === "risk" ? "red" as const : "yellow" as const, summary: `${item.segment} 风险评分 ${item.riskScore}，预算完成 ${item.budgetRate}%`, route: item.status === "risk" ? "/risk/warnings" : `/cockpits/${view}?drill=budget&organization=${encodeURIComponent(item.org)}` })),
    ...warnings.map((item) => ({ id: item.id, title: item.indicator, org: item.org, level: item.level === "red" ? "red" as const : "yellow" as const, summary: `当前值 ${item.currentValue}，阈值 ${item.threshold}`, route: `/risk/warnings?record=${item.id}` }))
  ].slice(0, 8);
  const list = [
    ...rows.map((item) => ({ id: item.id, title: `${item.segment}经营画像`, org: item.org, status: item.status, type: "经营指标", progress: item.budgetRate, severity: item.status === "risk" ? "red" : item.status === "normal" ? undefined : "orange" })),
    ...warnings.map((item) => ({ id: item.id, title: item.indicator, org: item.org, status: item.status, type: "风险预警", progress: item.progress, severity: item.level })),
    ...tasks.map((item) => ({ id: item.id, title: item.title, org: item.org, status: item.status, type: "任务报送", progress: item.progress }))
  ];
  return {
    kind: view,
    mode: "operating",
    title: names[view][requiredRole],
    subtitle: view.includes("business") ? "经营办理态势、质量问题、超期事项与业务模块跳转" : "经营全景、趋势变化、结构分析、机构对比与风险摘要",
    role,
    view,
    activeOrg,
    filters: { ...query, period },
    kpis: operatingKpis(view, rows, warnings, tasks, state),
    charts: {
      bar,
      line,
      donut: Object.entries(bySegment).map(([name, value], index) => ({ name, value, tone: ["#18f4ff", "#7c5cff", "#f59e0b", "#e5484d", "#20a464"][index % 5] }))
    },
    list: list.slice(0, 14),
    analysis: {
      rankings: [...rows].sort((a, b) => b.profit - a.profit).map((item, index) => ({ id: item.id, org: item.org, metric: `利润贡献 TOP ${index + 1}`, value: item.profit, unit: "亿元", route: `/cockpits/${view}?drill=profit&organization=${encodeURIComponent(item.org)}` })),
      anomalies,
      budget: rows.map((item) => ({ org: item.org, actual: item.budgetRate, target: 95, deviation: item.budgetRate - 95, route: `/cockpits/${view}?drill=budget&organization=${encodeURIComponent(item.org)}` })),
      drillRoutes: [
        { label: "红灯指标明细", route: "/risk/warnings", note: "查看阈值、计算过程、源数据和预警记录" },
        { label: "任务协同办理", route: "/tasks", note: "待报送、待补正和超期事项进入业务模块处理" },
        { label: "会计并表差异", route: "/accounting/reconciliation", note: "查看抵消、对账和测算差异" },
        { label: "经营报告来源", route: "/reports", note: "跳转报表成果与管理分析报告" }
      ]
    },
    timeline: [
      ...warnings.flatMap((item) => item.timeline.slice(-1)),
      ...tasks.flatMap((item) => item.timeline.slice(-1)),
      ...(state.accountingBatches[0]?.timeline.slice(-1) || [])
    ].slice(0, 6)
  };
}
