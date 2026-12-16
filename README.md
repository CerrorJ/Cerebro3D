<div align="center">
  <img src="public/brand/cerebro3d-mark.svg" alt="Cerebro3D Logo" width="64" height="64" />
  <h1>Cerebro3D Studio</h1>
  <p><strong>开箱即用的浏览器端 Web3D 创作、棚拍布光与交互交付工作台</strong></p>
  <p>
    无需安装重型客户端，在浏览器中完成从 <strong>3D 建模布景 → 物理材质与三点布光 → 关键帧与无代码交互 → 多格式交付上线</strong> 的完整创作闭环。
  </p>
  <p>
    <a href="https://cerebro3d.cerror.cn/"><strong>在线体验 Live Demo</strong></a>
    ·
    <a href="#核心产品能力">核心能力</a>
    ·
    <a href="#内置场景大模型与案例">官方案例</a>
    ·
    <a href="#快捷键速查">快捷键</a>
    ·
    <a href="#本地开发与部署">本地运行</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/React-18-1c1f25?style=flat-square&logo=react&logoColor=61dafb" alt="React 18" />
    <img src="https://img.shields.io/badge/Three.js-r158-1c1f25?style=flat-square&logo=threedotjs&logoColor=ffffff" alt="Three.js" />
    <img src="https://img.shields.io/badge/TypeScript-5-1c1f25?style=flat-square&logo=typescript&logoColor=3178c6" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-5-1c1f25?style=flat-square&logo=vite&logoColor=ffd62e" alt="Vite" />
    <img src="https://img.shields.io/badge/License-MIT-1c1f25?style=flat-square" alt="MIT License" />
  </p>
</div>

---

## 为什么做 Cerebro3D？

传统 3D 软件（Blender / C4D / KeyShot）上手门槛高、文件难以在网页端直接交付；而轻量 Web3D 预览器又往往只能“看”不能“改”。**Cerebro3D Studio** 面向设计师、独立开发者与前端团队，参考 Spline、Blender 与 Sketchfab 的成熟工作流，在浏览器里提供克制、专业、零干扰的 **Neutral Dark Studio** 3D 创作体验：

- **产品与电商视觉展示**：拖入模型、套用三点棚拍光与镜面展台，一键导出 2x/4x 透明底产品图、360° 转盘视频（WebM）或 iOS AR 实景模型（USDZ）。
- **品牌营销与交互落地页**：制作 3D 立体文字 / SVG Logo 倒角模型，配置点击/悬停无代码动画、多配色 SKU 变体与 3D 热点标注，一键导出单文件独立 HTML 或 React Three Fiber 代码。
- **工业设计与模型审阅**：支持 PBR / 素模 / 线框 / 法线 / UV 棋盘格五种检视着色模式、孤立查看、空间两点测距、剖切爆炸视图与 WebGL 性能体检优化。

---

## 核心产品能力

### 1. 全屏渲染画布与悬浮工作室 HUD
- **恒定全屏 3D 舞台**：WebGL 画布占满 `100vw × 100vh`，顶部工具栏、左侧场景大纲、右侧上下文检查器与底部抽屉以深色毛玻璃浮岛悬浮呈现，拖拽或折叠面板对 3D 渲染零抖动、零重绘。
- **高效视口交互**：支持 `W/E/R` 变换 Gizmo、`X` 世界/本地坐标系切换、`Shift+点击` 视口多选、视口右键上下文菜单、对象锁定防误选与 `/` 键一键孤立查看。
- **专业检视工具**：
  - **5 种着色模式**：PBR 实景 / 纯白素模（Clay）/ 全局线框（Wireframe）/ 法线视图（Normal）/ UV 棋盘格。
  - **相机机位书签**：保存多个构图机位，一键平滑飞镜切换或自动巡游播放。
  - **3D 热点标注 & 空间测距**：点击模型表面打编号热点（绑定说明与专属机位），支持两点实时测距标尺。
  - **全局命令面板（`Ctrl+K`）**：键盘快速搜索并执行创建物体、切换材质/HDRI/着色模式与多格式导出。

### 2. 建模、资产库与拖放导入
- **多格式视口直拖导入**：直接将本地 `.glb / .gltf / .obj / .fbx / .stl / .ply / .zip` 文件拖入画布即可加载（内置本地 Draco & Basis 解码器）。
- **参数化几何与高级建模**：
  - 所有基础几何体支持动态参数滑块实时重建，同时保留原材质。
  - **3D 立体文字 & SVG Logo 挤出**：支持中英文文字与 `.svg` 矢量图一键倒角（Bevel）挤出为 3D 模型。
  - **阵列 / 散布 & 布尔运算 (CSG)**：支持线性阵列、环形阵列、随机散布，以及纯前端 BSP 布尔并集 / 差集挖孔 / 交集运算。
