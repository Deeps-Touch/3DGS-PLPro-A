# scenes/

把 3DGS 模型放在这个目录里，**一个文件就能上线**。

页面会自动按下面的顺序找文件（找到第一个就用）：

1. `scenes/model.compressed.ply`
2. `scenes/model.ksplat`
3. `scenes/model.splat`
4. `scenes/model.spz`
5. `scenes/model.ply`

如果放了多个模型、想自己命名，或者要修正初始视角/上下方向，请编辑同目录的
[`manifest.json`](./manifest.json)：

```json
{
  "title": "武汉光谷科技会展中心",
  "scenes": [
    {
      "name": "光谷科技会展中心 · 全景",
      "file": "model.splat",
      "up": [0, 1, 0],
      "viewDir": [0.55, 0.28, 1],
      "distanceScale": 1.75
    }
  ]
}
```

- `file` 相对本目录（`scenes/`），例如 `model.splat`。
- `up`：模型上下颠倒时改成 `[0, -1, 0]`。
- `viewDir` / `distanceScale`：初始观看方向与距离（不写则自动按模型包围盒取景）。
- `cameraPosition` / `lookAt`：直接指定相机坐标与目标点（写了就不用 `viewDir`）。
- `position` / `rotation` / `scale`：对模型做平移/四元数旋转/缩放。

> 单文件 < 100 MB（建议 20–60 MB），不要用 Git LFS —— GitHub Pages 不支持 LFS。
> 上传前可以先在页面里点「本地预览」或把模型拖进浏览器确认效果。
