export const hearEn = {
  'wait.title': 'Wait for me',
  'wait.hint': 'The song stops on each of your notes until you play it on your instrument (microphone or MIDI keyboard).',
  'wait.denied': 'Allow the microphone in the phone settings to use this mode.',
  'wait.failed': 'The microphone could not start.',
  'wait.play': 'Play {notes}',
  'wait.hit': 'Hit!',
  'wait.score': '{n} / {total} notes played',
  'wait.midi': 'MIDI keyboard connected',
}

export const hearFr: Record<keyof typeof hearEn, string> = {
  'wait.title': 'M’attendre',
  'wait.hint': 'Le morceau s’arrête sur chacune de vos notes jusqu’à ce que vous la jouiez sur votre instrument (micro ou clavier MIDI).',
  'wait.denied': 'Autorisez le micro dans les réglages du téléphone pour utiliser ce mode.',
  'wait.failed': 'Le micro n’a pas pu démarrer.',
  'wait.play': 'Jouez {notes}',
  'wait.hit': 'Frappez !',
  'wait.score': '{n} / {total} notes jouées',
  'wait.midi': 'Clavier MIDI branché',
}
