# dsh-fatfish-mood

给肥鱼的心情层：选一个心情（或让它从一句话里认），把它按文献参数折成一组激素偏移，交给 `dsh-fatfish-endocrine` 去慢慢生效。

## 1. 它和内分泌插件是什么关系

两个独立插件，靠宿主服务通信，不互相 import：

```
fatfish-mood  --ctx.get('fatfishEndocrine').setMood(...)-->  fatfish-endocrine
```

- endocrine 在 `apply` 末尾 `ctx.provide('fatfishEndocrine', api)`，暴露 `getView / getState / setMood / clearMood / moodInfo / hormoneIds / version`。
- mood 在 `apply` 里 `ctx.get('fatfishEndocrine')`；拿不到就只写提示词，并在面板与工具返回里注明「未连上内分泌，只影响说话方式」。
- 两个都装、谁先加载都行：mood 每次动作时重新取服务，不缓存。

## 2. 文件

```
plugin/
  index.js               宿主侧：心情状态、词表、路由、工具、提示词段
  client.js              浏览器侧：右侧栏面板 / 标题栏按钮 / 设置页
  mood-hormone-map.json  参数表（与仓库根的副本一致）
  locale/zh.json en.json
  cordis.patch.yml       injectPrompt:false、route:/fatfish-mood
  test/selfcheck.mjs     69 项
  docs/DETAIL.md
```

## 3. 心情与参数

8 种心情，每种带 Russell 坐标（valence/arousal）与 0–4 条激素影响。每条影响五个字段：

| 字段 | 含义 |
|---|---|
| `hormone` | 14 条激素之一（crh/acth/adh/t4/pth/cortisol/epinephrine/insulin/testosterone/melatonin/thymosin/leptin/estradiol/progesterone） |
| `delta` | 满强度（100）时的偏移点数，限制在 ±15 |
| `tauSec` | 一阶时间常数，30–1800 秒 |
| `grade` | A（meta/RCT 直接支持）、B（单项实验或邻近证据）、C（机制推断） |
| `refs` | PMID 列表；A/B 必须有 |

换算口径：假定日间激素水平的个体内波动 SD≈15 点，文献里 d≈0.5 的效应≈7.5 点，满强度取 8–12 点。**这是工程近似，不是文献里的数值**，`EVIDENCE.md` 里写明了四条不确定性。

## 4. 数据流

1. 面板点心情 / 拖强度 → `POST /fatfish-mood {op:'set'}`
2. 或工具 `fatfish_mood {action:'set'|'infer'}`
3. mood 把 `{id,label,intensity,valence,arousal,effects}` 推给 endocrine
4. endocrine 的 `tick` 里按每条的 `tauSec` 平滑：`adj += (clamp(delta×intensity/100, ±15) − adj) × (1−e^(−dt/τ))`
5. 激素值 = 基础 + 昼夜 + 脉冲 + 疾病 + 周期 + **心情**，仍 clamp 0–100
6. 注入文本多一行 `心情：焦虑 70（cortisol +7 / epinephrine +6）` + 一句语气建议

心情层不碰疾病、不碰周期、不碰规则。强度 0 或 calm 就是归零。

## 5. 路由

`/fatfish-mood`（GET 状态；POST 统一入口）

| body | 作用 |
|---|---|
| `{op:'set', mood, intensity?, label?, valence?, arousal?, effects?}` | 设置心情并推送 |
| `{op:'clear'}` | 回到平静 |
| `{op:'infer', text, apply?}` | 从一句话认出心情；`apply:true` 才真设置 |
| `{op:'settings', patch:{injectPrompt?}}` | 改设置（写 `DSH_PROFILE_DIR/fatfish-mood.json`） |

## 6. 工具

```
fatfish_mood(action='get'|'list'|'set'|'clear'|'infer', mood?, intensity?, text?, apply?)
```

- `infer` 默认**不**应用，只回答「听起来像 X（命中词 …）」。
- `set` 未知心情返回 `{ok:false, moods:[...]}` 并列可选 id。
- 没有 endocrine 时返回 `pushed:false` + `note`，不报错。

## 7. 面板

右侧栏 `fatfishMood` 标签（标题栏也有按钮）：

- 顶部：连接状态（已连上/未连上，带原因）
- 8 个心情格（中文名 + 英文 id）
- 强度滑块 0–100（松手才提交，不刷屏）
- 当前影响：每条激素的 `scaled` 值与证据等级
- 注入预览（和提示词里看到的一致）
- 「回到平静」「刷新」

## 8. 提示词段（默认关）

`cordis.patch.yml` 里 `injectPrompt: false`。开了之后注册一个 `order: 920` 的段，内容是当前心情 + 激素偏移 + 语气建议，末尾固定一句：

> 边界：拒绝、权限、不可逆动作的判定不读取本段；本段只改说话方式。

关掉就不注册，模型完全看不到这一段。

## 9. 自检

```
node test/selfcheck.mjs
```

