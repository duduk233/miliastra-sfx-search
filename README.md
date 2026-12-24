# 千星音效台 · Miliastra SFX Search

**[下载单文件试听页](https://github.com/duduk233/miliastra-sfx-search/releases/latest/download/miliastra-sfx-search.html)**　·　[版本记录](https://github.com/duduk233/miliastra-sfx-search/releases)

搜千星奇域 7.3 的 2047 条音效，试听、找相似、复制编号。下载 HTML 后用浏览器打开即可，无需安装依赖或配置 API Key。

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
| `玻璃破碎` | 展开为「玻璃 碎裂」，也会找到听感相似的素材 |

还支持声源、动作、材质、听感和风格。普通关键词也会匹配用途、联想。部分常见说法有别名，其余查询按文字匹配。遇到空结果可拆词或减少条件。

## 音源与数据

搜索在本地运行。在线模式下，点击播放会向上游的 `oss.xiaomol444.xyz` 请求对应的 MP3，网络和上游可用性会影响播放。可选择自己的本地目录，文件按编号命名，例如 `50208.mp3`。本地模式不上传文件，缺少文件会提示，可点「切回在线」。部分移动浏览器不支持目录选择。

本项目为非官方独立检索工具。目录编号、名称和在线试听来源于 [xiaomoL444/ugc-tool](https://github.com/xiaomoL444/ugc-tool) 的 SoundEffectPlayer。仓库与发布文件均不含原始音频，不授予原始素材的使用或再分发权限。声学指标由波形分析得到，听感关键词与建议用途结合模型听辨和规则生成。2022 条按全段听辨，25 条较长素材抽听首中尾。标注可能有误，欢迎在 [Issues](https://github.com/duduk233/miliastra-sfx-search/issues) 附上编号和实际听感。

## 本地开发

使用 Node.js 22.18+，无需安装 npm 依赖。在仓库根目录运行以下命令。

```sh
npm test
npm run build
npm run search -- '{"query":"挥剑","limit":5}'
npm run search -- '{"referenceId":"50208","query":"按钮","adjustments":{"weight":15,"tail":-10},"limit":5}'
```

浏览器打开生成的 `.dist/index.html`。源文件 `web/index.html` 是模板。核心接口在 `src/engine.ts`，使用 `createEngine(rows, extras)` 载入 `data/sound-v2.json` 和 `data/acoustic.json`。相似度综合听感、声学与名称标签，权重为 40%、25%、35%。支持 9 项相对调整，包含明亮度、厚重感、尖锐度、冲击力、弹性、密度、起音、尾音和时长。
