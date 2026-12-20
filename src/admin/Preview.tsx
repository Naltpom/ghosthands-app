import { Image, Text } from 'react-native'
import { API_URL } from '../lib/config'
import { useT } from '../lib/usePrefs'
import type { ReportKind } from '../social/types'
import type { Preview as P } from './api'
import { adminStyles } from './ui'

export const imageUri = (name: string) => `${API_URL}/api/music/app/images/${encodeURIComponent(name)}`

/** Contenu signalé ou retiré, tel que la personne l'a publié. */
export function Preview({ kind, p }: { kind: ReportKind; p: P }) {
  const { t } = useT()
  if (p.gone) return <Text style={adminStyles.meta}>{t('admin.gone')}</Text>
  if (kind === 'image' && p.image) return <Image source={{ uri: imageUri(p.image) }} style={adminStyles.image} accessibilityLabel={p.title ?? ''} />
  if (kind === 'post' || kind === 'image') return <Text style={adminStyles.strong}>{p.title}</Text>
  if (kind === 'profile') return <Text style={adminStyles.body}>@{p.handle} {p.display_name}{p.bio ? `\n${p.bio}` : ''}</Text>
  return <Text style={adminStyles.body}>“{p.body}”</Text>
}