覆盖：参数表合法性（激素名/±15/τ 范围/A-B 有 PMID）、词表识别、预览文本、apply 注册的路由与工具、启动推 calm、set/infer/clear 三条路径、未知心情拒绝、无 endocrine 时的降级、`injectPrompt` 开时注册段、package/client 静态检查。

## 10. 安装与卸载

```
plugin_manager install_bundle target=link:<这个 plugin 目录>
plugin_manager set_plugin target=include:dsh-fatfish-mood enabled=false   # 改完 host 代码重载
plugin_manager remove_bundle target=dsh-fatfish-mood
```

装之前先有 `dsh-fatfish-endocrine`（没有也能装，只是不推激素）。

## 11. 已知限制

- 心情是**离散开关**：真实情绪是连续维度，这里只取 8 个代表点，靠强度滑块近似。
- 缺 4 种常被提到的递质（多巴胺/血清素/催产素/内啡肽）——14 条激素里没有，没硬塞。
- 三条争议项（睾酮与攻击性的因果方向、催产素「道德分子」的过度解读、皮质醇与抑郁的共病混杂）在 `EVIDENCE.md` 里标了 C 并写了理由。
- 一句话识别是词表计数，不是分类模型；认不出就返回 `null`，不猜。

## 7. 心情细化与精神状态层（v0.2）

18 种心情（四个象限各 4 个 + 内疚/羞愧）：calm、content、drowsy、affectionate、happy、excited、proud、eager、sad、lonely、tired、bored、anxious、angry、frustrated、guilty、ashamed、overwhelmed。

**累积负荷**：`load += loadRate(mood) * intensity/100 * (1 - protect/200) * dt/3600`，24 小时无输入时按 τ=86400s 回落。负性心情 rate 1–7 / 小时（难过/孤独 5、焦虑 6、过载 7），正性 −1 ~ −4。

**精神状态**（三档，全部标「示意」，不是诊断）：
- 抑郁样：`load ≥ 85` 且近 60 分钟负性占比 ≥ 0.8；退回 `load < 55 且占比 < 0.5`
- 焦虑样：`load ≥ 75` 且占比 ≥ 0.7；退回 `< 50`
- 精神病样：`sensitization ≥ 85` 且 `load ≥ 90`；退回 `sens < 60 且 load < 70`

**敏化**：高唤醒负性心情每 10 分钟 +0.3，7 天半衰（τ=604800s）——长期反复应激会抬高后续反应。

**保护措施**：睡觉 / 社交 / 运动 / 正念，日上限 15/9/12/8，每次 +5/+3/+6/+4，τ=3 天衰减；保护值同时压低负荷增速（除以 `1 - protect/200`）。

**与内分泌的接口**：负荷与状态通过 `setMental({load, protect, sensitization, state})` 推给 dsh-fatfish-endocrine；它只把状态映射成少量激素偏移（抑郁样：皮质醇 +8、T4 −3、睾酮 −3、瘦素 +3；焦虑样：CRH +5、ACTH +4、肾上腺素 +5；精神病样：多巴胺 +12、皮质醇 +4），并用负荷压平皮质醇昼夜振幅（`1 - load/250`），不做病程模拟。

**边界**：这段只影响语气与文字风格；拒绝、权限、不可逆动作的判定不读取本段。精神状态的标签一律带「示意」，文档与面板都不称诊断。

## 8. 自判与主人覆盖（v0.3）

**情绪由肥鱼自己判断，不从激素反推。** 注入段只写「心情 / 身体状态（负荷与保护）/ 语气建议」，不含任何激素名和数值；也明确写了「不要从激素数值或负荷反推」。激素数值只在面板上给主人看，不进模型上下文。

三种来源：

| 来源 | 入口 | 行为 |
|---|---|---|
| `self` 自判 | 工具 `fatfish_mood(action='judge', mood, intensity, reason)` | 限速 10 分钟一次；与当前心情相同且差 <10 点算死区，拒写；不锁 |
| `owner` 主人 | 面板点格子 / 工具 `set` / 路由 `set` | 立即生效并**上锁**，此后自判被拒，直到 `unlock` 或 `reset` |
| `infer` 词表 | 工具 `infer` + `apply=true` | 辅助识别（`scoreText`），不自动应用；锁着时同样被拒 |

**防自激**：①自判限速 600 秒；②死区 10 点；③主人锁优先；④链路单向——心情改变激素，但没有任何代码把激素读回来改心情。

**重置**：`reset` 把心情回平静、负荷/保护/敏化归零、解除锁定、清空判断记录；面板上有「重置」按钮，锁定时额外出现「解锁」。

**为什么不做成「激素决定心情」**：那样会变成数值驱动的假情绪，且会形成「判→改→激素变→再判」的正反馈。现在的闭环是：情境 → 肥鱼自己判断心情 → 心情改激素与语气 → 激素影响身体状态的表现，但判断情绪时不读激素。

**工具输出同样脱敏**：`fatfish_mood` 返回的 `endocrine` 只有 `{ connected, applied }`（接没接上、实际生效几条），不再带 `adj` 的激素名与数值；要看实际偏移只有面板那一侧。这样「肥鱼看不到自己的内分泌」不靠人自觉，而是接口层就拿不到。