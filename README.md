<div align="center">

# 3DGS · PLPro — A 库

### 武汉光谷科技会展中心 · 3D Gaussian Splatting

**在线浏览 → <https://deeps-touch.github.io/3DGS-PLPro-A/>**

`GitHub Pages` · `three.js` · `GaussianSplats3D` · 纯静态、浏览器实时渲染

</div>

---

这个仓库是 **3DGS · PLPro 的 A 库**，用来放 **武汉光谷科技会展中心** 的高斯泼溅（3D Gaussian Splatting）模型，并通过 GitHub Pages 在线展示。
页面已经搭好：把模型文件放进 `scenes/`，等 1–2 分钟自动部署完成，打开页面就能环绕漫游。

- 支持格式：`.ply`（含 PlayCanvas `compressed.ply`）、`.splat`、`.ksplat`、`.spz`
- 预置功能：自动取景、场景切换、复位视角、上下翻转、全屏、本地文件拖入预览
- 模型 100% 托管在仓库里，浏览者打开网页即看，不需要装任何软件或插件

## 怎么上传模型（最省事的方式）

把模型重命名为下列任意一个名字，放到 `scenes/` 目录即可（页面按顺序自动探测，找到第一个就用）：

| 优先级 | 文件名 | 说明 |
| --- | --- | --- |
| 1 | `scenes/model.compressed.ply` | PlayCanvas 压缩 PLY，体积小 |
| 2 | `scenes/model.ksplat` | GaussianSplats3D 专用压缩格式，加载最快 |
| 3 | `scenes/model.splat` | 通用 `.splat`，兼容面最广 |
| 4 | `scenes/model.spz` | Niantic SPZ，压缩率高 |
| 5 | `scenes/model.ply` | 原始 3DGS PLY（体积最大，不推荐直接上线） |

**网页上传（不用装 git）**

1. 打开仓库 → 进入 `scenes` 文件夹 → **Add file** → **Upload files**
2. 把模型拖进去，在下方文件名框改成 `model.splat`（或上表任意一个名字）
3. **Commit changes** → 等 Actions / Pages 自动部署（约 1–2 分钟）→ 刷新页面

**命令行上传**

```bash
git clone https://github.com/Deeps-Touch/3DGS-PLPro-A.git
cd 3DGS-PLPro-A
cp /path/to/your/model.splat scenes/model.splat   # 或 .ply / .ksplat / .spz
git add scenes/
git commit -m "add: 武汉光谷科技会展中心 3DGS model"
git push
```

> 需要推送权限或 token 的协作者，请看 [UPLOAD.md](./UPLOAD.md)（含细粒度 token 用法、压缩建议、排错清单）。

## 多场景 / 调整初始视角

一个库可以放多个模型。编辑 [`scenes/manifest.json`](./scenes/manifest.json)，页面会显示场景下拉框：

```json
{
  "title": "武汉光谷科技会展中心",
  "scenes": [
    {
      "name": "光谷科技会展中心 · 全景",
      "file": "model.compressed.ply",
      "up": [0, 1, 0],
      "viewDir": [0.55, 0.28, 1],
      "distanceScale": 1.75
    },
    {
      "name": "光谷科技会展中心 · 入口视角",
      "file": "entrance.splat",
      "cameraPosition": [12.4, 3.2, 18.0],
      "lookAt": [0, 2.0, 0],
      "up": [0, 1, 0]
    }
  ]
}
```

| 字段 | 作用 |
| --- | --- |
| `name` | 下拉框里显示的场景名 |
| `file` | 模型路径，相对 `scenes/` 目录（也可写 `scenes/xxx`） |
| `up` | 相机上方向。模型上下颠倒时改成 `[0, -1, 0]`（页面右上「翻转上下」按钮可临时试） |
| `viewDir` / `distanceScale` | 初始观看方向 / 距离（相对模型包围盒；不写则自动取景） |
| `cameraPosition` / `lookAt` | 直接指定相机位置与注视点（写了就优先于 `viewDir`） |
| `position` / `rotation` / `scale` | 对模型做偏移：平移 `[x,y,z]`、四元数旋转 `[x,y,z,w]`、缩放 `[x,y,z]` |

