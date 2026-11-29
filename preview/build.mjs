// 把 client.js 里的 CSS 数组抽出来，用真实参数表生成一个静态面板，
// 这样不装插件也能看到面板长什么样（结构和 Panel() 一致，手写复刻）。
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const SRC = join(ROOT, '..', 'plugin', 'client.js')

const src = readFileSync(SRC, 'utf8')
const m = src.match(/var CSS = (\[[\s\S]*?\n    \])/)
if (!m) throw new Error('CSS array not found in client.js')
const CSS = eval(m[1]).join('\n')

const mod = await import(new URL('../plugin/index.js', import.meta.url).href)
const map = mod.loadMap()

const SUB = {
  calm: 'baseline', content: 'settled', drowsy: 'sleepy', affectionate: 'warm',
  happy: 'positive', excited: 'aroused', proud: 'confident', eager: 'looking forward',
  sad: 'low', lonely: 'isolated', tired: 'depleted', bored: 'flat',
  anxious: 'threat', angry: 'challenge', frustrated: 'blocked',
  guilty: 'remorse', ashamed: 'exposed', overwhelmed: 'overload',
}
const NOTE = {
  calm: '参照状态，不拉任何激素',
  content: '满足，皮质醇略降',
  drowsy: '困倦，褪黑素相关',
  affectionate: '亲近，睾酮降',
  happy: '皮质醇略降',
  excited: '肾上腺素升高',
  proud: '睾酮略升',
  eager: '轻度唤醒',
  sad: '皮质醇慢升',
  lonely: '皮质醇慢升',
  tired: '唤醒不足',
  bored: '低唤醒，负荷微升',
  anxious: 'HPA 轴整体上调',
  angry: '睾酮与肾上腺素上调',
  frustrated: '受挫，负荷上升较快',
  guilty: '内疚，皮质醇升',
  ashamed: '羞愧，皮质醇升',
  overwhelmed: '过载，负荷上升最快',
}

const MOOD = 'sad'
const INTENSITY = 60
const MENTAL = { load: 62, protect: 40, sensitization: 18, state: 'depressive', label: '抑郁样' }
const mood = map.emotions.find((e) => e.id === MOOD)
const effects = mood.effects.map((x) => ({
  ...x,
  scaled: Math.round(x.delta * (INTENSITY / 100) * 10) / 10,
}))
const preview = mod.renderMoodText({ moodId: MOOD, intensity: INTENSITY, load: MENTAL.load, protect: MENTAL.protect, mental: MENTAL.state }, map)

const grid = map.emotions.map((e) => {
  const on = e.id === MOOD ? ' is-on' : ''
  return `<button class="ffm-mood${on}" title="${NOTE[e.id] || e.label}"><span>${e.label}</span><small>${SUB[e.id] || e.id}</small></button>`
}).join('\n')

const effs = effects.map((x) => {
  const cls = x.scaled > 0 ? 'up' : 'down'
  const sign = x.scaled > 0 ? '+' : ''
  return `<div class="ffm-eff"><b>${x.hormone}</b><span class="${cls}">${sign}${x.scaled} · ${x.grade}</span></div>`
}).join('\n')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const body = `<div class="ffm-root">
  <div class="ffm-head">
    <h3 class="ffm-title">肥鱼心情</h3>
    <span class="ffm-sub">${mood.label} ${INTENSITY} · 已锁定</span>
  </div>
  <div class="ffm-status"><span>已接内分泌：<b>激素在跟着变</b> · 来源 <b>owner</b></span></div>
  <div class="ffm-grid">
${grid}
  </div>
  <div class="ffm-mental">
    <div class="ffm-mrow"><span class="ffm-h2">累积负荷</span><span class="ffm-mval">${MENTAL.load}/100</span></div>
    <div class="ffm-bar"><i style="width:${MENTAL.load}%"></i></div>
    <div class="ffm-mrow"><span class="ffm-h2">保护值</span><span class="ffm-mval">${MENTAL.protect}/100</span></div>
    <div class="ffm-bar is-protect"><i style="width:${MENTAL.protect}%"></i></div>
    <div class="ffm-state">状态：${MENTAL.label}（示意，不是诊断）</div>
    <div class="ffm-protects">
      <button class="ffm-btn">睡觉</button><button class="ffm-btn">社交</button><button class="ffm-btn">运动</button><button class="ffm-btn">正念</button>
    </div>
  </div>
  <div class="ffm-slider">
    <span class="ffm-h2">强度</span>
    <input type="range" min="0" max="100" step="5" value="${INTENSITY}">
    <output>${INTENSITY}</output>
  </div>
  <div class="ffm-effs">
    <div class="ffm-h2">对激素的影响（当前强度）</div>
${effs}
  </div>
  <div class="ffm-preview">
    <div class="ffm-preview-head"><span>会注入的语气段（预览）</span><span>只读</span></div>
    <pre>${esc(preview)}</pre>
  </div>
  <div style="display:flex;gap:6px;flex-wrap:wrap">
    <button class="ffm-btn">回到平静</button>
    <button class="ffm-btn">重置</button>
    <button class="ffm-btn">解锁</button>
    <button class="ffm-btn">刷新</button>
  </div>
  <div class="ffm-note">情绪由肥鱼自己判断，点格子是你强制设定（会锁定，自判不再覆盖）；重置把心情、负荷、保护、敏化一起清零。</div>
  <div class="ffm-note">心情只改语气与风格，不参与拒绝、权限、不可逆动作的判定。</div>
</div>`

const tpl = readFileSync(join(ROOT, 'template.html'), 'utf8')
  .replace('__CSS__', CSS)
  .replace('__BODY__', body)

const out = join(ROOT, 'panel.html')
writeFileSync(out, tpl, 'utf8')
console.log(`written ${out}  css=${CSS.length}  moods=${map.emotions.length}  effects=${effects.length}`)
