import { expect, test } from "@playwright/test";
import { aggregateCockpit } from "../src/lib/cockpits";
import { cockpitEntryLabel, cockpitRouteByView, legacyCockpitRedirect, navigationBlueprint, removedSevenCockpitLabels } from "../src/lib/information-architecture";
import { fallbackState } from "../src/lib/seed";
import type { DemoState, PlatformView, Role } from "../src/lib/types";

function sampleState(): DemoState {
  const state = fallbackState();
  state.orgs.push({ id: "pufa", name: "上海浦发银行", scope: "institution" });
  state.tasks.push({ id: "T1", title: "风险报送", type: "risk", period: "2026Q2", org: "国际AMC", ownerRole: "institution", status: "issued", progress: 30, dueDate: "2026-07-10", timeline: [] });
  state.tasks.push({ id: "T2", title: "会计报送", type: "accounting", period: "2026Q2", org: "上海浦发银行", ownerRole: "institution", status: "submitted", progress: 100, dueDate: "2026-07-10", timeline: [] });
  state.warnings.push({ id: "W1", indicator: "集中度", org: "国际AMC", level: "red", status: "assigned", currentValue: 18, threshold: 15, progress: 40, timeline: [] });
  state.validationIssues.push({ id: "V1", org: "上海浦发银行", issue: "科目映射缺失", severity: "高", status: "待补正" });
  state.rechecks.push({ id: "R1", workflowInstanceId: "WF1", indicator: "不良率", org: "国际AMC", reason: "口径变化", suggestedValue: "3.5%", status: "submitted", currentNode: "金控复核", attachments: [], timeline: [] });
  state.accountingBatches.push({ id: "A1", period: "2026Q2", status: "elimination", progress: 62, assets: [], eliminations: [{ item: "内部交易", debit: 1, credit: 1, status: "已匹配" }], adjustments: [], timeline: [] });
  state.operatingMetrics.push(
    { id: "OP1", period: "2026Q2", org: "国际AMC", segment: "AMC", asset: 2600, liability: 1900, equity: 700, revenue: 98, profit: 22, cashFlow: 30, investmentReturn: 31, roe: 3.1, capitalAdequacy: 11.2, coreTierOne: 9.1, budgetRate: 82, riskScore: 88, status: "risk" },
    { id: "OP2", period: "2026Q2", org: "上海浦发银行", segment: "银行", asset: 10300, liability: 8200, equity: 2100, revenue: 410, profit: 120, cashFlow: 150, investmentReturn: 128, roe: 5.7, capitalAdequacy: 13.8, coreTierOne: 10.6, budgetRate: 96, riskScore: 52, status: "normal" },
    { id: "OP3", period: "2026Q2", org: "国泰海通证券", segment: "证券", asset: 2260, liability: 1620, equity: 640, revenue: 130, profit: 34, cashFlow: 42, investmentReturn: 41, roe: 5.3, capitalAdequacy: 12.1, coreTierOne: 9.8, budgetRate: 89, riskScore: 73, status: "budget-deviation" }
  );
  return state;
}

const viewRoles: Array<{ view: PlatformView; role: Role; route: string; label: string }> = [
  { view: "group-management", role: "group", route: "/cockpits/group-management", label: "经营驾驶舱" },
  { view: "holding-leadership", role: "holding", route: "/cockpits/holding-leadership", label: "经营驾驶舱" },
  { view: "holding-business", role: "holding", route: "/cockpits/holding-business", label: "业务驾驶舱" },
  { view: "institution-leadership", role: "institution", route: "/cockpits/institution-leadership", label: "经营驾驶舱" },
  { view: "institution-business", role: "institution", route: "/cockpits/institution-business", label: "业务驾驶舱" }
];

test("five role views expose exactly one cockpit navigation entry", () => {
  for (const item of viewRoles) {
    const nav = navigationBlueprint(item.role, item.view);
    const cockpitItems = nav.filter((row) => row.kind === "cockpit");
    expect(cockpitItems).toHaveLength(1);
    expect(cockpitItems[0]).toMatchObject({ label: item.label, href: item.route });
    expect(cockpitEntryLabel(item.view)).toBe(item.label);
    expect(cockpitRouteByView[item.view]).toBe(item.route);
    for (const removed of removedSevenCockpitLabels) {
      expect(nav.map((row) => row.label)).not.toContain(removed);
    }
  }
});

test("holding leadership menu matches the new information architecture", () => {
  const labels = navigationBlueprint("holding", "holding-leadership").map((item) => item.label);
  expect(labels).toEqual(["经营驾驶舱", "业务工作台", "统一待办", "任务协同", "数据报送与校验", "风险并表管理", "资本并表管理", "会计并表管理", "预警与整改", "重大风险事件", "报告汇总"]);
});

test("five operating cockpits keep KPI, drill, filters and business jumps", () => {
  const state = sampleState();
  for (const item of viewRoles) {
    const payload = aggregateCockpit(state, item.role, item.view, {}, { role: item.role, view: item.view, activeOrg: "国际AMC" });
    expect(payload.mode).toBe("operating");
    expect(payload.kpis.length).toBeGreaterThanOrEqual(8);
    expect(payload.analysis?.drillRoutes.length).toBeGreaterThanOrEqual(3);
    expect(payload.list.length).toBeGreaterThan(0);
    expect(payload.analysis?.drillRoutes.some((route) => route.route === "/risk/warnings")).toBeTruthy();
    expect(payload.kpis.some((kpi) => kpi.route === "/risk/warnings")).toBeTruthy();
  }
});

test("filters, permissions and old cockpit URL redirects follow the five-view model", () => {
  const state = sampleState();
  const scoped = aggregateCockpit(state, "institution", "institution-leadership", { organization: "上海浦发银行" }, { role: "institution", view: "institution-leadership", activeOrg: "国际AMC" });
  expect(scoped.list.every((row) => row.org === "国际AMC")).toBeTruthy();
  const forbidden = aggregateCockpit(state, "institution", "group-management", {}, { role: "institution", view: "institution-leadership", activeOrg: "国际AMC" });
  expect(forbidden.title).toContain("403");
  const budgetOnly = aggregateCockpit(state, "group", "group-management", { indicatorType: "budget" }, { role: "group", view: "group-management", activeOrg: "上海国际集团" });
  const allRows = aggregateCockpit(state, "group", "group-management", {}, { role: "group", view: "group-management", activeOrg: "上海国际集团" });
  expect(budgetOnly.list.length).toBeLessThan(allRows.list.length);
  expect(legacyCockpitRedirect("holding-leadership", "risk")).toBe("/cockpits/holding-leadership?section=risk");
  expect(legacyCockpitRedirect("institution-business", "data-quality")).toBe("/cockpits/institution-business?section=data-quality");
});
