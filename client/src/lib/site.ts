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
  { to: '/journey', labelKey: 'NAV_JOURNEY', topic: 'journey', icon: Route, primary: true },
  { to: '/symptoms', labelKey: 'NAV_SYMPTOMS', topic: 'symptoms', icon: Sparkles, primary: true },
  {
    to: '/management',
    labelKey: 'NAV_MANAGEMENT',
    topic: 'management',
    icon: Stethoscope,
    primary: true,
  },
  {
    to: '/husband',
    labelKey: 'NAV_HUSBAND',
    topic: 'husband',
    icon: HeartHandshake,
    primary: true,
  },
  {
    to: '/activities',
    labelKey: 'NAV_ACTIVITIES',
    topic: 'activities',
    icon: CalendarHeart,
    primary: true,
  },
  {
    to: '/resources',
    labelKey: 'NAV_RESOURCES',
    topic: 'resources',
    icon: BookOpen,
    primary: true,
  },
  { to: '/stories', labelKey: 'NAV_STORIES', topic: 'stories', icon: Users },
  { to: '/faq', labelKey: 'NAV_FAQ', topic: 'faq', icon: HelpCircle },
  { to: '/myths', labelKey: 'NAV_MYTHS', topic: 'myths', icon: Lightbulb },
  { to: '/tracker', labelKey: 'NAV_TRACKER', topic: 'tracker', icon: ClipboardList },
  { to: '/about', labelKey: 'NAV_ABOUT', topic: 'about', icon: Info },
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
  email: 'hsabbah21@yahoo.com', // مثال: better.together@example.jo
  phone: '+9627 9692 8214',
  approvalStatement: '', // نص الموافقة الأخلاقية كما اعتُمد حرفيًا، إن وُجد
  lastReviewed: '', // تاريخ آخر مراجعة طبية معتمدة، مثال: 2026-01-15
} as const;

/** Local emergency / support numbers — confirm before publishing. */
export const EMERGENCY_CONTACTS = [
  { labelKey: 'EMERGENCY_AMBULANCE', value: '911' },
  { labelKey: 'EMERGENCY_FAMILY_PROTECTION', value: '911' },
] as const;
