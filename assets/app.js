/* 3DGS · PLPro — 通用查看器逻辑
 * 依赖：vendor/three.module.min.js + vendor/gaussian-splats-3d.module.js（均本地托管）
 * 所有站点差异都来自 assets/config.js（window.SITE_CONFIG）。
 */
import * as THREE from 'three';
import * as GS from '@mkkellogg/gaussian-splats-3d';

const CFG = window.SITE_CONFIG || {};
const $ = (sel) => document.querySelector(sel);
const EXT_FORMAT = {
  '.ply': GS.SceneFormat.Ply,
  '.splat': GS.SceneFormat.Splat,
  '.ksplat': GS.SceneFormat.KSplat,
  '.spz': GS.SceneFormat.Spz,
};
const ACCEPTED = Object.keys(EXT_FORMAT);

const state = {
  scenes: [],
  current: null,
  viewer: null,
  bbox: null,
  entry: null,
  token: 0,
  localUrl: null,
  loading: false,
  manifestTitle: '',
};

/* ------------------------------------------------------------------ utils */
const fmtInt = (n) => (n == null || Number.isNaN(n) ? '—' : Number(n).toLocaleString('en-US'));
const fmtMB = (bytes) => (bytes == null || !Number.isFinite(bytes) ? '' : (bytes / 1048576).toFixed(bytes > 100 * 1048576 ? 0 : 1) + ' MB');

function toast(msg, ms = 3600) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, ms);
}

function showEmpty(on, title, hint) {
  const el = $('#empty');
  el.hidden = !on;
  if (on) {
    if (title) el.querySelector('h2').textContent = title;
    if (hint) el.querySelector('#emptyHint').textContent = hint;
    else if (CFG.emptyHint) el.querySelector('#emptyHint').textContent = CFG.emptyHint;
  }
}

function setHud({ text, state: cls = 'busy', pct = null }) {
  const hud = $('#hud');
  if (text == null) { hud.hidden = true; return; }
  hud.hidden = false;
  hud.classList.remove('busy', 'done', 'err');
  hud.classList.add(cls);
  $('#hudText').textContent = text;
  const bar = $('#hudBar');
  bar.style.width = pct == null ? '0%' : Math.max(0, Math.min(100, pct)) + '%';
}

function fileNameOf(p) {
  const s = String(p).split('?')[0].split('#')[0];
  return s.substring(s.lastIndexOf('/') + 1) || s;
}

