import { CockpitPage } from "@/components/cockpits/CockpitPage";
import { legacyCockpitRedirect, legacyCockpitSections } from "@/lib/information-architecture";
import { getSessionContext } from "@/lib/store";
import type { CockpitKind } from "@/lib/types";
import { notFound, redirect } from "next/navigation";

const currentCockpitKinds = ["group-management", "holding-leadership", "holding-business", "institution-leadership", "institution-business"];

export default async function Page({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (kind in legacyCockpitSections) {
    const context = await getSessionContext();
    redirect(legacyCockpitRedirect(context.view, kind as keyof typeof legacyCockpitSections));
  }
  if (!currentCockpitKinds.includes(kind)) notFound();
  return <CockpitPage kind={kind as CockpitKind} />;
}
