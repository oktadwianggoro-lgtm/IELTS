import {
  BarChart3,
  BookOpenCheck,
  BookOpenText,
  CalendarClock,
  Compass,
  Dumbbell,
  FileWarning,
  Headphones,
  Home,
  Info,
  Languages,
  Mic,
  NotebookPen,
  PenSquare,
  Timer,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "./i18n/dictionary";

export type NavKey = keyof Dictionary["nav"];

export type NavItem = {
  href: string;
  key: NavKey;
  icon: LucideIcon;
};

export type NavGroup = {
  key: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    key: "main",
    items: [
      { href: "/dashboard", key: "dashboard", icon: Home },
      { href: "/mulai-dari-sini", key: "startHere", icon: Compass },
    ],
  },
  {
    key: "learn",
    items: [
      { href: "/jalur-belajar", key: "learningPath", icon: BookOpenCheck },
      { href: "/materi", key: "materials", icon: NotebookPen },
      { href: "/latihan-harian", key: "dailyPractice", icon: Dumbbell },
      { href: "/grammar-vocabulary", key: "grammarVocabulary", icon: Languages },
    ],
  },
  {
    key: "lab",
    items: [
      { href: "/listening-lab", key: "listeningLab", icon: Headphones },
      { href: "/reading-lab", key: "readingLab", icon: BookOpenText },
      { href: "/writing-lab", key: "writingLab", icon: PenSquare },
      { href: "/speaking-lab", key: "speakingLab", icon: Mic },
    ],
  },
  {
    key: "exam",
    items: [
      { href: "/tryout", key: "tryout", icon: Timer },
      { href: "/buku-kesalahan", key: "mistakeBook", icon: FileWarning },
    ],
  },
  {
    key: "planning",
    items: [
      { href: "/rencana-belajar", key: "studyPlan", icon: CalendarClock },
      { href: "/progress", key: "progress", icon: BarChart3 },
    ],
  },
  {
    key: "other",
    items: [
      { href: "/info-ielts", key: "infoIelts", icon: Info },
      { href: "/profil", key: "profile", icon: UserRound },
    ],
  },
];

export const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items);

/** Primary items shown directly in the mobile bottom bar; the rest live in the "More" sheet. */
export const mobilePrimaryHrefs = ["/dashboard", "/jalur-belajar", "/latihan-harian", "/tryout"];
