window.__ModuleLoader__.load({
  id: 'dsh-fatfish-mood',
  factory(require) {
    'use strict'

    var React = require('react')
    var module = { exports: {} }
    var exports = module.exports

    exports.inject = ['slots', 'sidebarRight', 'sidebarRightTabs']

    var API = '/fatfish-mood'
    var TAB_ID = '@local/dsh-fatfish-mood/panel'
    var TAB_KIND = 'fatfishMood'

    var CSS = [
      '.ffm-root{display:flex;flex-direction:column;gap:10px;height:100%;min-height:0;padding:12px;box-sizing:border-box;color:var(--dsw-alias-label-primary,#e6edf6);font-size:12px;line-height:1.5;overflow:auto}',
      '.ffm-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex:0 0 auto}',
      '.ffm-title{font-size:13px;font-weight:600;margin:0}',
      '.ffm-sub{font-size:11px;color:var(--dsw-alias-label-secondary,#9aa8ba);font-variant-numeric:tabular-nums}',
      '.ffm-status{flex:0 0 auto;font-size:11px;color:var(--dsw-alias-label-secondary,#9aa8ba)}',
      '.ffm-status b{color:var(--dsw-alias-state-success,#4fbf7a);font-weight:600}',
      '.ffm-status b.off{color:var(--dsw-alias-state-warn,#d9a441)}',
      '.ffm-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;flex:0 0 auto}',
      '.ffm-mood{cursor:pointer;border:1px solid var(--dsw-alias-border-l1,#2b394c);background:var(--dsw-alias-bg-layer-1,#18233a);color:var(--dsw-alias-label-primary,#e6edf6);border-radius:7px;padding:8px 4px;font-size:12px;line-height:1.3;font-family:inherit;display:flex;flex-direction:column;align-items:center;gap:2px}',
      '.ffm-mood small{font-size:9px;color:var(--dsw-alias-label-secondary,#9aa8ba);font-weight:400}',
      '.ffm-mood:hover{border-color:var(--dsw-alias-brand-primary,#6aa8ff)}',
      '.ffm-mood.is-on{border-color:var(--dsw-alias-brand-primary,#4c9aff);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#4c9aff) 14%,transparent);color:var(--dsw-alias-brand-primary,#8ec2ff)}',
      '.ffm-slider{flex:0 0 auto;display:flex;align-items:center;gap:8px}',
      '.ffm-slider input{flex:1;accent-color:var(--dsw-alias-brand-primary,#4c9aff)}',
      '.ffm-slider output{width:34px;text-align:right;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary,#9aa8ba)}',
      '.ffm-h2{font-size:11px;color:var(--dsw-alias-label-secondary,#9aa8ba);letter-spacing:.04em;flex:0 0 auto}',
      '.ffm-mental{flex:0 0 auto;border:1px solid var(--dsw-alias-border-l1,#2b394c);border-radius:7px;padding:6px 8px;display:flex;flex-direction:column;gap:4px}',
      '.ffm-mrow{display:flex;justify-content:space-between;align-items:center;gap:8px}',
      '.ffm-mval{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary,#9aa8ba)}',
      '.ffm-bar{height:6px;border-radius:3px;background:var(--dsw-alias-bg-layer-2,#1b2739);overflow:hidden}',
      '.ffm-bar i{display:block;height:100%;background:var(--dsw-alias-state-warn,#d9a441)}',
      '.ffm-bar.is-protect i{background:var(--dsw-alias-state-success,#5fa86f)}',
      '.ffm-state{font-size:11px;color:var(--dsw-alias-state-warn,#d9a441)}',
      '.ffm-protects{display:flex;gap:4px;flex-wrap:wrap}',
      '.ffm-effs{display:flex;flex-direction:column;gap:3px;flex:0 0 auto}',
      '.ffm-eff{display:flex;justify-content:space-between;gap:8px;padding:2px 4px;border-radius:4px;background:var(--dsw-alias-bg-layer-1,#18233a)}',
      '.ffm-eff b{font-weight:600}',
      '.ffm-eff span{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary,#9aa8ba)}',
      '.ffm-eff span.up{color:var(--dsw-alias-state-warn,#d9a441)}',
      '.ffm-eff span.down{color:var(--dsw-alias-brand-primary,#6aa8ff)}',
      '.ffm-preview{flex:0 0 auto;border:1px solid var(--dsw-alias-border-l1,#2b394c);border-radius:7px;background:var(--dsw-alias-bg-base,#0f1726);padding:8px 10px}',
      '.ffm-preview pre{margin:0;white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,Consolas,monospace;font-size:11px;line-height:1.55;color:var(--dsw-alias-label-secondary,#9aa8ba)}',
      '.ffm-preview-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;font-size:11px;color:var(--dsw-alias-label-secondary,#9aa8ba)}',
      '.ffm-btn{cursor:pointer;border:1px solid var(--dsw-alias-border-l1,#2b394c);background:var(--dsw-alias-bg-layer-1,#18233a);color:var(--dsw-alias-label-primary,#e6edf6);border-radius:6px;padding:3px 9px;font-size:12px;line-height:1.4;font-family:inherit}',
      '.ffm-btn:hover{border-color:var(--dsw-alias-brand-primary,#6aa8ff);color:var(--dsw-alias-brand-primary,#6aa8ff)}',
      '.ffm-err{color:var(--dsw-alias-state-error,#ff6b6b);font-size:11px;flex:0 0 auto}',
      '.ffm-note{font-size:10px;color:var(--dsw-alias-label-secondary,#9aa8ba);flex:0 0 auto}',
    ]

    var EN = {
      calm: 'calm', happy: 'happy', excited: 'excited', anxious: 'anxious',
      angry: 'angry', sad: 'sad', tired: 'tired', close: 'close',
    }
    var EN_SUB = {
      calm: 'baseline', happy: 'positive', excited: 'aroused', anxious: 'threat',
      angry: 'challenge', sad: 'low', tired: 'depleted', close: 'affiliative',
    }

    var STYLE_ID = 'ffm-style'
    function ensureStyle() {
      if (typeof document === 'undefined') return
      if (document.getElementById(STYLE_ID)) return
      var el = document.createElement('style')
      el.id = STYLE_ID
      el.textContent = CSS.join('\n')
      document.head.appendChild(el)
    }

    function call(url, body) {
      var opt = body ? {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      } : { method: 'GET', cache: 'no-store' }
      return fetch(url, opt).then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw new Error(j && j.error ? j.error : 'HTTP ' + r.status)
          return j
        })
      })
    }

    var post = function (body) { return call(API, body) }

    function Panel() {
      var s = React.useState(null)
      var data = s[0]
      var setData = s[1]
      var e = React.useState('')
      var err = e[0]
      var setErr = e[1]
      var liveState = React.useState(60)
      var live = liveState[0]
      var setLive = liveState[1]

      function load() {
        return call(API).then(function (d) {
          setData(d)
          setLive(d && d.mood ? d.mood.intensity : 0)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }

      React.useEffect(function () {
        var alive = true
        call(API).then(function (d) {
          if (!alive) return
          setData(d)
          setLive(d && d.mood ? d.mood.intensity : 0)
        }).catch(function (x) { if (alive) setErr(x.message) })
        var t = setInterval(function () {
          call(API).then(function (d) { if (alive) setData(d) }).catch(function () {})
        }, 8000)
        return function () { alive = false; clearInterval(t) }
      }, [])

      function pick(id) {
        var intensity = id === 'calm' ? 0 : (live > 0 ? live : 60)
        post({ action: 'set', mood: id, intensity: intensity }).then(function (d) {
          setData(d)
          setLive(d && d.mood ? d.mood.intensity : 0)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }

      function commitIntensity(v) {
        if (!data || !data.mood || data.mood.id === 'calm') return
        post({ action: 'set', mood: data.mood.id, intensity: v }).then(function (d) {
          setData(d)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }

      function clear() {
        post({ action: 'clear' }).then(function (d) {
          setData(d)
          setLive(0)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }

      function reset() {
        post({ action: 'reset' }).then(function (d) {
          setData(d)
          setLive(0)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }

      function unlock() {
        post({ action: 'unlock' }).then(function (d) {
          setData(d)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }

      var moods = (data && data.moods) || []
      var cur = data && data.mood ? data.mood : { id: 'calm', label: '平静', intensity: 0, effects: [] }
      var conn = data && data.endocrine ? data.endocrine.connected : false
      var effs = (cur.effects || []).filter(function (x) { return Math.abs(Number(x.scaled) || 0) >= 0.1 })
      var mental = (data && data.mental) || { load: 0, protect: 0, sensitization: 0, state: 'none', label: '' }
      var caps = (data && data.caps) || { sleep: 15, social: 9, exercise: 12, mindful: 8 }

      function doProtect(kind) {
        post({ action: 'protect', kind: kind }).then(function (d) {
          setData(d)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }
      return React.createElement('div', { className: 'ffm-root' },
        React.createElement('div', { className: 'ffm-head' },
          React.createElement('h3', { className: 'ffm-title' }, '肥鱼心情'),
          React.createElement('span', { className: 'ffm-sub' },
            cur.label + ' ' + Math.round(cur.intensity) + (data && data.locked ? ' · 已锁定' : ''))),
        React.createElement('div', { className: 'ffm-status' },
          conn
            ? React.createElement('span', null, '已接内分泌：', React.createElement('b', null, '激素在跟着变'), ' · 来源 ', React.createElement('b', null, (data && data.mood && data.mood.source) || 'default'))
            : React.createElement('span', null, '未接内分泌：', React.createElement('b', { className: 'off' }, '只写提示词'))),
        React.createElement('div', { className: 'ffm-grid' },
          moods.map(function (m) {
            return React.createElement('button', {
              key: m.id,
              type: 'button',
              className: 'ffm-mood' + (cur.id === m.id ? ' is-on' : ''),
              onClick: function () { pick(m.id) },
              title: m.note || m.label,
            }, React.createElement('span', null, m.label),
            React.createElement('small', null, EN_SUB[m.id] || m.id))
          })),
        React.createElement('div', { className: 'ffm-mental' },
          React.createElement('div', { className: 'ffm-mrow' },
            React.createElement('span', { className: 'ffm-h2' }, '累积负荷'),
            React.createElement('span', { className: 'ffm-mval' }, Math.round(Number(mental.load) || 0) + '/100')),
          React.createElement('div', { className: 'ffm-bar' },
            React.createElement('i', { style: { width: Math.min(100, Math.round(Number(mental.load) || 0)) + '%' } })),
          React.createElement('div', { className: 'ffm-mrow' },
            React.createElement('span', { className: 'ffm-h2' }, '保护值'),
            React.createElement('span', { className: 'ffm-mval' }, Math.round(Number(mental.protect) || 0) + '/100')),
          React.createElement('div', { className: 'ffm-bar is-protect' },
            React.createElement('i', { style: { width: Math.min(100, Math.round(Number(mental.protect) || 0)) + '%' } })),
          mental.state && mental.state !== 'none'
            ? React.createElement('div', { className: 'ffm-state' }, '状态：' + (mental.label || mental.state) + (String(mental.label || '').includes('示意') ? '（不是诊断）' : '（示意，不是诊断）'))
            : React.createElement('div', { className: 'ffm-note' }, '状态：无明显精神层偏移（负荷高且持续负性才进入）。'),
          React.createElement('div', { className: 'ffm-protects' },
            [['sleep', '睡觉'], ['social', '社交'], ['exercise', '运动'], ['mindful', '正念']].map(function (k) {
              return React.createElement('button', {
                key: k[0],
                type: 'button',
                className: 'ffm-btn',
                title: '记一次' + k[1] + '（日上限 ' + (caps[k[0]] || 0) + '）',
                onClick: function () { doProtect(k[0]) },
              }, k[1])
            }))),
        React.createElement('div', { className: 'ffm-slider' },
          React.createElement('span', { className: 'ffm-h2' }, '强度'),
          React.createElement('input', {
            type: 'range',
            min: 0,
            max: 100,
            step: 5,
            value: live,
            disabled: cur.id === 'calm',
            onChange: function (ev) { setLive(Number(ev.target.value) || 0) },
            onPointerUp: function () { commitIntensity(live) },
            onKeyUp: function () { commitIntensity(live) },
          }),
          React.createElement('output', null, String(Math.round(live)))),
        effs.length
          ? React.createElement('div', { className: 'ffm-effs' },
            React.createElement('div', { className: 'ffm-h2' }, '对激素的影响（当前强度）'),
            effs.map(function (x) {
              var v = Number(x.scaled) || 0
              return React.createElement('div', { className: 'ffm-eff', key: x.hormone },
                React.createElement('b', null, x.hormone),
                React.createElement('span', { className: v > 0 ? 'up' : 'down' }, (v > 0 ? '+' : '') + v + ' · ' + (x.grade || 'C')))
            }))
          : React.createElement('div', { className: 'ffm-note' }, '当前心情没有激素偏移（平静是参照状态）。'),
        React.createElement('div', { className: 'ffm-preview' },
          React.createElement('div', { className: 'ffm-preview-head' },
            React.createElement('span', null, '会注入的语气段（预览）'),
            React.createElement('span', null, '只读')),
          React.createElement('pre', null, (data && data.preview) || '…')),
        React.createElement('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
          React.createElement('button', { type: 'button', className: 'ffm-btn', onClick: clear }, '回到平静'),
          React.createElement('button', { type: 'button', className: 'ffm-btn', onClick: reset }, '重置'),
          data && data.locked
            ? React.createElement('button', { type: 'button', className: 'ffm-btn', onClick: unlock }, '解锁')
            : null,
          React.createElement('button', { type: 'button', className: 'ffm-btn', onClick: load }, '刷新')),
        React.createElement('div', { className: 'ffm-note' }, '情绪由肥鱼自己判断，点格子是你强制设定（会锁定，自判不再覆盖）；重置把心情、负荷、保护、敏化一起清零。'),
        React.createElement('div', { className: 'ffm-note' }, '心情只改语气与风格，不参与拒绝、权限、不可逆动作的判定。'),
        err ? React.createElement('div', { className: 'ffm-err' }, err) : null)
    }

    function TabTitle() {
      return React.createElement('span', null, '肥鱼心情')
    }

    function HeaderButton(props) {
      return React.createElement('button', {
        type: 'button',
        className: 'ffm-btn',
        title: '打开肥鱼心情面板',
        onClick: props.open || props.onClick,
      }, '心情')
    }

    function SettingsPage() {
      var s = React.useState(null)
      var data = s[0]
      var setData = s[1]
      var e = React.useState('')
      var err = e[0]
      var setErr = e[1]

      React.useEffect(function () {
        var alive = true
        call(API).then(function (d) { if (alive) setData(d) }).catch(function (x) { if (alive) setErr(x.message) })
        return function () { alive = false }
      }, [])

      function toggle() {
        var next = !(data && data.settings && data.settings.injectPrompt)
        post({ action: 'settings', injectPrompt: next }).then(function (d) {
          setData(d)
          setErr('')
        }).catch(function (x) { setErr(x.message) })
      }

      var on = Boolean(data && data.settings && data.settings.injectPrompt)
      return React.createElement('div', { className: 'ffm-root' },
        React.createElement('h3', null, '肥鱼心情'),
        React.createElement('p', null, '8 种心情：平静 / 开心 / 兴奋 / 焦虑 / 生气 / 低落 / 疲惫 / 亲密。每种心情按文献参数温和拉动内分泌插件里的 14 条激素（方向、幅度、时间常数与证据等级见 docs/DETAIL.md）。面板在右侧栏；点标题栏「心情」或 设置 → 肥鱼心情 打开。'),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
          React.createElement('button', {
            type: 'button',
            className: 'ffm-btn' + (on ? ' is-on' : ''),
            onClick: toggle,
          }, on ? '提示词注入：开' : '提示词注入：关（默认）'),
          React.createElement('span', { className: 'ffm-note' }, '打开后，每轮把当前心情注入系统提示词。改完需重载插件生效。')),
        err ? React.createElement('div', { className: 'ffm-err' }, err) : null,
        React.createElement('div', { className: 'ffm-preview' },
          React.createElement('div', { className: 'ffm-preview-head' },
            React.createElement('span', null, '现在会注入的内容（预览）'),
            React.createElement('span', null, '只读')),
          React.createElement('pre', null, (data && data.preview) || '…')))
    }

    exports.apply = function (ctx) {
      ensureStyle()

      var rightBar = ctx.sidebarRight || (typeof ctx.get === 'function' ? ctx.get('sidebarRight') : null)
      var tabTypes = ctx.sidebarRightTabs || (typeof ctx.get === 'function' ? ctx.get('sidebarRightTabs') : null)

      function openPanel() {
        if (!rightBar || typeof rightBar.openTab !== 'function') throw new Error('right sidebar unavailable')
        rightBar.openTab(TAB_KIND, { params: {} })
      }

      ctx.slots.inject('conversation.session.header.actions', function () {
        return ctx.slots.register({
          name: 'conversation.session.header.actions',
          id: 'fatfish-mood',
          order: 33,
          label: function () { return '心情' },
          inject: function () { return { open: openPanel } },
        }, HeaderButton)
      })

      ctx.slots.inject('settings.section', function () {
        return ctx.slots.register({
          name: 'settings.section',
          id: 'fatfish-mood',
          order: 38,
          label: function () { return '肥鱼心情' },
        }, SettingsPage)
      })

      if (tabTypes && typeof tabTypes.register === 'function') {
        ctx.effect(function () {
          return tabTypes.register({
            id: TAB_ID,
            kind: TAB_KIND,
            priority: 'builtin',
            title: function () { return '肥鱼心情' },
          })
        }, 'fatfish-mood: tab type')

        ctx.slots.inject('sidebar.right.pane.tab', function () {
          return ctx.slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, Panel)
        })

        ctx.slots.inject('sidebar.right.pane.tab.title', function () {
          return ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, TabTitle)
        })
      } else {
        console.warn('[dsh-fatfish-mood] sidebar tab types unavailable: the panel stays closed')
      }
    }

    return module.exports
  },
})
