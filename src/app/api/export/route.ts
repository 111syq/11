import { NextResponse } from "next/server";
import { getSessionRole, readState, visibleState } from "@/lib/store";

export async function GET() {
  const role = await getSessionRole();
  const state = visibleState(await readState(), role);
  const rows = [
    ["类型", "编号", "机构", "状态", "标题"],
    ...state.tasks.map((item) => ["任务", item.id, item.org, item.status, item.title]),
    ...state.rechecks.map((item) => ["重检", item.id, item.org, item.status, item.indicator]),
    ...state.warnings.map((item) => ["预警", item.id, item.org, item.status, item.indicator]),
    ...state.validationIssues.map((item) => ["质量", item.id, item.org, item.status, item.issue])
  ];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  return new NextResponse(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=cockpit-export.csv" } });
}
