# 上传指南 · 给协作者

> 目标：把高斯泼溅（3DGS）模型上传到 **3DGS-PLPro-A**（武汉光谷科技会展中心）或 **3DGS-PLPro-B**（备用），
> GitHub Pages 会自动更新在线展示页，不需要改任何代码。

| 库 | 仓库 | 在线页面 | 用途 |
| --- | --- | --- | --- |
| A | <https://github.com/Deeps-Touch/3DGS-PLPro-A> | <https://deeps-touch.github.io/3DGS-PLPro-A/> | 武汉光谷科技会展中心 |
| B | <https://github.com/Deeps-Touch/3DGS-PLPro-B> | <https://deeps-touch.github.io/3DGS-PLPro-B/> | 备用（任意备用场景 / 临时测试） |

---

## 0. 你会拿到的东西

- 上面两个仓库的推送权限：一个 **fine-grained PAT**（细粒度令牌），只勾选这两个仓库，
  权限只要 **Contents: Read and write**（GitHub 会自动附带 Metadata: Read-only）。
- 有了它就可以像平常一样 `git clone / add / commit / push`，或直接用 GitHub 网页上传。

## 1. 安全约定（请务必遵守）

- token 只用于这两个库的 git 操作，**不要**写进代码、README、提交信息、聊天群截图或任何会公开的地方。
- 不要把 token 直接拼进 `git remote set-url` 后长期保存；用 git 凭据管理器（首次 push 时输入一次即可）或每次手动输入。
- 不要把 token 交给第三方工具 / 网页；只在 `github.com` 的登录弹窗里填。
- 不需要时告诉 Deeps-Touch 撤销（GitHub 会立即失效）；设了到期日的到期自动失效。
- token 只对 A、B 两库有效，泄露也不会影响 Deeps-Touch 的其他仓库，但仍应尽快告知撤销重发。

## 2. 方式一：网页上传（不用装 git，最省事）

1. 打开 <https://github.com/Deeps-Touch/3DGS-PLPro-A>（B 库同理）。
2. 进入 `scenes` 文件夹 → 右上 **Add file** → **Upload files**。
3. 把模型文件拖进去；在下方文件名输入框里把文件名改成下列任意一个（页面会自动识别）：
   - `model.compressed.ply`（优先）
   - `model.ksplat`
   - `model.splat`
   - `model.spz`
   - `model.ply`
4. 点绿色 **Commit changes** 提交。
5. GitHub Pages 会自动重新部署，通常 **1–2 分钟**；刷新在线页面（必要时 `Ctrl+F5`）即可看到模型。

> 如果之前已经传过 `model.*`，再次上传同名文件即可覆盖（网页上传会提示替换/提交新版本）。

## 3. 方式二：git 命令行推送

### 首次 clone

```bash
git clone https://github.com/Deeps-Touch/3DGS-PLPro-A.git
cd 3DGS-PLPro-A
```

提示输入账号密码时：

- Username：`Deeps-Touch`
- Password：**粘贴 token**（不是 GitHub 登录密码）

Windows 上也可以用 Git Credential Manager 弹窗登录；macOS 用钥匙串保存后下次不用再输。

### 放入模型并推送

```bash
# 把模型复制成 scenes/ 下被自动识别的名字（以 .splat 为例）
cp "D:/path/to/武汉光谷会展中心.splat" scenes/model.splat

git add scenes/
git commit -m "add: 武汉光谷科技会展中心 3DGS model"
git push
```

B 库把仓库名换成 `3DGS-PLPro-B` 即可（`git clone https://github.com/Deeps-Touch/3DGS-PLPro-B.git`）。

### 注意

- 模型是二进制大文件，**上传前先在本地预览确认**，避免把大文件反复提交进历史。
  替换模型时建议一次提交里完成删除 + 新文件：

  ```bash
  git rm scenes/model.ply
  cp new-model.splat scenes/model.splat
  git add scenes/
  git commit -m "replace: 更新为压缩版 model.splat"
  git push
  ```

- 单仓库建议控制在 1 GB 以内、单文件 < 100 MB。若不小心提交了超大文件并推上去，请直接告诉 Deeps-Touch 清理历史，不要自己反复 force push。

## 4. 模型格式与压缩建议

| 格式 | 说明 | 建议 |
| --- | --- | --- |
| `.splat` | 通用格式，加载快，兼容最广 | 首选之一 |
| `.ksplat` | GaussianSplats3D 专用压缩，加载最快 | 想追求首屏速度选它 |
| `.compressed.ply` | PlayCanvas 压缩 PLY，体积小 | 首推（页面自动探测优先级最高） |
| `.spz` | Niantic 压缩格式 | 体积小，加载略慢 |
| `.ply` | 标准 3DGS PLY（原始输出） | 通常太大（100MB+），不建议直接上线 |

