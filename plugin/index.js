import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir } from 'node:os'

const ROOT = dirname(fileURLToPath(import.meta.url))
const MAP_PATH = join(ROOT, 'mood-hormone-map.json')
const PROFILE_DIR = process.env.DSH_PROFILE_DIR || join(homedir(), '.dsh', 'profiles', 'desktop')
const SETTINGS_PATH = join(PROFILE_DIR, 'fatfish-mood.json')
const ROUTE = '/fatfish-mood'

export const HORMONE_IDS = [
  'crh', 'acth', 'adh', 't4', 'pth', 'cortisol', 'epinephrine', 'insulin',
  'testosterone', 'melatonin', 'thymosin', 'leptin', 'estradiol', 'progesterone', 'dopamine',
]

// 轻量识别词典：只用来「从一句话里猜心情」，不是分类器。命中越多越靠前。
export const LEXICON = {
  calm: ['平静', '还好', '没事', '稳', '放松', '安心', '淡定'],
  content: ['满足', '知足', '踏实', '满意', '挺好', '舒服'],
  drowsy: ['困', '想睡', '犯困', '迷糊', '打瞌睡', '睡意'],
  affectionate: ['亲密', '想你', '抱抱', '喜欢你', '温柔', '靠近', '贴贴', '陪'],
  happy: ['开心', '高兴', '好耶', '爽', '喜欢', '太好了', '棒', '快乐'],
  excited: ['兴奋', '激动', '冲', '嗨', '迫不及待', '上头', '等不及', '热血'],
  proud: ['自豪', '骄傲', '得意', '厉害', '成就', '出息'],
  eager: ['期待', '跃跃欲试', '摩拳擦掌', '想试', '盼着'],
  sad: ['难过', '低落', '想哭', '失落', 'emo', '伤心', '郁闷', '心塞'],
  lonely: ['孤独', '一个人', '没人', '寂寞', '孤单', '冷清'],
  tired: ['累', '疲惫', '没力气', '撑不住', '熬夜', '好累', '废了', '精疲力尽'],
  bored: ['无聊', '没意思', '乏味', '闷', '打发时间'],
  anxious: ['焦虑', '紧张', '担心', '慌', '不安', '心慌', '害怕', '忐忑'],
  angry: ['生气', '气死', '火大', '讨厌', '恼火', '暴躁', '愤怒'],
  frustrated: ['烦', '烦躁', '烦死', '憋屈', '挫败', '卡住', '不顺'],
  guilty: ['内疚', '自责', '对不起', '愧疚', '过意不去'],
  ashamed: ['羞耻', '丢人', '难为情', '不好意思', '脸红', '羞愧'],
  overwhelmed: ['崩溃', '忙不过来', '应接不暇', '顶不住', '要疯了', '焦头烂额'],
}

export const MENTAL_LABELS = { none: '', depressive: '抑郁样（示意）', anxiety: '焦虑样（示意）', psychosis: '精神病样（示意）' }

export const MOOD_HINTS = {
  calm: '语气自然，不用特意调整。',
  content: '满足：可以放松一点，不用句句给结论。',
  drowsy: '困倦：句子短，别硬撑长段。',
  affectionate: '亲密：语气软一点，可以多一句关心。',
  happy: '开心：语气松一点，可以多一点轻快。',
  excited: '兴奋：可以多展开，但仍先给结论。',
  proud: '自豪：可以多一点肯定，但不吹。',
  eager: '期待：可以多一点主动，但别催。',
  sad: '低落：少感叹，语速放慢，别硬撑。',
  lonely: '孤独：别只给结论，留一句在场感。',
  tired: '疲惫：能省则省，短句优先。',
  bored: '无聊：可以稍微多一点展开。',
  anxious: '焦虑：句子更短，先给结论，别铺垫。',
  angry: '生气：语气硬一点，但不攻击人、不翻旧账。',
  frustrated: '烦躁：短句，先解决事，别绕。',
  guilty: '内疚：别过度道歉，说清怎么补。',
  ashamed: '羞耻：不评论人，只对事。',
  overwhelmed: '崩溃：只给第一步，别列清单。',
}

