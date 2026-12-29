'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
let cn = new URLSearchParams(location.search).get('lang') === 'zh';
const tx = (en, zh) => cn ? zh : en;

// Mobile hamburger menu
const nav = $('#nav'), hamb = $('.hamburger');
function menu(show) { hamb.setAttribute('aria-expanded', String(show)); nav.classList.toggle('open', show); }
hamb?.addEventListener('click', () => menu(hamb.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
document.addEventListener('click', e => { if (hamb && !hamb.contains(e.target)) menu(false); });

// State for input clue files & judge-only reference files
const state = { inputs: [], gt: [], config: null, lastZipSha: '' };

function fmtBytes(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(2) + ' MB';
}
function sanitizeName(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+/, '') || 'file';
}
function slugify(s) {
  return String(s || 'case').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'case';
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
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true);      // STORE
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
  renderFiles(bucket);
  updatePreview();
}

function renderFiles(bucket) {
  const listEl = $(bucket === 'inputs' ? '#inputList' : '#gtList');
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

function buildManifestObject() {
  return {
    schema: 'dd-case-submission-v1',
    created_at: new Date().toISOString(),
    case: {
      title: $('#caseTitle').value.trim(),
      track: $('#caseTrack').value,
      network_policy: $('#caseNetwork').value,
      deliverable: $('#caseOutput').value,
      expected_script: $('#caseLang').value.trim() || 'English',
      prompt: $('#casePrompt').value.trim()
    },
    inputs: state.inputs.map(f => ({
      path: 'inputs/' + f.name,
      mime: f.mime,
      bytes: f.size,
      sha256: f.sha256
    })),
    private_judge_vault: {
      ground_truth: $('#caseGT').value.trim(),
      verify_criteria: $('#caseRubric').value.trim(),
      gt_media: state.gt.map(f => ({
        path: 'private_gt/' + f.name,
        mime: f.mime,
        bytes: f.size,
        sha256: f.sha256
      })),
      frontier_failure_notes: $('#caseFailure').value.trim()
    },
    contributor: {
      name: $('#authorName').value.trim(),
      affiliation: $('#authorOrg').value.trim(),
      contact_email: $('#authorEmail').value.trim(),
      attribution_preference: $('#authorCredit').value
    },
    attestations: {
      original_and_unpublished: $('#chkOriginal').checked,
      objectively_verifiable: $('#chkVerifiable').checked,
      keep_private_anti_contamination: $('#chkPrivate').checked
    }
  };
}

function updatePreview() {
  const m = buildManifestObject();
  // Redact email & long prompt/GT in live preview only if huge, keep structure crystal clear
  const preview = {
    schema: m.schema,
    case: {
      title: m.case.title || '(untitled)',
      track: m.case.track,
      network_policy: m.case.network_policy,
      deliverable: m.case.deliverable,
      prompt_chars: m.case.prompt.length
    },
    inputs: m.inputs.map(x => ({ path: x.path, bytes: x.bytes, sha256: x.sha256.slice(0, 12) + '…' })),
    private_judge_vault: {
      ground_truth_chars: m.private_judge_vault.ground_truth.length,
      verify_criteria_chars: m.private_judge_vault.verify_criteria.length,
      gt_media_count: m.private_judge_vault.gt_media.length
    },
    contributor: {
      name: m.contributor.name || '(required)',
      attribution_preference: m.contributor.attribution_preference
    },
    attestations_complete: Object.values(m.attestations).every(Boolean)
  };
  $('#manifestPreview').textContent = JSON.stringify(preview, null, 2);
}

function showStatus(kind, html) {
  const el = $('#subStatus');
  el.className = 'sub-status show ' + kind;
  el.innerHTML = html;
}

function validateForm() {
  const m = buildManifestObject();
  const missing = [];
  if (!m.case.title) missing.push(tx('Case Title', '题目标题'));
  if (state.inputs.length === 0) missing.push(tx('At least 1 clue file', '至少 1 个线索文件'));
  if (!m.case.prompt) missing.push(tx('Task Prompt', '完整题面 Prompt'));
  if (!m.private_judge_vault.ground_truth) missing.push(tx('Ground Truth Answer', '标准答案'));
  if (!m.private_judge_vault.verify_criteria) missing.push(tx('Verification Criteria', '判分细则'));
  if (!m.contributor.name) missing.push(tx('Contributor Name', '出题人姓名/昵称'));
  if (!m.contributor.contact_email || !m.contributor.contact_email.includes('@')) missing.push(tx('Valid Contact Email', '有效联系邮箱'));
  if (!Object.values(m.attestations).every(Boolean)) missing.push(tx('All 3 originality & privacy checkboxes', '全部 3 项原创与隐私声明勾选'));
  return { ok: missing.length === 0, missing, manifest: m };
}

async function createSubmissionZip(manifest) {
  const jsonText = JSON.stringify(manifest, null, 2) + '\n';
  const readme = [
    'Detective Dojo · Private Case Submission Package (dd-case-submission-v1)',
    '=======================================================================',
    `Title: ${manifest.case.title}`,
    `Track: ${manifest.case.track}`,
    `Network Policy: ${manifest.case.network_policy}`,
    `Deliverable: ${manifest.case.deliverable}`,
    `Contributor: ${manifest.contributor.name} (${manifest.contributor.affiliation || 'Independent'})`,
    `Created: ${manifest.created_at}`,
    '',
    'IMPORTANT: Keep this archive private. Do not post to public GitHub issues.',
    '',
    'SHA-256 Manifest:',
    ...manifest.inputs.map(f => `  [INPUT] ${f.sha256}  ${f.path}`),
    ...manifest.private_judge_vault.gt_media.map(f => `  [GT]    ${f.sha256}  ${f.path}`),
    ''
  ].join('\n');

  const entries = [
    { path: 'submission.json', data: jsonText },
    { path: 'README.txt', data: readme },
    ...state.inputs.map(f => ({ path: 'inputs/' + f.name, data: f.bytes })),
    ...state.gt.map(f => ({ path: 'private_gt/' + f.name, data: f.bytes }))
  ];
  const blob = buildZip(entries);
  const zipBuf = await blob.arrayBuffer();
  const zipSha = await sha256Hex(zipBuf);
  state.lastZipSha = zipSha;
  const filename = `dd-case-${slugify(manifest.case.title)}.zip`;
  return { blob, filename, zipSha, jsonText };
}

$('#caseForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = validateForm();
  if (!v.ok) {
    showStatus('err', tx('Please complete required fields: ', '请先补全以下必填项：') + v.missing.join(' · '));
    return;
  }
  const btn = $('#buildZipBtn');
  btn.disabled = true;
  try {
    const { blob, filename, zipSha } = await createSubmissionZip(v.manifest);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    const email = state.config?.contact_email;
    const mailNote = email
      ? tx(` Send this archive privately to <a href="mailto:${email}?subject=${encodeURIComponent('[Detective Dojo Case] ' + v.manifest.case.title)}">${email}</a>.`, ` 请将该压缩包通过私密渠道发送至 <a href="mailto:${email}?subject=${encodeURIComponent('[Detective Dojo 投稿] ' + v.manifest.case.title)}">${email}</a>。`)
      : tx(' Share this archive privately with the Detective Dojo maintainers (never post to public issues).', ' 请将该压缩包通过私密渠道发送给 Detective Dojo 维护团队（切勿发到公开 Issue）。');
    showStatus('ok',
      tx(`<strong>Bundle generated:</strong> <code>${filename}</code> (${fmtBytes(blob.size)})<br><strong>Archive SHA-256:</strong> <code>${zipSha}</code><br>${mailNote}`,
         `<strong>私有投稿包已生成：</strong><code>${filename}</code>（${fmtBytes(blob.size)}）<br><strong>压缩包 SHA-256：</strong><code>${zipSha}</code><br>${mailNote}`)
    );
  } catch (err) {
    showStatus('err', tx('Packaging error: ', '打包失败：') + String(err));
  } finally {
    btn.disabled = false;
  }
});

