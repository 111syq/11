import type { PlatformView, Role } from "./types";

export const cockpitRouteByView: Record<PlatformView, string> = {
  "group-management": "/cockpits/group-management",
  "holding-leadership": "/cockpits/holding-leadership",
  "holding-business": "/cockpits/holding-business",
  "institution-leadership": "/cockpits/institution-leadership",
  "institution-business": "/cockpits/institution-business"
};

export const workbenchRouteByView: Record<PlatformView, string> = {
  "group-management": "/workbench/group",
  "holding-leadership": "/workbench/holding",
  "holding-business": "/workbench/holding",
  "institution-leadership": "/workbench/institution",
  "institution-business": "/workbench/institution"
};

export const roleByView: Record<PlatformView, Role> = {
  "group-management": "group",
  "holding-leadership": "holding",
  "holding-business": "holding",
  "institution-leadership": "institution",
  "institution-business": "institution"
};

export const legacyCockpitSections = {
  overview: "overview",
  risk: "risk",
  capital: "capital",
  accounting: "accounting",
  tasks: "tasks",
  warnings: "warnings",
  "data-quality": "data-quality"
} as const;

export const removedSevenCockpitLabels = ["组织实施总览", "风险执行", "资本执行", "会计关账", "机构报送", "整改协调", "数据质量"];

export type NavigationItemKind =
  | "cockpit"
  | "workbench"
  | "todo"
  | "task"
  | "data"
  | "risk"
  | "capital"
  | "accounting"
  | "warning"
  | "major"
  | "report"
  | "system";

export type NavigationBlueprintItem = { href: string; label: string; kind: NavigationItemKind };

export function cockpitEntryLabel(view: PlatformView) {
  return view.includes("business") ? "业务驾驶舱" : "经营驾驶舱";
}

export function navigationBlueprint(role: Role, view: PlatformView): NavigationBlueprintItem[] {
  const cockpit = { href: cockpitRouteByView[view], label: cockpitEntryLabel(view), kind: "cockpit" as const };
  const workbench = { href: role === "group" ? "/workbench/group" : role === "holding" ? "/workbench/holding" : "/workbench/institution", label: "业务工作台", kind: "workbench" as const };
  const common: NavigationBlueprintItem[] = [
    cockpit,
    workbench,
    { href: "/tasks", label: "统一待办", kind: "todo" },
    { href: "/tasks/new", label: "任务协同", kind: "task" },
    { href: "/validation", label: "数据报送与校验", kind: "data" },
    { href: "/risk/monitoring", label: "风险并表管理", kind: "risk" },
    { href: "/capital", label: "资本并表管理", kind: "capital" },
    { href: "/accounting/calculation", label: "会计并表管理", kind: "accounting" },
    { href: "/risk/remediation", label: "预警与整改", kind: "warning" },
    { href: "/major-events", label: "重大风险事件", kind: "major" },
    { href: "/reports", label: "报告汇总", kind: "report" }
  ];
  if (role === "group") return [...common, { href: "/audit", label: "审计与系统管理", kind: "system" }];
  if (role === "institution") {
    return [
      cockpit,
      workbench,
      { href: "/tasks", label: "统一待办", kind: "todo" },
      { href: "/tasks/new", label: "任务协同", kind: "task" },
      { href: "/reporting", label: "数据报送", kind: "data" },
      { href: "/validation", label: "待补正问题", kind: "data" },
      { href: "/risk/recheck", label: "风险反馈与重检", kind: "risk" },
      { href: "/capital", label: "资本反馈", kind: "capital" },
      { href: "/accounting/collection", label: "会计报送", kind: "accounting" },
      { href: "/risk/warnings", label: "预警回函", kind: "warning" },
      { href: "/reports", label: "审核结果", kind: "report" }
    ];
  }
  return common;
}

export function legacyCockpitRedirect(view: PlatformView, legacyKind: keyof typeof legacyCockpitSections) {
  return `${cockpitRouteByView[view]}?section=${legacyCockpitSections[legacyKind]}`;
}
