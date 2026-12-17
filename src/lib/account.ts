import { call } from './api'
import type { AppleProof } from './apple'

export const changePassword = (current_password: string, new_password: string) =>
  call<{ changed: boolean }>('/api/music/app/account/password', { method: 'POST', body: JSON.stringify({ current_password, new_password }) })


export interface DeletionProof { password?: string; google_credential?: string; apple?: AppleProof }

export const deleteAccount = (proof: DeletionProof) =>
  call<{ deleted: boolean; purge_within_days: number }>('/api/music/app/account/delete', { method: 'POST', body: JSON.stringify(proof) })
