import type { IconName } from './Icon'

export type DialogTone = 'primary' | 'outline' | 'danger'

export interface DialogAction {
  label: string
  tone?: DialogTone
  icon?: IconName
}

export interface DialogRequest {
  title: string
  text?: string
  icon?: IconName
  /** Sans action : un seul bouton OK. Avec : Annuler est ajouté en dessous. */
  actions?: DialogAction[]
}

type Host = (req: DialogRequest) => Promise<number | null>

let host: Host | null = null

export function setDialogHost(next: Host | null): void {
  host = next
}

/** Modale de l'app à la place de l'alerte du système : l'index de l'action choisie, ou null si annulée ou fermée. */
export const ask = (req: DialogRequest): Promise<number | null> => (host ? host(req) : Promise.resolve(null))

export const notify = (title: string, text?: string): Promise<void> => ask({ title, text }).then(() => undefined)

export const confirm = ({ label, danger, ...req }: Omit<DialogRequest, 'actions'> & { label: string; danger?: boolean }): Promise<boolean> =>
  ask({ ...req, actions: [{ label, tone: danger ? 'danger' : 'primary' }] }).then(i => i === 0)
