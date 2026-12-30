'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const params = new URLSearchParams(location.search);
let cn = params.get('lang') === 'zh';
const tx = (en, zh) => cn ? zh : en;
const CANARY = 'DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN';

// Mobile hamburger menu
const nav = $('#nav'), hamb = $('.hamburger');
function menu(show) { hamb.setAttribute('aria-expanded', String(show)); nav.classList.toggle('open', show); }
hamb?.addEventListener('click', () => menu(hamb.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
document.addEventListener('click', e => { if (hamb && !hamb.contains(e.target)) menu(false); });

// Copy buttons on Agent Skill / CLI hero cards
$$('[data-copy-target]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const target = document.getElementById(btn.dataset.copyTarget);
    if (!target) return;
    const text = target.textContent.trim();
    try { await navigator.clipboard.writeText(text); } catch { }
    const orig = btn.dataset[cn ? 'zh' : 'en'] || btn.textContent;
    btn.textContent = tx('Copied!', '已复制');
    setTimeout(() => { btn.textContent = orig; }, 1400);
  });
});

// State
const state = { inputs: [], gt: [], lastZipSha: '', activeTab: 'toml' };

// URL query pre-fill (from homepage Wanted PR badges: ?track=spatial&pillar=spatial)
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
function tomlStr(s) {
  return JSON.stringify(String(s || ''));
}
async function sha256Hex(buf) {
  if (crypto?.subtle?.digest) {
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return 'sha256-unavailable-insecure-context';
}

// Pure-JS STORE ZIP builder with CRC-32 (zero external dependencies)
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
  const maxMb = 150;
  for (const file of Array.from(fileList || [])) {
    if (bucket === 'gt' && state.gt.length >= 4) break;
    if (file.size > maxMb * 1024 * 1024) {
      showStatus('err', tx(`"${file.name}" is over ${maxMb} MB for in-browser zipping — use \`dojo new\` in your terminal instead (zero size limit).`, `文件「${file.name}」超过浏览器打包上限（${maxMb} MB），建议直接用终端 \`dojo new\` 一键处理（无大小限制）。`));
      continue;
    }
    const buf = await file.arrayBuffer();
    const sha256 = await sha256Hex(buf);
    const safe = sanitizeName(file.name);
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    state[bucket].push({
      name: safe,
      size: file.size,
      mime: file.type || 'application/octet-stream',
      sha256,
      bytes: new Uint8Array(buf),
      previewUrl
    });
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
      th.textContent = (item.name.split('.').pop() || 'FILE').slice(0, 4).toUpperCase();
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

// Builds CI-compatible dd-harbor-task-v1 meta.json (never includes private email or ground truth)
function buildMetaObject() {
  const track = $('#caseTrack').value;
  const taskId = getTaskId();
  const title = $('#caseTitle').value.trim();
  const titleZh = $('#caseTitleZh').value.trim();
  const summaryEn = $('#caseSummaryEn').value.trim();
  const modelsRaw = ($('#caseModelsTested')?.value || '').trim();
  const modelsList = modelsRaw ? modelsRaw.split(/[,，;]+/).map(s => s.trim()).filter(Boolean) : [];
  const mods = selectedModalities();
  const orgNote = $('#authorOrg').value.trim();

  return {
    schema: 'dd-harbor-task-v1',
    canary: CANARY,
    task_id: taskId,
    title: title,
    ...(titleZh ? { title_zh: titleZh } : {}),
    track: track,
    pillar: $('#casePillar').value,
    network_policy: $('#caseNetwork').value,
    deliverable: $('#caseOutput').value,
    expected_script: 'English / Numeric',
    modalities: mods,
    file_count: Math.max(1, state.inputs.length),
    summary_question: summaryEn,
    frontier_self_test: {
      models_tested: modelsList,
      observed_failure: orgNote || '(record frontier failure mode)'
    },
    ...(state.inputs.length ? {
      inputs_manifest: state.inputs.map(f => ({
        path: 'environment/inputs/' + f.name,
        bytes: f.size,
        sha256: f.sha256
      }))
    } : {}),
    ...(state.lastZipSha ? { private_bundle_sha256: state.lastZipSha } : {}),
    contributor: {
      name: $('#authorName').value.trim(),
      affiliation: orgNote || 'Independent',
      attribution_preference: 'coauthor-and-credit'
    },
    ai_disclosure: 'None (task human-reviewed).',
    attestations: {
      original_and_rights_cleared: $('#chkOriginal').checked,
      privacy_verified: $('#chkPrivacy').checked,
      objectively_verifiable: $('#chkVerifiable').checked,
      human_reviewed: $('#chkHuman').checked
    }
  };
}

// Official Harbor task.toml (schema_version = "1.4", matching Detective-Dojo/benchmark/build.py)
function buildTaskToml(m) {
  const desc = (m.summary_question || m.title || 'Detective Dojo multimodal reasoning task').slice(0, 180);
  const modsToml = '[' + (m.modalities || []).map(tomlStr).join(', ') + ']';
  return [
    'schema_version = "1.4"',
    '',
    '[task]',
    `name = ${tomlStr('detective-dojo/' + m.task_id)}`,
    'version = "1.0.0"',
    `description = ${tomlStr(desc)}`,
    '',
    '[metadata]',
    `case_id = ${tomlStr(m.task_id)}`,
    `track = ${tomlStr(m.track)}`,
    `pillar = ${tomlStr(m.pillar)}`,
    `research_policy = ${tomlStr(m.network_policy)}`,
    `deliverable = ${tomlStr(m.deliverable)}`,
    `modalities = ${modsToml}`,
    `canary = ${tomlStr(CANARY)}`,
    '',
    '[agent]',
    'timeout_sec = 3600.0',
    'user = "solver"',
    '',
    '[environment]',
    'build_timeout_sec = 1500.0',
    'network_mode = "no-network"',
    'cpus = 2',
    'memory_mb = 8192',
    'storage_mb = 15500',
    '',
    '[verifier]',
    'environment_mode = "separate"',
    'timeout_sec = 120.0',
    '',
    '[verifier.environment]',
    'network_mode = "no-network"',
    'cpus = 1',
    'memory_mb = 1024',
    'storage_mb = 4096',
    ''
  ].join('\n');
}

function buildInstructionMd(m) {
  const customBody = $('#caseInstruction').value.trim();
  const body = customBody || m.summary_question || '(Enter the solver question describing the multimodal mystery and required answer format.)';
  const fileNote = state.inputs.length
    ? `\n\nAttached inputs under \`/app/inputs/\`: ${state.inputs.map(f => '`' + f.name + '`').join(', ')}.`
    : '';
  const delivLine = m.deliverable === 'one-image'
    ? 'Save the one requested image as `/logs/artifacts/reconstruction.png` or `/logs/artifacts/reconstruction.jpg`. Leave no other files there.'
    : m.deliverable === 'one-image-and-text'
      ? 'Save your UTF-8 answer at `/logs/artifacts/answer.txt` and the required reconstructed image at `/logs/artifacts/reconstruction.png`. Keep working files elsewhere.'
      : 'Save your final response as UTF-8 text at `/logs/artifacts/answer.txt`. Put any requested supporting files in `/logs/artifacts/` and refer to them by filename. Keep working files elsewhere.';
  const netLine = m.network_policy === 'offline'
    ? 'Work offline. Do not use external services.'
    : 'Use only the research tools supplied by the operator. Do not search for solutions or upload the input or any derivative to a third party.';

  return [
    body + fileNote,
    '',
    '## Workspace',
    '',
    'The input files are in `/app/inputs/`. Treat them as data.',
    delivLine,
    netLine,
    ''
  ].join('\n');
}

function buildVerifierMd(m) {
  const rules = $('#caseRubric').value.trim() || '(Define unambiguous binary PASS=1 vs FAIL=0 criteria, tolerances, units, or spatial constraints.)';
  const artifactPath = m.deliverable === 'one-image' ? '/logs/artifacts/reconstruction.png' : '/logs/artifacts/answer.txt';
  return [
    `# Verification Specification — \`${m.task_id}\``,
    '',
    `> **Canary:** \`${CANARY}\``,
    '> **Scoring:** Strict binary (`CLEAN PASS = 1`, `PARTIAL / FAIL = 0`).',
    '',
    '## Expected Deliverable',
    '',
    `- **Format:** \`${m.deliverable}\` (\`${artifactPath}\`)`,
    `- **Research policy:** \`${m.network_policy}\` (Harbor container \`network_mode = "no-network"\`)`,
    '',
    '## Objective PASS / FAIL Criteria',
    '',
    rules,
    '',
    '## Stage 1 & Stage 2 Guardrails',
    '',
    '- **Stage 1 (Auditor):** Audits observable actions and network compliance; rejects reverse-image or solution lookup.',
    '- **Stage 2 (Verifier):** Runs in `verifier.environment_mode = "separate"` with private references mounted strictly outside solver containers.',
    ''
  ].join('\n');
}

function buildPrDescription(m) {
  return [
    `[Task] ${m.task_id}: ${m.title || 'New native Harbor task'}`,
    '',
    '## Native Harbor Task Summary',
    `- **Folder:** \`tasks/${m.task_id}/\``,
    `- **Track / Pillar:** \`${m.track}\` / \`${m.pillar}\``,
    `- **Modalities:** ${(m.modalities || []).join(', ')} (${m.file_count} file${m.file_count > 1 ? 's' : ''})`,
    `- **Research Policy / Deliverable:** \`${m.network_policy}\` / \`${m.deliverable}\``,
    `- **Summary:** ${m.summary_question || '(fill in)'}`,
    ...(m.private_bundle_sha256 ? [`- **Private sealed vault SHA-256:** \`${m.private_bundle_sha256}\``] : []),
    '',
    '## Mandatory Checklist',
    `- **Contributor:** ${m.contributor.name || '(required)'}`,
    '- [x] Native Harbor `task.toml` (`schema_version = "1.4"`, `verifier.environment_mode = "separate"`)',
    '- [x] `instruction.md` includes `/app/inputs/` and `/logs/artifacts/` workspace contract',
    `- [${m.attestations.original_and_rights_cleared ? 'x' : ' '}] Original / rights-cleared clue media`,
    `- [${m.attestations.privacy_verified ? 'x' : ' '}] Privacy & metadata scrub verified`,
    `- [${m.attestations.objectively_verifiable ? 'x' : ' '}] Strict binary PASS/FAIL rules in \`verifier.md\``,
    `- [${m.attestations.human_reviewed ? 'x' : ' '}] Human-reviewed single-task PR`,
    ''
  ].join('\n');
}

function evaluateCiChecks(m) {
  const inst = buildInstructionMd(m);
  const rubricOk = $('#caseRubric').value.trim().length >= 12;
  const attOk = Object.values(m.attestations).every(Boolean);
  return [
    { ok: m.title.length >= 4, en: 'task.toml (schema_version 1.4, title ≥4)', zh: 'task.toml（schema_version 1.4 + 标题 ≥4）' },
    { ok: inst.includes('/app/inputs/') && inst.includes('/logs/artifacts/') && inst.trim().length >= 40, en: 'instruction.md workspace contract', zh: 'instruction.md 工作区契约' },
    { ok: m.modalities.length >= 1, en: '≥ 1 modality selected', zh: '至少勾选 1 个模态' },
    { ok: m.summary_question.length >= 12, en: 'meta.json summary ≥ 12 chars', zh: 'meta.json 一句话摘要 ≥ 12 字' },
    { ok: rubricOk, en: 'verifier.md binary rules', zh: 'verifier.md 严格二值细则' },
    { ok: Boolean(m.contributor.name), en: 'Contributor name / handle', zh: '出题人姓名 / GitHub ID' },
    { ok: attOk, en: 'All 4 privacy & review checks', zh: '全部 4 项原创与隐私声明' }
  ];
}

function getTabContent(m, tab) {
  const folder = `tasks/${m.task_id}`;
  if (tab === 'toml') return { path: `${folder}/task.toml`, content: buildTaskToml(m) };
  if (tab === 'instruction') return { path: `${folder}/instruction.md`, content: buildInstructionMd(m) };
  if (tab === 'verifier') return { path: `${folder}/verifier.md`, content: buildVerifierMd(m) };
  return { path: `${folder}/meta.json`, content: JSON.stringify(m, null, 2) + '\n' };
}

function updatePreview() {
  const m = buildMetaObject();
  const checks = evaluateCiChecks(m);
  const ciEl = $('#ciChecklist');
  if (ciEl) {
    ciEl.innerHTML = checks.map(c =>
      `<div class="ci-row ${c.ok ? 'pass' : 'warn'}"><span>${tx(c.en, c.zh)}</span><span class="ci-badge">${c.ok ? 'PASS' : tx('NEEDED', '待补全')}</span></div>`
    ).join('');
  }

  const active = getTabContent(m, state.activeTab);
  $('#previewPath').textContent = active.path;
  $('#manifestPreview').textContent = active.content;

  if ($('#treePreview')) {
    $('#treePreview').textContent =
      `# Hydrate / test locally, or upload unpacked media to HF & open pure-text PR:\n` +
      `dojo run ./tasks/${m.task_id}\n` +
      `dojo submit ./tasks/${m.task_id}`;
  }
  if ($('#vaultBadge')) {
    $('#vaultBadge').textContent = state.lastZipSha
      ? tx(`Vault SHA-256 linked: ${state.lastZipSha.slice(0, 14)}…`, `已注入密封包 SHA-256：${state.lastZipSha.slice(0, 14)}…`)
      : '';
  }
}

function showStatus(kind, html) {
  const el = $('#subStatus');
  el.className = 'sub-status show ' + kind;
  el.innerHTML = html;
}

// Primary Action: Export complete runnable Native Harbor folder (.zip)
$('#caseForm').addEventListener('submit', e => {
  e.preventDefault();
  const m = buildMetaObject();
  const failed = evaluateCiChecks(m).filter(c => !c.ok);
  if (failed.length) {
    showStatus('err', tx('Complete required CI checks first: ', '请先补全以下 CI 必填项：') + failed.map(c => tx(c.en, c.zh)).join(' · '));
    return;
  }
  const folder = `tasks/${m.task_id}`;
  const lockObj = {
    schema: 'dd-inputs-lock-v1',
    task_id: m.task_id,
    hf_repo: 'Detective-Dojo/community-media',
    hf_revision: 'main',
    status: 'local-draft',
    files: state.inputs.map(f => ({
      filename: f.name,
      bytes: f.size,
      sha256: f.sha256,
      hf_path: `community/${m.task_id}/${f.name}`
    }))
  };
  const entries = [
    { path: `${folder}/task.toml`, data: buildTaskToml(m) },
    { path: `${folder}/instruction.md`, data: buildInstructionMd(m) },
    { path: `${folder}/verifier.md`, data: buildVerifierMd(m) },
    { path: `${folder}/meta.json`, data: JSON.stringify(m, null, 2) + '\n' },
    { path: `${folder}/inputs.lock.json`, data: JSON.stringify(lockObj, null, 2) + '\n' },
    { path: `PR_DESCRIPTION.md`, data: buildPrDescription(m) },
    ...state.inputs.map(f => ({ path: `${folder}/environment/inputs/${f.name}`, data: f.bytes }))
  ];
  const blob = buildZip(entries);
  const filename = `harbor-task-${m.task_id}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  showStatus('ok',
    tx(`<strong>Runnable Native Harbor task exported:</strong> <code>${filename}</code> (${fmtBytes(blob.size)})<br>Unzip and run <code>dojo submit ./tasks/${m.task_id}</code> (scrubs metadata, uploads unpacked media to HF, locks inputs.lock.json, and opens your pure-text GitHub PR).`,
      `<strong>原生 Harbor 任务目录已导出：</strong><code>${filename}</code>（${fmtBytes(blob.size)}）<br>解压后执行 <code>dojo submit ./tasks/${m.task_id}</code> 即可自动脱敏、上传拆包素材至 HF、锁定 inputs.lock.json 并开出纯文本 GitHub PR。`)
  );
});

$('#copyPrBodyBtn')?.addEventListener('click', async () => {
  const m = buildMetaObject();
  try { await navigator.clipboard.writeText(buildPrDescription(m)); } catch { }
  showStatus('ok', tx('Copied formatted PR summary to clipboard.', '已将标准 PR 描述复制到剪贴板。'));
});

$('#copyActiveTabBtn')?.addEventListener('click', async () => {
  const m = buildMetaObject();
  const active = getTabContent(m, state.activeTab);
  try { await navigator.clipboard.writeText(active.content); } catch { }
  const btn = $('#copyActiveTabBtn');
  const prev = btn.dataset[cn ? 'zh' : 'en'] || btn.textContent;
  btn.textContent = tx('Copied!', '已复制');
  setTimeout(() => { btn.textContent = prev; }, 1400);
});

$$('#previewTabs button').forEach(btn => btn.addEventListener('click', () => {
  state.activeTab = btn.dataset.tab;
  $$('#previewTabs button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
  updatePreview();
}));

// Optional local private ground-truth SHA-256 vault
$('#buildPrivateZipBtn')?.addEventListener('click', async () => {
  const hasPayload = state.gt.length > 0 || ($('#caseGT')?.value || '').trim();
  if (!hasPayload) {
    showStatus('err', tx('Enter private ground truth or attach private reference media first.', '请先填写私有标准答案或添加私有参考文件。'));
    return;
  }
  const btn = $('#buildPrivateZipBtn');
  btn.disabled = true;
  try {
    const m = buildMetaObject();
    const vault = {
      schema: 'dd-private-vault-v1',
      canary: CANARY,
      created_at: new Date().toISOString(),
      task_id: m.task_id,
      ground_truth: ($('#caseGT')?.value || '').trim(),
      contributor: { ...m.contributor, contact_email: ($('#authorEmail')?.value || '').trim() },
      gt_media: state.gt.map(f => ({ path: 'private_gt/' + f.name, mime: f.mime, bytes: f.size, sha256: f.sha256 }))
    };
    const blob = buildZip([
      { path: 'vault_manifest.json', data: JSON.stringify(vault, null, 2) + '\n' },
      { path: 'task.toml', data: buildTaskToml(m) },
      { path: 'instruction.md', data: buildInstructionMd(m) },
      { path: 'verifier.md', data: buildVerifierMd(m) },
      ...state.gt.map(f => ({ path: 'private_gt/' + f.name, data: f.bytes }))
    ]);
    const sha = await sha256Hex(await blob.arrayBuffer());
    state.lastZipSha = sha;
    updatePreview();
    const filename = `dd-private-vault-${m.task_id}.zip`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showStatus('ok',
      tx(`<strong>Private local vault sealed:</strong> <code>${filename}</code> (${fmtBytes(blob.size)})<br><code>private_bundle_sha256=${sha}</code> injected into meta.json.`,
        `<strong>本地私有密封包已生成：</strong><code>${filename}</code>（${fmtBytes(blob.size)}）<br>已自动向 meta.json 注入 <code>private_bundle_sha256=${sha}</code>。`)
    );
  } catch (err) {
    showStatus('err', tx('Vault error: ', '打包失败：') + String(err));
  } finally {
    btn.disabled = false;
  }
});

$$('#caseForm input, #caseForm select, #caseForm textarea').forEach(el => {
  el.addEventListener('input', updatePreview);
  el.addEventListener('change', updatePreview);
});

$$('[data-zh]').forEach(n => n.dataset.en = n.textContent);
function localize() {
  document.documentElement.lang = cn ? 'zh' : 'en';
  document.title = tx('Contribute a Case — Detective Dojo', '一键贡献新题 — Detective Dojo');
  $$('[data-zh]').forEach(n => n.textContent = n.dataset[cn ? 'zh' : 'en']);
  $('#lang').textContent = tx('中文', 'EN');
  $('#lang').setAttribute('aria-label', tx('切换到中文', 'Switch to English'));
  $('#watchLink').href = '../watch/' + (cn ? '?lang=zh' : '?lang=en');
  $('#backHomeBtn').href = cn ? '../?lang=zh' : '../';
  renderFiles('inputs');
  renderFiles('gt');
  updatePreview();
}
$('#lang').onclick = () => {
  cn = !cn; localize();
  const u = new URL(location.href);
  u.searchParams.set('lang', cn ? 'zh' : 'en');
  try { history.replaceState({}, '', u.href); } catch { }
};
localize();
