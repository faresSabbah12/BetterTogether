import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useClerk, useUser } from '@clerk/clerk-react';
import { BookHeart, Inbox, LogIn, LogOut, Pencil, ShieldCheck, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { useTranslate } from '@/i18n';
import { notify } from '@/lib/notify';
import { roleOf } from '@/lib/profile';
import { cn } from '@/lib/utils';

/** The header's account control: a sign-in button, or the avatar with its menu. */
export function UserMenu() {
  const { isLoaded, isSignedIn, user } = useUser();
  // Keeps the header from shifting while Clerk loads.
  if (!isLoaded) return <span aria-hidden className="size-10" />;
  if (!isSignedIn) return <SignInButton />;

  return <AccountMenu user={user} />;
}

/**
 * Its own component so its state dies with it: once signed in it unmounts, and
 * signing out later never finds the dialog still "open".
 */
function SignInButton() {
  const { t } = useTranslate('auth');
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="lg"
        className="px-2.5 sm:px-3"
        onClick={() => setOpen(true)}
        aria-label={t('SIGN_IN_OR_REGISTER')}
      >
        <LogIn aria-hidden className="rtl:-scale-x-100" />
        <span className="hidden sm:inline">{t('SIGN_IN')}</span>
      </Button>
      <AuthDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

type User = NonNullable<ReturnType<typeof useUser>['user']>;

function AccountMenu({ user }: { user: User }) {
  const { t } = useTranslate('auth');
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const isAdmin = roleOf(user.publicMetadata) === 'admin';
  const name = user.fullName || user.primaryEmailAddress?.emailAddress || '';

  async function logout() {
    try {
      // The callback replaces Clerk's own full-page redirect, so the app keeps
      // its state and the notice below survives.
      await signOut(() => navigate('/'));
      notify({ kind: 'success', title: t('SIGNED_OUT') });
    } catch {
      notify({ kind: 'error', title: t('ERROR_GENERIC') });
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-full"
          aria-label={t('ACCOUNT_MENU', { name })}
        >
          <Avatar user={user} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 py-2">
          <Avatar user={user} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-foreground">{name}</span>
            <span className="latin block truncate text-xs font-normal">
              {user.primaryEmailAddress?.emailAddress}
            </span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserRound aria-hidden />
            {t('MY_PROFILE')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/profile/edit">
            <Pencil aria-hidden />
            {t('EDIT_PROFILE')}
          </Link>
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/admin">
              <ShieldCheck aria-hidden />
              {t('ADMIN_DASHBOARD')}
            </Link>
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/admin/requests">
              <Inbox aria-hidden />
              {t('ADMIN_REQUESTS_NAV')}
            </Link>
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/admin/stories">
              <BookHeart aria-hidden />
              {t('ADMIN_STORIES_NAV')}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={logout}>
          <LogOut aria-hidden className="rtl:-scale-x-100" />
          {t('SIGN_OUT')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const AVATAR_SIZES = { sm: 'size-8 text-xs', lg: 'size-20 text-2xl' } as const;

/** The uploaded photo, or initials on the brand tint — never Clerk's generic silhouette. */
export function Avatar({ user, size = 'sm' }: { user: User; size?: keyof typeof AVATAR_SIZES }) {
  const box = cn('shrink-0 rounded-full', AVATAR_SIZES[size]);
  const initials =
    [user.firstName, user.lastName].map((part) => part?.trim()[0] ?? '').join('') ||
    (user.primaryEmailAddress?.emailAddress[0] ?? '?').toUpperCase();

  return user.hasImage ? (
    <img src={user.imageUrl} alt="" className={cn(box, 'object-cover')} />
  ) : (
    <span
      aria-hidden
      className={cn(
        box,
        'flex items-center justify-center bg-brand-soft font-semibold text-primary',
      )}
    >
      {initials}
    </span>
  );
}
