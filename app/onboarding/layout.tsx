import { CenteredLayout } from "@/components/layout/centered-layout";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <CenteredLayout width="lg">{children}</CenteredLayout>;
}
