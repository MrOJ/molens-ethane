# MOLENS · 乙烷构象实验室

**分子结构 · Visual Coding 3D 场景 · 困难**　｜　[在线体验](https://mroj.github.io/molens-ethane/) · [下载完整题包](https://github.com/MrOJ/molens-ethane/archive/refs/heads/main.zip)

一个可交互的化学课堂题例。先点「轴向」和「编号」，再点「重叠式」。看起来只剩三个氢的位置，实际还有六个氢。试试分别点选投影上方的 H1 和 H4，再切换到侧面看它们的位置。

![乙烷与纽曼投影](evidence/initial-1440.png)

## 四部分

| 角色 | 入口 | 用法 |
|---|---|---|
| 原始需求 | [brief.md](brief.md) | 两轮教学委托，R1–R7 |
| 输入素材 | [inputs](inputs/) | 原子坐标、键表、构象约定、三张 SVG 参考图 |
| 参考成品 | [reference](reference/) | 完整源码、锁文件、测试与单文件网页 |
| 验收标准 | [rubric.md](rubric.md) | 每行独立回答是或否，附复核方法 |

独立出题时只发放前两项。另附[来源及授权](provenance.md)、[第三方声明](THIRD_PARTY_NOTICES.md)、[设计演进](docs/design-evolution.md)、[架构](docs/architecture.md)、[数学约定](docs/geometry.md)和[复验记录](docs/verification.md)。

## 运行

解压后用支持 WebGL 2 的现代浏览器打开 **reference/dist/index.html** 即可。离线成品不需要账号、服务端、网络、Node.js 或安装插件。若浏览器禁用了 WebGL 2，请先启用图形加速并重启。手机上也可打开在线版，向下滑到投影区。

从源码重建需保留同级 inputs 目录。建议使用 Node.js 22.12+ 或本次复验环境 Node.js 26.13.1、npm 11.20.0。首次安装需访问 npm 仓库。

```sh
cd reference
npm ci --no-audit --no-fund
npm run build
npm test
npm run preview -- --host 127.0.0.1
```

访问终端打印的本地地址。开发模式使用 `npm run dev`。单测不依赖浏览器。另开终端进入 reference 执行 `npm run test:e2e` 可对构建后的离线文件运行交互测试并重写 evidence 中的截图和测量值。该测试需已安装 Chrome，默认使用 macOS 的 Google Chrome。其他环境用 CHROME_PATH 指向本机 Chrome 可执行文件，例如 `CHROME_PATH=/usr/bin/google-chrome npm run test:e2e`。请在副本中运行以保留原始验收记录。

## 操作

- 拖动空白或模型环绕，滚轮或双指缩放。「自由」恢复默认观察方向。「轴向」与投影观察端一致。「侧面」便于区分两端。
- 进度条按 1° 调整，松手靠近 60° 倍数会吸附。点击刻度或 ± 可精确定位。演示速度按 1×、2×、0.5× 循环。相机自转和键旋转分别控制。
- 点球、编号、投影 H 或前后端图例进行定位。再次点选取消。轴向重合时可用错开的编号或内外圈标记。球体为示意半径，投影仅用方向表达构象。
- 右上角可打开引导实验、说明和全屏。窄屏可滚动查看所有控制。复位会退出当前练习。

本题使用理想化几何，未模拟真实分子动力学、能量或实验数据。
