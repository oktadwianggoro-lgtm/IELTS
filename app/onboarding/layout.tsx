import { Logo } from "@/components/layout/logo";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-muted/40 flex min-h-screen flex-col items-center gap-8 p-4 py-10 sm:p-6">
      <Logo />
      <div className="page-container-narrow max-w-2xl">{children}</div>
    </div>
  );
}