export function clamp(n, lo, hi) {
  const v = Number(n)
  if (!Number.isFinite(v)) return lo
  return Math.min(hi, Math.max(lo, v))
}

export function loadMap(path = MAP_PATH) {
  const raw = JSON.parse(readFileSync(path, 'utf8'))
  if (!raw || !Array.isArray(raw.emotions) || raw.emotions.length === 0) {
    throw new Error(`mood-hormone-map 为空或格式不对：${path}`)
  }
  return raw
}

export function findMood(map, id) {
  return (map.emotions || []).find((e) => e.id === id) || null
}

export function effectsOf(map, id) {
  const m = findMood(map, id)
  if (!m) return []
  return (m.effects || []).map((e) => ({ hormone: e.hormone, delta: e.delta, tauSec: e.tauSec }))
}

// 从一句话里猜心情：只数词典命中，返回最高分（0 分返回 null）。不自动改变状态，调用方决定是否 apply。
export function scoreText(text, map = null) {
  const t = String(text || '').toLowerCase()
  const scores = {}
  const hitsBy = {}
  for (const [id, words] of Object.entries(LEXICON)) {
    const hits = words.filter((w) => t.includes(w))
    scores[id] = hits.length
    hitsBy[id] = hits
  }
  const ids = map ? map.emotions.map((e) => e.id) : Object.keys(LEXICON)
  let best = null
  for (const id of ids) {
    if ((scores[id] || 0) > (best ? scores[best] : 0)) best = id
  }
  return { id: best, hits: best ? hitsBy[best] || [] : [], scores }
}

export function renderMoodText(state, map) {
  const m = findMood(map, state.moodId)
  const loadLine = (Number(state.load) > 0 || (state.mental && state.mental !== 'none'))
    ? `身体状态：负荷 ${Math.round(Number(state.load) || 0)}/100${Number(state.protect) > 0 ? `（保护 ${Math.round(Number(state.protect))}）` : ''}${state.mental && state.mental !== 'none' ? ` · ${MENTAL_LABELS[state.mental] || state.mental}` : ''}`
    : ''
  const selfRule = '情绪由你自己判断，不要从激素数值或负荷反推；上面只是身体状态，不是判断情绪的依据。'
  if (!m || state.moodId === 'calm' || !(Number(state.intensity) > 0)) {
    return [
      '【肥鱼心情 · 仅影响语气与风格】',
      '心情：平静（无额外偏移）。',
      loadLine,
      selfRule,
      '边界：拒绝、权限、不可逆动作的判定不读取本段；本段只改说话方式。',
    ].filter(Boolean).join('\n')
  }
  return [
    '【肥鱼心情 · 仅影响语气与风格】',
    `心情：${m.label} ${Math.round(state.intensity)}/100。`,
    loadLine,
    MOOD_HINTS[state.moodId] || '',
    selfRule,
    '边界：拒绝、权限、不可逆动作的判定不读取本段；本段只改说话方式。',
  ].filter(Boolean).join('\n')
}

export function readSettings(path = SETTINGS_PATH) {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8'))
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  } catch {
    return {}
  }
}

