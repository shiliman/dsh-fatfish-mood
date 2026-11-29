# dsh-fatfish-mood

肥鱼的心情层。选一个心情，或让它从一句话里认；心情按文献参数折成一组激素偏移，交给 `dsh-fatfish-endocrine` 慢慢生效（τ 30–1800 秒）。只改说话方式与激素水平，**不碰拒绝、权限、不可逆动作的判定**。

- 18 种心情：平静 / 满足 / 困倦 / 亲密 / 开心 / 兴奋 / 自豪 / 期待 / 难过 / 孤独 / 疲惫 / 无聊 / 焦虑 / 生气 / 烦躁 / 内疚 / 羞愧 / 崩溃
- 持续负面情绪会累成「负荷」，负荷 + 敏化到阈值时进入抑郁样 / 焦虑样 / 精神病样状态（全部标示意，不是诊断）
- 保护措施：睡觉 / 社交 / 运动 / 正念，每个有日上限，能把负荷压下去
- 参数来源：PubMed 两轮检索（33 + 41 条）+ 分级（A meta/RCT、B 单项实验、C 机制推断），见 `EVIDENCE.md`
- 面板：右侧栏「心情」标签；设置页「肥鱼心情」
- 工具：`fatfish_mood(action='get'|'list'|'set'|'clear'|'infer')`
- 默认不注入提示词（`injectPrompt: false`）

## 装

```
plugin_manager install_bundle target=link:<这个目录>
```

需要先有 `dsh-fatfish-endocrine`（没有也能装，面板会显示「未连上内分泌」）。

## 自检

```
node test/selfcheck.mjs
```

期望 `SELF-CHECK PASS pass=69 fail=0`。

## 文档

- `docs/DETAIL.md`：数据流、路由、工具、面板、安装卸载、已知限制
- `EVIDENCE.md`（仓库根）：每条参数的来源、换算口径、不确定性清单
- `mood-hormone-map.json`：参数表本体