- **GitHub 单文件限制 100 MB**，网页上传和 git push 都是硬限制；**GitHub Pages 不支持 Git LFS**（用 LFS 的模型网页加载会 404），请勿使用 LFS。
- 建议上线体积：**20–60 MB**，splat 数量约 **1–5M**，SH 阶数 **0–1**。
- 推荐用 **SuperSplat 在线编辑器** <https://superspl.at/editor>：
  1. 打开原始 `.ply`；
  2. 裁掉多余背景 / 远处漂浮点 / 地面以下部分；
  3. 降低 SH 阶数（或直接重新导出）；
  4. 导出为 `compressed.ply` / `.splat` / `.ksplat`。
- 导出后先验证再上传：点页面右上 **「本地预览」** 选择文件（或直接把模型拖进浏览器页面），确认能加载、朝向正确、视角舒服——这一步只在本地打开，不会上传。

## 5. 多场景与初始视角（`scenes/manifest.json`）

一个库可以放多个模型。编辑 [`scenes/manifest.json`](./scenes/manifest.json)：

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
      "name": "入口视角",
      "file": "entrance.splat",
      "cameraPosition": [12.4, 3.2, 18.0],
      "lookAt": [0, 2.0, 0]
    }
  ]
}
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `name` | 否 | 下拉框里显示的场景名（默认取文件名） |
| `file` | 是 | 模型路径，相对 `scenes/` 目录；可写 `model.splat` 或 `scenes/model.splat` |
| `up` | 否 | 相机上方向，默认 `[0, 1, 0]`；模型上下颠倒时改成 `[0, -1, 0]` |
| `viewDir` | 否 | 相机相对目标的观察方向，默认 `[0.55, 0.28, 1]` |
| `distanceScale` | 否 | 相机到目标的距离 = 模型包围球半径 × 该系数，默认 `1.75` |
| `cameraPosition` / `lookAt` | 否 | 直接用绝对坐标指定相机位置 / 注视点（写了就忽略 `viewDir` / `distanceScale`） |
| `position` / `rotation` / `scale` | 否 | 对模型做偏移：平移 `[x,y,z]`、四元数 `[x,y,z,w]`、缩放 `[x,y,z]` |

不想写 `manifest.json` 也没关系：留 `"scenes": []`，页面会自动按默认文件名探测；
找不到时页面上有「上传指南」弹窗，可以对着看步骤。

## 6. 上传后自检清单

- [ ] 打开 `https://deeps-touch.github.io/3DGS-PLPro-A/`（或 B 库），强制刷新，左下角 HUD 显示模型名 + splats 数量
- [ ] 鼠标拖拽旋转一圈、滚轮缩放：模型完整、朝向正确（上下颠倒就用「翻转上下」或改 `up`）
- [ ] 初始视角能看到主体（不满意就用 `viewDir` / `distanceScale` / `cameraPosition` 调）
- [ ] 手机微信内置浏览器或手机 Chrome 打开一次（可选），确认不会卡死/崩溃
- [ ] 如果 2–3 分钟页面还是旧内容：到仓库 **Actions / Pages** 看部署是否失败，或看 README 的「常见问题」

## 7. 排错

| 现象 | 可能原因 / 处理 |
| --- | --- |
| 页面显示「等待上传模型」 | 文件名不在自动探测列表里，或模型不在 `scenes/` 根下，或 Pages 还没部署完（等 1–2 分钟 + `Ctrl+F5`） |
| 页面显示「模型加载失败」 | 文件损坏 / 格式不对 / 超过限制；F12 → Console、Network 看 404 还是解析报错 |
| push 报 `Authentication failed` | 用户名要用 `Deeps-Touch`，密码处填 **token**；检查 token 是否勾了 Contents: Read and write 且选中了 A/B 两个库 |
| push 报 `file is 105 MB; this exceeds GitHub's file size limit of 100.00 MB` | 先压缩模型（见第 4 节），不要用 LFS |
| 模型全黑 / 一坨乱飞 | 模型本身有问题（导出失败或不是 3DGS 格式），先在 SuperSplat 或本地预览中确认 |
| 网页打开很慢 | 模型太大，压缩到 20–60 MB，或用 `.ksplat` / `.compressed.ply` |

---

如有疑问直接找 Deeps-Touch。上传完成后可以顺手在提交信息里写一句「已上传：xxx（场景/视角/大小）」，方便追溯。