function normalizeFile(p) {
  if (!p) return p;
  if (/^(https?:)?\/\//.test(p) || p.startsWith('blob:') || p.startsWith('data:')) return p;
  let out = p.replace(/^\.?\//, '');
  if (!out.startsWith('scenes/')) out = 'scenes/' + out;
  return out;
}

function extOf(name) {
  const m = /\.[a-z0-9]+$/i.exec(String(name).split('?')[0]);
  return m ? m[0].toLowerCase() : '';
}

/* ------------------------------------------------------------------ static UI from config */
function applyConfig() {
  const accent = CFG.accent || '#38d6ff';
  const accent2 = CFG.accent2 || '#7bf5d2';
  document.documentElement.style.setProperty('--accent', accent);
  document.documentElement.style.setProperty('--accent2', accent2);
  if (document.body) document.body.dataset.theme = CFG.theme || '';

  document.title = CFG.titleTag || `${CFG.siteTitle || ''} · 3DGS`;
  const md = document.querySelector('meta[name="description"]');
  if (md && CFG.description) md.setAttribute('content', CFG.description);
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.setAttribute('content', CFG.theme === 'b' ? '#0b0810' : '#05090c');

  $('#brandKey').textContent = CFG.badge || 'A';
  $('#brandKicker').textContent = `${CFG.brand || '3DGS · PLPro'} — ${CFG.badge || 'A'} 库`;
  $('#siteTitle').textContent = CFG.siteTitle || '';
  $('#siteSub').textContent = CFG.siteSub || '';
  $('#emptyKey').textContent = CFG.badge || 'A';
  $('#guideRepo').textContent = CFG.repo || '';
  if (CFG.emptyHint) $('#emptyHint').textContent = CFG.emptyHint;
}

/* ------------------------------------------------------------------ viewer lifecycle */
async function disposeViewer() {
  const v = state.viewer;
  state.viewer = null;
  if (!v) return;
  try { await v.dispose(); } catch (e) { /* ignore */ }
  try { $('#viewport').replaceChildren(); } catch (e) { /* ignore */ }
}

function makeViewer() {
  const cam = CFG.camera || {};
  return new GS.Viewer({
    rootElement: $('#viewport'),
    cameraUp: cam.up || [0, 1, 0],
    initialCameraPosition: [3, 2, 5],
    initialCameraLookAt: [0, 0, 0],
    sharedMemoryForWorkers: false,
    showLoadingUI: false,
    selfDrivenMode: true,
    useBuiltInControls: true,
    ignoreDevicePixelRatio: false,
    sphericalHarmonicsDegree: 1,
  });
}

function computeBBox(viewer) {
  try {
    const box = viewer.splatMesh.computeBoundingBox(false, 0);
    if (box && !box.isEmpty()) {
      const s = box.getSize(new THREE.Vector3());
      if ([s.x, s.y, s.z].every(Number.isFinite) && s.length() > 0) return box;
    }
  } catch (e) { /* ignore */ }
  return null;
}

function applyView(entry, bbox) {
  const v = state.viewer;
  if (!v || !v.camera) return;
  const cam = CFG.camera || {};
  const cfg = entry || {};
  const up = (cfg.up || cam.up || [0, 1, 0]).slice(0, 3).map(Number);

  const center = bbox ? bbox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 0, 0);
  const size = bbox ? bbox.getSize(new THREE.Vector3()) : new THREE.Vector3(4, 4, 4);
  const radius = Math.max(size.length() / 2, 0.01);

  const target = cfg.lookAt ? new THREE.Vector3().fromArray(cfg.lookAt) : center;
  let pos;
  if (cfg.cameraPosition) {
    pos = new THREE.Vector3().fromArray(cfg.cameraPosition);
  } else {
    const dir = new THREE.Vector3().fromArray(cfg.viewDir || cam.viewDir || [0.55, 0.28, 1]).normalize();
    const dist = radius * (cfg.distanceScale || cam.distanceScale || 1.75);
    pos = target.clone().add(dir.multiplyScalar(dist));
  }

  // up vector first, then camera & orbit controls
  v.camera.up.set(up[0], up[1], up[2]);
  if (v.cameraUp && v.cameraUp.set) v.cameraUp.set(up[0], up[1], up[2]);

  v.camera.position.copy(pos);
  v.camera.near = Math.max(radius / 200, 0.001);
  v.camera.far = Math.max(radius * 200, 200);
  v.camera.updateProjectionMatrix();

  if (v.controls) {
    v.controls.target.copy(target);
    v.controls.update();
  }
  v.camera.lookAt(target);
  if (typeof v.forceRenderNextFrame === 'function') v.forceRenderNextFrame();
}

/* ------------------------------------------------------------------ loading */
async function loadScene(entry, opts = {}) {
  const token = ++state.token;
  const label = entry.name || fileNameOf(entry.file);
  state.entry = entry;
  state.current = opts.local ? null : entry;

  showEmpty(false);
  setHud({ text: `加载 ${label}…`, state: 'busy', pct: 0 });
  state.loading = true;

  await disposeViewer();
  if (token !== state.token) return;

  let viewer;
  try {
    viewer = makeViewer();
  } catch (err) {
    state.loading = false;
    console.error(err);
    setHud({ text: '浏览器无法初始化 WebGL / 3DGS 渲染器', state: 'err' });
    toast('无法初始化 3DGS 渲染器：' + (err && err.message ? err.message : err), 6000);
    return;
  }
  state.viewer = viewer;
  // Viewer 的自动渲染循环需要显式 start()，否则模型加载完成也不会出画面
  try { viewer.start(); } catch (e) { console.warn('viewer.start()', e); }

  if (opts.local) {
    if (state.localUrl) { try { URL.revokeObjectURL(state.localUrl); } catch (e) {} }
    state.localUrl = opts.url;
  }

  const addOpts = {
    showLoadingUI: false,
    progressiveLoad: false,
    splatAlphaRemovalThreshold: 1,
    onProgress: (pct, pctLabel, status) => {
      if (token !== state.token) return;
      let p = typeof pct === 'number' ? pct : 0;
      if (!Number.isFinite(p)) p = 0;
      let txt = `加载 ${label}… ${p.toFixed(0)}%`;
      if (pctLabel && typeof pctLabel === 'string' && pctLabel.includes('%')) txt = `加载 ${label} · ${pctLabel}`;
      setHud({ text: txt, state: 'busy', pct: p });
    },
  };
  if (opts.format !== undefined && opts.format !== null) addOpts.format = opts.format;
  if (entry.position) addOpts.position = entry.position;
  if (entry.rotation) addOpts.rotation = entry.rotation;
  if (entry.scale) addOpts.scale = entry.scale;

  try {
    setHud({ text: `下载并解析 ${label}…`, state: 'busy', pct: 4 });
    await viewer.addSplatScene(opts.url || entry.file, addOpts);
  } catch (err) {
    if (token !== state.token) return;
    state.loading = false;
    console.error('[3DGS] load failed:', err);
    try { await viewer.dispose(); } catch (e) { /* ignore */ }
    try { $('#viewport').replaceChildren(); } catch (e) { /* ignore */ }
    state.viewer = null;
    const msg = err && err.message ? err.message : String(err);
    setHud({ text: '加载失败：' + msg, state: 'err' });
    const hint = /404|Not Found/i.test(msg)
      ? '模型文件不存在（404）。请检查 scenes/ 下的文件名，或查看上传指南。'
      : '模型加载失败：可能格式不受支持或文件损坏。支持 .ply / .splat / .ksplat / .spz。';
    showEmpty(true, '模型加载失败', hint);
    if (!opts.local) toast('加载失败：' + msg, 5200);
    return;
  }
  if (token !== state.token) { try { await viewer.dispose(); } catch (e) {} return; }

  // fit camera to splat bounds
  const bbox = computeBBox(viewer);
  state.bbox = bbox;
  applyView(entry, bbox);

  state.loading = false;
  const count = (() => { try { return viewer.splatMesh.getSplatCount(); } catch (e) { return null; } })();
  let sizeBytes = opts.size || entry.sizeBytes || null;
  if (!sizeBytes && opts.url && !opts.local) {
    try {
      const h = await fetch(opts.url, { method: 'HEAD', cache: 'no-store' });
      const len = h.headers.get('content-length');
      if (len) sizeBytes = Number(len);
    } catch (e) { /* ignore */ }
  }
  const bits = [label];
  if (count != null) bits.push(fmtInt(count) + ' splats');
  if (sizeBytes) bits.push(fmtMB(sizeBytes));
  bits.push(opts.local ? '本地预览 · 未上传' : '已加载');
  setHud({ text: bits.join('  ·  '), state: 'done' });

  // sync scene selector
  const sel = $('#sceneSel');
  if (opts.local) {
    sel.value = '';
  } else if (entry && entry._idx != null) {
    sel.value = String(entry._idx);
  }
  state.loading = false;
}

/* ------------------------------------------------------------------ scenes discovery */
async function urlExists(url) {
  try {
    const r = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    return r.ok;
  } catch (e) {
    return false;
  }
}

async function discoverScenes() {
  const list = [];
  let manifest = null;
  try {
    const r = await fetch('scenes/manifest.json', { cache: 'no-store' });
    if (r.ok) manifest = await r.json();
  } catch (e) { /* no manifest */ }
  if (manifest && typeof manifest.title === 'string' && manifest.title.trim()) {
    state.manifestTitle = manifest.title.trim();
  }

  const raw = manifest && Array.isArray(manifest.scenes) ? manifest.scenes : [];
  for (const s of raw) {
    const file = typeof s === 'string' ? s : (s && (s.file || s.src));
    if (!file) continue;
    const item = typeof s === 'string' ? { name: fileNameOf(file), file } : Object.assign({}, s);
    item.name = item.name || item.title || fileNameOf(file);
    item.file = normalizeFile(file);
    list.push(item);
  }

  if (!list.length) {
    const cands = CFG.defaultFiles || [];
    const checks = await Promise.all(cands.map((f) => urlExists(normalizeFile(f))));
    cands.forEach((f, i) => {
      if (checks[i]) list.push({ name: fileNameOf(f), file: normalizeFile(f) });
    });
  }
  list.forEach((s, i) => { s._idx = i; });
  return list;
}

function fillSceneSelect(list) {
  const wrap = $('#sceneWrap');
  const sel = $('#sceneSel');
  if (!list || list.length <= 1) { wrap.hidden = true; return; }
  wrap.hidden = false;
  sel.innerHTML = list
    .map((s, i) => `<option value="${i}">${escapeHtml(s.name || fileNameOf(s.file))}</option>`)
    .join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ------------------------------------------------------------------ local preview */
function localFormat(name) {
  return EXT_FORMAT[extOf(name)] ?? null;
}

function handleLocalFile(file) {
  if (!file) return;
  const fmt = localFormat(file.name);
  if (fmt === null) {
    toast('不支持的格式：' + (extOf(file.name) || '未知') + ' · 支持 ' + ACCEPTED.join(' / '), 4600);
    return;
  }
  const url = URL.createObjectURL(file);
  loadScene(
    { name: file.name, file: url, local: true },
    { url, format: fmt, local: true, size: file.size }
  );
}

/* ------------------------------------------------------------------ guide modal */
function buildGuide() {
  const repo = CFG.repo || '3DGS-PLPro-X';
  const owner = CFG.owner || 'Deeps-Touch';
  const repoUrl = `https://github.com/${owner}/${repo}`;
  const pagesUrl = `https://${owner.toLowerCase()}.github.io/${repo}/`;
  const defaults = CFG.defaultFiles || [];
  const siteName = CFG.siteTitle || repo;

  const listHtml = defaults.map((f) => `<li><code>${escapeHtml(f)}</code></li>`).join('');
  const first = (defaults[0] || 'scenes/model.splat').replace(/^scenes\//, '');

  $('#guideBody').innerHTML = `
    <div class="guide-grid">
      <div class="guide-tile"><b>最省事</b><span>把模型改名为 <code>${escapeHtml(first)}</code> 放进仓库的 <code>scenes/</code> 目录，等 1–2 分钟页面自动更新。</span></div>
      <div class="guide-tile"><b>当前页面</b><span><a href="${pagesUrl}" target="_blank" rel="noopener">${pagesUrl.replace('https://', '')}</a></span></div>
    </div>

    <h3>页面会自动探测这些文件（放一个即可）</h3>
    <ul>${listHtml}</ul>

    <h3>方式一 · 网页直接上传（不用装 git）</h3>
    <ol>
      <li>打开仓库 <a href="${repoUrl}" target="_blank" rel="noopener">${owner}/${repo}</a>。</li>
      <li>进入 <code>scenes</code> 文件夹 → 右上 <b>Add file</b> → <b>Upload files</b>，把模型拖进去。</li>
      <li>在下方文件名框把模型改成 <code>${escapeHtml(first)}</code>（或其它被探测的名字）。</li>
      <li>点绿色 <b>Commit changes</b>，等 GitHub Pages 自动重新部署（通常 1–2 分钟），刷新本页。</li>
    </ol>

    <h3>方式二 · git 命令行推送</h3>
    <pre><code>git clone ${repoUrl}.git
cd ${repo}
# 把模型复制到 scenes/ 下并改名为：${first}
git add scenes/
git commit -m "add: ${escapeHtml(siteName)} 3DGS model"
git push</code></pre>

    <h3>多场景 / 调整初始视角</h3>
    <p>想放多个模型、改场景名或修正默认视角？编辑 <code>scenes/manifest.json</code>（<code>file</code> 相对 <code>scenes/</code> 目录）：</p>
    <pre><code>{
  "title": "${escapeHtml(siteName)}",
  "scenes": [
    {
      "name": "场景一 · 全景",
      "file": "${escapeHtml(first)}",
      "up": [0, 1, 0],
      "viewDir": [0.55, 0.28, 1],
      "distanceScale": 1.75
    }
  ]
}</code></pre>
    <p>可选字段：<code>cameraPosition</code> / <code>lookAt</code>（绝对坐标，优先于自动取景）、<code>up</code>（模型上下颠倒时改成 <code>[0,-1,0]</code>）、<code>position</code> / <code>rotation</code> / <code>scale</code>（对模型做偏移变换）。不想手写相机参数可留空，页面会按模型包围盒自动取景；页面顶部还有「翻转上下」「复位」按钮可临时调整。</p>

    <h3>模型太大？先压一下</h3>
    <ul>
      <li>GitHub 普通仓库单文件上限 <b>100 MB</b>；GitHub Pages 不支持 Git LFS，所以别用 LFS 存模型。</li>
      <li>建议导出/压缩成 <code>.splat</code>、<code>.ksplat</code> 或 <code>.spz</code>，首屏模型控制在 20–60 MB 最流畅（手机也能看）。</li>
      <li>SuperSplat、gsplat 等工具都可以裁掉多余背景、降低 SH 阶数（0–1 阶）并压缩导出。</li>
      <li>上传前可在本页点「本地预览」或把文件拖进页面，先确认模型、朝向和大小没问题。</li>
    </ul>

    <p class="guide-note">本页是纯静态站点：模型直接托管在 GitHub Pages 上，浏览者不需要任何插件。上传完成后若页面没变化，先等 2 分钟并强制刷新（Ctrl+F5）；仍不显示就打开浏览器控制台看 404/加载错误。</p>
  `;
}

function openGuide() {
  const m = $('#guide');
  m.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeGuide() { $('#guide').hidden = true; }

/* ------------------------------------------------------------------ bind UI */
function bindUI() {
  $('#btnGuide').addEventListener('click', openGuide);
  $('#btnGuide2').addEventListener('click', openGuide);
  $('#guideClose').addEventListener('click', closeGuide);
  $('#guide').addEventListener('click', (e) => { if (e.target === $('#guide')) closeGuide(); });

  const pick = () => $('#fileInput').click();
  $('#btnLocal').addEventListener('click', pick);
  $('#btnLocal2').addEventListener('click', pick);
  $('#fileInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    handleLocalFile(f);
  });

  $('#btnReset').addEventListener('click', () => {
    if (!state.viewer) return;
    applyView(state.entry || {}, state.bbox);
    toast('视角已复位');
  });

  $('#btnFlip').addEventListener('click', () => {
    const v = state.viewer;
    if (!v || !v.camera) return;
    const up = v.camera.up.clone().negate();
    v.camera.up.copy(up);
    if (v.cameraUp) v.cameraUp.copy(up);
    const t = v.controls ? v.controls.target : new THREE.Vector3();
    v.camera.lookAt(t);
    if (v.controls) v.controls.update();
    if (state.entry) state.entry._flipped = true;
    if (typeof v.forceRenderNextFrame === 'function') v.forceRenderNextFrame();
    toast('已翻转上下（上=' + (up.y < 0 ? 'Y−' : 'Y+') + '），点「复位」可恢复自动取景');
  });

  $('#btnFull').addEventListener('click', () => {
    const d = document;
    if (!d.fullscreenElement) {
      (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen || (() => {})).call(d.documentElement);
    } else {
      (d.exitFullscreen || d.webkitExitFullscreen || (() => {})).call(d);
    }
  });

  $('#sceneSel').addEventListener('change', (e) => {
    const idx = Number(e.target.value);
    const s = state.scenes[idx];
    if (s) loadScene(s, {});
  });

  // drag & drop local files
  let dragDepth = 0;
  const isFileDrag = (e) => {
    const dt = e.dataTransfer;
    return dt && Array.from(dt.types || []).includes('Files');
  };
  window.addEventListener('dragenter', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault(); dragDepth++; $('#drop').classList.add('on');
  });
  window.addEventListener('dragover', (e) => { if (isFileDrag(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('dragleave', (e) => {
    if (!isFileDrag(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) $('#drop').classList.remove('on');
  });
  window.addEventListener('drop', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault(); dragDepth = 0; $('#drop').classList.remove('on');
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) handleLocalFile(f);
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Escape') closeGuide();
    else if (e.key === 'g' || e.key === 'G') openGuide();
    else if (e.key === 'r' || e.key === 'R') $('#btnReset').click();
    else if (e.key === 'f' || e.key === 'F') $('#btnFull').click();
  });

  window.addEventListener('error', (e) => {
    if (e && e.filename && /assets\/app\.js|vendor\//.test(e.filename)) {
      setHud({ text: '脚本错误：' + (e.message || 'unknown'), state: 'err' });
    }
  });
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  applyConfig();
  buildGuide();
  bindUI();

  const params = new URLSearchParams(location.search);
  let list = await discoverScenes();

  // direct override: ?src=scenes/xxx.splat&name=...
  const directSrc = params.get('src');
  if (directSrc) {
    list = [{ name: params.get('name') || fileNameOf(directSrc), file: normalizeFile(directSrc), _idx: 0 }];
  }

  state.scenes = list;
  fillSceneSelect(list);

  if (!list.length) {
    showEmpty(true);
    return;
  }

  let pick = list[0];
  const want = params.get('scene');
  if (want) {
    const found = list.find((s) => String(s._idx) === want || s.name === want || s.file === want || s.file === normalizeFile(want));
    if (found) pick = found;
  }
  await loadScene(pick, {});
}

boot();

// 调试/自动化用的小钩子（不影响正常使用）
window.__3dgs = { state, applyView, loadScene, discoverScenes };
