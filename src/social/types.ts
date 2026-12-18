import type { CommunityGroove } from '../lib/compose.ts'

export interface Author { handle: string; display_name: string }
export interface Video { platform: 'youtube' | 'instagram' | 'tiktok' | 'facebook' | 'other'; url: string }

/** Publication de la communauté : une proposition, avec son auteur, son morceau d'origine et son élection. */
export interface Post extends CommunityGroove {
  author: Author | null
  piece: { slug: string; title: string } | null
  comments: number
  elected: { day: string; videos: Video[] } | null
  playable: boolean
  mine: boolean
}

export interface Page<T> { items: T[]; next_offset: number | null }

export interface Profile extends Author { bio: string; allow_requests: boolean; free_submission_id: number | null }

export type Relation = 'self' | 'none' | 'friends' | 'incoming' | 'outgoing'
export interface PublicProfile extends Author { bio: string; posts: number; relation: Relation | null; can_message?: boolean; latest: Post[] }

export interface Comment { id: number; body: string; author: Author; created_at: string; mine: boolean; can_delete: boolean }

export type ThreadState = 'open' | 'incoming' | 'outgoing' | 'declined' | 'none'
export interface Message { id: number; body: string; hidden: boolean; submission_id: number | null; mine: boolean; created_at: string }
export interface ThreadSummary { with: Author; state: ThreadState; last: Message | null; unread: boolean }
export interface Inbox { threads: ThreadSummary[]; unread: number; requests: number }
export interface Conversation { with: Author; state: ThreadState; messages: Message[]; next_before: number | null }
export interface Friends { friends: Author[]; incoming: Author[]; outgoing: Author[] }

export type ReportKind = 'post' | 'comment' | 'message' | 'profile'

export const MOTIVES = ['spam', 'harassment', 'hate', 'sexual', 'violence', 'copyright', 'impersonation', 'other'] as const
export type Motive = typeof MOTIVES[number]
