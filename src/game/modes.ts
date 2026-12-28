import type { IconName } from '../ui/Icon'
import type { Level } from './model'

/** Couleur et icône de chaque mode, communes au choix du mode, à la partie, à la fin et au classement. */
export const MODE: Record<Level, { color: string; icon: IconName }> = {
  easy: { color: '#6EE7B7', icon: 'star' },
  normal: { color: '#7DD3FC', icon: 'note' },
  hard: { color: '#A78BFA', icon: 'bolt' },
  deathmatch: { color: '#F472B6', icon: 'skull' },
  speedrun: { color: '#FBBF24', icon: 'timer' },
  slide: { color: '#6EE7B7', icon: 'star' },
  slide3: { color: '#7DD3FC', icon: 'note' },
  slide4: { color: '#A78BFA', icon: 'bolt' },
  slide_death: { color: '#F472B6', icon: 'skull' },
  slide_speed: { color: '#FBBF24', icon: 'timer' },
}
