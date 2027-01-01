import { readFileSync, writeFileSync } from 'node:fs'

function edit(file, ...changes) {
  let text = readFileSync(file, 'utf8')
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw new Error(`${file}: « ${from} » introuvable`)
    text = text.replace(from, to)
  }
  writeFileSync(file, text)
}

const app = JSON.parse(readFileSync('app.json', 'utf8'))
app.expo.updates = { enabled: false }
// Le jeu a besoin d'un vrai morceau : sans compte, l'app ne fait que lire le catalogue public.
if (process.env.ESSAI !== 'jeu') app.expo.extra = { ...app.expo.extra, apiUrl: 'http://127.0.0.1:9' }
for (const plugin of app.expo.plugins) if (plugin[0] === 'expo-build-properties') plugin[1].android.buildArchs = ['x86_64']
writeFileSync('app.json', JSON.stringify(app, null, 2))

const member = `{ number: 37, total: 1204, seen: false, platform: { name: 'android', number: 12, total: 418 } }`
edit('src/app/joined.tsx',
  ['const live = useSession().member', `const live: Member = ${member}`],
  ['const { admin } = useSession()', 'const admin = true'])
edit('src/app/_layout.tsx', ['<Gates />', ''])
edit('src/members/useFilm.ts',
  ['reportError(new Error(`joined film: ${reason}`))', "console.warn('FILM arrêt', reason)"],
  ['if (due !== shown) scheduleOnUI(show, image, decode(pictures[due]))', `if (due !== shown) {
          const from = performance.now()
          scheduleOnUI(show, image, decode(pictures[due]))
          spent += performance.now() - from
          if (++drawn % 30 === 0) console.warn('FILM', drawn, 'images en', t.toFixed(2), 's, décodage', (spent / drawn).toFixed(1), 'ms')
        }`],
  ['let shown = -1', 'let shown = -1, drawn = 0, spent = 0'])
