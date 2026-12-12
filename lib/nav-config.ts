import {
  BarChart3,
  BookOpenCheck,
  BookOpenText,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Dumbbell,
  FileWarning,
  Flag,
  Headphones,
  Home,
  Info,
  Languages,
  LayoutDashboard,
  LibraryBig,
  LineChart,
  Mic,
  NotebookPen,
  PenSquare,
  ScrollText,
  Timer,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@prisma/client";
import type { Dictionary } from "./i18n/dictionary";

/**
 * Single source of truth for every navigation surface — desktop sidebar,
 * mobile bottom bar + "More" sheet, admin drawer, the header's section
 * title and the Ctrl+K command menu all read from here, so a page added
 * once shows up consistently everywhere.
 */

export type NavKey = keyof Dictionary["nav"];
/** [Indonesian, English] — resolved with `tr(...label)`. */
export type Bilingual = readonly [id: string, en: string];
export type NavArea = "student" | "admin";
/** Live counters the admin layout can attach to an item (e.g. pending reviews). */
export type NavBadgeKey = "reviewQueue" | "questionReports";

export type NavItem = {
  href: string;
  icon: LucideIcon;
  /** Student items use the shared dictionary (also used by the landing page). */
  key?: NavKey;
  /** Items without a dictionary key carry their own bilingual label. */
  label?: Bilingual;
  /** Only active on an exact match (needed for section roots like /admin). */
  exact?: boolean;
  /** Hidden from TEACHER (Master Prompt §11: teachers don't get full admin). */
  adminOnly?: boolean;
  badgeKey?: NavBadgeKey;
};

export type NavGroup = {
  key: string;
  label: Bilingual;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    key: "main",
    label: ["Utama", "Overview"],
    items: [
      { href: "/dashboard", key: "dashboard", icon: Home },
      { href: "/mulai-dari-sini", key: "startHere", icon: Compass },
    ],
  },
  {
    key: "learn",
    label: ["Belajar", "Learn"],
    items: [
      { href: "/jalur-belajar", key: "learningPath", icon: BookOpenCheck },
      { href: "/materi", key: "materials", icon: NotebookPen },
      { href: "/latihan-harian", key: "dailyPractice", icon: Dumbbell },
      { href: "/grammar-vocabulary", key: "grammarVocabulary", icon: Languages },
    ],
  },
  {
    key: "lab",
    label: ["Lab Skill", "Skill Labs"],
    items: [
      { href: "/listening-lab", key: "listeningLab", icon: Headphones },
      { href: "/reading-lab", key: "readingLab", icon: BookOpenText },
      { href: "/writing-lab", key: "writingLab", icon: PenSquare },
      { href: "/speaking-lab", key: "speakingLab", icon: Mic },
    ],
  },
  {
    key: "exam",
    label: ["Ujian", "Exam"],
    items: [
      { href: "/tryout", key: "tryout", icon: Timer },
      { href: "/buku-kesalahan", key: "mistakeBook", icon: FileWarning },
    ],
  },
  {
    key: "planning",
    label: ["Rencana & Progres", "Plan & Progress"],
    items: [
      { href: "/rencana-belajar", key: "studyPlan", icon: CalendarClock },
      { href: "/progress", key: "progress", icon: BarChart3 },
    ],
  },
  {
    key: "other",
    label: ["Akun & Info", "Account & Info"],
    items: [
      { href: "/info-ielts", key: "infoIelts", icon: Info },
      { href: "/profil", key: "profile", icon: UserRound },
    ],
  },
];

export const adminNavGroups: NavGroup[] = [
  {
    key: "admin-overview",
    label: ["Ringkasan", "Overview"],
    items: [
      { href: "/admin", label: ["Dashboard", "Dashboard"], icon: LayoutDashboard, exact: true },
      {
        href: "/admin/analytics",
        label: ["Analitik", "Analytics"],
        icon: LineChart,
        adminOnly: true,
      },
    ],
  },
  {
    key: "admin-content",
    label: ["Kurikulum", "Curriculum"],
    items: [
      { href: "/admin/content", label: ["Konten", "Content"], icon: LibraryBig },
      {
        href: "/admin/review-queue",
        label: ["Antrean Review", "Review Queue"],
        icon: ClipboardCheck,
        badgeKey: "reviewQueue",
      },
      { href: "/admin/test-builder", label: ["Test Builder", "Test Builder"], icon: ClipboardList },
      {
        href: "/admin/question-reports",
        label: ["Laporan Soal", "Question Reports"],
        icon: Flag,
        badgeKey: "questionReports",
      },
    ],
  },
  {
    key: "admin-system",
    label: ["Sistem", "System"],
    items: [
      { href: "/admin/users", label: ["Pengguna", "Users"], icon: Users, adminOnly: true },
      {
        href: "/admin/audit-log",
        label: ["Audit Log", "Audit Log"],
        icon: ScrollText,
        adminOnly: true,
      },
    ],
  },
];

export const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items);

/** Primary items shown directly in the mobile bottom bar; the rest live in the "More" sheet. */
export const mobilePrimaryHrefs = ["/dashboard", "/jalur-belajar", "/latihan-harian", "/tryout"];

/** The groups a given area + role may see (admin-only items removed for TEACHER). */
export function navGroupsFor(area: NavArea, role: Role = "STUDENT"): NavGroup[] {
  const groups = area === "admin" ? adminNavGroups : navGroups;
  if (role === "ADMIN") return groups;
  return groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.adminOnly) }))
    .filter((g) => g.items.length > 0);
}

export function isNavItemActive(item: Pick<NavItem, "href" | "exact">, pathname: string) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Group + item for the current path — drives the header's section title. */
export function findNavContext(pathname: string, groups: NavGroup[]) {
  for (const group of groups) {
    for (const item of group.items) {
      if (isNavItemActive(item, pathname)) return { group, item };
    }
  }
  return null;
}