$('#copyManifestBtn').addEventListener('click', async () => {
  const m = buildManifestObject();
  const txt = JSON.stringify(m, null, 2);
  try { await navigator.clipboard.writeText(txt); } catch { }
  showStatus('ok', tx('Copied full <code>submission.json</code> manifest to clipboard.', '已将完整 <code>submission.json</code> 清单复制到剪贴板。'));
});

// Zero-contamination GitHub PR proposal generator (copies redacted JSON + provides 1-click GitHub PR link!)
$('#prProposalBtn')?.addEventListener('click', async () => {
  const m = buildManifestObject();
  if (!m.case.title || !m.contributor.name) {
    showStatus('err', tx('Enter at least a Case Title and Contributor Name to generate a GitHub PR proposal.', '请至少填写「题目标题」和「出题人姓名/昵称」再生成 GitHub PR 提案。'));
    return;
  }
  const slug = slugify(m.case.title);
  const modalities = Array.from(new Set(state.inputs.map(f => {
    const t = (f.mime || '').split('/')[0];
    return ['image', 'video', 'audio'].includes(t) ? t : 'other';
  })));
  const proposal = {
    schema: 'dd-case-pr-proposal-v1',
    created_at: new Date().toISOString(),
    title: m.case.title,
    track: m.case.track,
    network_policy: m.case.network_policy,
    deliverable: m.case.deliverable,
    modalities: modalities.length ? modalities : ['multimodal'],
    file_count: state.inputs.length,
    redacted_summary: 'Private prompt, raw clue media, and ground truth omitted from public PR to prevent benchmark contamination.',
    bundle_sha256: state.lastZipSha || '<generate-local-zip-first-for-sha256>',
    contributor: {
      name: m.contributor.name,
      affiliation: m.contributor.affiliation || '',
      attribution_preference: m.contributor.attribution_preference
    },
    attestations: {
      original_and_unpublished: m.attestations.original_and_unpublished,
      objectively_verifiable: m.attestations.objectively_verifiable,
      zero_public_leakage: m.attestations.keep_private_anti_contamination
    }
  };
  const proposalJson = JSON.stringify(proposal, null, 2) + '\n';
  try { await navigator.clipboard.writeText(proposalJson); } catch { }
  const ghUrl = `https://github.com/Detective-Dojo/Detective-Dojo.github.io/new/main/contributions?filename=${encodeURIComponent(slug + '.json')}&value=${encodeURIComponent(proposalJson)}`;
  showStatus('ok',
    tx(`<strong>Redacted PR proposal ready (zero prompt/GT leakage) &amp; copied!</strong><br>Filename: <code>contributions/${slug}.json</code><br><a href="${ghUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:700">Open pre-filled GitHub Pull Request editor ↗</a>`,
       `<strong>脱敏 PR 提案已生成并复制到剪贴板（绝不含题面/原素材/答案）！</strong><br>目标文件：<code>contributions/${slug}.json</code><br><a href="${ghUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-weight:700">一键前往 GitHub 创建 PR 提案 ↗</a>`)
  );
});