export function writeSettings(next, path = SETTINGS_PATH) {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.tmp`
  writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`, 'utf8')
  renameSync(tmp, path)
  return next
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > 64 * 1024) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export function apply(ctx, config = {}) {
  const map = loadMap()
  const saved = readSettings()
  const state = {
    moodId: saved.moodId && findMood(map, saved.moodId) ? saved.moodId : 'calm',
    intensity: clamp(Number(saved.intensity) || 0, 0, 100),
    injectPrompt: saved.injectPrompt ?? config.injectPrompt ?? false,
    source: saved.source || 'default',
    since: Number(saved.since) || 0,
    load: clamp(Number(saved.load) || 0, 0, 100),
    protect: clamp(Number(saved.protect) || 0, 0, 100),
    sensitization: clamp(Number(saved.sensitization) || 0, 0, 100),
    mental: ['none', 'depressive', 'anxiety', 'psychosis'].includes(saved.mental) ? saved.mental : 'none',
    lastTick: Date.now(),
    negRun: [],
    negShare: 0,
    dayKey: '',
    counters: { sleep: 0, social: 0, exercise: 0, mindful: 0 },
    locked: Boolean(saved.locked),
    lastJudgeAt: Number(saved.lastJudgeAt) || 0,
    lastJudgeBy: saved.lastJudgeBy || '',
    noted: '',
  }

  const getEndocrine = () => {
    try {
      return ctx.get('fatfishEndocrine') || null
    } catch {
      return null
    }
  }

  const persist = () => writeSettings({
    moodId: state.moodId,
    intensity: state.intensity,
    injectPrompt: state.injectPrompt,
    source: state.source,
    since: state.since,
    load: Math.round(state.load * 10) / 10,
    protect: Math.round(state.protect * 10) / 10,
    sensitization: Math.round(state.sensitization * 10) / 10,
    mental: state.mental,
    locked: state.locked,
    lastJudgeAt: state.lastJudgeAt,
    lastJudgeBy: state.lastJudgeBy,
  })

  const pushMood = () => {
    const svc = getEndocrine()
    if (!svc || typeof svc.setMood !== 'function') {
      return { pushed: false, reason: 'fatfish-endocrine 未启用，心情只写提示词、不改激素' }
    }
    const m = findMood(map, state.moodId)
    try {
      const out = svc.setMood({
        id: state.moodId,
        label: m ? m.label : state.moodId,
        intensity: state.intensity,
        valence: m ? m.valence : 0,
        arousal: m ? m.arousal : 0,
        effects: effectsOf(map, state.moodId),
      })
      if (out && out.ok) { lastPushed.load = state.load; lastPushed.state = state.mental }
      return { pushed: Boolean(out && out.ok) }
    } catch (err) {
      return { pushed: false, reason: err && err.message ? err.message : String(err) }
    }
  }

  const pushMental = () => {
    const svc = getEndocrine()
    if (!svc || typeof svc.setMental !== 'function') {
      return { pushed: false, reason: 'fatfish-endocrine 未启用或不支持精神状态层' }
    }
    try {
      const out = svc.setMental({
        load: state.load,
        protect: state.protect,
        sensitization: state.sensitization,
        state: state.mental,
      })
      if (out && out.ok) { lastPushed.load = state.load; lastPushed.state = state.mental }
      return { pushed: Boolean(out && out.ok) }
    } catch (err) {
      return { pushed: false, reason: err && err.message ? err.message : String(err) }
    }
  }

  const pushAll = () => ({ mood: pushMood(), mental: pushMental() })

  const lastPushed = { load: -1, state: '' }

  const PROTECT_CAPS = { sleep: 15, social: 9, exercise: 12, mindful: 8 }
  const PROTECT_GAIN = { sleep: 5, social: 3, exercise: 6, mindful: 4 }

  function dayKeyOf(ts) {
    const d = new Date(ts)
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
  }

  function rollDay(now) {
    const k = dayKeyOf(now)
    if (k !== state.dayKey) {
      state.dayKey = k
      state.counters = { sleep: 0, social: 0, exercise: 0, mindful: 0 }
    }
  }

  // 状态滞回：进入阈值 > 退出阈值，psychosis 优先级最高。
  function nextMental(negShare) {
    const cur = state.mental
    if (cur === 'psychosis') return (state.sensitization < 40 && state.load < 50) ? 'none' : 'psychosis'
    if (cur === 'depressive') return (state.load < 40 && negShare < 0.4) ? 'none' : 'depressive'
    if (cur === 'anxiety') return state.load < 35 ? 'none' : 'anxiety'
    if (state.load >= 70 && state.sensitization >= 60) return 'psychosis'
    if (state.load >= 55 && negShare >= 0.6) return 'depressive'
    if (state.load >= 45 && negShare >= 0.5) return 'anxiety'
    return 'none'
  }

  // 累积负荷：负性心情按 loadRate 加、正性减；保护值压低增速；6h 自然回落。
  // 敏化只在高唤醒负性（arousal>=0.6 且 valence<0）时累积，7 天回落。
  function tick(now = Date.now()) {
    const dt = Math.max(0, (now - state.lastTick) / 1000)
    if (dt <= 0) return
    state.lastTick = now
    rollDay(now)
    const m = findMood(map, state.moodId)
    const rate = m ? Number(m.loadRate) || 0 : 0
    const scale = clamp(state.intensity, 0, 100) / 100
    const guard = 1 - clamp(state.protect, 0, 100) / 200
    state.load = clamp(state.load + rate * scale * guard * (dt / 3600), 0, 100)
    state.load *= Math.exp(-dt / 21600)
    const highArousalNeg = Boolean(m && Number(m.arousal) >= 0.6 && Number(m.valence) < 0)
    if (highArousalNeg) state.sensitization = clamp(state.sensitization + 0.3 * (dt / 600) * scale, 0, 100)
    state.sensitization *= Math.exp(-dt / 604800)
    state.protect = clamp(state.protect * Math.exp(-dt / 259200), 0, 100)
    state.negRun.push({ t: now, neg: m && Number(m.valence) < 0 ? 1 : 0 })
    while (state.negRun.length && now - state.negRun[0].t > 3600000) state.negRun.shift()
    const negShare = state.negRun.reduce((a, b) => a + b.neg, 0) / Math.max(1, state.negRun.length)
    state.negShare = Math.round(negShare * 100) / 100
    state.mental = nextMental(negShare)
  }

  function addProtect(kind, now = Date.now()) {
    const k = String(kind || '').trim()
    if (!(k in PROTECT_CAPS)) {
      return { ok: false, error: `unknown protect kind: ${k}`, kinds: Object.keys(PROTECT_CAPS) }
    }
    rollDay(now)
    const left = PROTECT_CAPS[k] - state.counters[k]
    if (left <= 0) return { ok: false, error: `today ${k} cap reached`, counters: { ...state.counters } }
    const gain = Math.min(PROTECT_GAIN[k], left)
    state.counters[k] += gain
    state.protect = clamp(state.protect + gain, 0, 100)
    persist()
    pushAll()
    return { ok: true, kind: k, gain, ...view() }
  }

  function setProtect(v) {
    state.protect = clamp(Number(v) || 0, 0, 100)
    persist()
    pushAll()
    return { ok: true, ...view() }
  }

  const view = () => {
    tick()
    if (Math.abs(state.load - lastPushed.load) >= 1 || state.mental !== lastPushed.state) pushMental()
    const svc = getEndocrine()
    const m = findMood(map, state.moodId)
    const scale = state.intensity / 100
    let adj = {}
    try {
      adj = svc && typeof svc.moodInfo === 'function' ? svc.moodInfo().adj : {}
    } catch {
      adj = {}
    }
    return {
      ok: true,
      mood: {
        id: state.moodId,
        label: m ? m.label : state.moodId,
        intensity: state.intensity,
        valence: m ? m.valence : 0,
        arousal: m ? m.arousal : 0,
        since: state.since,
        source: state.source,
        effects: (m ? m.effects : []).map((e) => ({
          hormone: e.hormone,
          delta: e.delta,
          tauSec: e.tauSec,
          grade: e.grade,
          refs: e.refs || [],
          scaled: Math.round(e.delta * scale * 10) / 10,
        })),
      },
      moods: map.emotions.map((e) => ({
        id: e.id,
        label: e.label,
        valence: e.valence,
        arousal: e.arousal,
        note: e.note,
        effects: e.effects.map((x) => ({ hormone: x.hormone, delta: x.delta, tauSec: x.tauSec, grade: x.grade, refs: x.refs || [] })),
      })),
      load: Math.round(state.load * 10) / 10,
      protect: Math.round(state.protect * 10) / 10,
      sensitization: Math.round(state.sensitization * 10) / 10,
      mental: state.mental,
      mentalLabel: MENTAL_LABELS[state.mental] || '',
      negShare: state.negShare || 0,
      counters: { ...state.counters },
      caps: { ...PROTECT_CAPS },
      endocrine: { connected: Boolean(svc), applied: Object.keys(adj).length },
      settings: { injectPrompt: state.injectPrompt },
      locked: state.locked,
      judge: { at: state.lastJudgeAt, by: state.lastJudgeBy, note: state.noted },
      preview: renderMoodText(state, map),
    }
  }

  const OWNER_SOURCES = new Set(['owner', 'manual', 'panel'])
  const isOwner = (source) => OWNER_SOURCES.has(String(source || ''))

  // 心情由肥鱼自己判断（self/judge），主人可强制（owner）并上锁。
  // 死区 10 点 + 自判限速 10 分钟，防止「判→改→激素变→再判」的自激循环。
  const setMood = (id, intensity, source = 'self', extra = {}) => {
    const m = findMood(map, id)
    if (!m) return { ok: false, error: `unknown mood: ${id}`, moods: map.emotions.map((x) => x.id) }
    const owner = isOwner(source)
    const now = Date.now()
    if (state.locked && !owner) {
      return { ok: false, error: 'locked by owner（主人已强制设定；用 unlock 或 owner set 才能改）', locked: true }
    }
    const want = clamp(Math.round(Number(intensity) || 60), 1, 100)
    const targetIntensity = id === 'calm' ? 0 : want
    if (!owner && id === state.moodId && Math.abs(targetIntensity - state.intensity) < 10) {
      return { ok: false, error: 'no change (deadband 10)', deadband: true, mood: state.moodId, intensity: state.intensity }
    }
    if (!owner && String(source) === 'self' && now - state.lastJudgeAt < 600000) {
      const left = Math.ceil((600000 - (now - state.lastJudgeAt)) / 1000)
      return { ok: false, error: `rate limited: ${left}s left`, retryInSec: left }
    }
    state.moodId = id === 'calm' ? 'calm' : id
    state.intensity = targetIntensity
    state.source = owner ? 'owner' : String(source || 'self')
    state.since = now
    if (owner) state.locked = true
    else { state.lastJudgeAt = now; state.lastJudgeBy = state.source }
    state.noted = String(extra.reason || '').slice(0, 200)
    persist()
    const pushed = pushMood()
    return { ok: true, ...view(), pushed: pushed.pushed, note: pushed.reason || '' }
  }

  const unlock = () => {
    state.locked = false
    persist()
    return { ok: true, locked: false, ...view() }
  }

  // 主人重置：心情回平静、负荷/保护/敏化归零、解除锁定。
  const resetMood = (by = 'owner') => {
    state.moodId = 'calm'
    state.intensity = 0
    state.source = by
    state.since = Date.now()
    state.load = 0
    state.protect = 0
    state.sensitization = 0
    state.mental = 'none'
    state.negRun = []
    state.negShare = 0
    state.counters = { sleep: 0, social: 0, exercise: 0, mindful: 0 }
    state.lastJudgeAt = 0
    state.lastJudgeBy = ''
    state.locked = false
    state.noted = ''
    persist()
    pushAll()
    pushMood()
    return { ok: true, reset: true, ...view() }
  }

  const clearMood = () => {
    state.moodId = 'calm'
    state.intensity = 0
    state.source = 'clear'
    state.since = Date.now()
    persist()
    const pushed = pushMood()
    return { ...view(), pushed: pushed.pushed, note: pushed.reason || '' }
  }

  // 启动时把上次的心情推给内分泌插件（它可能比本插件晚加载，读状态时再补一次）。
  const sync = () => {
    const svc = getEndocrine()
    if (svc && typeof svc.setMood === 'function' && !state.synced) {
      pushMood()
      state.synced = true
    }
  }
  sync()

  ctx.inject(['webServer'], (scope) => {
    const handler = async (req, res) => {
      const send = (code, payload) => {
        res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(payload))
      }
      try {
        if (req.method === 'GET') {
          sync()
          send(200, view())
          return
        }
        if (req.method !== 'POST') {
          res.writeHead(405)
          res.end()
          return
        }
        const body = JSON.parse((await readBody(req)) || '{}')
        if (body.action === 'set') {
          const out = setMood(body.mood, body.intensity, body.by || 'owner', { reason: body.reason })
          if (!out.ok) send(400, out)
          else send(200, out)
          return
        }
        if (body.action === 'judge') {
          const out = setMood(body.mood, body.intensity, body.by || 'self', { reason: body.reason })
          if (!out.ok) send(400, out)
          else send(200, out)
          return
        }
        if (body.action === 'reset') {
          send(200, resetMood('owner'))
          return
        }
        if (body.action === 'unlock') {
          send(200, unlock())
          return
        }
        if (body.action === 'clear') {
          send(200, clearMood())
          return
        }
        if (body.action === 'infer') {
          const r = scoreText(body.text, map)
          send(200, { ok: true, ...r, mood: r.id ? findMood(map, r.id) : null })
          return
        }
        if (body.action === 'protect') {
          const out = body.value != null ? setProtect(body.value) : addProtect(body.kind)
          if (!out.ok) send(400, out)
          else send(200, out)
          return
        }
        if (body.action === 'settings') {
          state.injectPrompt = Boolean(body.injectPrompt)
          persist()
          send(200, view())
          return
        }
        send(400, { ok: false, error: `unknown action: ${body.action}` })
      } catch (err) {
        send(500, { ok: false, error: err && err.message ? err.message : String(err) })
      }
    }
    ctx.effect(() => scope.webServer.register({
      name: 'fatfish-mood',
      kind: 'exact',
      path: config.route || ROUTE,
      handler,
    }), 'fatfish-mood: route')
  })

  if (state.injectPrompt) {
    ctx.inject(['systemPrompt'], (scope) => {
      ctx.effect(() => scope.systemPrompt.section({
        name: 'fatfish-mood',
        order: 920,
        text: () => renderMoodText(state, map),
      }), 'fatfish-mood: prompt section')
    })
  }

  if (ctx.tools && typeof ctx.tools.register === 'function') {
    ctx.tools.register({
      name: 'fatfish_mood',
      description: '肥鱼心情与精神状态层。情绪由肥鱼自己判断（judge/set），主人可以强制覆盖（set 默认 owner）并上锁；reset 由主人把心情、负荷、保护、敏化一起清零。get 看当前心情、累积负荷、保护值、精神状态与锁状态；set 由主人设定心情（mood 传 id：calm/content/drowsy/affectionate/happy/excited/proud/eager/sad/lonely/tired/bored/anxious/angry/frustrated/guilty/ashamed/overwhelmed，intensity 0-100）；judge 提交肥鱼自己的判断（带 reason，10 分钟限速、10 点死区，锁着时会被拒）；clear 回到平静（不解除锁）；unlock 解除主人的锁；reset 全部归零；list 列出 18 种心情及其文献参数（含证据等级 grade 与 PMID refs）；infer 从一句话里猜心情（text 传原句，不自动改变状态，除非同时 apply=true）；protect 记一次保护措施（kind：sleep/social/exercise/mindful，按日上限累加；或 value 直接设 0-100）。持续负面情绪会累积负荷，负荷+敏化到阈值时进入抑郁样/焦虑样/精神病样状态（全部标示意，不是诊断），并推给 dsh-fatfish-endocrine 改激素。心情只改语气与风格，不参与拒绝、权限与不可逆动作的判定。',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['get', 'set', 'judge', 'clear', 'unlock', 'reset', 'list', 'infer', 'protect'] },
          mood: { type: 'string', description: '心情 id：calm/content/drowsy/affectionate/happy/excited/proud/eager/sad/lonely/tired/bored/anxious/angry/frustrated/guilty/ashamed/overwhelmed' },
          intensity: { type: 'number', description: '心情强度 0-100，默认 60' },
          reason: { type: 'string', description: 'judge 用：为什么判断成这个心情（一句话，记进状态）' },
          text: { type: 'string', description: 'infer 用：一句话或一段话' },
          apply: { type: 'boolean', description: 'infer 时是否直接把猜到的结果设为当前心情' },
          kind: { type: 'string', description: 'protect 用：sleep / social / exercise / mindful' },
          value: { type: 'number', description: 'protect 用：直接把保护值设成 0-100（不传则按 kind 累加）' },
        },
        required: ['action'],
      },
      output: {
        schema: { type: 'object', additionalProperties: true, properties: { ok: { type: 'boolean' } }, required: ['ok'] },
        render: (_args, value) => [{ type: 'text', text: value.preview || 'ok' }],
      },
      timeoutMs: 10000,
      isConcurrencySafe: true,
      async execute(args = {}) {
        if (args.action === 'set') {
          return setMood(args.mood, args.intensity == null ? 60 : args.intensity, 'owner', { reason: args.reason })
        }
        if (args.action === 'judge') {
          return setMood(args.mood, args.intensity == null ? 60 : args.intensity, 'self', { reason: args.reason })
        }
        if (args.action === 'reset') {
          return resetMood('owner')
        }
        if (args.action === 'unlock') {
          return unlock()
        }
        if (args.action === 'clear') {
          return clearMood()
        }
        if (args.action === 'list') {
          return { ok: true, moods: view().moods, evidence: 'docs/DETAIL.md 与 mood-hormone-map.json' }
        }
        if (args.action === 'protect') {
          return args.value != null ? setProtect(args.value) : addProtect(args.kind)
        }
        if (args.action === 'infer') {
          const r = scoreText(args.text, map)
          if (r.id && args.apply) {
            const out = setMood(r.id, args.intensity == null ? 60 : args.intensity, 'infer')
            return { ...out, infer: r }
          }
          return { ok: true, ...r, mood: r.id ? findMood(map, r.id) : null, preview: r.id ? `识别为「${findMood(map, r.id).label}」，未应用。` : '没识别出明显心情。' }
        }
        sync()
        return view()
      },
    })
  }

  // 对外 service：其他插件可以直接问心情，不必猜路由。
  const api = {
    version: 2,
    getMood: () => view().mood,
    getView: () => view(),
    setMood: (m, i, reason) => setMood(m, i, 'owner', { reason }),
    judge: (m, i, reason) => setMood(m, i, 'self', { reason }),
    clearMood: () => clearMood(),
    reset: () => resetMood('owner'),
    unlock: () => unlock(),
    score: (text) => scoreText(text, map),
    getMental: () => ({ load: state.load, protect: state.protect, sensitization: state.sensitization, mental: state.mental, locked: state.locked }),
    addProtect: (kind) => addProtect(kind),
    setProtect: (v) => setProtect(v),
    moods: () => map.emotions.map((e) => ({ id: e.id, label: e.label })),
  }
  try {
    if (typeof ctx.provide === 'function') ctx.provide('fatfishMood', api)
    else if (typeof ctx.set === 'function') ctx.set('fatfishMood', api)
  } catch {
    // 宿主不支持时忽略，不影响面板与工具
  }
}
