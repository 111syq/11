import { PlatformShell } from "@/components/shell/PlatformShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PlatformShell>{children}</PlatformShell>;
}
