import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const now = "2026-07-03 09:30";
const t = (actor, title, note, at = now) => ({ actor, title, note, at });
const periods = ["2025Q3", "2025Q4", "2026Q1", "2026Q2"];
const operatingProfiles = [
  { org: "国际AMC", segment: "AMC", base: 2680, risk: 86, budget: 82, status: "risk" },
  { org: "上海浦发银行", segment: "银行", base: 10320, risk: 62, budget: 94, status: "normal" },
  { org: "国泰海通证券", segment: "证券", base: 2260, risk: 74, budget: 88, status: "warning" },
  { org: "上海农商银行", segment: "银行", base: 3890, risk: 58, budget: 97, status: "normal" }
];

const operatingMetrics = operatingProfiles.flatMap((profile, orgIndex) =>
  periods.map((period, index) => {
    const factor = 0.88 + index * 0.045 + orgIndex * 0.012;
    const asset = Math.round(profile.base * factor);
    const liability = Math.round(asset * (0.76 + orgIndex * 0.018));
    const revenue = Math.round(asset * (0.036 + index * 0.002));
    const profit = Math.round(revenue * (0.24 - orgIndex * 0.018 + index * 0.01));
    return {
      id: `OP-${period}-${orgIndex + 1}`,
      period,
      org: profile.org,
      segment: profile.segment,
      asset,
      liability,
      equity: asset - liability,
      revenue,
      profit,
      cashFlow: Math.round(profit * (1.35 - orgIndex * 0.08)),
      investmentReturn: Math.round(asset * (0.012 + index * 0.001 + orgIndex * 0.0008)),
      roe: Number((profit / Math.max(asset - liability, 1) * 100).toFixed(2)),
      capitalAdequacy: Number((12.4 + index * 0.42 - orgIndex * 0.28).toFixed(2)),
      coreTierOne: Number((9.8 + index * 0.28 - orgIndex * 0.18).toFixed(2)),
      budgetRate: Math.min(105, Math.round(profile.budget + index * 2 - orgIndex)),
      riskScore: Math.max(35, Math.round(profile.risk - index * 3 + orgIndex)),
      status: index === 3 ? profile.status : index === 2 && orgIndex === 2 ? "budget-deviation" : "normal"
    };
  })
);

