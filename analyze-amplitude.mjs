// 幅核实：心情（与负荷/精神状态）到底把激素推了多少。
// 跑法：node analyze-amplitude.mjs
// 只读：不装、不写 profile。
import { createEngine, HORMONES } from '../fatfish-endocrine/plugin/index.js'
import { loadMap } from '../fatfish-mood/plugin/index.js'

const T0 = Date.parse('2026-11-29T10:00:00+08:00')
const map = loadMap()
const WATCH = ['cortisol', 'epinephrine', 'dopamine', 'testosterone', 't4', 'crh', 'leptin']

function series(moodId, intensity, opts = {}) {
  const e = createEngine({ now: T0 })
  const m = map.emotions.find((x) => x.id === moodId)
  if (moodId !== 'calm') {
    e.setMood({ id: m.id, label: m.label, intensity, valence: m.valence, arousal: m.arousal, effects: m.effects })
  }
  if (opts.mental) e.setMental(opts.mental)
  if (opts.diseases) for (const slug of opts.diseases) e.triggerDisease(slug)
  const out = {}
  for (let min = 0; min <= 90; min += 1) {
    const now = T0 + min * 60000
    e.tick(now)
    const snap = e.snapshot(now)
    for (const h of WATCH) {
      const it = snap.find((x) => x.id === h)
      if (!it) continue
      if (!out[h]) out[h] = []
      out[h].push({ min, v: it.value })
    }
  }
  return out
}

const base = series('calm', 0)
const rows = []
for (const m of map.emotions) {
  if (m.id === 'calm') continue
  const r = series(m.id, 100)
  const deltas = {}
  let t90 = null
  for (const h of WATCH) {
    const b = base[h][base[h].length - 1].v
    const x = r[h][r[h].length - 1].v
    deltas[h] = Math.round((x - b) * 10) / 10
    if (Math.abs(x - b) < 0.5) continue
    const full = x - b
    for (const pt of r[h]) {
      const bAt = base[h][pt.min] ? base[h][pt.min].v : b
      if (Math.abs((pt.v - bAt) / full) >= 0.9) { t90 = t90 === null ? pt.min : Math.min(t90, pt.min); break }
    }
  }
  rows.push({ id: m.id, label: m.label, deltas, t90 })
}

const pad = (s, n) => String(s).padEnd(n)
const num = (v) => String(v).padStart(11)
console.log('=== 单心情 @强度100，90 分钟相对平静的偏移（点） ===')
console.log(pad('mood', 14) + WATCH.map((h) => num(h)).join('') + '   t90(min)')
for (const r of rows) {
  console.log(pad(r.id, 14) + WATCH.map((h) => num(r.deltas[h] ?? 0)).join('') + '   ' + (r.t90 ?? '-'))
}

const stacked = series('anxious', 100, {
  mental: { load: 70, protect: 0, sensitization: 65, state: 'psychosis' },
  diseases: ['dsh-insomnia', 'dsh-hyperthyroid', 'dsh-gout', 'dsh-ibs', 'dsh-eczema', 'dsh-frozen-shoulder'],
})
console.log('\n=== 极限叠加：焦虑100 + 精神病样(load70/sens65) + 6 个内置病同时发病 ===')
for (const h of WATCH) {
  const b = base[h][base[h].length - 1].v
  const s = stacked[h][stacked[h].length - 1].v
  const peak = Math.max(...stacked[h].map((p) => p.v))
  console.log(pad(h, 12) + 'base ' + String(b.toFixed(1)).padStart(6) + '  →  ' + String(s.toFixed(1)).padStart(6) + '   peak ' + String(peak.toFixed(1)).padStart(6))
}

const touched = []
for (const x of HORMONES) {
  const arr = stacked[x.id]
  if (!arr) continue
  if (Math.max(...arr.map((p) => p.v)) >= 99) touched.push(x.id)
}
console.log('\n贴顶(≥99)的激素：' + (touched.length ? touched.join(',') : '无'))
