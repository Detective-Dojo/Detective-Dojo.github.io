'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const params = new URLSearchParams(location.search);
let cn = params.get('lang') === 'zh';
const tx = (en, zh) => cn ? zh : en;
const CANARY = 'DETECTIVEDOJO-CANARY-DD78-DO-NOT-TRAIN';
const REPO_NEW_BASE = 'https://github.com/Detective-Dojo/Detective-Dojo.github.io/new/main';

// Mobile hamburger menu
const nav = $('#nav'), hamb = $('.hamburger');
function menu(show) { hamb.setAttribute('aria-expanded', String(show)); nav.classList.toggle('open', show); }
hamb?.addEventListener('click', () => menu(hamb.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
document.addEventListener('click', e => { if (hamb && !hamb.contains(e.target)) menu(false); });

// State
const state = { inputs: [], gt: [], config: null, lastZipSha: '', activeTab: 'toml' };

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
      showStatus('err', tx(`File "${file.name}" exceeds ${maxMb} MB browser limit.`, `文件「${file.name}」超过 ${maxMb} MB 浏览器封装上限。`));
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
    const tag = bucket === 'inputs' ? (item.size <= 5 * 1024 * 1024 ? ' · GitHub OK' : ' · >5 MB (HF PR)') : '';
    const mt = document.createElement('div');
    mt.className = 'file-meta'; mt.textContent = `${fmtBytes(item.size)} · sha256:${item.sha256.slice(0, 12)}…${tag}`;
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

function hasLargeInputs() {
  return state.inputs.some(f => f.size > 5 * 1024 * 1024);
}

// Builds exact CI-compatible dd-harbor-task-v1 meta.json (never includes private email or ground truth)
function buildMetaObject() {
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
  const mediaDelivery = state.lastZipSha ? 'private-vault' : (hasLargeInputs() ? 'hf-dataset-pr' : 'github-inputs');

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
    expected_script: $('#caseLang').value.trim() || 'English / Numeric',
    modalities: mods,
    file_count: fileCount,
    summary_question: summaryEn,
    ...(summaryZh ? { summary_question_zh: summaryZh } : {}),
    frontier_self_test: {
      models_tested: modelsList,
      observed_failure: $('#caseFailure').value.trim() || '(describe observed frontier failure mode)'
    },
    media_delivery: mediaDelivery,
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
}

// Generates official Harbor schema_version = "1.4" task.toml matching Detective-Dojo/benchmark/build.py
function buildTaskToml(m) {
  const timeout = Math.max(300, Number($('#caseTimeout').value) || 3600);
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
    `timeout_sec = ${timeout.toFixed(1)}`,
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

// Generates executable Harbor instruction.md matching Detective-Dojo/benchmark/build.py
function buildInstructionMd(m) {
  const customBody = $('#caseInstruction').value.trim();
  const body = customBody || m.summary_question || '(Enter the solver prompt describing the multimodal mystery and exact answer format.)';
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
    `- **Expected script / units:** ${m.expected_script}`,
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
  const largeNote = hasLargeInputs()
    ? '- [x] Large raw media (>5 MB) submitted via Hugging Face Dataset PR or sealed local vault'
    : '- [x] Small clue files (≤5 MB) included under `environment/inputs/` (or media hash recorded)';
  return [
    `[Task] ${m.task_id}: ${m.title || 'New native Harbor task'}`,
    '',
    '## Native Harbor Task Summary',
    `- **Folder:** \`tasks/${m.task_id}/\``,
    `- **Track / Pillar:** \`${m.track}\` / \`${m.pillar}\``,
    `- **Modalities:** ${(m.modalities || []).join(', ')} (${m.file_count} file${m.file_count > 1 ? 's' : ''})`,
    `- **Research Policy / Deliverable:** \`${m.network_policy}\` / \`${m.deliverable}\``,
    `- **One-sentence public summary:** ${m.summary_question || '(fill in)'}`,
    ...(m.private_bundle_sha256 ? [`- **Private sealed vault SHA-256:** \`${m.private_bundle_sha256}\``] : []),
    '',
    '## Media Delivery',
    largeNote,
    '',
    '## Frontier Self-Test',
    `- **Models tested:** ${m.frontier_self_test.models_tested.join(', ') || 'TBD'}`,
    `- **Observed failure:** ${m.frontier_self_test.observed_failure}`,
    '',
    '## Mandatory Checklist (Validated by `validate-task-pr.yml`)',
    `- **Contributor:** ${m.contributor.name || '(required)'} (${m.contributor.affiliation})`,
    `- **AI disclosure:** ${m.ai_disclosure}`,
    '- [x] Native Harbor `schema_version = "1.4"` (`task.toml`) with `verifier.environment_mode = "separate"`',
    '- [x] `instruction.md` contains `/app/inputs/` and `/logs/artifacts/` workspace contract',
    `- [${m.attestations.original_and_rights_cleared ? 'x' : ' '}] Original / rights-cleared clue media`,
    `- [${m.attestations.privacy_verified ? 'x' : ' '}] Frame-by-frame privacy & PII check completed`,
    `- [${m.attestations.objectively_verifiable ? 'x' : ' '}] Strict binary PASS/FAIL verifier rules documented in \`verifier.md\``,
    `- [${m.attestations.human_reviewed ? 'x' : ' '}] Human-reviewed single-task PR`,
    ''
  ].join('\n');
}

// Mirrors .github/workflows/validate-task-pr.yml assertions live!
function evaluateCiChecks(m) {
  const inst = buildInstructionMd(m);
  const rubricOk = $('#caseRubric').value.trim().length >= 12;
  const attOk = Object.values(m.attestations).every(Boolean);
  const timeoutOk = Number($('#caseTimeout').value) >= 300;
  return [
    { ok: timeoutOk && m.title.length >= 4, en: 'task.toml (schema_version 1.4, title ≥4)', zh: 'task.toml（schema_version 1.4 + 标题 ≥4）' },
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
  if (tab === 'meta') return { path: `${folder}/meta.json`, content: JSON.stringify(m, null, 2) + '\n' };
  return { path: `PR title & body (${m.task_id})`, content: buildPrDescription(m) };
}

function ghNewUrl(folder, filename, value) {
  return `${REPO_NEW_BASE}?filename=${encodeURIComponent(folder + '/' + filename)}&value=${encodeURIComponent(value)}`;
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

  const folder = `tasks/${m.task_id}`;
  if ($('#ghTomlLink')) $('#ghTomlLink').href = ghNewUrl(folder, 'task.toml', buildTaskToml(m));
  if ($('#ghInstLink')) $('#ghInstLink').href = ghNewUrl(folder, 'instruction.md', buildInstructionMd(m));
  if ($('#ghVerLink')) $('#ghVerLink').href = ghNewUrl(folder, 'verifier.md', buildVerifierMd(m));
  if ($('#ghMetaLink')) $('#ghMetaLink').href = ghNewUrl(folder, 'meta.json', JSON.stringify(m, null, 2) + '\n');

  const smallCount = state.inputs.filter(f => f.size <= 5 * 1024 * 1024).length;
  const largeCount = state.inputs.length - smallCount;
  if ($('#treePreview')) {
    $('#treePreview').textContent =
      `tasks/${m.task_id}/\n` +
      `├── task.toml          (schema_version = "1.4")\n` +
      `├── instruction.md     (/app/inputs/ → /logs/artifacts/)\n` +
      `├── verifier.md        (strict binary {0,1})\n` +
      `├── meta.json          (dd-harbor-task-v1 + canary)\n` +
      `└── environment/inputs/${smallCount ? ` (${smallCount} file${smallCount > 1 ? 's' : ''} ≤5 MB ready)` : largeCount ? ` (${largeCount} >5 MB → HF PR)` : ''}`;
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

// Primary Action 1: Download complete runnable Native Harbor Task Folder (.zip)
$('#caseForm').addEventListener('submit', e => {
  e.preventDefault();
  const m = buildMetaObject();
  const checks = evaluateCiChecks(m);
  const failed = checks.filter(c => !c.ok);
  if (failed.length) {
    showStatus('err', tx('Complete all Harbor CI checks first: ', '请先补全以下 Harbor CI 必填项：') + failed.map(c => tx(c.en, c.zh)).join(' · '));
    return;
  }
  const folder = `tasks/${m.task_id}`;
  const entries = [
    { path: `${folder}/task.toml`, data: buildTaskToml(m) },
    { path: `${folder}/instruction.md`, data: buildInstructionMd(m) },
    { path: `${folder}/verifier.md`, data: buildVerifierMd(m) },
    { path: `${folder}/meta.json`, data: JSON.stringify(m, null, 2) + '\n' },
    { path: `PR_DESCRIPTION.md`, data: buildPrDescription(m) }
  ];
  let embedded = 0, skippedLarge = 0;
  if ($('#chkEmbedSmall')?.checked) {
    for (const f of state.inputs) {
      if (f.size <= 5 * 1024 * 1024) {
        entries.push({ path: `${folder}/environment/inputs/${f.name}`, data: f.bytes });
        embedded++;
      } else {
        skippedLarge++;
      }
    }
  }
  const blob = buildZip(entries);
  const filename = `harbor-task-${m.task_id}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  const extraNote = skippedLarge > 0
    ? tx(` (${skippedLarge} file >5 MB omitted for Git — upload those via Hugging Face Dataset PR.)`, `（${skippedLarge} 个 >5 MB 大文件未打入 Git 包，请走 Hugging Face Dataset PR 提交。）`)
    : '';
  showStatus('ok',
    tx(`<strong>Runnable Native Harbor folder exported:</strong> <code>${filename}</code> (${fmtBytes(blob.size)}, ${embedded} input file${embedded === 1 ? '' : 's'} embedded)${extraNote}<br>Unzip into your fork root to open a GitHub PR or test locally with <code>harbor run -p ./tasks/${m.task_id}</code>.`,
      `<strong>原生 Harbor 任务文件夹已导出：</strong><code>${filename}</code>（${fmtBytes(blob.size)}，已内嵌 ${embedded} 个 ≤5 MB 线索文件）${extraNote}<br>解压到仓库根目录即可提 GitHub PR，或本地直接执行 <code>harbor run -p ./tasks/${m.task_id}</code>。`)
  );
});

// Primary Action 2: Open pre-filled GitHub PR editor for tasks/<task_id>/task.toml + links to remaining 3 files
$('#openPrBtn')?.addEventListener('click', async () => {
  const m = buildMetaObject();
  const checks = evaluateCiChecks(m);
  const failed = checks.filter(c => !c.ok);
  if (failed.length) {
    showStatus('err', tx('Complete all Harbor CI checks first: ', '请先补全以下 Harbor CI 必填项：') + failed.map(c => tx(c.en, c.zh)).join(' · '));
    return;
  }
  const folder = `tasks/${m.task_id}`;
  try { await navigator.clipboard.writeText(buildPrDescription(m)); } catch { }
  const uToml = ghNewUrl(folder, 'task.toml', buildTaskToml(m));
  const uInst = ghNewUrl(folder, 'instruction.md', buildInstructionMd(m));
  const uVer = ghNewUrl(folder, 'verifier.md', buildVerifierMd(m));
  const uMeta = ghNewUrl(folder, 'meta.json', JSON.stringify(m, null, 2) + '\n');
  window.open(uToml, '_blank', 'noopener,noreferrer');
  showStatus('ok',
    tx(`<strong>CI preflight passed &amp; PR description copied!</strong> Target: <code>${folder}/</code><br>` +
      `<a href="${uToml}" target="_blank" rel="noopener noreferrer">1. task.toml ↗</a> · ` +
      `<a href="${uInst}" target="_blank" rel="noopener noreferrer">2. instruction.md ↗</a> · ` +
      `<a href="${uVer}" target="_blank" rel="noopener noreferrer">3. verifier.md ↗</a> · ` +
      `<a href="${uMeta}" target="_blank" rel="noopener noreferrer">4. meta.json ↗</a>`,
      `<strong>已通过 Harbor CI 预检，PR 正文已复制！</strong>目录：<code>${folder}/</code><br>` +
      `<a href="${uToml}" target="_blank" rel="noopener noreferrer">1. 创建 task.toml ↗</a> · ` +
      `<a href="${uInst}" target="_blank" rel="noopener noreferrer">2. 创建 instruction.md ↗</a> · ` +
      `<a href="${uVer}" target="_blank" rel="noopener noreferrer">3. 创建 verifier.md ↗</a> · ` +
      `<a href="${uMeta}" target="_blank" rel="noopener noreferrer">4. 创建 meta.json ↗</a>`)
  );
});

$('#copyPrBodyBtn')?.addEventListener('click', async () => {
  const m = buildMetaObject();
  try { await navigator.clipboard.writeText(buildPrDescription(m)); } catch { }
  showStatus('ok', tx('Copied formatted PR description to clipboard.', '已将标准 PR 描述复制到剪贴板。'));
});

$('#copyActiveTabBtn')?.addEventListener('click', async () => {
  const m = buildMetaObject();
  const active = getTabContent(m, state.activeTab);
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
  const m = buildMetaObject();
  const vault = {
    schema: 'dd-private-vault-v1',
    canary: CANARY,
    created_at: new Date().toISOString(),
    task_id: m.task_id,
    title: m.title,
    track: m.track,
    pillar: m.pillar,
    network_policy: m.network_policy,
    deliverable: m.deliverable,
    instruction_md: buildInstructionMd(m),
    ground_truth: $('#caseGT').value.trim(),
    verify_criteria: $('#caseRubric').value.trim(),
    inputs: state.inputs.map(f => ({ path: 'environment/inputs/' + f.name, mime: f.mime, bytes: f.size, sha256: f.sha256 })),
    gt_media: state.gt.map(f => ({ path: 'private_gt/' + f.name, mime: f.mime, bytes: f.size, sha256: f.sha256 })),
    contributor: {
      ...m.contributor,
      contact_email: $('#authorEmail').value.trim()
    }
  };
  const entries = [
    { path: 'vault_manifest.json', data: JSON.stringify(vault, null, 2) + '\n' },
    { path: 'task.toml', data: buildTaskToml(m) },
    { path: 'instruction.md', data: buildInstructionMd(m) },
    { path: 'verifier.md', data: buildVerifierMd(m) },
    ...state.inputs.map(f => ({ path: 'environment/inputs/' + f.name, data: f.bytes })),
    ...state.gt.map(f => ({ path: 'private_gt/' + f.name, data: f.bytes }))
  ];
  const blob = buildZip(entries);
  const sha = await sha256Hex(await blob.arrayBuffer());
  state.lastZipSha = sha;
  updatePreview();
  return { blob, filename: `dd-private-vault-${m.task_id}.zip`, sha };
}

$('#buildPrivateZipBtn')?.addEventListener('click', async () => {
  const hasPayload = state.inputs.length > 0 || state.gt.length > 0 || $('#caseGT').value.trim();
  if (!hasPayload) {
    showStatus('err', tx('Attach at least one clue/reference file or enter private ground truth to seal a local vault.', '请至少添加一个线索/参考文件，或填写私有标准答案再封装本地密封包。'));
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
      tx(`<strong>Private local vault sealed:</strong> <code>${filename}</code> (${fmtBytes(blob.size)})<br>` +
        `<strong>SHA-256 injected into meta.json:</strong> <code>${sha}</code>`,
        `<strong>本地私有密封包已生成：</strong><code>${filename}</code>（${fmtBytes(blob.size)}）<br>` +
        `<strong>已自动注入 meta.json 的 SHA-256：</strong><code>${sha}</code>`)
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
    'task.toml schema_version = "1.4" · GitHub ≤5 MB/file · HF PR for >5 MB media',
    'task.toml schema_version = "1.4" · GitHub ≤5 MB/文件 · >5 MB 大文件直走 HF PR'
  );
}

$$('[data-zh]').forEach(n => n.dataset.en = n.textContent);
function localize() {
  document.documentElement.lang = cn ? 'zh' : 'en';
  document.title = tx('Harbor Task Studio — Detective Dojo', '原生 Harbor 投稿工坊 — Detective Dojo');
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
