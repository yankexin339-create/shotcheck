# 镜序 / ShotCheck

An offline storyboard continuity linter for directors, animators and small production teams. 中文界面，免费、离线、无账号、不上传数据。

**Version 0.1.0 (initial public preview).** This project checks *declared* shot metadata, not the actual video or the script's artistic quality. It doesn't claim AI perception, and intentionally never sends your project to a service.

## 快速使用

1. 下载并解压完整文件夹，双击 `index.html`（需要把 `checker.js` 与 `app.js` 放在同一目录）。
2. 载入原创示例，点击“运行检查”。示例确实有一处时码重叠和两个状态变化。
3. 填镜头编号、场景、开始/结束秒数、人物画面位置和道具状态。人物/道具分别每行写“名称=状态”。连续镜头使用“连续”；有意换轴、跳时或换景选择相应类型并说明。
4. 修改后重新检查；导出镜头 JSON 才能保存修改（不自动保存）。导出报告可供人工审片。

## Checks / 检查规则

| Level | Rule |
| --- | --- |
| Error | Invalid format, duplicate/missing shot ID, missing scene, invalid start/end, overlap, invalid transition/state map |
| Warning | Timeline gap, a cut/reset without reason, scene change marked continuous, actor position or prop state changes within consecutive shots |
| Info | Previously declared actor or prop not declared in next continuous shot; omission is not disappearance |

Time is measured in decimal seconds; overlapping/gapped adjacent shots are compared with 1ms tolerance. Same name means same entity; use stable names and consistent screen-axis conventions. Position/state changes are *review clues*, not proof of an error. Explicit cut/reset suppresses adjacent state comparisons but not time checks; the reason remains a manual review item. No video, lip sync, image understanding, text extraction, or safety certification in v0.1.0.

## Data format

```json
{"shots":[{"id":"S01","scene":"A01","start":0,"end":4,"transition":"reset","actors":{"actor":"screen left"},"props":{"envelope":"sealed"},"reason":"opening"}]}
```

Required fields: id, scene, start, end, transition (continue/cut/reset), actors, props. reason is optional, but expected for cut/reset after the first shot. The web import accepts up to 1000 shots and a 2MB JSON file. The UI state editor reserves newline and '=' in names, and newline in values. The first example is deliberately flawed; resolved.json is a clean control.

## Development

No runtime dependencies. Use any current browser to open index.html. Node 22+ for standard-library tests:

```sh
node --test tests/*.test.js
```

The test suite checks the same checker.js code loaded by the web UI, plus app.js in a minimal DOM test double (not a real browser). Real Chromium smoke test remains pending because the build environment has no runnable browser binary. Before a public release, open the tool in a real desktop browser and test import/export, edit/check and keyboard navigation. Add tests for every new rule. See CONTRIBUTING.md for how to report issues and MAINTENANCE.md for the planned maintenance policy. Do not submit real unreleased scripts or private production files to public issue trackers.

License: MIT. No third-party artwork, sound or private production assets are included. The initial implementation was AI-assisted and is an early-stage project; actual adoption and feedback have not yet been established.
