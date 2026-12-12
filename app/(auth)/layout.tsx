import { CenteredLayout } from "@/components/layout/centered-layout";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <CenteredLayout>{children}</CenteredLayout>;
}
