/** Redessine la salle de l'annonce d'inscription : `node tools/joined/render.cjs <dossier>` écrit scene.png, flare.png, beam.png,
 * front0.png et front1.png (à passer en WebP dans assets/joined/) et lights.json (à copier dans src/members/). Demande Playwright. */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const out = process.argv[2]
const png = (name, url) => fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'))

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  await page.addScriptTag({ path: path.join(__dirname, 'draw.js') })
  const r = await page.evaluate(() => {
    const render = part => {
      const canvas = document.createElement('canvas')
      canvas.width = 1170
      canvas.height = 2532
      const c = canvas.getContext('2d')
      c.scale(3, 3)
      const lights = []
      draw(c, 390, 844, 1e6, part, lights)
      return { url: canvas.toDataURL('image/png'), lights }
    }
    const canvas = document.createElement('canvas')
    canvas.width = 420
    canvas.height = 1380
    const c = canvas.getContext('2d')
    c.scale(2, 2)
    c.translate(105, 50)
    beam(c, '#FFFFFF')
    return { scene: render('scene'), flare: render('flare'), front0: render('front0'), front1: render('front1'), beam: { url: canvas.toDataURL('image/png') } }
  })
  for (const [name, { url }] of Object.entries(r)) png(`${name}.png`, url)
  fs.writeFileSync(path.join(out, 'lights.json'), JSON.stringify(r.scene.lights))
  await browser.close()
})()
