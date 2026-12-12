import { describe, expect, it } from "vitest";
import {
  adminNavGroups,
  allNavItems,
  findNavContext,
  isNavItemActive,
  mobilePrimaryHrefs,
  navGroups,
  navGroupsFor,
} from "@/lib/nav-config";
import { dictionary, locales } from "@/lib/i18n/dictionary";

describe("nav config", () => {
  it("has a translation for every nav item in every locale", () => {
    for (const item of allNavItems) {
      expect(item.key).toBeTruthy();
      for (const locale of locales) {
        expect(dictionary[locale].nav[item.key!]).toBeTruthy();
      }
    }
  });

  it("has unique hrefs across all groups", () => {
    const hrefs = allNavItems.map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("only references mobile primary hrefs that exist in the nav groups", () => {
    const hrefs = new Set(allNavItems.map((item) => item.href));
    for (const href of mobilePrimaryHrefs) {
      expect(hrefs.has(href)).toBe(true);
    }
  });

  it("keeps the dashboard as the first mobile primary item", () => {
    expect(mobilePrimaryHrefs[0]).toBe("/dashboard");
  });

  it("has at least one group", () => {
    expect(navGroups.length).toBeGreaterThan(0);
  });

  it("gives every admin item and every group a bilingual label", () => {
    for (const group of [...navGroups, ...adminNavGroups]) {
      expect(group.label[0]).toBeTruthy();
      expect(group.label[1]).toBeTruthy();
    }
    for (const item of adminNavGroups.flatMap((g) => g.items)) {
      expect(item.label?.[0]).toBeTruthy();
      expect(item.label?.[1]).toBeTruthy();
    }
  });

  it("hides admin-only items from teachers but not from admins", () => {
    const hrefsFor = (role: "ADMIN" | "TEACHER") =>
      navGroupsFor("admin", role).flatMap((g) => g.items.map((i) => i.href));
    expect(hrefsFor("ADMIN")).toContain("/admin/users");
    expect(hrefsFor("TEACHER")).not.toContain("/admin/users");
    expect(hrefsFor("TEACHER")).not.toContain("/admin/audit-log");
    expect(hrefsFor("TEACHER")).toContain("/admin/content");
  });

  it("matches the /admin root exactly but nested pages by prefix", () => {
    expect(isNavItemActive({ href: "/admin", exact: true }, "/admin/content")).toBe(false);
    expect(isNavItemActive({ href: "/admin", exact: true }, "/admin")).toBe(true);
    expect(isNavItemActive({ href: "/materi" }, "/materi/PATH-B2/X")).toBe(true);
    expect(isNavItemActive({ href: "/materi" }, "/materi-lain")).toBe(false);
  });

  it("finds the group and item for the header section title", () => {
    expect(findNavContext("/admin/content/LESSON-1", adminNavGroups)?.item.href).toBe(
      "/admin/content",
    );
    expect(findNavContext("/listening-lab/X", navGroups)?.group.key).toBe("lab");
    expect(findNavContext("/nowhere", navGroups)).toBeNull();
  });
});
