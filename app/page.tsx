import { LandingContent } from "@/components/landing/landing-content";

// Fase 17 (D-045): no personalization/session read anywhere on this route —
// safe to prerender once and serve from cache instead of re-running
// getServerLocale()'s cookies() read (root layout) on every request. Must
// live in a Server Component file — `force-static` is silently ignored on
// a "use client" page in this Next.js version (verified empirically), which
// is why the actual markup lives in LandingContent (a Client Component for
// useLocale()/interactivity) instead of here. `LocaleProvider`'s mount-time
// cookie resync (lib/i18n/locale-provider.tsx) corrects the initial locale
// client-side for a visitor whose cookie disagrees with the cached HTML's
// default.
export const dynamic = "force-static";

export default function LandingPage() {
  return <LandingContent />;
}
