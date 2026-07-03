import { cookies } from "next/headers";
import { promises as fs } from "fs";
import path from "path";
import type { DemoState, PlatformView, Role, SessionContext } from "./types";
import { fallbackState } from "./seed";

const dataDir = path.join(process.cwd(), "data");
const dataFile = path.join(dataDir, "demo-state.json");

async function ensureState() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify(fallbackState(), null, 2), "utf8");
  }
}

export async function readState(): Promise<DemoState> {
  await ensureState();
  return JSON.parse(await fs.readFile(dataFile, "utf8")) as DemoState;
}

export async function writeState(state: DemoState) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(state, null, 2), "utf8");
}

export async function mutateState(mutator: (state: DemoState) => void | Promise<void>) {
  const state = await readState();
  await mutator(state);
  await writeState(state);
  return state;
}

export async function getSessionRole(): Promise<Role> {
  const jar = await cookies();
  const role = jar.get("demoRole")?.value;
  if (role === "group" || role === "holding" || role === "institution") return role;
  return "group";
}

const defaultView: Record<Role, PlatformView> = {
  group: "group-management",
  holding: "holding-leadership",
  institution: "institution-leadership"
};

function isView(value: string | undefined): value is PlatformView {
  return value === "group-management" || value === "holding-leadership" || value === "holding-business" || value === "institution-leadership" || value === "institution-business";
}

function roleForView(view: PlatformView): Role {
  if (view === "group-management") return "group";
  if (view.startsWith("holding")) return "holding";
  return "institution";
}

export async function getSessionContext(): Promise<SessionContext> {
  const jar = await cookies();
  const role = await getSessionRole();
  const requestedView = jar.get("demoView")?.value;
  const view = isView(requestedView) && roleForView(requestedView) === role ? requestedView : defaultView[role];
  const activeOrg = role === "institution" ? jar.get("demoOrg")?.value || "国际AMC" : jar.get("demoOrg")?.value || (role === "group" ? "上海国际集团" : "金控公司 / 国资公司");
  return { role, view, activeOrg };
}

export function roleForPlatformView(view: PlatformView): Role {
  return roleForView(view);
}

export function visibleState(state: DemoState, role: Role, context?: Partial<SessionContext>): DemoState & SessionContext {
  const activeOrg = context?.activeOrg || "国际AMC";
  const view = context?.view || defaultView[role];
  if (role === "institution") {
    const org = activeOrg;
    return {
      ...state,
      role,
      view,
      activeOrg: org,
      tasks: state.tasks.filter((item) => item.org === org),
      rechecks: state.rechecks.filter((item) => item.org === org),
      warnings: state.warnings.filter((item) => item.org === org),
      validationIssues: state.validationIssues.filter((item) => item.org === org),
      operatingMetrics: state.operatingMetrics.filter((item) => item.org === org),
      messages: state.messages.filter((item) => item.role === role),
      audit: state.audit.filter((item) => item.detail.includes(org) || item.recordId === "SYS")
    };
  }
  if (role === "holding") {
    return { ...state, role, view, activeOrg: context?.activeOrg || "金控公司 / 国资公司", messages: state.messages.filter((item) => item.role === role), audit: state.audit.filter((item) => item.action !== "集团最终审批") };
  }
  return { ...state, role, view, activeOrg: "上海国际集团", messages: state.messages.filter((item) => item.role === role) };
}

export function assertAllowed(role: Role, allowed: Role[]) {
  if (!allowed.includes(role)) {
    const error = new Error("Forbidden");
    error.name = "Forbidden";
    throw error;
  }
}

export function timeline(actor: string, title: string, note: string) {
  return { actor, title, note, at: new Date().toLocaleString("zh-CN", { hour12: false }) };
}

export function audit(state: DemoState, actor: string, action: string, recordId: string, detail: string) {
  state.audit.unshift({ id: `A-${Date.now()}`, at: new Date().toLocaleString("zh-CN", { hour12: false }), actor, action, recordId, detail });
}

export function pushMessage(state: DemoState, role: Role, title: string, body: string, recordType: "task" | "warning" | "recheck" | "report" | "accounting", recordId: string) {
  state.messages.unshift({ id: `M-${Date.now()}-${Math.floor(Math.random() * 1000)}`, role, title, body, recordType, recordId, read: false, createdAt: new Date().toLocaleString("zh-CN", { hour12: false }) });
}
