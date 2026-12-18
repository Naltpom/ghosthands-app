// Envoie un build iOS déjà sur TestFlight au groupe externe « Bêta » : texte « What to test », ajout au groupe,
// demande de vérification bêta à Apple. Clé API App Store Connect en base64 dans ASC_API_KEY_P8_B64.
// Usage : node tools/testflight-beta.mjs <buildNumber> "<what to test>"
import { createPrivateKey, sign } from 'node:crypto'

const APP_ID = process.env.ASC_APP_ID ?? '6847712422'
const KEY_ID = process.env.ASC_API_KEY_ID ?? '7S3G8TL2BS'
const ISSUER = process.env.ASC_API_ISSUER_ID ?? '67a8b8e8-331f-4ff9-b6f6-63e6a98ed6f8'
const GROUP = process.env.ASC_BETA_GROUP ?? 'Bêta'
const API = 'https://api.appstoreconnect.apple.com/v1'

const [buildNumber, notes] = process.argv.slice(2)
if (!buildNumber || !notes || !process.env.ASC_API_KEY_P8_B64) {
  console.error('Usage : ASC_API_KEY_P8_B64=… node tools/testflight-beta.mjs <buildNumber> "<what to test>"')
  process.exit(1)
}

const b64url = buf => Buffer.from(buf).toString('base64url')
function token() {
  const key = createPrivateKey(Buffer.from(process.env.ASC_API_KEY_P8_B64, 'base64').toString('utf8'))
  const now = Math.floor(Date.now() / 1000)
  const head = b64url(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' }))
  const body = b64url(JSON.stringify({ iss: ISSUER, iat: now, exp: now + 1200, aud: 'appstoreconnect-v1' }))
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' })
  return `${head}.${body}.${b64url(sig)}`
}

const auth = token()
async function asc(path, init = {}, ok = []) {
  const res = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${auth}`, 'Content-Type': 'application/json' } })
  if (!res.ok && !ok.includes(res.status)) throw new Error(`${init.method ?? 'GET'} ${path} : ${res.status} ${await res.text()}`)
  return res.status === 204 || !res.ok ? null : res.json()
}

async function findBuild() {
  for (let i = 0; i < 40; i++) {
    const out = await asc(`/builds?filter[app]=${APP_ID}&filter[version]=${encodeURIComponent(buildNumber)}&filter[preReleaseVersion.platform]=IOS&limit=1`)
    const b = out.data[0]
    if (b?.attributes.processingState === 'VALID') return b.id
    console.log(b ? `Build ${buildNumber} : ${b.attributes.processingState}, nouvel essai dans 30 s` : `Build ${buildNumber} pas encore chez Apple, nouvel essai dans 30 s`)
    await new Promise(r => setTimeout(r, 30000))
  }
  throw new Error(`Build ${buildNumber} toujours pas prêt après 20 min`)
}

const build = await findBuild()
const locs = await asc(`/builds/${build}/betaBuildLocalizations`)
const en = locs.data.find(l => l.attributes.locale === 'en-US') ?? locs.data[0]
if (en) await asc(`/betaBuildLocalizations/${en.id}`, { method: 'PATCH', body: JSON.stringify({ data: { type: 'betaBuildLocalizations', id: en.id, attributes: { whatsNew: notes } } }) })
else await asc('/betaBuildLocalizations', { method: 'POST', body: JSON.stringify({ data: { type: 'betaBuildLocalizations', attributes: { locale: 'en-US', whatsNew: notes }, relationships: { build: { data: { type: 'builds', id: build } } } } }) })

const groups = await asc(`/apps/${APP_ID}/betaGroups?limit=50`)
const group = groups.data.find(g => g.attributes.name === GROUP)
if (!group) throw new Error(`Groupe « ${GROUP} » introuvable`)
await asc(`/betaGroups/${group.id}/relationships/builds`, { method: 'POST', body: JSON.stringify({ data: [{ type: 'builds', id: build }] }) })
await asc('/betaAppReviewSubmissions', { method: 'POST', body: JSON.stringify({ data: { type: 'betaAppReviewSubmissions', relationships: { build: { data: { type: 'builds', id: build } } } } }) }, [409])
console.log(`Build ${buildNumber} ajouté à « ${GROUP} » et envoyé en vérification bêta.`)
