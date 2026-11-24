import type { RequestStatus, RowItem } from '@/components/requests/RequestParts';
import type { AdminStoryDto, MyStoryDto, StoryStatus } from '@/lib/api';

/** Story status → the shared badge ("pending" shows as the contact "waiting" badge). */
export const storyBadge = (status: StoryStatus): RequestStatus =>
  status === 'pending' ? 'waiting' : status;

/** A story as a shared request row: title/body play subject/message; admins see the real name. */
export const storyRow = (story: MyStoryDto | AdminStoryDto): RowItem => ({
  id: story.id,
  name: ('authorName' in story && story.authorName) || story.displayName,
  subject: story.title,
  message: story.body,
  createdAt: story.createdAt,
  updatedAt: story.updatedAt,
});
