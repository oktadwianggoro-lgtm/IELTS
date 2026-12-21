import {
  BarChart3,
  BookOpenCheck,
  BookOpenText,
  CalendarClock,
  Compass,
  Dumbbell,
  FileWarning,
  Gauge,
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
  /** Judul kelompok di menu; tanpa nilai berarti tanpa judul. */
  label?: NavKey;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    key: "home",
    items: [{ href: "/dashboard", key: "dashboard", icon: Home }],
  },
  {
    key: "learn",
    label: "groupLearn",
    items: [
      { href: "/jalur-belajar", key: "learningPath", icon: BookOpenCheck },
      { href: "/materi", key: "materials", icon: NotebookPen },
      { href: "/grammar-vocabulary", key: "grammarVocabulary", icon: Languages },
    ],
  },
  {
    key: "practice",
    label: "groupPractice",
    items: [
      { href: "/latihan-harian", key: "dailyPractice", icon: Dumbbell },
      { href: "/listening-lab", key: "listeningLab", icon: Headphones },
      { href: "/reading-lab", key: "readingLab", icon: BookOpenText },
      { href: "/writing-lab", key: "writingLab", icon: PenSquare },
      { href: "/speaking-lab", key: "speakingLab", icon: Mic },
    ],
  },
  {
    key: "exam",
    label: "groupTest",
    items: [
      { href: "/tryout", key: "tryout", icon: Timer },
      { href: "/skor-ielts", key: "bandScores", icon: Gauge },
    ],
  },
  {
    key: "progress",
    label: "groupProgress",
    items: [
      { href: "/progress", key: "progress", icon: BarChart3 },
      { href: "/buku-kesalahan", key: "mistakeBook", icon: FileWarning },
      { href: "/rencana-belajar", key: "studyPlan", icon: CalendarClock },
    ],
  },
  {
    key: "other",
    label: "more",
    items: [
      { href: "/mulai-dari-sini", key: "startHere", icon: Compass },
      { href: "/info-ielts", key: "infoIelts", icon: Info },
      { href: "/profil", key: "profile", icon: UserRound },
    ],
  },
];

export const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items);

/** Primary items shown directly in the mobile bottom bar; the rest live in the "More" sheet. */
export const mobilePrimaryHrefs = ["/dashboard", "/jalur-belajar", "/latihan-harian", "/tryout"];
