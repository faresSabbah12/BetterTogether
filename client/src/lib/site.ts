import {
  BookOpen,
  CalendarHeart,
  ClipboardList,
  HeartHandshake,
  HelpCircle,
  Info,
  Lightbulb,
  MessagesSquare,
  Route,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NavItem = {
  /** URL path */
  to: string;
  /** key inside locales/<lang>/common.json */
  labelKey: string;
  /** key used by the AI assistant to know which page it is on */
  topic: string;
  icon: LucideIcon;
  /** show in the main header nav (the rest live in the footer / "more" menu) */
  primary?: boolean;
};

/**
 * One source of truth for routes, navigation and the assistant's page awareness.
 * Add a page here, add a route in App.tsx, add its label to common.json.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/journey', labelKey: 'nav.journey', topic: 'journey', icon: Route, primary: true },
  { to: '/symptoms', labelKey: 'nav.symptoms', topic: 'symptoms', icon: Sparkles, primary: true },
  {
    to: '/management',
    labelKey: 'nav.management',
    topic: 'management',
    icon: Stethoscope,
    primary: true,
  },
  {
    to: '/husband',
    labelKey: 'nav.husband',
    topic: 'husband',
    icon: HeartHandshake,
    primary: true,
  },
  {
    to: '/activities',
    labelKey: 'nav.activities',
    topic: 'activities',
    icon: CalendarHeart,
    primary: true,
  },
  {
    to: '/resources',
    labelKey: 'nav.resources',
    topic: 'resources',
    icon: BookOpen,
    primary: true,
  },
  { to: '/stories', labelKey: 'nav.stories', topic: 'stories', icon: Users },
  { to: '/faq', labelKey: 'nav.faq', topic: 'faq', icon: HelpCircle },
  { to: '/myths', labelKey: 'nav.myths', topic: 'myths', icon: Lightbulb },
  { to: '/tracker', labelKey: 'nav.tracker', topic: 'tracker', icon: ClipboardList },
  { to: '/about', labelKey: 'nav.about', topic: 'about', icon: Info },
];

export const SECONDARY_NAV: NavItem[] = NAV_ITEMS.filter((item) => !item.primary);
export const PRIMARY_NAV: NavItem[] = NAV_ITEMS.filter((item) => item.primary);

export const ASSISTANT_ICON = MessagesSquare;

/**
 * Editable project facts. Replace the placeholder values before publication —
 * nothing here claims institutional endorsement or ethics approval.
 */
export const PROJECT_INFO = {
  researcher: 'حنان حاتم صباح',
  role: 'طالبة دكتوراه في التمريض',
  institution: 'كلية التمريض — الجامعة الأردنية',
  supervisor: '', // اتركيه فارغًا حتى تزويدنا بالاسم المعتمد
  email: '', // مثال: better.together@example.jo
  phone: '',
  address: '',
  approvalStatement: '', // نص الموافقة الأخلاقية كما اعتُمد حرفيًا، إن وُجد
  lastReviewed: '', // تاريخ آخر مراجعة طبية معتمدة، مثال: 2026-01-15
} as const;

/** Local emergency / support numbers — confirm before publishing. */
export const EMERGENCY_CONTACTS = [
  { labelKey: 'emergency.ambulance', value: '911' },
  { labelKey: 'emergency.familyProtection', value: '911' },
] as const;
