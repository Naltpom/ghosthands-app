import type { ReportKind } from '../types'

/** `image` : la publication a une image, signalable à part. */
export interface MoreTarget { kind: ReportKind; id?: number; handle?: string | null; mine?: boolean; image?: boolean }
export interface MoreRequest { target: MoreTarget; onBlocked?: () => void; onDelete?: () => unknown }

let show: ((r: MoreRequest) => void) | null = null

/** Branche la feuille « Plus » montée une fois à la racine (MoreSheetHost). */
export function setMoreHost(fn: ((r: MoreRequest) => void) | null) { show = fn }

/** Menu « Plus » d'un contenu d'un autre : signaler, et bloquer son auteur. */
export function openMoreMenu(target: MoreTarget, onBlocked?: () => void, onDelete?: () => unknown) {
  show?.({ target, onBlocked, onDelete })
}
