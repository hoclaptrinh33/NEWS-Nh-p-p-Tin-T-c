import { CmsShell } from "@/components/cms/cms-shell";

export default function CmsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <CmsShell>{children}</CmsShell>;
}
