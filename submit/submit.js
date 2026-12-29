'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const params = new URLSearchParams(location.search);
let cn = params.get('lang') === 'zh';
const tx = (en, zh) => cn ? zh : en;
const CANARY = 'DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN';
const REPO_NEW_BASE = 'https://github.com/Detective-Dojo/Detective-Dojo.github.io/new/main/';

// Mobile hamburger menu
const nav = $('#nav'), hamb = $('.hamburger');
function menu(show) { hamb.setAttribute('aria-expanded', String(show)); nav.classList.toggle('open', show); }
hamb?.addEventListener('click', () => menu(hamb.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
document.addEventListener('click', e => { if (hamb && !hamb.contains(e.target)) menu(false); });

// State
const state = { inputs: [], gt: [], config: null, lastZipSha: '', activeTab: 'task' };

// URL query pre-fill (e.g., from Wanted PR badges: ?track=spatial&pillar=spatial)
const validTracks = new Set(['transcription', 'sequences', 'spatial', 'reconstruction', 'measurement', 'identification']);
const validPillars = new Set(['inversion', 'forensics', 'spatial']);
if (validTracks.has(params.get('track'))) $('#caseTrack').value = params.get('track');
if (validPillars.has(params.get('pillar'))) $('#casePillar').value = params.get('pillar');

function fmtBytes(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(2) + ' MB';
}
function sanitizeName(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+/, '') || 'file';
}
function slugify(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 38) || 'new-task';
}
async function sha256Hex(buf) {
  if (crypto?.subtle?.digest) {
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return 'sha256-unavailable-insecure-context';
}

// Pure-JS STORE ZIP builder with standard CRC-32 (zero external dependencies)
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function buildZip(entries) {
  const enc = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;

  for (const { path, data } of entries) {
    const nameBytes = enc.encode(path);
    const body = data instanceof Uint8Array ? data : enc.encode(String(data));
    const crc = crc32(body);
    const size = body.length;

    const lh = new ArrayBuffer(30 + nameBytes.length);
    const lv = new DataView(lh);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    new Uint8Array(lh, 30).set(nameBytes);
    localParts.push(new Uint8Array(lh), body);

    const ch = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(ch);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(ch, 46).set(nameBytes);
    centralParts.push(new Uint8Array(ch));

    offset += 30 + nameBytes.length + size;
  }

  const centralSize = centralParts.reduce((a, b) => a + b.length, 0);
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' });
}

function selectedModalities() {
  return $$('#modPills input:checked').map(el => el.value);
}

async function addFiles(bucket, fileList) {
  const maxMb = state.config?.max_file_mb || 50;
  for (const file of Array.from(fileList || [])) {
    if (bucket === 'gt' && state.gt.length >= 4) break;
    if (file.size > maxMb * 1024 * 1024) {
      showStatus('err', tx(`File "${file.name}" exceeds ${maxMb} MB limit.`, `文件「${file.name}」超过 ${maxMb} MB 上限。`));
      continue;
    }
    const buf = await file.arrayBuffer();
    const sha256 = await sha256Hex(buf);
    const safe = sanitizeName(file.name);
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    state[bucket].push({
      name: safe,
      original_name: file.name,
      size: file.size,
      mime: file.type || 'application/octet-stream',
      sha256,
      bytes: new Uint8Array(buf),
      previewUrl
    });
  }
  if (bucket === 'inputs' && state.inputs.length > 0) {
    $('#caseFileCount').value = Math.max(Number($('#caseFileCount').value) || 1, state.inputs.length);
  }
  renderFiles(bucket);
  updatePreview();
}

function renderFiles(bucket) {
  const listEl = $(bucket === 'inputs' ? '#inputList' : '#gtList');
  if (!listEl) return;
  listEl.replaceChildren(...state[bucket].map((item, idx) => {
    const row = document.createElement('div');
    row.className = 'file-row';
    const th = document.createElement('div');
    th.className = 'file-thumb';
    if (item.previewUrl) {
      const im = document.createElement('img');
      im.src = item.previewUrl; im.alt = '';
      th.append(im);
    } else {
      const ext = (item.name.split('.').pop() || 'FILE').slice(0, 4).toUpperCase();
      th.textContent = ext;
    }
    const info = document.createElement('div');
    info.className = 'file-info';
    const nm = document.createElement('div');
    nm.className = 'file-name'; nm.textContent = item.name;
    const mt = document.createElement('div');
    mt.className = 'file-meta'; mt.textContent = `${fmtBytes(item.size)} · sha256:${item.sha256.slice(0, 12)}…`;
    info.append(nm, mt);
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'file-del';
    del.textContent = tx('Remove', '移除');
    del.onclick = () => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      state[bucket].splice(idx, 1);
      renderFiles(bucket);
      updatePreview();
    };
    row.append(th, info, del);
    return row;
  }));
}