- **实时 3D 棚拍缩略图资产库**：覆盖基础几何、多部件组合道具、立体文字/SVG、独立光源与 12 套物理材质球，离屏渲染真实 3D 缩略图且用完即释放显存。

### 3. 物理材质、棚拍光影与电影级后期
- **完整 `MeshPhysicalMaterial` 通道**：支持金属度、粗糙度、双层清漆（Clearcoat）、真玻璃光学折射（Transmission / IOR / Thickness）、织物绒面（Sheen），内置 12 套预设材质与离线程序化 PBR 纹理贴图生成器。
- **物理校准灯光与环境系统**：
  - 内置 5 套一键布光预设（标准三点棚拍 / 暖调展厅 / 赛博霓虹 / 自然晴昼 / 戏剧低暗调），大纲光源节点真联动，并支持添加可拖拽的独立点光/聚光/面板灯与 3D 灯光辅助器（Light Helper）。
  - 支持 4 套内置程序化 HDRI 环境贴图，以及**柔和接触阴影**与**半磨砂镜面反射展台**。
- **电影级 HDR 后期与天气氛围**：
  - 基于 16-bit `HalfFloatType` + WebGL2 4x MSAA 的后期管线，支持选择性 HDR Bloom 辉光、暗角（Vignette）、电影调色、镜头色散、景深散景（DoF）与真彩色像素风，以及 5 套一键影视后期预设。
  - 实时天气系统支持 3D 倾斜雨丝与地面涟漪、柔和雪景粒子与指数大气雾。

### 4. 动画时间轴、无代码交互与 AI 场景助手
- **双模式动画时间轴**：
  - **多关键帧轨道**：为任意对象在时间轴打点记录位置、旋转、缩放与颜色，**点击橙色关键帧菱形可直接弹出属性面板精确调参或应用快捷动效**，支持缓入缓出 / 线性 / 回弹曲线。
  - **动画剪辑 & 7 套一键预设动画**：完整控制导入 GLB/FBX 模型内置骨骼动画，同时提供 360° 水平旋转、悬浮呼吸、呼吸缩放、左右摆动、环形公转、弹性跳跃、全向翻滚 7 套程序化动画预设。
- **无代码交互状态（States & Events）**：为物体配置点击或悬停触发的目标位姿与颜色变化，切入「预览交互」模式即可直接体验。
- **SKU 变体配置器 & 性能体检**：一键保存/切换多套配色方案；内置资产性能体检报告（三角面、Draw Calls、冗余材质检测）与一键轻量化优化（重算法线、合并重复材质、批量贴地）。
- **AI 自然语言场景助手**：内置离线即用中文造景指令引擎，并可选接入自定义 OpenAI 兼容大模型 API。

### 5. 全链路交付与本地持久化
- **多格式专业导出**：
  - `GLB` / `GLTF` 通用 3D 模型
  - `USDZ`（Apple AR Quick Look 实景模型）
  - `1x / 2x / 4x` **透明背景高清 PNG** 渲染图
  - **6 秒 360° 转盘展示视频**（纯前端 `MediaRecorder` 输出 `.webm`）
  - **单文件独立可分享 HTML 展示页**（内置模型、轨道控制、热点导览与机位切换）
  - **React Three Fiber (`.tsx`)** 生产级代码片段
- **自动保存与资产持久化**：项目快照、外部模型二进制数据（IndexedDB）、机位、热点、交互与关键帧均自动持久化至本地，支持 `.cerebro.json` 导入导出与离开防丢失提醒。

---

## 内置场景大模型与案例

Cerebro3D 内置 **14 套即开即用的官方精选、场景大模型与社区案例**（首页自动离屏渲染真实 16:9 3D 封面），一键即可复刻到编辑器二次创作：

| 类型 | 案例名称 | 核心看点 |
| :--- | :--- | :--- |
| **场景大模型 (GLB)** | **微缩东京街区大场景** (`LittlestTokyo.glb`) | Three.js 经典动画大场景，多层建筑 + 行驶电车 + 自动播放内置动画 + 3 组机位 |
| **场景大模型 (GLB)** | **法拉利 458 超跑展厅** (`ferrari.glb`) | 高精度实车曲面模型 + 顶置柔光灯环 + 半磨砂镜面展厅 + 3 组车展机位 |
| **场景大模型 (GLB)** | **科幻战损 PBR 头盔** (`DamagedHelmet.glb`) | Khronos 官方 4K 工业级 PBR 贴图标杆 + 三点戏剧轮廓光 + 3D 热点 |
| **场景大模型 (GLB)** | **多动作骨骼动画机器人** (`RobotExpressive.glb`) | 内置 Walking / Dance / Wave / Jump 等 10+ 段骨骼动画剪辑 |
| **社区热门** | **赛博雨夜霓虹碑廊** | 双色发光光门 + 选择性 HDR Bloom + 镜面湿地 + 微风夜雨 + 关键帧悬浮 |
| **社区热门** | **等轴测极简桌面工作室** | Spline 风格等轴测桌面 + 发光带鱼屏 + 暖光氛围 + 点击交互 |
| **社区热门** | **浮空极地灯塔岛** | Low-Poly 浮空棱岩岛 + 红白发光灯塔 + 极光星环 + 关键帧浮空 |
| **社区热门** | **光学水晶棱镜美术馆** | IOR 1.62 高折射水晶棱镜 + 光谱背光条 + 镜面展台 |
| **官方精选** | 奢华香氛水晶棚拍 / 概念超跑车漆展厅 / 产品展示台 / PBR 六球材质实验室 / 包豪斯建筑构成 / 空白画布 | 覆盖电商棚拍、车漆清漆、PBR 校准与建筑剖切 |

