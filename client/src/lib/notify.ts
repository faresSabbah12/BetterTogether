/**
 * Site-wide notifications. Call `notify()` from anywhere — a component, an
 * async handler, plain code — and the `<Toaster />` in the layout shows it.
 *
 *   notify({ kind: 'success', title: t('PROFILE_SAVED') });
 *   notify({ kind: 'error', title: t('SAVE_FAILED'), description: message });
 */
export type NoticeKind = 'success' | 'error' | 'info';

export type Notice = { kind: NoticeKind; title: string; description?: string };

export const NOTIFY_EVENT = 'bt:notify';

export function notify(notice: Notice) {
  window.dispatchEvent(new CustomEvent<Notice>(NOTIFY_EVENT, { detail: notice }));
}
