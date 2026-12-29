export const backingEn = {
  'backing.title': 'Other instruments',
  'backing.none': 'This song has no other instrument.',
  'backing.each': 'Set each instrument',
  'backing.volume': '{name} volume',
  'backing.muted': 'Off',
  'backing.strings': 'Strings',
  'backing.bass': 'Bass',
  'backing.winds': 'Winds',
  'backing.synth': 'Synth and organ',
} as const

export const backingFr: Record<keyof typeof backingEn, string> = {
  'backing.title': 'Autres instruments',
  'backing.none': "Ce morceau n'a pas d'autre instrument.",
  'backing.each': 'Régler chaque instrument',
  'backing.volume': 'Volume : {name}',
  'backing.muted': 'Coupé',
  'backing.strings': 'Cordes',
  'backing.bass': 'Basse',
  'backing.winds': 'Vents',
  'backing.synth': 'Synthé et orgue',
}
