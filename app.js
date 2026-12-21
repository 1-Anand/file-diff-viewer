(() => {
  'use strict';

  const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB safety guard to avoid freezing the tab
  const CONTEXT_LINES = 3;

  // DOM references
  const $ = (id) => document.getElementById(id);

  const textLeft = $('text-left');
  const textRight = $('text-right');
  const nameLeft = $('name-left');
  const nameRight = $('name-right');
  const fileLeft = $('file-left');
  const fileRight = $('file-right');
  const copyLeftBtn = $('copy-left-btn');
  const copyRightBtn = $('copy-right-btn');
  const formatLeftBtn = $('format-left-btn');
  const formatRightBtn = $('format-right-btn');
  const dropLeft = $('drop-left');
  const dropRight = $('drop-right');
  const metaLeft = $('meta-left');
  const metaRight = $('meta-right');

  const inputSection = $('input-section');
  const compareBar = $('compare-bar');
  const resultSection = $('result-section');

  const diffBtn = $('diff-btn');
  const editBtn = $('edit-btn');
  const expandBtn = $('expand-btn');
  const swapBtn = $('swap-btn');
  const clearBtn = $('clear-btn');
  const sampleBtn = $('sample-btn');
  const themeToggle = $('theme-toggle');
  const shortcutsBtn = $('shortcuts-btn');
  const shortcutsModal = $('shortcuts-modal');
  const shortcutsClose = $('shortcuts-close');

  const viewSplitBtn = $('view-split');
  const viewUnifiedBtn = $('view-unified');
  const viewPatchBtn = $('view-patch');
  const splitView = $('split-view');
  const unifiedView = $('unified-view');
  const patchSection = $('patch-section');
  const patchInput = $('patch-input');
  const filePatch = $('file-patch');
  const renderPatchBtn = $('render-patch-btn');
  const patchSampleBtn = $('patch-sample-btn');
  const patchClearBtn = $('patch-clear-btn');
  const patchSummary = $('patch-summary');
  const patchOutput = $('patch-output');

  const optWordDiff = $('opt-word-diff');
  const optGranularity = $('opt-granularity');
  const optTabWidth = $('opt-tab-width');
  const optIgnoreWs = $('opt-ignore-ws');
  const optIgnoreCase = $('opt-ignore-case');
  const optTrimTrailing = $('opt-trim-trailing');
  const optNormalizeEol = $('opt-normalize-eol');
  const optCollapse = $('opt-collapse');
  const optWrap = $('opt-wrap');
  const syncScrollToggle = $('sync-scroll-toggle');
  const diffSearch = $('diff-search');
  const searchCount = $('search-count');
  const searchPrevBtn = $('search-prev-btn');
  const searchNextBtn = $('search-next-btn');

  const diffLeft = $('diff-left');
  const diffRight = $('diff-right');
  const diffUnified = $('diff-unified');
  const headerLeft = $('header-left');
  const headerRight = $('header-right');
  const headerUnified = $('header-unified');

  const statRemoved = $('stat-removed');
  const statAdded = $('stat-added');
  const statModified = $('stat-modified');
  const statUnchanged = $('stat-unchanged');
  const diffBarDel = $('diff-bar-del');
  const diffBarAdd = $('diff-bar-add');
  const diffBarSame = $('diff-bar-same');
  const statHunkPos = $('stat-hunk-pos');
  const identicalBanner = $('identical-banner');

  const prevHunkBtn = $('prev-hunk-btn');
  const nextHunkBtn = $('next-hunk-btn');
  const copyPatchBtn = $('copy-patch-btn');
  const downloadPatchBtn = $('download-patch-btn');
  const exportHtmlBtn = $('export-html-btn');
  const toastEl = $('toast');

  let viewMode = 'split';
  let isResultVisible = false;
  let isSyncing = false;
  let toastTimer = null;
  let lastPatchText = '';
  let lastReportData = null;
  let hunkAnchors = [];
  let activeHunkIdx = -1;
  let searchHits = [];
  let activeSearchIdx = -1;

  // --- Utilities ---

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  function splitLines(value) {
    const lines = value.replace(/\r\n/g, '\n').split('\n');
    if (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines;
  }

  function updateMeta(textarea, metaEl) {
    const val = textarea.value;
    const lines = val === '' ? 0 : val.split(/\r\n|\r|\n/).length;
    metaEl.textContent = `${lines.toLocaleString()} lines \u2022 ${val.length.toLocaleString()} chars`;
  }

  function loadFile(file, textarea, nameInput, metaEl) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      showToast('File exceeds 10 MB browser safety limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      textarea.value = typeof ev.target.result === 'string' ? ev.target.result : '';
      nameInput.value = file.name || nameInput.value;
      updateMeta(textarea, metaEl);
      showToast(`Loaded ${file.name}`);
    };
    reader.onerror = () => showToast('Failed to read file.');
    reader.readAsText(file);
  }

  function wireDropZone(zone, textarea, nameInput, metaEl) {
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null;
      if (file) loadFile(file, textarea, nameInput, metaEl);
    });
  }

  function setViewMode(mode) {
    viewMode = mode;
    viewSplitBtn.classList.toggle('active', mode === 'split');
    viewUnifiedBtn.classList.toggle('active', mode === 'unified');
    viewPatchBtn.classList.toggle('active', mode === 'patch');

    if (mode === 'patch') {
      inputSection.classList.add('hidden');
      compareBar.classList.add('hidden');
      resultSection.classList.add('hidden');
      patchSection.classList.remove('hidden');
      return;
    }

    patchSection.classList.add('hidden');
    splitView.classList.toggle('hidden', mode !== 'split');
    unifiedView.classList.toggle('hidden', mode !== 'unified');
    if (isResultVisible) {
      resultSection.classList.remove('hidden');
      renderDiff();
    } else {
      inputSection.classList.remove('hidden');
      compareBar.classList.remove('hidden');
    }
  }

  function renderRawGitPatch() {
    const raw = patchInput.value.replace(/\r\n?/g, '\n');
    if (!raw.trim()) {
      patchOutput.replaceChildren();
      patchSummary.textContent = '';
      showToast('Paste a git diff / .patch first.');
      return;
    }

    const lines = raw.split('\n');
    const files = [];
    let current = null;

    function ensureFile(name) {
      if (!current) {
        current = { name: name || 'patch', lines: [], added: 0, removed: 0 };
        files.push(current);
      }
      return current;
    }

    for (const line of lines) {
      if (line.startsWith('diff --git ')) {
        const match = line.match(/^diff --git a\/(.+) b\/(.+)$/);
        current = { name: match ? match[2] : line.slice(11), lines: [], added: 0, removed: 0 };
        files.push(current);
      } else if (line.startsWith('+++ b/')) {
        if (!current) ensureFile(line.slice(6));
        else if (current.name === 'patch') current.name = line.slice(6);
        current.lines.push({ kind: 'meta', text: line });
      } else if (line.startsWith('--- ') || line.startsWith('index ') || line.startsWith('new file') || line.startsWith('deleted file')) {
        ensureFile().lines.push({ kind: 'meta', text: line });
      } else if (line.startsWith('@@ ')) {
        ensureFile().lines.push({ kind: 'hunk', text: line });
      } else if (line.startsWith('+')) {
        const f = ensureFile();
        f.added++;
        f.lines.push({ kind: 'add', text: line });
      } else if (line.startsWith('-')) {
        const f = ensureFile();
        f.removed++;
        f.lines.push({ kind: 'del', text: line });
      } else {
        ensureFile().lines.push({ kind: 'ctx', text: line });
      }
    }

    const frag = document.createDocumentFragment();
    let totalAdd = 0;
    let totalDel = 0;

    for (const f of files) {
      totalAdd += f.added;
      totalDel += f.removed;

      const card = document.createElement('div');
      card.className = 'patch-file';

      const hdr = document.createElement('div');
      hdr.className = 'patch-file-header';
      const title = document.createElement('span');
      title.textContent = f.name;
      const stats = document.createElement('div');
      stats.className = 'patch-file-stats';
      const addSpan = document.createElement('span');
      addSpan.className = 'stat stat-add';
      addSpan.textContent = `+${f.added}`;
      const delSpan = document.createElement('span');
      delSpan.className = 'stat stat-del';
      delSpan.textContent = `-${f.removed}`;
      stats.appendChild(addSpan);
      stats.appendChild(delSpan);
      hdr.appendChild(title);
      hdr.appendChild(stats);

      const body = document.createElement('div');
      body.className = 'patch-file-body';
      let oldNo = 0;
      let newNo = 0;

      for (const item of f.lines) {
        if (item.kind === 'hunk') {
          const m = item.text.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
          if (m) {
            oldNo = parseInt(m[1], 10);
            newNo = parseInt(m[2], 10);
          }
          const hEl = document.createElement('div');
          hEl.className = 'row-hunk';
          hEl.textContent = item.text;
          body.appendChild(hEl);
        } else if (item.kind === 'meta') {
          const mEl = document.createElement('div');
          mEl.className = 'row-meta';
          mEl.textContent = item.text;
          body.appendChild(mEl);
        } else if (item.kind === 'add') {
          body.appendChild(makeDiffRow({ num: newNo || null, sign: '+', text: item.text.slice(1), cls: 'row-added' }));
          if (newNo) newNo++;
        } else if (item.kind === 'del') {
          body.appendChild(makeDiffRow({ num: oldNo || null, sign: '-', text: item.text.slice(1), cls: 'row-removed' }));
          if (oldNo) oldNo++;
        } else {
          body.appendChild(makeDiffRow({ num: newNo || null, sign: ' ', text: item.text.startsWith(' ') ? item.text.slice(1) : item.text, cls: '' }));
          if (oldNo) oldNo++;
          if (newNo) newNo++;
        }
      }

      card.appendChild(hdr);
      card.appendChild(body);
      frag.appendChild(card);
    }

    patchOutput.replaceChildren(frag);
    patchSummary.textContent = `${files.length} file${files.length === 1 ? '' : 's'} changed \u2022 +${totalAdd} \u2022 -${totalDel}`;
    showToast(`Rendered ${files.length} file patch`);
  }

  function loadSamplePatch() {
    patchInput.value = [
      'diff --git a/environments/dev/dev.tfvars b/environments/dev/dev.tfvars',
      'index 1111111..2222222 100644',
      '--- a/environments/dev/dev.tfvars',
      '+++ b/environments/dev/dev.tfvars',
      '@@ -18,4 +18,4 @@ rg = {',
      '   name     = "app"',
      '-  location = "West Europe"',
      '+  location = "East US"',
      ' }',
      'diff --git a/modules/infrastructure/container_app_environment.tf b/modules/infrastructure/container_app_environment.tf',
      'index 3333333..4444444 100644',
      '--- a/modules/infrastructure/container_app_environment.tf',
      '+++ b/modules/infrastructure/container_app_environment.tf',
      '@@ -26,3 +26,3 @@',
      '         name = local.container_app_environment_naming[k]',
      '-        infrastructure_subnet_id = module.subnet[var.container_app_environment[k].subnet_id].subnet.id',
      '+        infrastructure_subnet_id = var.container_app_environment[k].deploy ? module.subnet[var.container_app_environment[k].subnet_id].subnet.id : null',
      '         mutual_tls_enabled = var.container_app_environment[k].mutual_tls_enabled'
    ].join('\n');
    renderRawGitPatch();
  }

  // --- Diff Building (100% safe DOM creation, zero innerHTML) ---

  function buildAlignedRows(parts) {
    const rows = [];
    let leftNum = 1;
    let rightNum = 1;
    let added = 0;
    let removed = 0;
    let modified = 0;
    let unchanged = 0;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const next = parts[i + 1];

      // Pair removed + added blocks side-by-side for inline word highlighting
      if (part.removed && next && next.added) {
        const delLines = splitLines(part.value);
        const addLines = splitLines(next.value);
        const maxLen = Math.max(delLines.length, addLines.length);
        const paired = Math.min(delLines.length, addLines.length);
        modified += paired;
        removed += delLines.length;
        added += addLines.length;

        for (let j = 0; j < maxLen; j++) {
          const hasDel = j < delLines.length;
          const hasAdd = j < addLines.length;
          rows.push({
            type: hasDel && hasAdd ? 'modified' : hasDel ? 'removed' : 'added',
            leftNum: hasDel ? leftNum++ : null,
            leftText: hasDel ? delLines[j] : null,
            rightNum: hasAdd ? rightNum++ : null,
            rightText: hasAdd ? addLines[j] : null
          });
        }
        i++; // skip paired added block
      } else if (part.added) {
        const lines = splitLines(part.value);
        added += lines.length;
        for (const line of lines) {
          rows.push({
            type: 'added',
            leftNum: null,
            leftText: null,
            rightNum: rightNum++,
            rightText: line
          });
        }
      } else if (part.removed) {
        const lines = splitLines(part.value);
        removed += lines.length;
        for (const line of lines) {
          rows.push({
            type: 'removed',
            leftNum: leftNum++,
            leftText: line,
            rightNum: null,
            rightText: null
          });
        }
      } else {
        const lines = splitLines(part.value);
        unchanged += lines.length;
        for (const line of lines) {
          rows.push({
            type: 'unchanged',
            leftNum: leftNum++,
            leftText: line,
            rightNum: rightNum++,
            rightText: line
          });
        }
      }
    }

    return { rows, stats: { added, removed, modified, unchanged } };
  }

  function applyCollapse(rows) {
    if (!optCollapse.checked) return rows;

    const keep = new Array(rows.length).fill(false);
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].type !== 'unchanged') {
        const start = Math.max(0, i - CONTEXT_LINES);
        const end = Math.min(rows.length - 1, i + CONTEXT_LINES);
        for (let j = start; j <= end; j++) keep[j] = true;
      }
    }

    // If completely identical, keep nothing collapsed to show the banner cleanly
    const anyChange = rows.some((r) => r.type !== 'unchanged');
    if (!anyChange) return rows;

    const collapsed = [];
    let skipped = 0;
    for (let i = 0; i < rows.length; i++) {
      if (keep[i]) {
        if (skipped > 0) {
          collapsed.push({ type: 'fold', count: skipped });
          skipped = 0;
        }
        collapsed.push(rows[i]);
      } else {
        skipped++;
      }
    }
    if (skipped > 0) collapsed.push({ type: 'fold', count: skipped });
    return collapsed;
  }

  function createCodeContent(codeEl, text, tokens, tokenKind) {
    if (!tokens) {
      codeEl.textContent = text;
      return;
    }
    const frag = document.createDocumentFragment();
    for (const tok of tokens) {
      if (tokenKind === 'left' && tok.added) continue;
      if (tokenKind === 'right' && tok.removed) continue;
      if ((tokenKind === 'left' && tok.removed) || (tokenKind === 'right' && tok.added)) {
        const mark = document.createElement('span');
        mark.className = tokenKind === 'left' ? 'tok-del' : 'tok-add';
        mark.textContent = tok.value;
        frag.appendChild(mark);
      } else {
        frag.appendChild(document.createTextNode(tok.value));
      }
    }
    codeEl.appendChild(frag);
  }

  function makeDiffRow({ num, sign, text, cls, tokens, tokenKind }) {
    const row = document.createElement('div');
    row.className = `diff-row ${cls}`;

    const numEl = document.createElement('span');
    numEl.className = 'line-num';
    numEl.textContent = num !== null && num !== undefined ? String(num) : '';

    const signEl = document.createElement('span');
    signEl.className = 'line-sign';
    signEl.textContent = sign || '';

    const codeEl = document.createElement('pre');
    codeEl.className = 'line-code';
    if (text !== null && text !== undefined) {
      createCodeContent(codeEl, text, tokens, tokenKind);
    }

    row.appendChild(numEl);
    row.appendChild(signEl);
    row.appendChild(codeEl);
    return row;
  }

  function makeFoldRow(count) {
    const el = document.createElement('div');
    el.className = 'row-fold';
    el.textContent = `\u22EF ${count} unchanged line${count === 1 ? '' : 's'} hidden`;
    return el;
  }

  function preprocessText(value) {
    let out = optNormalizeEol.checked ? value.replace(/\r\n?/g, '\n') : value;
    if (optTrimTrailing.checked) {
      out = out.split('\n').map((line) => line.replace(/[ \t]+$/, '')).join('\n');
    }
    return out;
  }

  function renderDiff() {
    const leftVal = preprocessText(textLeft.value);
    const rightVal = preprocessText(textRight.value);
    const leftName = nameLeft.value.trim() || 'original.txt';
    const rightName = nameRight.value.trim() || 'modified.txt';

    const diffOpts = {
      ignoreWhitespace: optIgnoreWs.checked,
      ignoreCase: optIgnoreCase.checked
    };

    const parts = Diff.diffLines(leftVal, rightVal, diffOpts);
    const { rows, stats } = buildAlignedRows(parts);
    const displayRows = applyCollapse(rows);

    lastPatchText = Diff.createTwoFilesPatch(leftName, rightName, leftVal, rightVal, 'original', 'modified', {
      context: CONTEXT_LINES
    });
    lastReportData = { leftName, rightName, stats, rows: displayRows };

    headerLeft.textContent = leftName;
    headerRight.textContent = rightName;
    headerUnified.textContent = `${leftName} \u2192 ${rightName}`;

    statRemoved.textContent = `-${stats.removed}`;
    statAdded.textContent = `+${stats.added}`;
    statModified.textContent = `${stats.modified} modified`;
    statUnchanged.textContent = `${stats.unchanged} unchanged`;
    const totalBar = stats.removed + stats.added + stats.unchanged || 1;
    diffBarDel.style.width = `${((stats.removed / totalBar) * 100).toFixed(1)}%`;
    diffBarAdd.style.width = `${((stats.added / totalBar) * 100).toFixed(1)}%`;
    diffBarSame.style.width = `${((stats.unchanged / totalBar) * 100).toFixed(1)}%`;

    const isIdentical = stats.added === 0 && stats.removed === 0;
    identicalBanner.classList.toggle('hidden', !isIdentical);

    const doWord = optWordDiff.checked;
    hunkAnchors = [];
    activeHunkIdx = -1;

    if (viewMode === 'split') {
      const leftFrag = document.createDocumentFragment();
      const rightFrag = document.createDocumentFragment();
      let inChangeBlock = false;

      for (const r of displayRows) {
        if (r.type === 'fold') {
          inChangeBlock = false;
          leftFrag.appendChild(makeFoldRow(r.count));
          rightFrag.appendChild(makeFoldRow(r.count));
          continue;
        }

        let tokens = null;
        if (doWord && r.type === 'modified') {
          tokens = optGranularity.value === 'char'
            ? Diff.diffChars(r.leftText, r.rightText, { ignoreCase: optIgnoreCase.checked })
            : Diff.diffWordsWithSpace(r.leftText, r.rightText, { ignoreCase: optIgnoreCase.checked });
        }

        const lRow = makeDiffRow({
          num: r.leftNum,
          sign: r.leftText !== null && (r.type === 'removed' || r.type === 'modified') ? '-' : '',
          text: r.leftText,
          cls: r.leftText === null ? 'row-empty' : (r.type === 'removed' || r.type === 'modified') ? 'row-removed' : '',
          tokens,
          tokenKind: 'left'
        });

        const rRow = makeDiffRow({
          num: r.rightNum,
          sign: r.rightText !== null && (r.type === 'added' || r.type === 'modified') ? '+' : '',
          text: r.rightText,
          cls: r.rightText === null ? 'row-empty' : (r.type === 'added' || r.type === 'modified') ? 'row-added' : '',
          tokens,
          tokenKind: 'right'
        });

        if (r.type !== 'unchanged') {
          if (!inChangeBlock) {
            hunkAnchors.push({ left: lRow, right: rRow });
            inChangeBlock = true;
          }
        } else {
          inChangeBlock = false;
        }

        leftFrag.appendChild(lRow);
        rightFrag.appendChild(rRow);
      }

      diffLeft.replaceChildren(leftFrag);
      diffRight.replaceChildren(rightFrag);
    } else {
      const uniFrag = document.createDocumentFragment();
      let inChangeBlock = false;

      for (const r of displayRows) {
        if (r.type === 'fold') {
          inChangeBlock = false;
          uniFrag.appendChild(makeFoldRow(r.count));
          continue;
        }

        if (r.type === 'unchanged') {
          inChangeBlock = false;
          uniFrag.appendChild(makeDiffRow({
            num: r.rightNum,
            sign: ' ',
            text: r.rightText,
            cls: ''
          }));
          continue;
        }

        let tokens = null;
        if (doWord && r.type === 'modified') {
          tokens = optGranularity.value === 'char'
            ? Diff.diffChars(r.leftText, r.rightText, { ignoreCase: optIgnoreCase.checked })
            : Diff.diffWordsWithSpace(r.leftText, r.rightText, { ignoreCase: optIgnoreCase.checked });
        }

        if (r.leftText !== null) {
          const dRow = makeDiffRow({
            num: r.leftNum,
            sign: '-',
            text: r.leftText,
            cls: 'row-removed',
            tokens,
            tokenKind: 'left'
          });
          if (!inChangeBlock) {
            hunkAnchors.push({ unified: dRow });
            inChangeBlock = true;
          }
          uniFrag.appendChild(dRow);
        }

        if (r.rightText !== null) {
          const aRow = makeDiffRow({
            num: r.rightNum,
            sign: '+',
            text: r.rightText,
            cls: 'row-added',
            tokens,
            tokenKind: 'right'
          });
          if (!inChangeBlock) {
            hunkAnchors.push({ unified: aRow });
            inChangeBlock = true;
          }
          uniFrag.appendChild(aRow);
        }
      }

      diffUnified.replaceChildren(uniFrag);
    }

    updateHunkNav();
    applySearchHighlight();
  }

  function applySearchHighlight() {
    const query = diffSearch.value.trim().toLowerCase();
    const rows = document.querySelectorAll('.diff-row');
    searchHits = [];
    activeSearchIdx = -1;

    rows.forEach((row) => {
      row.classList.remove('row-search-hit', 'row-search-current');
      if (!query) return;
      const code = row.querySelector('.line-code');
      if (code && code.textContent.toLowerCase().includes(query)) {
        row.classList.add('row-search-hit');
        searchHits.push(row);
      }
    });

    searchPrevBtn.disabled = searchHits.length === 0;
    searchNextBtn.disabled = searchHits.length === 0;

    if (!query) {
      searchCount.textContent = '';
      return;
    }
    if (searchHits.length > 0) {
      stepSearchMatch(1);
    } else {
      searchCount.textContent = '0 matches';
    }
  }

  function stepSearchMatch(delta) {
    if (!searchHits.length) return;
    if (activeSearchIdx >= 0 && searchHits[activeSearchIdx]) {
      searchHits[activeSearchIdx].classList.remove('row-search-current');
    }
    activeSearchIdx = activeSearchIdx < 0
      ? (delta > 0 ? 0 : searchHits.length - 1)
      : (activeSearchIdx + delta + searchHits.length) % searchHits.length;
    const target = searchHits[activeSearchIdx];
    target.classList.add('row-search-current');
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    searchCount.textContent = `${activeSearchIdx + 1}/${searchHits.length}`;
  }

  function updateHunkNav() {
    const total = hunkAnchors.length;
    prevHunkBtn.disabled = total === 0;
    nextHunkBtn.disabled = total === 0;
    statHunkPos.textContent = total === 0 ? '' : `${activeHunkIdx >= 0 ? activeHunkIdx + 1 : 0}/${total} changes`;
  }

  function jumpToHunk(delta) {
    if (!hunkAnchors.length) return;
    document.querySelectorAll('.hunk-active').forEach((el) => el.classList.remove('hunk-active'));

    activeHunkIdx = activeHunkIdx < 0
      ? (delta > 0 ? 0 : hunkAnchors.length - 1)
      : (activeHunkIdx + delta + hunkAnchors.length) % hunkAnchors.length;

    const target = hunkAnchors[activeHunkIdx];
    if (viewMode === 'split') {
      target.left.classList.add('hunk-active');
      target.right.classList.add('hunk-active');
      diffLeft.scrollTop = Math.max(0, target.left.offsetTop - diffLeft.clientHeight / 3);
      diffRight.scrollTop = diffLeft.scrollTop;
    } else {
      target.unified.classList.add('hunk-active');
      diffUnified.scrollTop = Math.max(0, target.unified.offsetTop - diffUnified.clientHeight / 3);
    }
    updateHunkNav();
  }

  function showDiff() {
    if (typeof Diff === 'undefined') {
      showToast('Diff engine failed to load.');
      return;
    }
    inputSection.classList.add('hidden');
    compareBar.classList.add('hidden');
    resultSection.classList.remove('hidden');
    isResultVisible = true;
    renderDiff();
  }

  function showInputs() {
    resultSection.classList.add('hidden');
    inputSection.classList.remove('hidden');
    compareBar.classList.remove('hidden');
    isResultVisible = false;
  }

  async function copyText(value, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = value;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
      }
      showToast(successMsg);
    } catch {
      showToast('Could not copy to clipboard.');
    }
  }

  function copyPatch() {
    return copyText(lastPatchText, 'Unified patch copied to clipboard!');
  }

  function escapeReportHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function exportHtmlReport() {
    if (!lastReportData) {
      showToast('Run a comparison first.');
      return;
    }
    const { leftName, rightName, stats, rows } = lastReportData;
    const trs = rows.map((r) => {
      if (r.type === 'fold') {
        return `<tr class="fold"><td colspan="4">&#8943; ${r.count} unchanged line${r.count === 1 ? '' : 's'} hidden</td></tr>`;
      }
      const lCls = r.leftText === null ? 'empty' : (r.type === 'removed' || r.type === 'modified') ? 'del' : '';
      const rCls = r.rightText === null ? 'empty' : (r.type === 'added' || r.type === 'modified') ? 'add' : '';
      return `<tr>`
        + `<td class="num ${lCls}">${r.leftNum ?? ''}</td>`
        + `<td class="code ${lCls}">${r.leftText === null ? '' : escapeReportHtml(r.leftText)}</td>`
        + `<td class="num ${rCls}">${r.rightNum ?? ''}</td>`
        + `<td class="code ${rCls}">${r.rightText === null ? '' : escapeReportHtml(r.rightText)}</td>`
        + `</tr>`;
    }).join('\n');

    const htmlDoc = [
      '<!DOCTYPE html>',
      '<html lang="en"><head><meta charset="UTF-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';">`,
      `<title>Diff Report: ${escapeReportHtml(leftName)} vs ${escapeReportHtml(rightName)}</title>`,
      '<style>',
      'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:0;padding:20px;background:#f6f8fa;color:#1f2328}',
      'h1{margin:0 0 6px;font-size:18px}.meta{color:#59636e;font-size:13px;margin-bottom:14px}',
      '.del-b{color:#cf222e;font-weight:700}.add-b{color:#1a7f37;font-weight:700}',
      'table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #d0d7de;font-family:ui-monospace,Consolas,monospace;font-size:12px}',
      'th{background:#f0f3f6;border-bottom:1px solid #d0d7de;padding:6px 10px;text-align:left}',
      'td{padding:1px 8px;vertical-align:top;white-space:pre-wrap;word-break:break-word;border-bottom:1px solid #eaeef2}',
      'td.num{width:46px;text-align:right;color:#59636e;background:#f6f8fa;border-right:1px solid #d0d7de;user-select:none}',
      'td.del{background:#ffebe9}td.num.del{background:#ffd7d5;color:#cf222e}',
      'td.add{background:#e6ffec}td.num.add{background:#ccffd8;color:#1a7f37}',
      'td.empty{background:#f3f4f6}tr.fold td{background:#ddf4ff;color:#0969da;padding:4px 10px}',
      '@media print{body{background:#fff;padding:0}}',
      '</style></head><body>',
      `<h1>${escapeReportHtml(leftName)} &rarr; ${escapeReportHtml(rightName)}</h1>`,
      `<div class="meta"><span class="del-b">-${stats.removed}</span> &nbsp; <span class="add-b">+${stats.added}</span> &nbsp; ${stats.modified} modified &nbsp; ${stats.unchanged} unchanged &nbsp;&bull;&nbsp; Generated offline by File Diff Viewer</div>`,
      `<table><thead><tr><th>#</th><th>${escapeReportHtml(leftName)}</th><th>#</th><th>${escapeReportHtml(rightName)}</th></tr></thead><tbody>`,
      trs,
      '</tbody></table></body></html>'
    ].join('\n');

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(rightName || 'diff').replace(/[^a-zA-Z0-9._-]/g, '_')}-report.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported standalone HTML report');
  }

  function downloadPatch() {
    const blob = new Blob([lastPatchText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(nameRight.value.trim() || 'changes').replace(/[^a-zA-Z0-9._-]/g, '_')}.diff`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded .diff file');
  }

  function loadSample() {
    nameLeft.value = 'dev.tfvars.before';
    nameRight.value = 'dev.tfvars.after';
    textLeft.value = [
      'rg = {',
      '  name     = "app"',
      '  location = "West Europe"',
      '}',
      '',
      'container_app_environment = {',
      '  k_0 = { deploy = true, id = "k_0", name = "env1" }',
      '  k_1 = { deploy = true, id = "k_1", name = "env2" }',
      '}',
      '',
      'log_analytics_workspace_id = "k_1"',
      'sku_name                   = "P0v3"'
    ].join('\n');

    textRight.value = [
      'rg = {',
      '  name     = "app"',
      '  location = "East US"',
      '}',
      '',
      'container_app_environment = {',
      '  k_0 = { deploy = true,  id = "k_0", name = "env1" }',
      '  k_1 = { deploy = false, id = "k_1", name = "env2" }',
      '}',
      '',
      'log_analytics_workspace_id = "k_0"',
      'sku_name                   = "B1"',
      'default_identity_type      = "FirstPartyIdentity"'
    ].join('\n');

    updateMeta(textLeft, metaLeft);
    updateMeta(textRight, metaRight);
    if (isResultVisible) renderDiff();
    showToast('Sample Terraform diff loaded');
  }

  // --- Event wiring ---

  function sortJsonValue(value) {
    if (Array.isArray(value)) return value.map(sortJsonValue);
    if (value && typeof value === 'object') {
      const sorted = {};
      Object.keys(value).sort().forEach((k) => {
        sorted[k] = sortJsonValue(value[k]);
      });
      return sorted;
    }
    return value;
  }

  function formatJsonInTextarea(textarea, metaEl, label) {
    const raw = textarea.value.trim();
    if (!raw) {
      showToast(`${label} pane is empty.`);
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      textarea.value = JSON.stringify(sortJsonValue(parsed), null, 2);
      updateMeta(textarea, metaEl);
      showToast(`Formatted & sorted JSON (${label})`);
    } catch {
      showToast(`${label} is not valid JSON.`);
    }
  }

  textLeft.addEventListener('input', () => updateMeta(textLeft, metaLeft));
  textRight.addEventListener('input', () => updateMeta(textRight, metaRight));

  fileLeft.addEventListener('change', (e) => loadFile(e.target.files[0], textLeft, nameLeft, metaLeft));
  fileRight.addEventListener('change', (e) => loadFile(e.target.files[0], textRight, nameRight, metaRight));
  copyLeftBtn.addEventListener('click', () => copyText(textLeft.value, 'Original text copied!'));
  copyRightBtn.addEventListener('click', () => copyText(textRight.value, 'Modified text copied!'));
  formatLeftBtn.addEventListener('click', () => formatJsonInTextarea(textLeft, metaLeft, 'Original'));
  formatRightBtn.addEventListener('click', () => formatJsonInTextarea(textRight, metaRight, 'Modified'));

  wireDropZone(dropLeft, textLeft, nameLeft, metaLeft);
  wireDropZone(dropRight, textRight, nameRight, metaRight);

  diffBtn.addEventListener('click', showDiff);
  editBtn.addEventListener('click', showInputs);
  expandBtn.addEventListener('click', () => {
    const expanded = document.body.classList.toggle('expanded-diff');
    expandBtn.textContent = expanded ? 'Restore' : 'Expand';
  });

  swapBtn.addEventListener('click', () => {
    [textLeft.value, textRight.value] = [textRight.value, textLeft.value];
    [nameLeft.value, nameRight.value] = [nameRight.value, nameLeft.value];
    updateMeta(textLeft, metaLeft);
    updateMeta(textRight, metaRight);
    if (isResultVisible) renderDiff();
    showToast('Swapped Original and Modified');
  });

  clearBtn.addEventListener('click', () => {
    textLeft.value = '';
    textRight.value = '';
    nameLeft.value = 'original.txt';
    nameRight.value = 'modified.txt';
    fileLeft.value = '';
    fileRight.value = '';
    updateMeta(textLeft, metaLeft);
    updateMeta(textRight, metaRight);
    showInputs();
    showToast('Cleared');
  });

  sampleBtn.addEventListener('click', loadSample);

  viewSplitBtn.addEventListener('click', () => setViewMode('split'));
  viewUnifiedBtn.addEventListener('click', () => setViewMode('unified'));
  viewPatchBtn.addEventListener('click', () => setViewMode('patch'));
  renderPatchBtn.addEventListener('click', renderRawGitPatch);
  patchSampleBtn.addEventListener('click', loadSamplePatch);
  patchClearBtn.addEventListener('click', () => {
    patchInput.value = '';
    patchOutput.replaceChildren();
    patchSummary.textContent = '';
    filePatch.value = '';
  });
  filePatch.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      showToast('File exceeds 10 MB browser safety limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      patchInput.value = typeof ev.target.result === 'string' ? ev.target.result : '';
      renderRawGitPatch();
    };
    reader.readAsText(file);
  });

  optTabWidth.addEventListener('change', () => {
    const size = optTabWidth.value;
    textLeft.style.tabSize = size;
    textRight.style.tabSize = size;
    diffLeft.style.tabSize = size;
    diffRight.style.tabSize = size;
    diffUnified.style.tabSize = size;
  });

  [optWordDiff, optGranularity, optIgnoreWs, optIgnoreCase, optTrimTrailing, optNormalizeEol, optCollapse].forEach((el) => {
    el.addEventListener('change', () => {
      if (isResultVisible) renderDiff();
    });
  });

  prevHunkBtn.addEventListener('click', () => jumpToHunk(-1));
  nextHunkBtn.addEventListener('click', () => jumpToHunk(1));
  copyPatchBtn.addEventListener('click', copyPatch);
  downloadPatchBtn.addEventListener('click', downloadPatch);
  exportHtmlBtn.addEventListener('click', exportHtmlReport);

  optWrap.addEventListener('change', () => {
    splitView.classList.toggle('wrap-lines', optWrap.checked);
    unifiedView.classList.toggle('wrap-lines', optWrap.checked);
  });

  diffSearch.addEventListener('input', applySearchHighlight);
  diffSearch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      stepSearchMatch(e.shiftKey ? -1 : 1);
    }
  });
  searchPrevBtn.addEventListener('click', () => stepSearchMatch(-1));
  searchNextBtn.addEventListener('click', () => stepSearchMatch(1));

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.textContent = theme === 'dark' ? '☀ Light Mode' : '☾ Dark Mode';
  }

  // Respect OS theme without storing anything in localStorage/cookies
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  } else {
    applyTheme('light');
  }

  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    applyTheme(isDark ? 'light' : 'dark');
  });

  // Synchronized scrolling for split view
  function syncScroll(src, dst) {
    if (!syncScrollToggle.checked || isSyncing) return;
    isSyncing = true;
    dst.scrollTop = src.scrollTop;
    dst.scrollLeft = src.scrollLeft;
    requestAnimationFrame(() => { isSyncing = false; });
  }
  diffLeft.addEventListener('scroll', () => syncScroll(diffLeft, diffRight));
  diffRight.addEventListener('scroll', () => syncScroll(diffRight, diffLeft));

  function setModalOpen(open) {
    shortcutsModal.classList.toggle('hidden', !open);
  }

  shortcutsBtn.addEventListener('click', () => setModalOpen(true));
  shortcutsClose.addEventListener('click', () => setModalOpen(false));
  shortcutsModal.addEventListener('click', (e) => {
    if (e.target === shortcutsModal) setModalOpen(false);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape' && !shortcutsModal.classList.contains('hidden')) {
      setModalOpen(false);
      return;
    }
    if (e.key === '?' && !typing) {
      e.preventDefault();
      setModalOpen(shortcutsModal.classList.contains('hidden'));
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isResultVisible && viewMode !== 'patch') {
      e.preventDefault();
      showDiff();
    } else if (isResultVisible && !typing) {
      if (e.key === 'j' || e.key === 'n') jumpToHunk(1);
      if (e.key === 'k' || e.key === 'p') jumpToHunk(-1);
    }
  });

  updateMeta(textLeft, metaLeft);
  updateMeta(textRight, metaRight);
})();
