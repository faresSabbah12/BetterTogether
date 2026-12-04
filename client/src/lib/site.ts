import {
  Accessibility,
  BookOpen,
  CalendarHeart,
  ClipboardList,
  FileWarning,
  HeartHandshake,
  HelpCircle,
  Info,
  Lightbulb,
  Mail,
  MessagesSquare,
  Route,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type NavGroupId = 'learn' | 'couples' | 'support' | 'about';

export type NavItem = {
  /** URL path */
  to: string;
  /** key inside locales/<lang>/common.json */
  labelKey: string;
  /** key used by the AI assistant to know which page it is on */
  topic: string;
  icon: LucideIcon;
  /** which header menu it lives in */
  group: NavGroupId;
};

/**
 * One source of truth for routes, navigation and the assistant's page awareness.
 * Add a page here, add a route in App.tsx, add its label to common.json.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/journey', labelKey: 'NAV_JOURNEY', topic: 'journey', icon: Route, group: 'learn' },
  { to: '/symptoms', labelKey: 'NAV_SYMPTOMS', topic: 'symptoms', icon: Sparkles, group: 'learn' },
  {
    to: '/management',
    labelKey: 'NAV_MANAGEMENT',
    topic: 'management',
    icon: Stethoscope,
    group: 'learn',
  },
  { to: '/myths', labelKey: 'NAV_MYTHS', topic: 'myths', icon: Lightbulb, group: 'learn' },
  {
    to: '/husband',
    labelKey: 'NAV_HUSBAND',
    topic: 'husband',
    icon: HeartHandshake,
    group: 'couples',
  },
  {
    to: '/activities',
    labelKey: 'NAV_ACTIVITIES',
    topic: 'activities',
    icon: CalendarHeart,
    group: 'couples',
  },
  {
    to: '/resources',
    labelKey: 'NAV_RESOURCES',
    topic: 'resources',
    icon: BookOpen,
    group: 'support',
  },
  { to: '/stories', labelKey: 'NAV_STORIES', topic: 'stories', icon: Users, group: 'support' },
  { to: '/faq', labelKey: 'NAV_FAQ', topic: 'faq', icon: HelpCircle, group: 'support' },
  {
    to: '/tracker',
    labelKey: 'NAV_TRACKER',
    topic: 'tracker',
    icon: ClipboardList,
    group: 'support',
  },
  { to: '/about', labelKey: 'NAV_ABOUT', topic: 'about', icon: Info, group: 'about' },
  { to: '/contact', labelKey: 'NAV_CONTACT', topic: 'about', icon: Mail, group: 'about' },
];

/** The header's menus, in order: related pages share one dropdown instead of a tab each. */
export const NAV_GROUPS: { id: NavGroupId; labelKey: string; items: NavItem[] }[] = (
  [
    ['learn', 'NAV_GROUP_LEARN'],
    ['couples', 'NAV_GROUP_COUPLES'],
    ['support', 'NAV_GROUP_SUPPORT'],
    ['about', 'NAV_GROUP_ABOUT'],
  ] as const
).map(([id, labelKey]) => ({
  id,
  labelKey,
  items: NAV_ITEMS.filter((item) => item.group === id),
}));

/** Pages linked from the footer only. Labels live in common.json. */
export const LEGAL_PAGES = [
  { to: '/privacy', labelKey: 'FOOTER_PRIVACY', icon: ShieldCheck },
  { to: '/accessibility', labelKey: 'FOOTER_ACCESSIBILITY', icon: Accessibility },
  { to: '/disclaimer', labelKey: 'FOOTER_DISCLAIMER', icon: FileWarning },
] as const;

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
