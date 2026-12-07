import { mkdirSync, rmSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(fileURLToPath(import.meta.url))
const TMP = join(ROOT, '.tmp')
rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
process.env.DSH_PROFILE_DIR = TMP

const mod = await import('../index.js')

let pass = 0
let fail = 0
function ok(name, cond, extra) {
  if (cond) {
    pass += 1
    console.log(`PASS  ${name}`)
  } else {
    fail += 1
    console.log(`FAIL  ${name}${extra ? `  — ${extra}` : ''}`)
  }
}

const map = mod.loadMap()
ok('mood map 载入', Boolean(map && Array.isArray(map.emotions)))
ok('18 种心情', map.emotions.length === 18, String(map.emotions.length))
ok('心情 id 唯一', new Set(map.emotions.map((e) => e.id)).size === 18)
ok('心情有 label/valence/arousal', map.emotions.every((e) => e.label && Number.isFinite(e.valence) && Number.isFinite(e.arousal)))

const badHormone = []
const badDelta = []
const badTau = []
const badGrade = []
const missingRefs = []
for (const e of map.emotions) {
  for (const x of e.effects) {
    if (!mod.HORMONE_IDS.includes(x.hormone)) badHormone.push(`${e.id}:${x.hormone}`)
    if (!(Number(x.delta) >= -15 && Number(x.delta) <= 15)) badDelta.push(`${e.id}:${x.hormone}:${x.delta}`)
    if (!(Number(x.tauSec) >= 30 && Number(x.tauSec) <= 1800)) badTau.push(`${e.id}:${x.hormone}:${x.tauSec}`)
    if (!['A', 'B', 'C'].includes(x.grade)) badGrade.push(`${e.id}:${x.hormone}:${x.grade}`)
    if ((x.grade === 'A' || x.grade === 'B') && !(x.refs && x.refs.length)) missingRefs.push(`${e.id}:${x.hormone}`)
  }
}
ok('每条影响的激素都在 14 条里', badHormone.length === 0, badHormone.join(','))
ok('delta 都在 ±15 内', badDelta.length === 0, badDelta.join(','))
ok('tauSec 都在 30-1800 内', badTau.length === 0, badTau.join(','))
ok('证据等级都是 A/B/C', badGrade.length === 0, badGrade.join(','))
ok('A/B 级都有 PMID', missingRefs.length === 0, missingRefs.join(','))
ok('calm 是参照状态（无 effects）', map.emotions.find((e) => e.id === 'calm').effects.length === 0)

ok('effectsOf(anxious) 返回 4 条', mod.effectsOf(map, 'anxious').length === 4)
ok('effectsOf(unknown) 返回空', mod.effectsOf(map, 'nope').length === 0)

ok('scoreText 识别焦虑', mod.scoreText('我今天好焦虑，心慌', map).id === 'anxious')
ok('scoreText 识别疲惫', mod.scoreText('累死了，撑不住', map).id === 'tired')
ok('scoreText 识别开心', mod.scoreText('太开心了，好耶', map).id === 'happy')
ok('scoreText 空串返回 null', mod.scoreText('', map).id === null)
ok('scoreText 无命中返回 null', mod.scoreText('今天天气不错但没说心情', map).id === null)

const calmText = mod.renderMoodText({ moodId: 'calm', intensity: 0 }, map)
ok('平静预览写「无额外偏移」', calmText.includes('无额外偏移'))
ok('平静预览有边界句', calmText.includes('判定不读取本段'))
const anxText = mod.renderMoodText({ moodId: 'anxious', intensity: 100 }, map)
ok('焦虑预览不含激素数值', !anxText.includes('cortisol') && !anxText.includes('+10'))
ok('预览声明情绪自判', anxText.includes('情绪由你自己判断'))
ok('焦虑预览含语气建议', anxText.includes('句子更短'))
ok('预览声明只改说话方式', anxText.includes('只改说话方式'))

function fakeCtx(services) {
  const routes = []
  const tools = []
  const sections = []
  const ctx = {
    effect(fn, label) {
      const out = fn()
      return () => {}
    },
    inject(names, fn) {
      fn({
        webServer: {
          register: (r) => {
            routes.push(r)
            return () => {}
          },
        },
        systemPrompt: {
          section: (s) => {
            sections.push(s)
            return () => {}
          },
        },
      })
    },
    tools: { register: (def) => tools.push(def) },
    get(name) {
      return services && services[name] ? services[name] : null
    },
  }
  return { ctx, routes, tools, sections }
}

const fakeSvc = {
  calls: [],
  setMood(m) {
    this.calls.push(m)
    return { ok: true }
  },
  moodInfo() {
    return { adj: { cortisol: 7 } }
  },
}
const a = fakeCtx({ fatfishEndocrine: fakeSvc })
mod.apply(a.ctx, {})
ok('apply 注册 1 条路由', a.routes.length === 1, String(a.routes.length))
ok('路由 path 是 /fatfish-mood', a.routes[0] && a.routes[0].path === '/fatfish-mood')
ok('apply 注册 fatfish_mood 工具', a.tools.length === 1 && a.tools[0].name === 'fatfish_mood')
ok('默认不开注入时不注册提示词段', a.sections.length === 0)
ok('启动时把默认平静推给内分泌', fakeSvc.calls.length >= 1 && fakeSvc.calls[0].id === 'calm')

const setOut = await a.tools[0].execute({ action: 'set', mood: 'anxious', intensity: 70 })
ok('工具 set 返回 ok', setOut.ok === true)
ok('工具 set 推给内分泌', setOut.pushed === true)
ok('主人设定后进入锁定', setOut.locked === true)
const last = fakeSvc.calls[fakeSvc.calls.length - 1]
ok('推过去的 id 是 anxious', last.id === 'anxious')
ok('推过去的强度是 70', last.intensity === 70)
ok('推过去的 effects 是 4 条', last.effects.length === 4)
ok('推过去的 effects 未按强度缩放', last.effects.find((x) => x.hormone === 'cortisol').delta === 10)

const judgeLocked = await a.tools[0].execute({ action: 'judge', mood: 'angry', intensity: 60, reason: '锁着试试' })
ok('锁定后自判被拒', judgeLocked.ok === false && judgeLocked.locked === true)

const un = await a.tools[0].execute({ action: 'unlock' })
ok('unlock 解除锁定', un.ok === true && un.locked === false)

const j1 = await a.tools[0].execute({ action: 'judge', mood: 'angry', intensity: 60, reason: '被顶撞了' })
ok('自判写入生气且来源 self', j1.ok === true && j1.mood.id === 'angry' && j1.mood.source === 'self')
const j2 = await a.tools[0].execute({ action: 'judge', mood: 'angry', intensity: 65, reason: '再判一次' })
ok('自判死区 10 点被拒', j2.ok === false && j2.deadband === true)
const j3 = await a.tools[0].execute({ action: 'judge', mood: 'sad', intensity: 60, reason: '换一个' })
ok('自判 10 分钟限速', j3.ok === false && typeof j3.retryInSec === 'number')

const resetOut = await a.tools[0].execute({ action: 'reset' })
ok('reset 全部清零', resetOut.load === 0 && resetOut.mental === 'none' && resetOut.mood.id === 'calm' && resetOut.locked === false)

const inferOut = await a.tools[0].execute({ action: 'infer', text: '气死了，火大' })
ok('工具 infer 识别生气', inferOut.id === 'angry')
ok('工具 infer 不自动应用', fakeSvc.calls[fakeSvc.calls.length - 1].id === 'calm')

const inferApply = await a.tools[0].execute({ action: 'infer', text: '气死了，火大', apply: true })
ok('工具 infer apply=true 会应用', fakeSvc.calls[fakeSvc.calls.length - 1].id === 'angry')

const clearOut = await a.tools[0].execute({ action: 'clear' })
ok('工具 clear 回平静', clearOut.mood.id === 'calm' && clearOut.mood.intensity === 0)
ok('clear 推给内分泌 intensity 0', fakeSvc.calls[fakeSvc.calls.length - 1].intensity === 0)

const badOut = await a.tools[0].execute({ action: 'set', mood: 'nope' })
ok('未知心情被拒绝并列出可选', badOut.ok === false && Array.isArray(badOut.moods))

const b = fakeCtx(null)
mod.apply(b.ctx, {})
ok('没有内分泌时也能注册路由', b.routes.length === 1)
const loneOut = await b.tools[0].execute({ action: 'set', mood: 'sad', intensity: 50 })
ok('没有内分泌时 set 仍 ok', loneOut.ok === true)
ok('没有内分泌时 pushed=false', loneOut.pushed === false)
ok('没有内分泌时给出原因', typeof loneOut.note === 'string' && loneOut.note.length > 0)

// 先清掉前面几轮 set 写下的 settings（否则 saved.injectPrompt=false 会盖住 config 里的 true）
rmSync(join(TMP, 'fatfish-mood.json'), { force: true })
const c = fakeCtx(null)
mod.apply(c.ctx, { injectPrompt: true })
ok('开注入时注册 1 条提示词段', c.sections.length === 1)
ok('提示词段 name 正确', c.sections[0].name === 'fatfish-mood')
ok('提示词段 order 920', c.sections[0].order === 920)
ok('提示词段含边界句', c.sections[0].text().includes('判定不读取本段'))

const pkg = JSON.parse(readFileSync(join(ROOT, '..', 'package.json'), 'utf8'))
ok('package.json name 正确', pkg.name === 'dsh-fatfish-mood')
ok('package.json 有 dsh.bundle.patch', Boolean(pkg.dsh && pkg.dsh.bundle && pkg.dsh.bundle.patch))
ok('package.json 有 dsh.client', Boolean(pkg.dsh && pkg.dsh.client))
ok('package.json exports 指向 client.js', pkg.exports['./client'] === './client.js')

const clientSrc = readFileSync(join(ROOT, '..', 'client.js'), 'utf8')
ok('client.js 有心情网格', clientSrc.includes('ffm-mood'))
ok('client.js 有强度滑块', clientSrc.includes('ffm-slider'))
ok('client.js 调 /fatfish-mood', clientSrc.includes("'/fatfish-mood'"))
ok('client.js 注册设置页', clientSrc.includes("id: 'fatfish-mood'"))

// ---- 精神状态层与保护措施 ----
const p1 = await a.tools[0].execute({ action: 'protect', kind: 'sleep' })
ok('工具 protect 记一次睡眠', p1.ok === true && p1.protect > 0, JSON.stringify(p1))
const p2 = await a.tools[0].execute({ action: 'protect', value: 40 })
ok('工具 protect 可直接设值', p2.ok === true && p2.protect === 40, JSON.stringify(p2))
const p3 = await a.tools[0].execute({ action: 'protect', kind: 'nonsense' })
ok('未知保护措施被拒绝', p3.ok === false && Array.isArray(p3.kinds))
const mtext = mod.renderMoodText({ moodId: 'sad', intensity: 60, load: 62, protect: 12, mental: 'depressive' }, map)
ok('注入文本带负荷（状态判定已交给精神科，不再写状态名）', mtext.includes('负荷 62') && !mtext.includes('抑郁样'), mtext)
ok('三档精神状态都有示意标签', ['depressive', 'anxiety', 'psychosis'].every((k) => String(mod.MENTAL_LABELS[k] || '').includes('示意')))
const gview = await a.tools[0].execute({ action: 'get' })
ok('工具 get 不给激素偏移数值', gview && gview.endocrine && gview.endocrine.adj === undefined && typeof gview.endocrine.applied === 'number', JSON.stringify(gview && gview.endocrine))

rmSync(TMP, { recursive: true, force: true })

console.log(`\nSELF-CHECK ${fail === 0 ? 'PASS' : 'FAIL'}  pass=${pass} fail=${fail}`)
process.exit(fail === 0 ? 0 : 1)
