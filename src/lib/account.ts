import { call, type User } from './api'

export const changePassword = (current_password: string, new_password: string) =>
  call<{ changed: boolean }>('/api/music/app/account/password', { method: 'POST', body: JSON.stringify({ current_password, new_password }) })

export const requestEmailChange = (email: string, password: string) =>
  call<{ ticket: string; email: string }>('/api/music/app/account/email', { method: 'POST', body: JSON.stringify({ email, password }) })

export const confirmEmailChange = (ticket: string, code: string) =>
  call<{ user: User }>('/api/music/app/account/email/confirm', { method: 'POST', body: JSON.stringify({ ticket, code }) })