$('#directSendBtn').addEventListener('click', async () => {
  const endpoint = state.config?.intake_endpoint;
  if (!endpoint) return;
  const v = validateForm();
  if (!v.ok) {
    showStatus('err', tx('Please complete required fields: ', '请先补全以下必填项：') + v.missing.join(' · '));
    return;
  }
  const btn = $('#directSendBtn');
  btn.disabled = true;
  try {
    const { blob, filename, zipSha } = await createSubmissionZip(v.manifest);
    const fd = new FormData();
    fd.append('bundle', blob, filename);
    fd.append('sha256', zipSha);
    const res = await fetch(endpoint, { method: 'POST', body: fd });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    showStatus('ok', tx(`Uploaded to private intake. Receipt SHA-256: <code>${zipSha}</code>`, `已直传私有评审通道。校验指纹 SHA-256：<code>${zipSha}</code>`));
  } catch (err) {
    showStatus('err', tx('Private upload failed (you can still download the local .zip bundle): ', '直传失败（仍可点击生成本地 .zip 投稿包）：') + String(err));
  } finally {
    btn.disabled = false;
  }
});

$$('#caseForm input, #caseForm select, #caseForm textarea').forEach(el => {
  el.addEventListener('input', updatePreview);
  el.addEventListener('change', updatePreview);
});

// Load optional submit_config.json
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
  if (state.config?.intake_endpoint) {
    el.textContent = tx('Direct private intake endpoint: ACTIVE', '私有直传评审通道：已启用');
  } else if (state.config?.contact_email) {
    el.textContent = tx('Private intake email: ', '私有投稿邮箱：') + state.config.contact_email;
  } else {
    el.textContent = tx('Mode: Local offline .zip packaging (zero external upload)', '当前模式：纯本地离线 .zip 封装（零公网上传）');
  }
}

// Localization (EN default / ?lang=zh)
$$('[data-zh]').forEach(n => n.dataset.en = n.textContent);
function localize() {
  document.documentElement.lang = cn ? 'zh' : 'en';
  document.title = tx('Submit a Case — Detective Dojo', '投稿新题 — Detective Dojo');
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
