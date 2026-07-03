import type { DemoState } from "./types";

export function fallbackState(): DemoState {
  return {
    users: [
      { id: "u-group", name: "集团业务人员", role: "group", org: "上海国际集团" },
      { id: "u-holding", name: "金控业务人员", role: "holding", org: "金控公司" },
      { id: "u-inst", name: "机构填报人员", role: "institution", org: "国际AMC" }
    ],
    orgs: [
      { id: "group", name: "上海国际集团", scope: "group" },
      { id: "holding", name: "金控公司 / 国资公司", scope: "holding" },
      { id: "amc", name: "国际AMC", scope: "institution" },
      { id: "pufa", name: "上海浦发银行", scope: "institution" }
    ],
    operatingMetrics: [],
    tasks: [],
    rechecks: [],
    warnings: [],
    validationIssues: [],
    reports: [],
    accountingBatches: [],
    messages: [],
    audit: []
  };
}
