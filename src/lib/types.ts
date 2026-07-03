export type Role = "group" | "holding" | "institution";
export type PlatformView = "group-management" | "holding-leadership" | "holding-business" | "institution-leadership" | "institution-business";
export type CockpitKind =
  | "overview"
  | "risk"
  | "capital"
  | "accounting"
  | "tasks"
  | "warnings"
  | "data-quality"
  | PlatformView;

export type TimelineItem = { at: string; actor: string; title: string; note: string };
export type AuditItem = { id: string; at: string; actor: string; action: string; recordId: string; detail: string };
export type Message = { id: string; role: Role; title: string; body: string; recordType: "task" | "warning" | "recheck" | "report" | "accounting"; recordId: string; read: boolean; createdAt: string };
export type Task = { id: string; title: string; type: "risk" | "capital" | "accounting" | "reporting"; period: string; org: string; ownerRole: Role; status: "draft" | "issued" | "submitted" | "returned" | "approved" | "closed"; progress: number; dueDate: string; timeline: TimelineItem[] };
export type RecheckRequest = { id: string; workflowInstanceId: string; indicator: string; org: string; reason: string; suggestedValue: string; status: "draft" | "submitted" | "coordinating" | "returned" | "resubmitted" | "approved"; currentNode: string; thresholdVersion?: string; attachments: string[]; timeline: TimelineItem[] };
export type Warning = { id: string; indicator: string; org: string; level: "red" | "yellow" | "orange"; status: "detected" | "assigned" | "explained" | "plan_submitted" | "holding_reviewed" | "group_supervising" | "tracking" | "recovered" | "closed"; currentValue: number; threshold: number; progress: number; timeline: TimelineItem[] };
export type ValidationIssue = { id: string; org: string; issue: string; severity: "高" | "中" | "低"; status: "待补正" | "已退回" | "已修复" | "已关闭" };
export type Report = { id: string; title: string; type: "risk" | "capital" | "accounting" | "management"; status: "draft" | "generated" | "reviewing" | "approved" | "archived"; progress: number; updatedAt: string };
export type AccountingBatch = { id: string; period: string; status: "collection" | "validation" | "elimination" | "calculated" | "locked" | "published" | "archived"; progress: number; assets: Array<{ item: string; group: number; pufa: number; guotai: number; total: number }>; eliminations: Array<{ item: string; debit: number; credit: number; status: string }>; adjustments: Array<{ item: string; amount: number; reason: string }>; timeline: TimelineItem[] };
export type OperatingMetric = {
  id: string;
  period: string;
  org: string;
  segment: "银行" | "证券" | "资管" | "AMC" | "集团本部";
  asset: number;
  liability: number;
  equity: number;
  revenue: number;
  profit: number;
  cashFlow: number;
  investmentReturn: number;
  roe: number;
  capitalAdequacy: number;
  coreTierOne: number;
  budgetRate: number;
  riskScore: number;
  status: "normal" | "warning" | "risk" | "budget-deviation";
};
export type SessionContext = { role: Role; view: PlatformView; activeOrg: string };

export type DemoState = {
  users: Array<{ id: string; name: string; role: Role; org: string }>;
  orgs: Array<{ id: string; name: string; scope: "group" | "holding" | "institution" }>;
  tasks: Task[];
  rechecks: RecheckRequest[];
  warnings: Warning[];
  validationIssues: ValidationIssue[];
  reports: Report[];
  accountingBatches: AccountingBatch[];
  operatingMetrics: OperatingMetric[];
  messages: Message[];
  audit: AuditItem[];
};

export type CockpitPayload = {
  kind: CockpitKind;
  mode?: "consolidation" | "operating";
  title: string;
  subtitle: string;
  role: Role;
  view?: PlatformView;
  activeOrg?: string;
  filters: Record<string, string>;
  kpis: Array<{ id: string; label: string; value: string | number; unit?: string; delta: string; tone: "blue" | "red" | "orange" | "green" | "cyan"; route: string; spark: number[] }>;
  charts: {
    bar: Array<{ name: string; value: number; extra?: number }>;
    line: Array<{ name: string; value: number; value2?: number }>;
    donut: Array<{ name: string; value: number; tone: string }>;
  };
  list: Array<{ id: string; title: string; org: string; status: string; type: string; progress: number; severity?: string }>;
  analysis?: {
    rankings: Array<{ id: string; org: string; metric: string; value: number; unit: string; route: string }>;
    anomalies: Array<{ id: string; title: string; org: string; level: "red" | "yellow" | "orange"; summary: string; route: string }>;
    budget: Array<{ org: string; actual: number; target: number; deviation: number; route: string }>;
    drillRoutes: Array<{ label: string; route: string; note: string }>;
  };
  timeline: TimelineItem[];
};
