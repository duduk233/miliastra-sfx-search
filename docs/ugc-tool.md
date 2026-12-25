# 将中文音效标注合并到 ugc-tool

[音效标注](../data/sound-v2.json) · [原始 MP3 的 SHA-256](../data/source-sha256.json) · [合并脚本](../scripts/merge-ugc.mjs) · [在线试听](https://audio.070077.xyz/?id=50208)

以千星奇域 7.3 的 2047 条音效为基线。保留原 ID，补充声源、动作、材质、拟声、听感、情绪、风格、用途、对帧卡点与适用场景。2047 条全部按 48kHz 双声道全段原生盲听并结合原始名称与声学特征核验，情绪及用途为建议。例子可看 [50208 的按钮声](https://audio.070077.xyz/?id=50208)。

## 先试中文搜索

1. 用 ID 和原始 MP3 的 SHA-256 同时匹配。跳过哈希缺失或变化的音效。
2. 只在已有的简体中文详情后追加摘要、标签及用途。保留 Qwen 原始描述、不增加翻译键、不写入其他语言。联想字段不当作确定的声源。
3. 在本仓库根目录运行以下命令。输入应为同一代 SoundEffectPlayer 导出文件，输出路径必须尚不存在。

```sh
node scripts/merge-ugc.mjs /staging/SoundEffectPlayer/features.json /staging/SoundEffectPlayer/i18n/zh-cn.json candidate.json
```

7.3 本地快照可追加 2045 条。50870 和 50908 缺旧音频哈希，需要先复核、补元数据。脚本遇到相同补充行会跳过。先看差异，再将候选词典放到测试副本的 i18n/zh-cn.json，保留原件。

## 重建与验证

在 ugc-tool 的测试工作区使用同代身份目录和五语词典，重新编译 features.json 与校验信息。以下命令依据 [0eba434 的导出工具](https://github.com/xiaomoL444/ugc-tool/blob/0eba434/scripts/export-ai-asset-features.cjs)，会更新测试副本。

```sh
node scripts/export-ai-asset-features.cjs --reindex /staging/SoundEffectPlayer/features.json --identities /staging/asset-identities.json
```

按原发布流程同步相关词典、索引、版本与缓存标记。用新缓存同步目录，检查「破盾」「按钮 啵」「紧张 心跳」和编号 50208 的详情。若旧插件仍按原格式检索详情，可直接评估增益。需要独立的情绪、用途等筛选时，还要在生成端和检索端增加字段映射，新增词典键需满足五语验证。

本仓库的 JSON 是标注数组，不能直接覆盖上游 features.json。仅合并详情也不会自动移植本工具的别名、排序和滑杆逻辑。
