/* 3DGS · PLPro — 站点配置（A 库 / 武汉光谷科技会展中心）
 * 改这里的文案即可换标题；B 库有一份同结构的配置。 */
window.SITE_CONFIG = {
  key: 'A',
  owner: 'Deeps-Touch',
  repo: '3DGS-PLPro-A',
  badge: 'A',
  brand: '3DGS · PLPro',
  siteTitle: '武汉光谷科技会展中心',
  siteSub: 'WUHAN OPTICS VALLEY · CONVENTION & EXHIBITION CENTER',
  siteNote: '3D Gaussian Splatting · 高斯泼溅实景模型',
  titleTag: '武汉光谷科技会展中心 · 3DGS · PLPro-A',
  description: '武汉光谷科技会展中心的高斯泼溅（3D Gaussian Splatting）模型在线展示，浏览器实时渲染，支持拖拽本地模型预览。',
  emptyHint: '这个库还没有上传模型。把模型放到 scenes/ 目录后，页面会自动加载它。',
  accent: '#38d6ff',
  accent2: '#7bf5d2',
  theme: 'a',
  /* 没有 manifest.json 时，按顺序自动探测以下文件名（放在 scenes/ 下） */
  defaultFiles: [
    'scenes/model.compressed.ply',
    'scenes/model.ksplat',
    'scenes/model.splat',
    'scenes/model.spz',
    'scenes/model.ply',
  ],
  /* 找不到模型时给相机用的默认参数（一般用不到：加载成功会自动 fit 到包围盒） */
  camera: { up: [0, 1, 0], viewDir: [0.55, 0.28, 1.0], distanceScale: 1.75 },
};
