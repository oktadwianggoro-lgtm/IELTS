"use client";

import Link from "next/link";
import { BarChart3, Compass, Languages, ShieldCheck, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Disclaimer } from "@/components/disclaimer";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/layout/logo";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";

export function LandingContent() {
  const { t } = useLocale();
  const tr = useTr();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-border flex h-16 items-center justify-between border-b px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <LanguageToggle label={t.common.language} />
          <ThemeToggle label={t.common.theme} />
          <Button
            render={<Link href="/login" />}
            variant="ghost"
            size="sm"
            className="hidden sm:inline-flex"
          >
            {tr("Masuk", "Log in")}
          </Button>
          <Button render={<Link href="/register" />} size="sm">
            {tr("Daftar", "Sign up")}
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className="page-container px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
          <Badge variant="secondary" className="mb-4">
            {t.landing.heroEyebrow}
          </Badge>
          <h1 className="text-foreground mx-auto max-w-4xl text-4xl font-bold tracking-tight text-balance sm:text-5xl xl:text-6xl">
            {t.landing.heroTitle}
          </h1>
          <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-base text-balance sm:text-lg">
            {t.landing.heroBody}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button render={<Link href="/register">{t.landing.ctaPrimary}</Link>} size="lg" />
            <Button
              render={<Link href="/info-ielts">{t.landing.ctaSecondary}</Link>}
              size="lg"
              variant="outline"
            />
          </div>
          <p className="text-muted-foreground mt-4 text-sm">
            {tr("Sudah punya akun?", "Already have an account?")}{" "}
            <Link href="/login" className="text-link-accent font-medium underline underline-offset-2">
              {tr("Masuk", "Log in")}
            </Link>
          </p>
        </section>

        <section className="page-container px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.landing.skillsTitle}
            </h2>
            <p className="text-muted-foreground mt-2">{t.landing.skillsBody}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.landing.skills.map((skill) => (
              <Card key={skill.title}>
                <CardHeader>
                  <CardTitle className="text-base">{skill.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm">{skill.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="page-container px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="bg-brand-teal/10 text-brand-teal flex h-10 w-10 items-center justify-center rounded-full">
                  <Compass className="h-5 w-5" aria-hidden />
                </span>
                <CardTitle className="text-lg">{t.landing.pathTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">{t.landing.pathBody}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="bg-brand-amber/10 text-brand-amber flex h-10 w-10 items-center justify-center rounded-full">
                  <ShieldCheck className="h-5 w-5" aria-hidden />
                </span>
                <CardTitle className="text-lg">{t.landing.honestyTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">{t.landing.honestyBody}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="bg-brand-navy/10 text-brand-navy flex h-10 w-10 items-center justify-center rounded-full">
                  <Timer className="h-5 w-5" aria-hidden />
                </span>
                <CardTitle className="text-lg">
                  {tr("Tryout bergaya ujian asli", "Exam-style mock tests")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">
                  {tr(
                    "Mode ujian dengan timer mengikuti format resmi IELTS, lalu estimasi band dari tabel konversi skor mentah.",
                    "Timed exam mode that follows the official IELTS format, with a band estimate from a raw-score conversion table.",
                  )}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="bg-brand-teal/10 text-brand-teal flex h-10 w-10 items-center justify-center rounded-full">
                  <Languages className="h-5 w-5" aria-hidden />
                </span>
                <CardTitle className="text-lg">
                  {tr("Dua bahasa: Indonesia & Inggris", "Bilingual: Indonesian & English")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">
                  {tr(
                    "Tampilan bisa diganti ke Bahasa Indonesia atau English kapan saja. Penjelasan materi berbahasa Indonesia, soal dan teks latihan berbahasa Inggris seperti ujian aslinya.",
                    "Switch the interface between Indonesian and English at any time. Lesson explanations are in Indonesian; questions and practice texts are in English, as in the real test.",
                  )}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
          <span className="bg-brand-navy/10 text-brand-navy mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full">
            <BarChart3 className="h-5 w-5" aria-hidden />
          </span>
          <Disclaimer className="mx-auto" />
        </section>
      </main>

      <footer className="border-border text-muted-foreground border-t px-4 py-6 text-center text-xs sm:px-6">
        © {new Date().getFullYear()} Success IELTS ·{" "}
        <Link href="/info-ielts" className="underline underline-offset-2">
          {t.nav.infoIelts}
        </Link>{" "}
        ·{" "}
        <Link href="/privasi" className="underline underline-offset-2">
          {tr("Kebijakan Privasi", "Privacy Policy")}
        </Link>
      </footer>
    </div>
  );
}