function wireDrop(dropId, inputId, bucket) {
  const dz = $(dropId), inp = $(inputId);
  if (!dz || !inp) return;
  inp.addEventListener('change', () => { addFiles(bucket, inp.files); inp.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', e => { if (e.dataTransfer?.files?.length) addFiles(bucket, e.dataTransfer.files); });
}
wireDrop('#inputDrop', '#inputFiles', 'inputs');
wireDrop('#gtDrop', '#gtFiles', 'gt');

function getTaskId() {
  const track = $('#caseTrack').value || 'measurement';
  const title = $('#caseTitle').value.trim();
  return `${track}-${slugify(title)}`;
}

// Builds exact CI-compatible dd-task-pr-v1 object (never includes private email or raw ground truth)
function buildTaskPrObject() {
  const track = $('#caseTrack').value;
  const taskId = getTaskId();
  const title = $('#caseTitle').value.trim();
  const titleZh = $('#caseTitleZh').value.trim();
  const summaryEn = $('#caseSummaryEn').value.trim();
  const summaryZh = $('#caseSummaryZh').value.trim();
  const modelsRaw = $('#caseModelsTested').value.trim();
  const modelsList = modelsRaw ? modelsRaw.split(/[,，;]+/).map(s => s.trim()).filter(Boolean) : [];
  const mods = selectedModalities();
  const fileCount = Math.max(1, Number($('#caseFileCount').value) || 1);

  const obj = {
    schema: 'dd-task-pr-v1',
    canary: CANARY,
    task_id: taskId,
    title: title,
    ...(titleZh ? { title_zh: titleZh } : {}),
    track: track,
    pillar: $('#casePillar').value,
    network_policy: $('#caseNetwork').value,
    deliverable: $('#caseOutput').value,
    expected_script: $('#caseLang').value.trim() || 'English / Numeric',
    modalities: mods,
    file_count: fileCount,
    summary_question: summaryEn,
    ...(summaryZh ? { summary_question_zh: summaryZh } : {}),
    frontier_self_test: {
      models_tested: modelsList,
      observed_failure: $('#caseFailure').value.trim() || '(describe observed frontier failure mode)'
    },
    ...(state.lastZipSha ? { private_bundle_sha256: state.lastZipSha } : {}),
    contributor: {
      name: $('#authorName').value.trim(),
      affiliation: $('#authorOrg').value.trim() || 'Independent',
      attribution_preference: $('#authorCredit').value
    },
    ai_disclosure: $('#caseAiDisclosure').value.trim() || 'None (task human-reviewed).',
    attestations: {
      original_and_rights_cleared: $('#chkOriginal').checked,
      privacy_verified: $('#chkPrivacy').checked,
      objectively_verifiable: $('#chkVerifiable').checked,
      human_reviewed: $('#chkHuman').checked
    }
  };
  return obj;
}

function buildTaskReadme(t) {
  return [
    `# ${t.title || '(Untitled Task)'}`,
    '',
    `> **Canary:** \`${CANARY}\``,
    '',
    `- **Task ID:** \`${t.task_id}\``,
    `- **Track:** \`${t.track}\` · **Difficulty Pillar:** \`${t.pillar}\``,
    `- **Modalities:** ${(t.modalities || []).join(', ') || '(select modality)'} (${t.file_count} file${t.file_count > 1 ? 's' : ''})`,
    `- **Network Policy:** \`${t.network_policy}\` · **Deliverable:** \`${t.deliverable}\``,
    `- **Contributor:** ${t.contributor.name || '(required)'} (${t.contributor.affiliation})`,
    '',
    '## Summary Question',
    '',
    t.summary_question || '(Enter a concise 1-sentence public summary question.)',
    ...(t.summary_question_zh ? ['', t.summary_question_zh] : []),
    '',
    '## Frontier Self-Test Notes',
    '',
    `- **Models tested:** ${t.frontier_self_test.models_tested.length ? t.frontier_self_test.models_tested.join(', ') : '(add frontier models tested)'}`,
    `- **Observed failure:** ${t.frontier_self_test.observed_failure}`,
    ...(t.private_bundle_sha256 ? ['', '## Private Media Commitment', '', `- **Local Sealed Bundle SHA-256:** \`${t.private_bundle_sha256}\``] : []),
    ''
  ].join('\n');
}

function buildVerifierMd(t) {
  const rules = $('#caseRubric').value.trim() || '(Define unambiguous binary PASS=1 vs FAIL=0 criteria, tolerances, units, or spatial constraints.)';
  return [
    `# Verification Specification — \`${t.task_id}\``,
    '',
    `> **Canary:** \`${CANARY}\``,
    '> **Scoring:** Strict binary (`CLEAN PASS = 1`, `PARTIAL / FAIL = 0`).',
    '',
    '## Expected Deliverable',
    '',
    `- **Format:** \`${t.deliverable}\``,
    `- **Expected script / units:** ${t.expected_script}`,
    `- **Network policy:** \`${t.network_policy}\``,
    '',
    '## Objective PASS / FAIL Criteria',
    '',
    rules,
    '',
    '## Stage 1 & Stage 2 Guardrails',
    '',
    '- **Stage 1 (Trace audit):** Verify compliance with offline/web boundary; flag solution lookup or reverse-image search.',
    '- **Stage 2 (Isolated reference check):** Ground truth and private reference media stay mounted outside solver containers.',
    ''
  ].join('\n');
}

function buildPrDescription(t) {
  return [
    `[Task] ${t.task_id}: ${t.title || 'New Detective Dojo task'}`,
    '',
    '## Task Summary',
    `- **Folder:** \`tasks/${t.task_id}/\``,
    `- **Track / Pillar:** \`${t.track}\` / \`${t.pillar}\``,
    `- **Modalities:** ${(t.modalities || []).join(', ')} (${t.file_count} file${t.file_count > 1 ? 's' : ''})`,
    `- **Network / Deliverable:** \`${t.network_policy}\` / \`${t.deliverable}\``,
    `- **One-sentence question:** ${t.summary_question || '(fill in)'}`,
    ...(t.private_bundle_sha256 ? [`- **Private sealed bundle SHA-256:** \`${t.private_bundle_sha256}\``] : []),
    '',
    '## Frontier Self-Test',
    `- **Models tested:** ${t.frontier_self_test.models_tested.join(', ') || 'TBD'}`,
    `- **Observed failure:** ${t.frontier_self_test.observed_failure}`,
    '',
    '## Contributor & Checklist',
    `- **Contributor:** ${t.contributor.name || '(required)'} (${t.contributor.affiliation})`,
    `- **AI disclosure:** ${t.ai_disclosure}`,
    `- [${t.attestations.original_and_rights_cleared ? 'x' : ' '}] Original / rights-cleared clue media`,
    `- [${t.attestations.privacy_verified ? 'x' : ' '}] Privacy & PII check completed (no unmasked badges, faces, or IDs)`,
    `- [${t.attestations.objectively_verifiable ? 'x' : ' '}] Strict binary PASS/FAIL verifier rules documented in \`verifier.md\``,
    `- [${t.attestations.human_reviewed ? 'x' : ' '}] Human-reviewed and conforms to 1 PR = 1 Task`,
    ''
  ].join('\n');
}

// Mirrors .github/workflows/validate-task-pr.yml assertions live!
function evaluateCiChecks(t) {
  const rubricOk = $('#caseRubric').value.trim().length >= 12;
  const attOk = Object.values(t.attestations).every(Boolean);
  return [
    { ok: t.title.length >= 4, en: 'Title ≥ 4 chars', zh: '英文标题 ≥ 4 字符' },
    { ok: t.modalities.length >= 1, en: '≥ 1 modality selected', zh: '至少勾选 1 个模态' },
    { ok: t.summary_question.length >= 12, en: 'Summary question ≥ 12 chars', zh: '一句话摘要 ≥ 12 字符' },
    { ok: rubricOk, en: 'verifier.md binary rules', zh: '二值核验细则 (verifier.md)' },
    { ok: Boolean(t.contributor.name), en: 'Contributor name / handle', zh: '出题人姓名 / GitHub ID' },
    { ok: attOk, en: 'All 4 privacy & review checks', zh: '全部 4 项原创与隐私声明' }
  ];
}

function getTabContent(t, tab) {
  const folder = `tasks/${t.task_id}`;
  if (tab === 'task') return { path: `${folder}/task.json`, content: JSON.stringify(t, null, 2) + '\n' };
  if (tab === 'readme') return { path: `${folder}/README.md`, content: buildTaskReadme(t) };
  if (tab === 'verifier') return { path: `${folder}/verifier.md`, content: buildVerifierMd(t) };
  return { path: `PR title & body (${t.task_id})`, content: buildPrDescription(t) };
}

function ghNewUrl(folder, filename, value) {
  return `${REPO_NEW_BASE}${encodeURIComponent(folder)}?filename=${encodeURIComponent(filename)}&value=${encodeURIComponent(value)}`;
}

function updatePreview() {
  const t = buildTaskPrObject();
  const checks = evaluateCiChecks(t);
  const ciEl = $('#ciChecklist');
  if (ciEl) {
    ciEl.innerHTML = checks.map(c =>
      `<div class="ci-row ${c.ok ? 'pass' : 'warn'}"><span>${tx(c.en, c.zh)}</span><span class="ci-badge">${c.ok ? 'PASS' : tx('NEEDED', '待补全')}</span></div>`
    ).join('');
  }

  const active = getTabContent(t, state.activeTab);
  $('#previewPath').textContent = active.path;
  $('#manifestPreview').textContent = active.content;

  const folder = `tasks/${t.task_id}`;
  const taskJson = JSON.stringify(t, null, 2) + '\n';
  const readmeMd = buildTaskReadme(t);
  const verifierMd = buildVerifierMd(t);
  if ($('#ghTaskLink')) $('#ghTaskLink').href = ghNewUrl(folder, 'task.json', taskJson);
  if ($('#ghReadmeLink')) $('#ghReadmeLink').href = ghNewUrl(folder, 'README.md', readmeMd);
  if ($('#ghVerifierLink')) $('#ghVerifierLink').href = ghNewUrl(folder, 'verifier.md', verifierMd);

  if ($('#treePreview')) {
    $('#treePreview').textContent =
      `tasks/${t.task_id}/\n` +
      `├── task.json       (dd-task-pr-v1 + canary)\n` +
      `├── README.md       (public task card)\n` +
      `└── verifier.md     (strict binary {0,1} rules)`;
  }
  if ($('#vaultBadge')) {
    $('#vaultBadge').textContent = state.lastZipSha
      ? tx(`Vault SHA-256 linked: ${state.lastZipSha.slice(0, 14)}…`, `已写入密封包 SHA-256：${state.lastZipSha.slice(0, 14)}…`)
      : '';
  }
}

function showStatus(kind, html) {
  const el = $('#subStatus');
  el.className = 'sub-status show ' + kind;
  el.innerHTML = html;
}

// Primary Action 1: Open pre-filled GitHub PR editor for tasks/<task_id>/task.json
$('#caseForm').addEventListener('submit', async e => {
  e.preventDefault();
  const t = buildTaskPrObject();
  const checks = evaluateCiChecks(t);
  const failed = checks.filter(c => !c.ok);
  if (failed.length) {
    showStatus('err', tx('Complete all CI requirements first: ', '请先补全以下 CI 必填项：') + failed.map(c => tx(c.en, c.zh)).join(' · '));
    return;
  }
  const folder = `tasks/${t.task_id}`;
  const taskJson = JSON.stringify(t, null, 2) + '\n';
  const readmeMd = buildTaskReadme(t);
  const verifierMd = buildVerifierMd(t);
  const prBody = buildPrDescription(t);
  try { await navigator.clipboard.writeText(prBody); } catch { }

  const urlTask = ghNewUrl(folder, 'task.json', taskJson);
  const urlReadme = ghNewUrl(folder, 'README.md', readmeMd);
  const urlVerifier = ghNewUrl(folder, 'verifier.md', verifierMd);
  window.open(urlTask, '_blank', 'noopener,noreferrer');

  showStatus('ok',
    tx(`<strong>CI preflight passed &amp; PR description copied!</strong><br>Target folder: <code>${folder}/</code><br>` +
      `<a href="${urlTask}" target="_blank" rel="noopener noreferrer">1. Create task.json ↗</a> · ` +
      `<a href="${urlReadme}" target="_blank" rel="noopener noreferrer">2. Create README.md ↗</a> · ` +
      `<a href="${urlVerifier}" target="_blank" rel="noopener noreferrer">3. Create verifier.md ↗</a>`,
      `<strong>已通过 CI 预检，PR 描述已复制到剪贴板！</strong><br>目标目录：<code>${folder}/</code><br>` +
      `<a href="${urlTask}" target="_blank" rel="noopener noreferrer">1. 创建 task.json ↗</a> · ` +
      `<a href="${urlReadme}" target="_blank" rel="noopener noreferrer">2. 创建 README.md ↗</a> · ` +
      `<a href="${urlVerifier}" target="_blank" rel="noopener noreferrer">3. 创建 verifier.md ↗</a>`)
  );
});

// Primary Action 2: Download complete CI-ready tasks/<task_id>/ folder as .zip
$('#downloadPrFolderBtn')?.addEventListener('click', () => {
  const t = buildTaskPrObject();
  const checks = evaluateCiChecks(t);
  const failed = checks.filter(c => !c.ok);
  if (failed.length) {
    showStatus('err', tx('Complete all CI requirements before downloading: ', '下载前请先补全 CI 必填项：') + failed.map(c => tx(c.en, c.zh)).join(' · '));
    return;
  }
  const folder = `tasks/${t.task_id}`;
  const entries = [
    { path: `${folder}/task.json`, data: JSON.stringify(t, null, 2) + '\n' },
    { path: `${folder}/README.md`, data: buildTaskReadme(t) },
    { path: `${folder}/verifier.md`, data: buildVerifierMd(t) },
    { path: `PR_DESCRIPTION.md`, data: buildPrDescription(t) }
  ];
  const blob = buildZip(entries);
  const filename = `dd-task-pr-${t.task_id}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  showStatus('ok',
    tx(`<strong>Task PR folder packaged:</strong> <code>${filename}</code> (${fmtBytes(blob.size)})<br>Unzip into your fork of <code>Detective-Dojo.github.io</code> and open a Pull Request titled <code>[Task] ${t.task_id}: ${t.title}</code>.`,
      `<strong>完整 PR 任务文件夹已打包：</strong><code>${filename}</code>（${fmtBytes(blob.size)}）<br>解压至仓库根目录提交分支并提 PR，标题建议：<code>[Task] ${t.task_id}: ${t.title}</code>。`)
  );
});

$('#copyPrBodyBtn')?.addEventListener('click', async () => {
  const t = buildTaskPrObject();
  const txt = buildPrDescription(t);
  try { await navigator.clipboard.writeText(txt); } catch { }
  showStatus('ok', tx('Copied formatted Pull Request description to clipboard.', '已将标准 PR 描述模板复制到剪贴板。'));
});

$('#copyActiveTabBtn')?.addEventListener('click', async () => {
  const t = buildTaskPrObject();
  const active = getTabContent(t, state.activeTab);
  try { await navigator.clipboard.writeText(active.content); } catch { }
  const btn = $('#copyActiveTabBtn');
  const prev = btn.textContent;
  btn.textContent = tx('Copied!', '已复制');
  setTimeout(() => { btn.textContent = prev; }, 1400);
});

$$('#previewTabs button').forEach(btn => btn.addEventListener('click', () => {
  state.activeTab = btn.dataset.tab;
  $$('#previewTabs button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
  updatePreview();
}));

// Optional Secondary Lane: Local Sealed Private Media Vault (.zip) with WebCrypto SHA-256
async function createPrivateVaultZip() {
  const t = buildTaskPrObject();
  const vault = {
    schema: 'dd-private-vault-v1',
    canary: CANARY,
    created_at: new Date().toISOString(),
    task_id: t.task_id,
    title: t.title,
    track: t.track,
    pillar: t.pillar,
    network_policy: t.network_policy,
    deliverable: t.deliverable,
    full_prompt: $('#casePrompt').value.trim(),
    ground_truth: $('#caseGT').value.trim(),
    verify_criteria: $('#caseRubric').value.trim(),
    inputs: state.inputs.map(f => ({ path: 'inputs/' + f.name, mime: f.mime, bytes: f.size, sha256: f.sha256 })),
    gt_media: state.gt.map(f => ({ path: 'private_gt/' + f.name, mime: f.mime, bytes: f.size, sha256: f.sha256 })),
    contributor: {
      ...t.contributor,
      contact_email: $('#authorEmail').value.trim()
    }
  };
  const entries = [
    { path: 'vault_manifest.json', data: JSON.stringify(vault, null, 2) + '\n' },
    { path: 'task.json', data: JSON.stringify(t, null, 2) + '\n' },
    ...state.inputs.map(f => ({ path: 'inputs/' + f.name, data: f.bytes })),
    ...state.gt.map(f => ({ path: 'private_gt/' + f.name, data: f.bytes }))
  ];
  const blob = buildZip(entries);
  const sha = await sha256Hex(await blob.arrayBuffer());
  state.lastZipSha = sha;
  updatePreview();
  return { blob, filename: `dd-private-vault-${t.task_id}.zip`, sha };
}

$('#buildPrivateZipBtn')?.addEventListener('click', async () => {
  const hasPayload = state.inputs.length > 0 || state.gt.length > 0 || $('#casePrompt').value.trim() || $('#caseGT').value.trim();
  if (!hasPayload) {
    showStatus('err', tx('Attach at least one clue file or enter a private prompt/ground truth to seal a local vault.', '请至少添加一个线索文件，或填写私有题面/标准答案再生成本地密封包。'));
    return;
  }
  const btn = $('#buildPrivateZipBtn');
  btn.disabled = true;
  try {
    const { blob, filename, sha } = await createPrivateVaultZip();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showStatus('ok',
      tx(`<strong>Private local vault generated:</strong> <code>${filename}</code> (${fmtBytes(blob.size)})<br>` +
        `<strong>SHA-256 injected into task.json:</strong> <code>${sha}</code><br>` +
        `Keep this archive private; commit only the CI-checked files in <code>tasks/${getTaskId()}/</code> to your GitHub PR.`,
        `<strong>本地私有密封包已生成：</strong><code>${filename}</code>（${fmtBytes(blob.size)}）<br>` +
        `<strong>已自动注入 task.json 的 SHA-256：</strong><code>${sha}</code><br>` +
        `请私密保存该压缩包，GitHub PR 只需提交 <code>tasks/${getTaskId()}/</code> 中的脱敏任务文件。`)
    );
  } catch (err) {
    showStatus('err', tx('Vault packaging error: ', '打包失败：') + String(err));
  } finally {
    btn.disabled = false;
  }
});

$('#directSendBtn')?.addEventListener('click', async () => {
  const endpoint = state.config?.intake_endpoint;
  if (!endpoint) return;
  const btn = $('#directSendBtn');
  btn.disabled = true;
  try {
    const { blob, filename, sha } = await createPrivateVaultZip();
    const fd = new FormData();
    fd.append('bundle', blob, filename);
    fd.append('sha256', sha);
    const res = await fetch(endpoint, { method: 'POST', body: fd });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    showStatus('ok', tx(`Uploaded to private intake. SHA-256: <code>${sha}</code>`, `已直传私有评审通道。SHA-256：<code>${sha}</code>`));
  } catch (err) {
    showStatus('err', tx('Private upload failed: ', '直传失败：') + String(err));
  } finally {
    btn.disabled = false;
  }
});

$$('#caseForm input, #caseForm select, #caseForm textarea').forEach(el => {
  el.addEventListener('input', updatePreview);
  el.addEventListener('change', updatePreview);
});

fetch('../data/submit_config.json', { cache: 'no-cache' })
  .then(r => r.ok ? r.json() : null)
  .then(cfg => {
    state.config = cfg || {};
    if (state.config.intake_endpoint) $('#directSendBtn').hidden = false;
    updateDeliveryHint();
  })
  .catch(() => { state.config = {}; updateDeliveryHint(); });

function updateDeliveryHint() {
  const el = $('#deliveryHint');
  if (!el) return;
  el.textContent = tx(
    'GitHub PR limit: ≤ 5 MB/file · Canary: ' + CANARY,
    'GitHub PR 限制：单文件 ≤ 5 MB · 金丝雀标记：' + CANARY
  );
}

$$('[data-zh]').forEach(n => n.dataset.en = n.textContent);
function localize() {
  document.documentElement.lang = cn ? 'zh' : 'en';
  document.title = tx('Task PR Studio — Detective Dojo', 'Task PR 投稿工坊 — Detective Dojo');
  $$('[data-zh]').forEach(n => n.textContent = n.dataset[cn ? 'zh' : 'en']);
  $('#lang').textContent = tx('中文', 'EN');
  $('#lang').setAttribute('aria-label', tx('切换到中文', 'Switch to English'));
  $('#watchLink').href = '../watch/' + (cn ? '?lang=zh' : '?lang=en');
  $('#backHomeBtn').href = cn ? '../?lang=zh' : '../';
  renderFiles('inputs');
  renderFiles('gt');
  updateDeliveryHint();
  updatePreview();
}
$('#lang').onclick = () => {
  cn = !cn; localize();
  const u = new URL(location.href);
  u.searchParams.set('lang', cn ? 'zh' : 'en');
  try { history.replaceState({}, '', u.href); } catch { }
};
localize();
