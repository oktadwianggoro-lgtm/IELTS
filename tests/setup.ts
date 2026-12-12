import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// LocaleProvider calls useRouter() (router.refresh on language switch); unit
// tests render components outside the App Router, so give them a no-op router.
vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  const router = {
    refresh: () => {},
    push: () => {},
    replace: () => {},
    back: () => {},
    forward: () => {},
    prefetch: () => {},
  };
  return { ...actual, useRouter: () => router };
});
