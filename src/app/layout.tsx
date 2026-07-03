import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "集团并表管理平台",
  description: "Fancy 持久侧栏与七驾驶舱并表管理平台"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
