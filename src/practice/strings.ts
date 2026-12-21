export const practiceEn = {
  'play.abSetA': 'Set A',
  'play.abSetB': 'Set B',
  'play.abClear': 'Clear A-B',
  'play.abHint': 'Loop from A to B: tap at the start, then at the end of the passage',
  'play.abLoop': 'A-B loop',
  'play.autoTempo': 'Auto tempo',
  'play.autoTempoHint': 'In a loop, +5% after each clean pass, up to 100%. With Wait mode, a pass with stops slows down.',
  'take.record': 'Record my take',
  'take.recording': 'Recording…',
  'take.hint': 'Starts with the song. Your last take stays on this phone. Use headphones for a clean take.',
  'take.hintFree': 'Starts with the song, up to {s} s, deleted when you leave. Use headphones for a clean take.',
  'take.listen': 'Play my take',
} as const

export const practiceFr: Record<keyof typeof practiceEn, string> = {
  'play.abSetA': 'Poser A',
  'play.abSetB': 'Poser B',
  'play.abClear': 'Effacer A-B',
  'play.abHint': "Boucle de A à B : touchez au début, puis à la fin du passage",
  'play.abLoop': 'Boucle A-B',
  'play.autoTempo': 'Tempo auto',
  'play.autoTempoHint': "En boucle, +5 % après chaque passage sans faute, jusqu'à 100 %. Avec le mode attente, un passage avec arrêts ralentit.",
  'take.record': "M'enregistrer",
  'take.recording': 'Enregistrement…',
  'take.hint': 'Démarre avec le morceau. Votre dernière prise reste sur ce téléphone. Un casque donne une prise plus propre.',
  'take.hintFree': "Démarre avec le morceau, {s} s au plus, effacée en quittant. Un casque donne une prise plus propre.",
  'take.listen': 'Écouter ma prise',
}
