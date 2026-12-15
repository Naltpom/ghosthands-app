import { call } from './api'

export const changePassword = (current_password: string, new_password: string) =>
  call<{ changed: boolean }>('/api/music/app/account/password', { method: 'POST', body: JSON.stringify({ current_password, new_password }) })

