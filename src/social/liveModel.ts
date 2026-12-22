import type { FeedCard } from '../feed/types.ts'
import type { Author, Post } from './types.ts'

/** Ce qu'une action change sur un morceau : `s<id>` pour le catalogue, `p<id>` pour une publication. */
export interface Touch { likes: number; liked: boolean; comments: number; piece?: Post['piece'] }

export interface Live {
  touched: ReadonlyMap<string, Touch>
  blocked: ReadonlySet<string>
  /** Ancien @pseudo vers l'auteur tel qu'il s'affiche. */
  renamed: ReadonlyMap<string, Author>
  /** Augmente quand le compte publie ou retire un morceau. */
  posted: number
  /** Augmente quand un ami est ajouté, retiré ou bloqué. */
  friends: number
}

export const NO_LIVE: Live = { touched: new Map(), blocked: new Set(), renamed: new Map(), posted: 0, friends: 0 }

export const postKey = (id: number) => `p${id}`
export const touchOfPost = (p: Pick<Post, 'votes' | 'voted' | 'comments' | 'piece'>): Touch => ({ likes: p.votes, liked: p.voted, comments: p.comments, piece: p.piece })
export const touchOfCard = (c: Pick<FeedCard, 'likes' | 'liked' | 'comments'>): Touch => ({ likes: c.likes, liked: c.liked, comments: c.comments })

export function withTouches(live: Live, entries: [string, Partial<Touch>][]): Live {
  let next: Map<string, Touch> | null = null
  for (const [key, patch] of entries) {
    const old = (next ?? live.touched).get(key)
    const merged = { likes: 0, liked: false, comments: 0, ...old, ...patch }
    if (old && old.likes === merged.likes && old.liked === merged.liked && old.comments === merged.comments && old.piece?.slug === merged.piece?.slug) continue
    next ??= new Map(live.touched)
    next.set(key, merged)
  }
  return next ? { ...live, touched: next } : live
}

export function withComments(live: Live, key: string, delta: number): Live {
  const old = live.touched.get(key)
  return old ? withTouches(live, [[key, { comments: Math.max(0, old.comments + delta) }]]) : live
}

export function withRename(live: Live, from: string, to: Author): Live {
  const renamed = new Map([...live.renamed].map(([k, a]) => [k, a.handle === from ? to : a] as const))
  renamed.set(from, to)
  renamed.delete(to.handle)
  if (from === to.handle) renamed.set(from, to)
  return { ...live, renamed }
}

const authorOf = <A extends Author | null>(author: A, live: Live): A => {
  const now = author && live.renamed.get(author.handle)
  return now ? { ...author, handle: now.handle, display_name: now.display_name } : author
}
const shown = (author: Author | null, live: Live) => !author || !live.blocked.has(author.handle)

export function livePost(post: Post, live: Live): Post {
  const x = live.touched.get(postKey(post.id))
  const author = authorOf(post.author, live)
  const same = !x || (x.likes === post.votes && x.liked === post.voted && x.comments === post.comments
    && (x.piece === undefined || x.piece?.slug === post.piece?.slug))
  if (same && author === post.author) return post
  return { ...post, author, ...(x && { votes: x.likes, voted: x.liked, comments: x.comments, piece: x.piece === undefined ? post.piece : x.piece }) }
}

export const livePosts = (posts: Post[], live: Live): Post[] =>
  posts.filter(p => p.mine || shown(p.author, live)).map(p => livePost(p, live))

export const liveCards = (cards: FeedCard[], live: Live): FeedCard[] => cards.filter(c => shown(c.author, live)).map(c => {
  const x = live.touched.get(c.key)
  const author = authorOf(c.author, live)
  const same = !x || (x.likes === c.likes && x.liked === c.liked && x.comments === c.comments)
  return !same || author !== c.author ? { ...c, author, ...(x && { likes: x.likes, liked: x.liked, comments: x.comments }) } : c
})