const state = {
  users: [
    { id: "u-group", name: "集团业务人员", role: "group", org: "上海国际集团" },
    { id: "u-holding", name: "金控业务人员", role: "holding", org: "金控公司" },
    { id: "u-inst", name: "机构填报人员", role: "institution", org: "国际AMC" }
  ],
  orgs: [
    { id: "group", name: "上海国际集团", scope: "group" },
    { id: "holding", name: "金控公司 / 国资公司", scope: "holding" },
    { id: "amc", name: "国际AMC", scope: "institution" },
    { id: "pufa", name: "上海浦发银行", scope: "institution" },
    { id: "gtja", name: "国泰海通证券", scope: "institution" },
    { id: "nsh", name: "上海农商银行", scope: "institution" }
  ],
  operatingMetrics,
  tasks: [
    { id: "T-2026-001", title: "2026Q2 风险限额指标报送", type: "risk", period: "2026Q2", org: "国际AMC", ownerRole: "institution", status: "issued", progress: 70, dueDate: "2026-07-08", timeline: [t("金控业务人员", "任务下发", "要求机构填报风险限额执行情况"), t("国际AMC", "填报中", "已上传授信集中度与不良率说明")] },
    { id: "T-2026-002", title: "会计并表单体报表采集", type: "accounting", period: "2026Q2", org: "上海浦发银行", ownerRole: "institution", status: "submitted", progress: 86, dueDate: "2026-07-06", timeline: [t("上海浦发银行", "已提交", "资产负债表和抵消底稿已提交")] },
    { id: "T-2026-003", title: "资本充足率压力测算", type: "capital", period: "2026Q2", org: "国泰海通证券", ownerRole: "holding", status: "returned", progress: 45, dueDate: "2026-07-10", timeline: [t("金控业务人员", "退回补正", "资本口径与集团模板不一致")] },
    { id: "T-2026-004", title: "数据质量问题整改", type: "reporting", period: "2026Q2", org: "上海农商银行", ownerRole: "institution", status: "submitted", progress: 92, dueDate: "2026-07-09", timeline: [t("上海农商银行", "补正提交", "完成主数据异常修复")] }
  ],
  rechecks: [
    { id: "RC-2026-001", workflowInstanceId: "WF-RC-2026-001", indicator: "不良资产率", org: "国际AMC", reason: "存量风险资产处置后口径发生变化。", suggestedValue: "红灯阈值由 3.0% 调整为 3.5%", status: "submitted", currentNode: "金控协调复核", attachments: ["不良资产处置明细.xlsx", "监管口径说明.pdf"], timeline: [t("国际AMC", "提交重检申请", "说明偏差原因并上传附件"), t("系统", "生成流程实例", "WF-RC-2026-001 已流转至金控")] }
  ],
  warnings: [
    { id: "W-2026-009", indicator: "单一客户授信集中度", org: "国际AMC", level: "red", status: "assigned", currentValue: 18.6, threshold: 15, progress: 35, timeline: [t("预警引擎", "监测发现越限", "指标进入红灯区间"), t("金控业务人员", "下发处置要求", "要求机构反馈原因和整改计划")] },
    { id: "W-2026-012", indicator: "流动性缺口率", org: "上海浦发银行", level: "yellow", status: "tracking", currentValue: 9.4, threshold: 8, progress: 76, timeline: [t("预警引擎", "生成黄灯预警", "连续两期接近阈值"), t("上海浦发银行", "提交整改计划", "压降短久期错配资产")] },
    { id: "W-2026-018", indicator: "资本充足率", org: "国泰海通证券", level: "orange", status: "plan_submitted", currentValue: 10.8, threshold: 11.5, progress: 52, timeline: [t("预警引擎", "生成资本预警", "资本缓冲接近下限")] }
  ],
  validationIssues: [
    { id: "V-001", org: "国际AMC", issue: "风险暴露金额与明细合计不一致", severity: "高", status: "待补正" },
    { id: "V-002", org: "上海浦发银行", issue: "会计科目映射缺少集团标准科目", severity: "中", status: "已退回" },
    { id: "V-003", org: "国泰海通证券", issue: "资本缓冲指标缺少审计口径说明", severity: "中", status: "已修复" },
    { id: "V-004", org: "上海农商银行", issue: "主数据法人层级缺少控制关系", severity: "低", status: "已关闭" }
  ],
  reports: [
    { id: "R-001", title: "2026Q2 风险并表运行报告", type: "risk", status: "reviewing", progress: 82, updatedAt: "2026-07-03" },
    { id: "R-002", title: "2026Q2 资本并表分析报告", type: "capital", status: "generated", progress: 68, updatedAt: "2026-07-02" },
    { id: "R-003", title: "2026Q2 会计合并报表底稿", type: "accounting", status: "draft", progress: 56, updatedAt: "2026-07-02" }
  ],
  accountingBatches: [
    { id: "AC-2026-Q2", period: "2026Q2", status: "elimination", progress: 62, assets: [{ item: "货币资金", group: 1924, pufa: 118727, guotai: 580479, total: 701130 }, { item: "发放贷款和垫款", group: 0, pufa: 5696879, guotai: 254487, total: 5952199 }, { item: "金融投资", group: 232332, pufa: 3009052, guotai: 930128, total: 6948867 }, { item: "固定资产", group: 3, pufa: 69088, guotai: 18854, total: 115757 }], eliminations: [{ item: "集团内部债权债务抵消", debit: 112885, credit: 112885, status: "已匹配" }, { item: "内部交易收益抵消", debit: 64311, credit: 69363, status: "差异待确认" }], adjustments: [{ item: "公允价值调整", amount: 40216, reason: "交易性金融资产估值更新" }, { item: "坏账准备调整", amount: -13880, reason: "合并口径重分类" }], timeline: [t("金控业务人员", "采集任务下发", "2026Q2 单体报表采集启动"), t("系统", "抵消匹配", "识别 2 条内部交易差异")] }
  ],
  messages: [
    { id: "M-001", role: "group", title: "待审阅重检申请", body: "国际AMC 不良资产率重检申请等待集团审阅", recordType: "recheck", recordId: "RC-2026-001", read: false, createdAt: now },
    { id: "M-002", role: "holding", title: "待协调预警事项", body: "国际AMC 单一客户授信集中度红灯预警待协调", recordType: "warning", recordId: "W-2026-009", read: false, createdAt: now },
    { id: "M-003", role: "institution", title: "任务即将到期", body: "风险限额指标报送任务将在 5 天后到期", recordType: "task", recordId: "T-2026-001", read: false, createdAt: now }
  ],
  audit: [{ id: "A-001", at: now, actor: "系统", action: "初始化演示数据", recordId: "SYS", detail: "创建七驾驶舱聚合所需的跨角色共享数据" }]
};

await mkdir(path.join(process.cwd(), "data"), { recursive: true });
await writeFile(path.join(process.cwd(), "data", "demo-state.json"), JSON.stringify(state, null, 2), "utf8");
console.log("Demo state seeded.");
