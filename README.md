# 千星音效台 · Miliastra SFX Search

**[打开在线音效台](https://audio.070077.xyz/) · [下载单文件试听页](https://github.com/duduk233/miliastra-sfx-search/releases/latest/download/miliastra-sfx-search.html)**　·　[版本记录](https://github.com/duduk233/miliastra-sfx-search/releases)

搜千星奇域 7.3 的 2047 条音效，试听、找相似、复制编号。下载 HTML 后用浏览器打开即可，无需安装依赖或配置 API Key。

## 在 DSH 或 Codex 中使用

直接说「帮我找三条两秒以内的破盾音效，明亮一点，附上试听链接」，或「找几条和 50208 相似的按钮音」。宿主模型理解自然语言并调用本机搜索，网页仍使用关键词。无需额外的大模型 API。DSH 选插件，Codex 在市场和独立 Skill 两种方式中选一种即可。

### DeepSeek Harness

从旧版 GitHub 安装包升级时，在原 profile 重新运行下面的命令，切换到 npm 最新版。插件包名为 `dsh-plugin-miliastra-sfx-search`。在已安装 DSH 和 pnpm 的环境执行以下命令，然后重启对应 profile。Web 用户把 desktop 换成 web。

```sh
dsh plugin --profile desktop add dsh-plugin-miliastra-sfx-search@latest
```

[npm 包主页](https://www.npmjs.com/package/dsh-plugin-miliastra-sfx-search) · [GitHub 备用安装包](https://github.com/duduk233/miliastra-sfx-search/releases/download/v1.4.1/dsh-plugin-miliastra-sfx-search-1.4.1.tgz)

请使用桌面应用附带的 CLI。DSH Desktop 0.4+ 需先打开应用初始化 `desktop` profile，再完全退出桌面应用后执行 `dsh plugin --profile desktop ...`；如果全局 dsh 提示 desktop 由 Electron 管理，macOS 上可将命令开头的 `dsh` 换成 `"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"`。支持会话界面的版本会在回复下方显示音频控件，点击后才加载 MP3。可复制编号或点编号进入音效台。无卡片的宿主仍可使用返回的链接。

插件同时注册 `miliastra_sfx_search` 工具和 `miliastra-sfx-search` 指引。示例参数为 `{"query":"破盾","prefer":["明亮"],"maxMs":2000,"limit":3}`。query 为关键词或编号，referenceId 可选作相似搜索，prefer 为偏好，maxMs 是整段时长上限。工具返回匹配词、编号、时长、音效台链接和试听直链。卸载命令为 `dsh plugin --profile desktop remove dsh-plugin-miliastra-sfx-search`。

DSH 多轮筛选可先传 `previewOnly: true`，最后只传 `{"ids":["40196","50208"]}` 展示所选顺序。卡片只保留本轮最后一次非空展示，不会自动播放。

### Codex 自定义插件市场

```sh
codex plugin marketplace add duduk233/miliastra-sfx-search
codex plugin add miliastra-sfx-search@miliastra-sfx
```

重新打开 Codex 后，使用 `$miliastra-sfx-search` 或描述选音需求。此仓库提供自定义市场入口，不代表已上架官方目录。Codex 使用本地搜索脚本和音效台链接，内联播放器是 DSH 客户端功能。

### 独立 Skill

[下载 Skill 压缩包](https://github.com/duduk233/miliastra-sfx-search/releases/download/v1.4.1/miliastra-sfx-search-skill.zip)，将解压出的 `miliastra-sfx-search` 目录放入 `~/.codex/skills/`，新开会话后可用 `$miliastra-sfx-search` 调用。也可直接复制本仓库 `skills/miliastra-sfx-search` 目录。需要 Node.js，两个包都内置相同的离线索引，不包含音频。在线试听使用 oss.070077.xyz，从 1.3.1 起，索引可独立更新。

[给 ugc-tool 维护者的中文标注合并指南](docs/ugc-tool.md)

## 搜索范围

这里专注千星奇域的现有音效，提供拟声、情绪、风格、用途、音色等标签及相似搜索。若要同时查特效和背景音乐，参见 [原作者的多素材 DSH 插件](https://github.com/xiaomoL444/ugc-asset-search-dsh-plugin) 和 [Codex 分发仓库](https://github.com/xiaomoL444/ugc-asset-search-codex-skill)。两者的工具名与本项目不同。

## 第一次使用

1. 在「全部音效」输入「开宝箱」「破盾」或编号 50208，点 ▶ 试听。
2. 点候选右侧的「找相似」。试听参照音效后，试着把「厚重」向右拖一点，比较下面的候选。
3. 找到合适的素材后，点「复制」取得音效编号。回到「全部音效」会恢复之前的关键词。

滑杆筛选已有素材，不修改音频。数值表示相对参照的目标变化量，方向用于筛选，幅度用于排序。听感来自声学估算与标注规则，不能保证主观感受一致。输入完整编号时会暂时跳过参照和滑杆，便于直接定位。

## 搜索示例

| 输入 | 用途 |
| --- | --- |
| `按钮 清脆` | 空格分隔的词须同时匹配 |
| `脚步 -金属` | 排除带金属描述的结果 |
| `情绪:紧张 心跳` | 限定情绪标签 |
| `拟声:咻 弓箭` | 用拟声词辅助查找 |
| `用途:破盾` | 只匹配用途 |
| `卡点:零前摇 破盾` | 筛选无前摇瞬发的破盾音效 |
| `场景:篝火` | 按具体适用场景查找 |
| `玻璃破碎` | 展开为「玻璃 碎裂」，也会找到听感相似的素材 |

还支持声源、动作、材质、听感和风格，每条结果可展开查看多层听感详述、对帧卡点包络与适用场景建议。普通关键词也会匹配用途、联想。部分常见说法有别名，其余查询按文字匹配。遇到空结果可拆词或减少条件。

## 音源与数据

搜索在本地运行。在线模式下，点击播放会向本站音源 `oss.070077.xyz/audio/<id>.mp3` 请求对应的 MP3，网络和音源可用性会影响播放。可选择自己的本地目录，文件按编号命名，例如 `50208.mp3`。本地模式不上传文件，缺少文件会提示，可点「切回在线」。部分移动浏览器不支持目录选择。

本项目为非官方独立检索工具。目录编号、名称及原始素材来自 [xiaomoL444/ugc-tool](https://github.com/xiaomoL444/ugc-tool) 的 SoundEffectPlayer。仓库与发布文件均不含原始音频，不授予原始素材的使用或再分发权限。声学指标由波形分析得到，听感关键词与建议用途结合模型听辨和规则生成。本轮对全部 2047 条音效完成了 48kHz 双声道全段原生盲听、多层听感详述、对帧卡点包络、适用场景与八维结构化标签重构。摘要和描述记录真实听感，类比和建议用途仅供选材参考，不能据此确定实际声源或发声动作。标注可能有误，欢迎在 [Issues](https://github.com/duduk233/miliastra-sfx-search/issues) 附上编号和实际听感。

## 本地开发

使用 Node.js 22.18+，无需安装 npm 依赖。在仓库根目录运行以下命令。

```sh
npm test
npm run build
npm run search -- '{"query":"挥剑","limit":5}'
npm run search -- '{"referenceId":"50208","query":"按钮","adjustments":{"weight":15,"tail":-10},"limit":5}'
```

浏览器打开生成的 `.packages/miliastra-sfx-search.html`，或运行 `wrangler dev` 预览在线版。源文件 `web/index.html` 是模板。核心接口在 `src/engine.ts`，使用 `createEngine(rows, extras)` 载入 `data/sound-v2.json` 和 `data/acoustic.json`。相似度综合听感、声学与名称标签，权重为 40%、25%、35%。支持 9 项相对调整，包含明亮度、厚重感、尖锐度、冲击力、弹性、密度、起音、尾音和时长。


## 更新索引

在线音效台、DSH 和独立 Skill 从 [OSS 版本清单](https://oss.070077.xyz/audio/catalog-v1.json) 获取游戏版本、条数及 SHA-256。浏览器通过同域 Worker 获取数据，DSH 和 Skill 直接访问 OSS。每次打开在线页面或调用工具时，如果缓存已满 6 小时，就检查清单。长时间打开的网页需刷新。只下载有变化的合并索引，校验完才替换缓存。搜索词不随请求发送。

浏览器使用 Cache Storage，Node.js 在 `$XDG_CACHE_HOME/miliastra-sfx-search`（默认 `~/.cache/miliastra-sfx-search`）缓存。更新失败会继续用已验证缓存或发布时快照。设置 `MILIASTRA_SFX_OFFLINE=1` 可让插件和 Skill 仅用内置快照。单文件 HTML 始终使用构建时快照。

第三方工具也可直接读取 [原始标签](https://oss.070077.xyz/audio/sound-v2.json) 和 [声学特征](https://oss.070077.xyz/audio/acoustic.json)。这两个固定地址可能有 CDN 延迟。需要数据一致时，请读取清单后取同目录的 `catalog-<sha256>.json`，校验响应正文的 SHA-256，再将 JSON 解析为 `[rows, extras]`。浏览器跨域使用时请通过自有后端转发。

### 维护者发布数据

更新 `data/sound-v2.json`、`data/acoustic.json` 和 `data/game-version.txt` 后，先运行 `npm run catalog:build` 验证和打包。配置有目标桶写权限的 Wrangler，设置环境变量 `R2_BUCKET` 后执行以下命令。

```sh
npm run catalog:publish
```

脚本先上传按摘要命名的完整数据和两个固定地址文件，最后更新清单。更新兼容数据无需发 npm 包或部署网站。保留旧摘要文件，避免仍缓存旧清单的客户端拉取失败。回滚时从已知良好的数据版本重新发布清单和数据。

更新仓库内的离线快照或搜索引擎后，运行 `npm run build:skill` 并提交生成文件，再运行 `npm test`。运行 `npm run pack:tools` 生成 DSH 安装包。网站部署执行 `npm run build` 和 `wrangler deploy`。自建部署请调整 wrangler.jsonc、web/worker.js 及共享加载器中的域名。
