import type { FeedAdPlan } from '../ads/feed.ts'
import type { Author } from '../social/types.ts'

export type FeedTab = 'foryou' | 'friends' | 'top'
export type FeedAction = 'view' | 'skip' | 'done' | 'replay' | 'like' | 'comment' | 'save' | 'share' | 'learn' | 'battle'
  | 'follow' | 'search' | 'nope'

/** Carte du feed : `key` = `s<id>` (morceau du catalogue) ou `p<id>` (publication d'un membre). */
export interface FeedCard {
  key: string
  kind: 'sheet' | 'post'
  id: number
  title: string
  composer: string | null
  author: (Author & { official?: boolean }) | null
  instrument: string
  instrument_label: string | null
  level: number | null
  bpm: number | null
  style: string | null
  image: string | null
  background: string | null
  /** Fond dans le feed : `ride` = vue parcours dans le décor `decor` (null = tiré depuis l'id). */
  backdrop?: 'ride' | 'photo' | 'basic'
  decor?: string | null
  piece: string | null
  likes: number
  liked: boolean
  comments: number
  likes_today?: number
  created_at: string | null
}

export interface FeedPage { items: FeedCard[]; more: boolean; ads?: FeedAdPlan | null }
export interface Liker extends Author { friend: boolean }
