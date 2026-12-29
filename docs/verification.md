# 复验记录

复制题面、inputs 和源码至临时空目录，排除 .git、node_modules、dist 和 evidence。按 [README](../README.md) 安装、构建、运行单测和端到端测试。离线页面 SHA-256 与原工作区构建逐字节一致。可用 `shasum -a 256 reference/dist/index.html` 复核。

[命令输出](../evidence/verification.txt) · [退出码及成品摘要](../evidence/test-results.json) · [浏览器数据](../evidence/performance.json)

Node.js 26.13.1、npm 11.20.0。npm ci 出现关于 esbuild 和 fsevents 安装脚本的提示，命令退出码为 0。浏览器由 playwright-core 启动，支持软件 WebGL，DPR 为 1。触控使用 Chrome 模拟和合成手势，未使用实体手机或平板。FPS 按绘制回调时间差计算，结果只代表本次环境。

| 复核范围 | 实测与证据 |
|---|---|
| R1 | [球棍](../evidence/initial-1440.png)、[空间填充](../evidence/fill.png)。5 项单测包含分组刚性与连接度。|
| R2 | 鼠标与模拟触控均改变了相机、保持坐标不变。[侧面](../evidence/side.png)、[轴向](../evidence/axial-60.png)。 |
| R3 | 微调、118° 吸附、播放暂停及 2× 通过。点击刻度检验 [0](../evidence/axial-0.png) / [60](../evidence/axial-60.png) / [120](../evidence/axial-120.png) / [180](../evidence/axial-180.png) / [240](../evidence/axial-240.png) / [300](../evidence/axial-300.png) / [360](../evidence/axial-360.png) 度。 |
| R4 | [反向观察](../evidence/reverse.png)与 444 项投影方向复核。最大角差约 8.26×10⁻⁷°，最大键长相对误差约 4.91×10⁻¹³，闭环偏差约 2.52×10⁻¹⁶ Å。 |
| R5 | 三维编号和投影双向选择 8/8。另用实际球面拾取 H1，并在反向重叠时分别选 H4 与 H1。 |
| R6 | [练习画面](../evidence/lesson.png)。完成四项练习，验证暂停与继续、满圈结束和复位。 |
| R7 | [1920](../evidence/initial-1920.png)、[1440](../evidence/initial-1440.png)、[1024](../evidence/initial-1024.png)、[390](../evidence/initial-390.png) 四种宽度的镜头自转均测得约 60 FPS，页面异常与外部 HTTP 请求均为 0。 |

[原始场景与 SVG 采样](../evidence/samples.json) · [296 行坐标](../evidence/coordinates.csv) · [误差报告](../evidence/geometry-report.json)

浏览器测试从实际网格与 SVG 变换矩阵取数，独立校验器 [check.mjs](../reference/tests/check.mjs) 不调用应用几何函数。已有样本可在 reference 目录离线复算，执行 `node --input-type=module -e "import {audit} from './tests/check.mjs'; import {readFileSync} from 'node:fs'; audit(JSON.parse(readFileSync('../evidence/samples.json')))"`。这将覆盖 CSV 和误差报告。

自动测试未覆盖所有浏览器的全屏授权、设备字体或视觉裁切。请按 rubric 目视复核截图，在目标设备试一次全屏与速度循环。
