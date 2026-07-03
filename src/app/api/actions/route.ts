import { NextResponse } from "next/server";
import { assertAllowed, audit, getSessionRole, mutateState, pushMessage, timeline, visibleState } from "@/lib/store";
import type { Role } from "@/lib/types";

type Body = { action: string; id?: string; payload?: Record<string, string> };
const actorName: Record<Role, string> = { group: "集团业务人员", holding: "金控业务人员", institution: "国际AMC" };

function conflict(message: string) {
  return NextResponse.json({ error: message }, { status: 409 });
}

export async function POST(request: Request) {
  const role = await getSessionRole();
  const body = (await request.json()) as Body;
  try {
    const state = await mutateState((draft) => {
      const actor = actorName[role];
      if (body.action === "create-task") {
        assertAllowed(role, ["holding"]);
        const id = `T-2026-${String(draft.tasks.length + 1).padStart(3, "0")}`;
        draft.tasks.unshift({ id, title: body.payload?.title || "风险并表数据报送任务", type: "risk", period: body.payload?.period || "2026Q2", org: body.payload?.org || "国际AMC", ownerRole: "institution", status: "issued", progress: 12, dueDate: body.payload?.dueDate || "2026-07-15", timeline: [timeline(actor, "创建并下发任务", "任务已发送至机构工作台")] });
        pushMessage(draft, "institution", "收到新报送任务", "金控已下发新的风险并表数据报送任务", "task", id);
        audit(draft, actor, "创建任务", id, "金控创建并下发任务");
      }
      if (body.action === "submit-reporting") {
        assertAllowed(role, ["institution"]);
        const task = draft.tasks.find((item) => item.id === body.id);
        if (!task || task.status !== "issued") throw new Error("Conflict: 当前任务不可提交");
        task.status = "submitted";
        task.progress = 100;
        task.timeline.push(timeline(actor, "提交报送", "机构完成填报并上传附件"));
        pushMessage(draft, "holding", "机构已提交报送", `${task.org} 已提交 ${task.title}`, "task", task.id);
        pushMessage(draft, "group", "报送进度更新", `${task.org} 完成一项报送任务`, "task", task.id);
        audit(draft, actor, "提交报送", task.id, `${task.org} 完成数据报送`);
      }
      if (body.action === "return-task") {
        assertAllowed(role, ["holding"]);
        const task = draft.tasks.find((item) => item.id === body.id);
        if (!task || task.status !== "submitted") throw new Error("Conflict: 只有已提交任务可退回");
        task.status = "returned";
        task.progress = 55;
        task.timeline.push(timeline(actor, "退回补正", body.payload?.reason || "数据校验未通过，需补充说明"));
        pushMessage(draft, "institution", "报送被退回补正", `${task.title} 需要修改后重新提交`, "task", task.id);
        audit(draft, actor, "退回补正", task.id, "金控退回机构报送任务");
      }
      if (body.action === "create-recheck") {
        assertAllowed(role, ["institution"]);
        const id = `RC-2026-${String(draft.rechecks.length + 1).padStart(3, "0")}`;
        draft.rechecks.unshift({ id, workflowInstanceId: `WF-${id}`, indicator: body.payload?.indicator || "不良资产率", org: "国际AMC", reason: body.payload?.reason || "实际业务口径变化，需要重新校验阈值。", suggestedValue: body.payload?.suggestedValue || "红灯阈值调整为 3.5%", status: "submitted", currentNode: "金控协调复核", attachments: ["重检申请说明.docx"], timeline: [timeline(actor, "提交指标重检申请", "生成同一条跨角色流程记录")] });
        pushMessage(draft, "holding", "新增指标重检待处理", "国际AMC 提交新的指标重检申请", "recheck", id);
        pushMessage(draft, "group", "新增指标重检待审阅", "集团可穿透查看重检申请进度", "recheck", id);
        audit(draft, actor, "提交指标重检", id, "机构提交指标、原因、建议值和附件");
      }
      if (body.action === "coordinate-recheck") {
        assertAllowed(role, ["holding"]);
        const item = draft.rechecks.find((row) => row.id === body.id);
        if (!item || (item.status !== "submitted" && item.status !== "resubmitted")) throw new Error("Conflict: 当前重检申请不可协调");
        item.status = "coordinating";
        item.currentNode = "集团审阅";
        item.timeline.push(timeline(actor, "金控协调完成", "已补充监管口径和历史数据说明，提交集团审阅"));
        pushMessage(draft, "group", "重检申请待集团审批", `${item.org} ${item.indicator} 已完成金控协调`, "recheck", item.id);
        audit(draft, actor, "协调重检", item.id, "金控复核并提交集团");
      }
      if (body.action === "return-recheck") {
        assertAllowed(role, ["group"]);
        const item = draft.rechecks.find((row) => row.id === body.id);
        if (!item || item.status !== "coordinating") throw new Error("Conflict: 当前重检申请不可退回");
        item.status = "returned";
        item.currentNode = "机构补正";
        item.timeline.push(timeline(actor, "集团退回补正", "请补充历史执行情况和监管依据"));
        pushMessage(draft, "institution", "重检申请被退回", "集团要求补充说明后重新提交", "recheck", item.id);
        audit(draft, actor, "集团退回", item.id, "集团退回指标重检申请");
      }
      if (body.action === "resubmit-recheck") {
        assertAllowed(role, ["institution"]);
        const item = draft.rechecks.find((row) => row.id === body.id);
        if (!item || item.status !== "returned") throw new Error("Conflict: 当前重检申请不可重新提交");
        item.status = "resubmitted";
        item.currentNode = "金控复核";
        item.attachments.push("补充监管依据.pdf");
        item.timeline.push(timeline(actor, "补充后重新提交", "新增监管依据和历史执行情况"));
        pushMessage(draft, "holding", "重检申请已补正", `${item.org} 已重新提交重检申请`, "recheck", item.id);
        audit(draft, actor, "重检补正提交", item.id, "机构补充附件后重新提交");
      }
      if (body.action === "approve-recheck") {
        assertAllowed(role, ["group"]);
        const item = draft.rechecks.find((row) => row.id === body.id);
        if (!item || item.status !== "coordinating") throw new Error("Conflict: 当前重检申请不可审批通过");
        item.status = "approved";
        item.currentNode = "已发布新阈值";
        item.thresholdVersion = `TH-${new Date().getFullYear()}-${draft.rechecks.length + 1}`;
        item.timeline.push(timeline(actor, "集团审批通过", "生成新阈值版本，并创建重新监测任务"));
        draft.tasks.unshift({ id: `T-REMONITOR-${Date.now()}`, title: `${item.indicator} 新阈值重新监测`, type: "risk", period: "2026Q2", org: item.org, ownerRole: "holding", status: "issued", progress: 20, dueDate: "2026-07-12", timeline: [timeline("系统", "创建重新监测任务", `阈值版本 ${item.thresholdVersion} 已发布`)] });
        pushMessage(draft, "holding", "新阈值已发布", "请按新阈值组织重新监测", "recheck", item.id);
        pushMessage(draft, "institution", "重检申请已通过", `${item.indicator} 新阈值版本已发布`, "recheck", item.id);
        audit(draft, actor, "集团最终审批", item.id, "审批通过并生成新阈值版本");
      }
      if (body.action === "advance-warning") {
        const item = draft.warnings.find((row) => row.id === body.id);
        if (!item) throw new Error("Conflict: 未找到预警");
        const flow = ["assigned", "explained", "plan_submitted", "holding_reviewed", "group_supervising", "tracking", "recovered", "closed"] as const;
        const allowed: Record<Role, string[]> = { institution: ["assigned", "tracking"], holding: ["explained", "plan_submitted"], group: ["holding_reviewed", "group_supervising", "recovered"] };
        if (!allowed[role].includes(item.status)) throw new Error("Conflict: 当前角色不能推进此节点");
        item.status = flow[Math.min(flow.indexOf(item.status as (typeof flow)[number]) + 1, flow.length - 1)];
        item.progress = Math.min(100, item.progress + 14);
        if (item.status === "recovered") item.currentValue = item.threshold - 1.2;
        item.timeline.push(timeline(actor, "推进预警处置", `状态更新为 ${item.status}`));
        audit(draft, actor, "推进预警", item.id, `预警状态更新为 ${item.status}`);
      }
      if (body.action === "accounting-next") {
        assertAllowed(role, ["holding", "group"]);
        const batch = draft.accountingBatches[0];
        const flow = ["collection", "validation", "elimination", "calculated", "locked", "published", "archived"] as const;
        const index = flow.indexOf(batch.status);
        if (index >= flow.length - 1) throw new Error("Conflict: 批次已归档");
        batch.status = flow[index + 1];
        batch.progress = Math.min(100, batch.progress + 13);
        batch.timeline.push(timeline(actor, "推进会计并表批次", `批次状态更新为 ${batch.status}`));
        audit(draft, actor, "推进会计并表", batch.id, `会计批次状态更新为 ${batch.status}`);
      }
    });
    return NextResponse.json(visibleState(state, role));
  } catch (error) {
    if (error instanceof Error && error.name === "Forbidden") return NextResponse.json({ error: "403：当前角色无权执行该操作" }, { status: 403 });
    if (error instanceof Error && error.message.startsWith("Conflict:")) return conflict(error.message.replace("Conflict: ", ""));
    return NextResponse.json({ error: "操作失败" }, { status: 500 });
  }
}
