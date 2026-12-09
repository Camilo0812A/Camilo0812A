// Genera en el repo las imágenes que antes dependían de servicios externos
// (readme-typing-svg.demolab.com y skillicons.dev), para que el README no se rompa
// cuando esos servicios se caen o GitHub no logra cargarlos.
// Uso: node .github/scripts/static-assets.mjs
// Los íconos salen del repo oficial de Skill Icons (licencia MIT): https://github.com/tandpfun/skill-icons
import { writeFile, mkdir } from 'node:fs/promises'

// ---------- Texto que se escribe solo (typing) ----------
const LINES = [
  'Software Developer',
  'Estudiante de Ingeniería de Sistemas',
  'Java · TypeScript · React · Python',
  'Disponible para trabajo, prácticas y proyectos',
]
const W = 640, H = 44, SIZE = 22, CHAR = SIZE * 0.6 // fuentes monoespaciadas: 0.6em por carácter
const TYPE_MS = 60, PAUSE_MS = 1400, DELETE_MS = 25, START_MS = 300

function typingSvg(color) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  // Línea de tiempo: cada línea se escribe, espera y se borra; la última se queda.
  const steps = [] // [ms, lineIndex, visibleChars]
  let t = START_MS
  steps.push([0, 0, 0])
  LINES.forEach((line, i) => {
    const n = [...line].length
    for (let c = 1; c <= n; c++) steps.push([(t += TYPE_MS), i, c])
    if (i === LINES.length - 1) return
    t += PAUSE_MS
    for (let c = n - 1; c >= 0; c--) steps.push([(t += DELETE_MS), i, c])
    t += 250
  })
  const total = t + 1
  const kt = (ms) => (ms / total).toFixed(5)
  const body = LINES.map((line, i) => {
    const n = [...line].length
    const w = n * CHAR, x0 = (W - w) / 2
    const vals = [], times = []
    for (const [ms, li, c] of steps) {
      vals.push(li === i ? (c * CHAR).toFixed(1) : 0)
      times.push(kt(ms))
    }
    const cx = vals.map((v) => (x0 + Number(v) + 1).toFixed(1))
    const showCaret = steps.map(([, li]) => (li === i ? 1 : 0))
    return `<clipPath id="c${i}"><rect x="${x0}" y="0" width="0" height="${H}"><animate attributeName="width" dur="${total}ms" fill="freeze" calcMode="discrete" keyTimes="${times.join(';')}" values="${vals.join(';')}"/></rect></clipPath>
<text clip-path="url(#c${i})" x="${x0}" y="${H / 2}" textLength="${w}" lengthAdjust="spacingAndGlyphs" dominant-baseline="central">${esc(line)}</text>
<rect class="caret" x="${x0}" y="${H / 2 - SIZE * 0.6}" width="2" height="${SIZE * 1.2}" opacity="0"><animate attributeName="x" dur="${total}ms" fill="freeze" calcMode="discrete" keyTimes="${times.join(';')}" values="${cx.join(';')}"/><animate attributeName="opacity" dur="${total}ms" fill="freeze" calcMode="discrete" keyTimes="${times.join(';')}" values="${showCaret.join(';')}"/></rect>`
  }).join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(LINES.join(' · '))}">
<style>text{font:500 ${SIZE}px 'JetBrains Mono','SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace;fill:${color}}.caret{fill:${color}}</style>
${body}
</svg>
`
}

// ---------- Íconos del stack ----------
const ICONS = ['Java', 'Python', 'C', 'CPP', 'JavaScript', 'TypeScript', 'React', 'HTML', 'CSS', 'TailwindCSS', 'Astro', 'PostgreSQL', 'MySQL', 'Django', 'Git', 'Github', 'Linux', 'VSCode', 'Vite', 'Vercel']
const PER_LINE = 10
const RAW = 'https://raw.githubusercontent.com/tandpfun/skill-icons/main/icons/'

async function icon(name, theme) {
  for (const file of [`${name}-${theme}.svg`, `${name}.svg`]) {
    const res = await fetch(RAW + file)
    if (res.ok) return res.text()
  }
  throw new Error(`No se encontró el ícono ${name}`)
}

async function stackSvg(theme) {
  const parts = await Promise.all(ICONS.map((n) => icon(n, theme)))
  const cols = Math.min(PER_LINE, ICONS.length), rows = Math.ceil(ICONS.length / PER_LINE)
  const w = cols * 300 - 44, h = rows * 300 - 44, scale = 48 / 256
  const body = parts.map((svg, i) => {
    // Prefijo único para los id internos de cada ícono, para que no choquen entre sí.
    const p = `i${i}-`
    const s = svg
      .replace(/id="([^"]+)"/g, `id="${p}$1"`)
      .replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`)
      .replace(/href="#([^"]+)"/g, `href="#${p}$1"`)
      .replace(/<svg /, `<svg x="${(i % PER_LINE) * 300}" y="${Math.floor(i / PER_LINE) * 300}" `)
    return s
  }).join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="Stack: ${ICONS.join(', ')}">
${body}
</svg>
`
}

await mkdir('assets/stack', { recursive: true })
await writeFile('assets/typing-dark.svg', typingSvg('#C8A24A'))
await writeFile('assets/typing-light.svg', typingSvg('#9A7A2C'))
await writeFile('assets/stack/stack-dark.svg', await stackSvg('Dark'))
await writeFile('assets/stack/stack-light.svg', await stackSvg('Light'))
console.log('Listo: assets/typing-*.svg y assets/stack/stack-*.svg')
