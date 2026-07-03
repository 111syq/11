import { WorkbenchPage } from "@/components/cockpits/WorkbenchPage";
import type { Role } from "@/lib/types";

export default async function Page({ params }: { params: Promise<{ role: Role }> }) {
  const { role } = await params;
  return <WorkbenchPage expectedRole={role} />;
}
