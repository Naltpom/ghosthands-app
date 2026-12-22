import { call } from '../lib/api.ts'
import type { SheetSummary } from '../lib/catalog.ts'
import { seenPosts } from '../social/live.ts'
import type { Page, Post } from '../social/types.ts'
import { query, type Filters } from './filters.ts'

export type LibraryItem = ({ kind: 'sheet' } & SheetSummary) | ({ kind: 'post' } & Post)

export const fetchLibrary = (f: Filters, q: string, offset: number) =>
  call<Page<LibraryItem> & { total?: number }>(`/api/music/app/library?${query(f, q, offset)}`).then(page => {
    seenPosts(page.items.filter(i => i.kind === 'post'))
    return page
  })