不写 `manifest.json`，或 `scenes` 为空数组时，页面自动回头探测上面的 5 个默认文件名。

## 模型大小与压缩提醒

- GitHub 普通仓库 **单文件上限 100 MB**（网页上传与 git push 都受限）；**GitHub Pages 不支持 Git LFS**，请不要用 LFS 存模型。
- 建议上线模型控制在 **20–60 MB**、splat 数量 **1–5M** 以内，桌面和手机端都比较流畅。
- 推荐用 **SuperSplat**（网页版，免费）打开模型 → 裁掉多余背景与漂浮点 → 降低 SH 阶数（0–1 阶）→ 导出 `compressed.ply` / `.splat` / `.ksplat`；也可用 gsplat 训练时直接少迭代 + `SH degree 1`。
- 原始训练 `.ply` 常常上百 MB，直接塞进仓库会超过 100 MB 限制，务必先压缩。
- 上传前可在页面点 **「本地预览」** 或把模型拖进浏览器，先验证模型、朝向与视角没问题（只在本地打开，不会上传）。

## 本地预览这个站点

```bash
git clone https://github.com/Deeps-Touch/3DGS-PLPro-A.git
cd 3DGS-PLPro-A
python -m http.server 8780
# 浏览器打开 http://127.0.0.1:8780/
```

> 站点用 ES Module + `fetch`，请通过 HTTP 访问；直接双击 `index.html`（`file://`）无法加载模型与脚本。

## 目录结构

```
├─ index.html                 页面骨架
├─ assets/
│  ├─ config.js               站点配置（标题、主题色、默认探测文件名）
│  ├─ app.js                  查看器逻辑（加载、自动取景、拖拽预览、上传指南弹窗）
│  ├─ style.css               界面样式
│  └─ favicon.svg             图标
├─ vendor/
│  ├─ three.module.min.js     three.js r166
│  ├─ gaussian-splats-3d.module.js   GaussianSplats3D 0.4.7
│  └─ LICENSE-gaussian-splats-3d.txt
├─ scenes/
│  ├─ manifest.json           场景清单（可留空）
│  ├─ README.md               放模型的说明
│  └─ model.*                 ← 把模型放这里（自动探测）
├─ UPLOAD.md                  给协作者的上传指南
└─ .nojekyll                  关闭 Jekyll 处理，避免静态资源被过滤
```

## 常见问题

| 现象 | 处理 |
| --- | --- |
| 页面一直显示「等待上传模型」 | 确认模型放在仓库根目录 `scenes/` 下且文件名是上表 5 个之一（大小写一致）；等 1–2 分钟部署完成再强制刷新 `Ctrl+F5` |
| 模型上下颠倒 / 视角奇怪 | 点右上「翻转上下」试一下；满意的方向写进 `manifest.json` 的 `up` / `viewDir` / `cameraPosition`，让所有人打开即正确 |
| 模型加载到一半失败 | 多半超过单文件限制或文件损坏；看浏览器控制台（F12 → Console / Network）报错 |
| 模型能打开但很卡 | 压缩模型、降低点数与 SH 阶数，或参考「模型大小与压缩提醒」 |
| 页面显示 404 | 检查 `.nojekyll` 是否还在仓库根目录，以及 Pages 是否已设为 `main` 分支 `/` 根目录 |

## 配套 / 相关

- **B 库（备用）**：<https://github.com/Deeps-Touch/3DGS-PLPro-B> · <https://deeps-touch.github.io/3DGS-PLPro-B/>
- 页面配置：改 `assets/config.js` 即可调整站点标题、副标题、主题色与默认探测文件名

## 致谢与许可

- 3DGS 渲染：[GaussianSplats3D](https://github.com/mkkellogg/GaussianSplats3D)（MIT）· [three.js](https://threejs.org/)（MIT）
- 页面代码与文档：MIT License
- 模型与武汉光谷科技会展中心相关素材的版权归原作者所有，仅供展示交流
