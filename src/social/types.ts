import type { Level } from '../game/model'
import type { Ring } from '../progress/api'
import type { CommunityGroove } from '../lib/compose.ts'
import type { Video } from '../lib/practice.ts'

export type { Video }

export interface Author { handle: string; display_name: string; ring?: Ring | null }

/** Publication de la communauté : une proposition, avec son auteur, son morceau d'origine et son élection. */
export interface Post extends CommunityGroove {
  author: Author | null
  piece: { slug: string; title: string } | null
  comments: number
  elected: { day: string; videos: Video[] } | null
  playable: boolean
  mine: boolean
  friends_only?: boolean
  image?: string | null
}

export interface Page<T> { items: T[]; next_offset: number | null }

export interface Profile extends Author {
  bio: string; allow_requests: boolean
  /** Dernière version de l'accueil guidé vue par le compte. */
  onboarding_version?: number
}

export type Relation = 'self' | 'none' | 'friends' | 'incoming' | 'outgoing'
export interface SeasonBadge { month: string; rank: number; level: Level }
export interface PublicProfile extends Author {
  bio: string; posts: number; relation: Relation | null; can_message?: boolean; latest: Post[]; season_badge?: SeasonBadge | null; creator?: boolean
}
export interface PostStats {
  views: number; likes: number; full: boolean; completes?: number; players?: number; curve?: { day: string; views: number }[]
}

export interface Comment { id: number; body: string; author: Author; created_at: string; mine: boolean; can_delete: boolean }

export type ThreadState = 'open' | 'incoming' | 'outgoing' | 'declined' | 'none'
export interface Message { id: number; body: string; hidden: boolean; submission_id: number | null; mine: boolean; created_at: string }
export interface ThreadSummary { with: Author; state: ThreadState; last: Message | null; unread: boolean }
export interface Inbox { threads: ThreadSummary[]; unread: number; requests: number }
export interface Conversation { with: Author; state: ThreadState; messages: Message[]; next_before: number | null }
export interface Friends { friends: Author[]; incoming: Author[]; outgoing: Author[] }

export type ReportKind = 'post' | 'image' | 'comment' | 'message' | 'profile'

export const MOTIVES = ['spam', 'harassment', 'hate', 'sexual', 'violence', 'copyright', 'impersonation', 'other'] as const
export type Motive = typeof MOTIVES[number]

/** Motifs proposés selon le type de contenu signalé (mêmes listes que l'API). */
export const MOTIVES_BY_KIND: Record<ReportKind, readonly Motive[]> = {
  post: ['spam', 'sexual', 'hate', 'copyright', 'other'],
  image: ['sexual', 'violence', 'hate', 'copyright', 'impersonation', 'other'],
  comment: ['spam', 'harassment', 'hate', 'sexual', 'other'],
  message: ['spam', 'harassment', 'hate', 'sexual', 'other'],
  profile: ['impersonation', 'spam', 'hate', 'other'],
}

export interface Sanction {
  id: number; kind: ReportKind; target_id: number; motive: Motive
  preview: { title?: string; credit_name?: string; image?: string | null; body?: string; handle?: string; display_name?: string; bio?: string; gone?: boolean }
  created_at: string; seen: boolean; appeal: string | null; appeal_at: string | null
  appeal_status: 'pending' | 'upheld' | 'reversed' | null; decided_at: string | null
}
