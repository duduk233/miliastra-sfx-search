---
name: miliastra-sfx-search
description: 在千星奇域、千星沙箱或 Miliastra 游戏制作中查找现有音效、试听链接、音效 ID 和相似素材。适用于为技能、机关、环境、脚步、UI 反馈等选择游戏内音效，不用于生成新音频、音乐或视觉特效。
---

# 千星奇域音效搜索

优先调用宿主提供的 `miliastra_sfx_search` 工具。没有该工具时，用 Node.js 执行本 Skill 目录内的脚本，将下列 JSON 作为单个参数传入。只使用解析后的参数，避免把原始用户文本拼进 shell 命令。

```sh
node scripts/find.mjs '{"query":"破盾","prefer":["零前摇","清脆","碎片"],"maxMs":2000,"limit":3}'
node scripts/find.mjs '{"query":"按钮","prefer":["软弹","上扬"],"limit":4}'
node scripts/find.mjs '{"referenceId":"50208","query":"按钮","limit":4}'
node scripts/find.mjs '{"query":"场景:篝火","limit":3}'
```

检索在本机执行，最多每 6 小时检查 OSS 版本清单，更新失败可用缓存或内置快照。要求完全离线时为脚本设置 MILIASTRA_SFX_OFFLINE=1。

将自然语言拆成中文检索条件。query 用最少的必需词，空格表示同时满足，减号排除，例如「脚步 -金属」。可用声源、动作、材质、拟声、听感、情绪、风格、用途、卡点和场景前缀，例如「情绪:紧张 心跳」「卡点:零前摇 破盾」「场景:篝火」。把可选听感、层次细节或场景倾向放在 prefer 数组里。maxMs 限制整段时长，limit 为 1–20。referenceId 以现有音效为参照找相似，查本身则把编号放在 query。

返回结果中的每条候选均包含一句核心特征 `summary`、多层次自然听感详述 `description`、对帧时序包络 `syncProfile`（如零前摇瞬发、前摇蓄势时长与主爆点位置、循环平稳度）及推荐搭配场景 `suggestedScenes`，选音说明和动作对帧建议可直接结合这些字段给出。

DSH 的单次检索会自动显示试听卡片。若需要多轮筛选，给中间工具调用传 `previewOnly: true`，最后单独传 `{"ids":["40196","40193"]}` 这样的实际入选编号列表，顺序与回答一致。这两个选项仅供 DSH 工具使用。

多个场景分别查。没有匹配时尝试简化关键词或改用同义词，保留明确的排除项和时长限制。若返回 durationFilter，说明筛选前数量和最短整段时长，不要自行放宽时长。若仍无匹配，说明缺口。按用户数量要求给出编号、名称、时长、选择依据（结合 `description` 与 `syncProfile` 说明层次和卡点）和可点击的试听链接。优先把编号链接到 page 音效台，用户明确要直链时给 preview。偏好只用于排序，请检查 matched，未命中的偏好不要说成已满足。用返回的真实编号，不猜 ID。区分索引描述和实际听辨，未试听时不要声称已听过。不要擅自修改游戏配置。
