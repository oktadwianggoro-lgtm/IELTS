import { Logo } from "@/components/layout/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { getTr } from "@/lib/i18n/get-tr";
import { cn } from "@/lib/utils";

/**
 * Frame for focused, signed-out or pre-app flows (login, register, password
 * reset, onboarding): logo, the language/theme controls in the same place as
 * everywhere else, and one centred column.
 */
export async function CenteredLayout({
  children,
  width = "sm",
}: {
  children: React.ReactNode;
  width?: "sm" | "lg";
}) {
  const { tr } = await getTr();
  return (
    <div className="bg-muted/40 flex min-h-svh flex-col">
      <div className="flex items-center justify-end gap-2 p-4 sm:px-6">
        <LanguageToggle label={tr("Bahasa", "Language")} />
        <ThemeToggle label={tr("Tema", "Theme")} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 px-4 pb-16 sm:px-6">
        <Logo />
        <div className={cn("w-full", width === "sm" ? "max-w-sm" : "max-w-2xl")}>{children}</div>
      </div>
    </div>
  );
}