---

## 快捷键速查

| 快捷键 | 功能 | 快捷键 | 功能 |
| :--- | :--- | :--- | :--- |
| `Q` / `W` / `E` / `R` | 选择 / 移动 / 旋转 / 缩放 | `Ctrl + K` | 打开全局命令面板 |
| `X` | 切换世界 / 本地坐标系 | `Ctrl + S` | 保存项目快照与封面 |
| `F` | 聚焦选中对象 / 适配全部 | `Ctrl + Z` / `Ctrl + Shift + Z` | 撤销 / 重做 |
| `1` / `3` / `7` / `0` | 前视图 / 右视图 / 顶视图 / 透视 | `Ctrl + D` | 复制选中对象 |
| `/` | 孤立查看 / 退出孤立 | `Shift + 点击` | 视口 / 大纲多选对象 |
| `G` | 切换地面网格显示 | `Delete` / `Backspace` | 删除选中对象 |
| `H` | 隐藏 / 显示所有悬浮面板（纯净视角） | `ESC` | 退出当前工具 / 测距 / 标注模式 |

---

## 本地开发与部署

### 环境要求
- Node.js `>= 18`（推荐 `20+`）
- npm `>= 9`

### 运行命令

```bash
# 1. 克隆仓库
git clone https://github.com/CerrorJ/Cerebro3D.git
cd Cerebro3D

# 2. 安装依赖
npm install

# 3. 启动本地开发服务器
npm run dev

# 4. 类型检查与生产构建
npm run build

# 5. 本地预览生产包
npm run preview
```

### 项目目录概览

```text
Cerebro3D/
├── public/
│   ├── brand/                       # 品牌 Logo、Favicon 与应用图标
│   ├── draco/ & basis/              # 本地托管的 Draco 网格与 Basis 纹理转码器
│   └── models/                      # 本地托管的官方 GLB 场景大模型
└── src/
    ├── pages/
    │   ├── HomePage.tsx             # 项目工作区、官方案例与社区画廊、预设资产库
    │   └── ProjectEditorPage.tsx    # 全屏 3D 编辑器主工作台与状态编排
    ├── components/ProjectEditor/
    │   ├── viewport/                # WebGL 3D 画布、物理灯光、后期管线、天气、热点与测距
    │   ├── topToolbar/              # 顶部悬浮工具栏与模型导入弹窗
    │   ├── sceneTree/               # 左侧悬浮场景大纲（拖拽编组、锁定、孤立、右键菜单）
    │   ├── rightPanels/             # 右侧上下文检查器（对象/材质/几何/交互/场景/灯光/相机/渲染/后期/天气/历史）
    │   ├── bottomPanels/            # 底部抽屉（3D 缩略图资产库、关键帧与预设动画时间轴、控制台）
    │   ├── CommandPalette.tsx       # Ctrl+K 全局命令面板
    │   └── AiCopilotModal.tsx       # AI 自然语言造景助手
    ├── services/                    # 几何工厂、14 套场景模板、GLB 加载、3D 缩略图渲染、CSG 布尔、关键帧引擎、多格式导出、IndexedDB 持久化
    ├── store/                       # Redux Toolkit 状态切片
    └── theme/ & styles/             # Neutral Dark Studio 主题与全局 DCC 控件样式系统
```

---

## 开源模型与致谢

本项目内置的官方 GLB 场景大模型均遵循对应开源许可，特此致谢：
- **Littlest Tokyo** — by [Glen Fox](https://www.artstation.com/glenatron)（CC-BY 4.0，源自 Three.js Examples）
- **Ferrari 458 Italia** — 源自 Three.js Examples
- **DamagedHelmet** — by Leonardo Carrion（源自 Khronos glTF-Sample-Assets）
- **RobotExpressive** — by Tomás Laulhé（CC0，源自 Three.js Examples）

## 许可证

本项目采用 [MIT License](LICENSE) 开源许可。
