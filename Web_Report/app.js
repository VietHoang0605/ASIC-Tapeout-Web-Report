// ==============================================================================
// LOGIC ĐIỀU KHIỂN BÁO CÁO KHÓA HỌC: ASIC-TAPEOUT-WEB-REPORT (SKYWATER 130NM)
// Đồng bộ 1-đối-1 kiến trúc giao diện với Continual-EdgeAI-FallDetection-FPGA:
// Sticky Top Nav + Silicon Hero Cover + Direction B 3-Column Open-Scroll Spec UI
// ==============================================================================

const TapeoutApp = (function () {
  let activeSessionId = 'buoi-04';
  let currentTopicIndex = 0;
  let activeSearchQuery = '';
  let mermaidRenderSeq = 0;
  let labPdfStates = {};
  let activeOutlineHeadings = [];

  // Trạng thái Lightbox tương tác
  let lightboxScale = 1.0;
  let isDragging = false;
  let startX = 0, startY = 0;
  let translateX = 0, translateY = 0;

  const LAB_PDF_CATALOG = {
    'b1-lab-guide': {
      labCode: 'Lab 0',
      fileName: 'Tapeout_LAB0.pdf',
      title: 'Tài liệu Lab 0 gốc: Nhập Môn RTL-to-GDSII & Sửa Flow Floorplanning',
      pages: 16,
      sizeLabel: '3.05 MB',
      url: 'labs/Tapeout_LAB0.pdf',
      cdnUrl: 'https://cdn.jsdelivr.net/gh/VietHoang0605/ASIC-Tapeout-Web-Report@5b287c277fff067a70132ae9b18f932690264870/Buoi_1/b%C3%A0i%20gi%E1%BA%A3ng%20v%C3%A0%20LAB/Tapeout_LAB0.pdf'
    },
    'b2-lab-guide': {
      labCode: 'Lab 1',
      fileName: 'Tapeout_LAB1.pdf',
      title: 'Tài liệu Lab 1 gốc: Logic Synthesis, Standard Cells & RCA 8-bit',
      pages: 21,
      sizeLabel: '2.41 MB',
      url: 'labs/Tapeout_LAB1.pdf',
      cdnUrl: 'https://cdn.jsdelivr.net/gh/VietHoang0605/ASIC-Tapeout-Web-Report@5b287c277fff067a70132ae9b18f932690264870/buoi_2/B%C3%A0i%20gi%E1%BA%A3ng%20v%C3%A0%20lab/Tapeout_LAB1.pdf'
    },
    'b3-lab-guide': {
      labCode: 'Lab 2',
      fileName: 'Tapeout_LAB2.pdf',
      title: 'Tài liệu Lab 2 gốc: Static Timing Analysis (STA) & Registered Multiplier',
      pages: 13,
      sizeLabel: '4.03 MB',
      url: 'labs/Tapeout_LAB2.pdf',
      cdnUrl: 'https://cdn.jsdelivr.net/gh/VietHoang0605/ASIC-Tapeout-Web-Report@5b287c277fff067a70132ae9b18f932690264870/buoi_3/b%C3%A0i%20gi%E1%BA%A3ng%20v%C3%A0%20Lab/Tapeout_LAB2.pdf'
    },
    'b4-lab-guide': {
      labCode: 'Lab 3',
      fileName: 'Tapeout_LAB3.pdf',
      title: 'Tài liệu Lab 3 gốc: Physical Design (.odb), OpenROAD GUI, CVC64 GLS & GTKWave',
      pages: 40,
      sizeLabel: '12.98 MB',
      url: 'labs/Tapeout_LAB3.pdf',
      cdnUrl: 'https://cdn.jsdelivr.net/gh/VietHoang0605/ASIC-Tapeout-Web-Report@5b287c277fff067a70132ae9b18f932690264870/buoi_4%2B5/Tapeout_LAB3.pdf'
    },
    'b7-lab-guide': {
      labCode: 'Lab 4',
      fileName: 'Tapeout_LAB4.pdf',
      title: 'Tài liệu Lab 4 gốc: Design with Hard Macro (u_sram & cpu_core)',
      pages: 27,
      sizeLabel: '3.21 MB',
      url: 'labs/Tapeout_LAB4.pdf',
      cdnUrl: 'labs/Tapeout_LAB4.pdf'
    }
  };

  const LAB_DOWNLOAD_LINKS = {
    'Tapeout_LAB0.pdf': 'labs/Tapeout_LAB0.pdf',
    'Tapeout_LAB1.pdf': 'labs/Tapeout_LAB1.pdf',
    'Tapeout_LAB2.pdf': 'labs/Tapeout_LAB2.pdf',
    'Tapeout_LAB3.pdf': 'labs/Tapeout_LAB3.pdf',
    'Tapeout_LAB4.pdf': 'labs/Tapeout_LAB4.pdf'
  };

  const TECH_ACRONYMS = new Set([
    'FPGA', 'ASIC', 'RTL', 'GDSII', 'GDS', 'IP', 'EDA', 'PDK', 'SCL', 'DRC', 'LVS',
    'STA', 'SDC', 'SDF', 'GLS', 'CTS', 'PDN', 'PNR', 'ODB', 'LEF', 'DEF', 'LIB',
    'NLDM', 'PVT', 'WNS', 'TNS', 'PPA', 'DSE', 'RCA', 'ABC', 'AIG', 'DFF', 'MUX',
    'ADD', 'CPU', 'GUI', 'TCL', 'WSL2', 'VPWR', 'VGND', 'CVC64', 'SOC', 'IR',
    'MHZ', 'GHZ', 'NS', 'PS', 'UM', 'KB', 'MB', 'GB', 'CTW', 'SEMI', 'LAB',
    'OPENROAD', 'GTKWAVE', 'TINYTDC', 'LIBRELANE', 'OPENLANE', 'YOSYS', 'SKY130',
    'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'
  ]);

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanText(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function trimClause(text, maxLen) {
    const t = cleanText(text).replace(/\s*·\s*/g, ' · ').trim();
    if (!t || t.length <= maxLen) return t;
    const sliced = t.slice(0, maxLen);
    const sepIdx = Math.max(sliced.lastIndexOf('; '), sliced.lastIndexOf(', '), sliced.lastIndexOf(' '));
    const cut = sepIdx > Math.floor(maxLen * 0.55) ? sliced.slice(0, sepIdx) : sliced;
    return cut.replace(/[:;,.\-·]+$/g, '').trim() + '...';
  }

  function normalizeScreamingCaps(text) {
    const s = cleanText(text || '');
    if (!s) return '';
    const letters = s.replace(/[^A-Za-zÀ-ỹ]/g, '');
    if (letters.length < 6) return s;
    const upperCount = letters.replace(/[^A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬĐÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ]/g, '').length;
    if (upperCount / letters.length < 0.72) return s;

    const lower = s.toLocaleLowerCase('vi-VN');
    let capitalizeNext = true;
    const brandMap = {
      MHZ: 'MHz', GHZ: 'GHz', PNR: 'PnR', LAB: 'Lab', SOC: 'SoC',
      OPENROAD: 'OpenROAD', GTKWAVE: 'GTKWave', TINYTDC: 'TinyTDC',
      LIBRELANE: 'LibreLane', OPENLANE: 'OpenLane', YOSYS: 'Yosys', SKY130: 'Sky130'
    };
    return lower.replace(/([A-Za-zÀ-ỹ0-9_+-]+(?:\.[A-Za-zÀ-ỹ0-9_+-]+)*)|([:·—–(-]\s*|\.\s+)/g, (match, word, sep) => {
      if (sep) {
        capitalizeNext = true;
        return sep;
      }
      const up = word.toUpperCase();
      if (TECH_ACRONYMS.has(up)) {
        capitalizeNext = false;
        return brandMap[up] || up;
      }
      if (capitalizeNext) {
        capitalizeNext = false;
        return word.charAt(0).toLocaleUpperCase('vi-VN') + word.slice(1);
      }
      return word;
    });
  }

  function formatOutlineHeadingHtml(rawText) {
    let s = cleanText(rawText || '').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\s]+/u, '');
    s = s.replace(/\$([^$]+)\$/g, (_, mathInner) => {
      return mathInner
        .replace(/\\text\{([^}]*)\}/g, '$1')
        .replace(/\\mathrm\{([^}]*)\}/g, '$1')
        .replace(/\\mathbf\{([^}]*)\}/g, '$1')
        .replace(/\\max\b/g, 'max')
        .replace(/\\min\b/g, 'min')
        .replace(/\\times\b/g, '×')
        .replace(/\\rightarrow\b|\\to\b/g, '→')
        .replace(/\\le\b/g, '≤')
        .replace(/\\ge\b/g, '≥');
    });
    s = normalizeScreamingCaps(s);
    if (s.length > 54) {
      s = s.replace(/\s*\([^)]{10,}\)\s*$/, '').trim();
    }
    s = trimClause(s, 58);

    let safe = escapeHtml(s);
    safe = safe
      .replace(/\b([fFTStV])_\{([^}]+)\}/g, '<em>$1</em><sub>$2</sub>')
      .replace(/\b([fFTStV])_([A-Za-z0-9]+)\b/g, '<em>$1</em><sub>$2</sub>')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
    return safe;
  }

  function resolvePdfSourceUrl(cfg) {
    if (!cfg) return '';
    const host = window.location.hostname;
    const isLocal = window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    return (!isLocal && cfg.cdnUrl) ? cfg.cdnUrl : cfg.url;
  }

  function getActiveSession() {
    return SESSIONS_DATA.find((s) => s.id === activeSessionId) || SESSIONS_DATA[SESSIONS_DATA.length - 1];
  }

  function resolveHashNavigation(hash) {
    if (!hash) return false;
    for (const s of SESSIONS_DATA) {
      if (s.id === hash) {
        activeSessionId = s.id;
        currentTopicIndex = 0;
        return false;
      }
      for (let i = 0; i < s.subsections.length; i++) {
        const sub = s.subsections[i];
        if (sub.id === hash || `section-${sub.id}` === hash || (sub.htmlContent || '').includes(`id="${hash}"`)) {
          activeSessionId = s.id;
          currentTopicIndex = i;
          return true;
        }
      }
    }
    return false;
  }

  function init() {
    try {
      const savedSession = localStorage.getItem('tapeout_active_session_v2');
      if (savedSession && SESSIONS_DATA.some((s) => s.id === savedSession)) {
        activeSessionId = savedSession;
      }
    } catch (e) {}

    const rawHash = window.location.hash.replace(/^#/, '');
    const jumpToAnchor = resolveHashNavigation(rawHash);

    renderSessionTabs();
    renderCurrentSession();
    setupScrollProgress();
    setupKeyboardShortcuts();
    setupLightboxEvents();

    if (jumpToAnchor && rawHash) {
      setTimeout(() => scrollToAnchor(rawHash), 180);
    }
  }

  const SESSION_TAB_META = {
    'buoi-01': { kicker: 'BUỔI 01 · LAB 0', topic: 'Floorplan' },
    'buoi-02': { kicker: 'BUỔI 02 · LAB 1', topic: 'Synthesis' },
    'buoi-03': { kicker: 'BUỔI 03 · LAB 2', topic: 'STA & Timing' },
    'buoi-04': { kicker: 'BUỔI 04–05 · LAB 3', topic: 'PnR & GLS' },
    'buoi-06': { kicker: 'BUỔI 06', topic: 'Standard Cell' },
    'buoi-07': { kicker: 'BUỔI 07 · LAB 4', topic: 'Hard Macro' },
    'buoi-08': { kicker: 'BUỔI 08', topic: 'Low Power' }
  };

  function renderSessionTabs() {
    const container = document.getElementById('session-tabs-nav');
    if (!container) return;

    container.innerHTML = SESSIONS_DATA.map((s) => {
      const isSelected = s.id === activeSessionId;
      const meta = SESSION_TAB_META[s.id];
      const parts = String(s.shortTitle || '').split('·').map((x) => x.trim());
      const kicker = meta ? meta.kicker : (parts[0] || s.badge || s.id).toUpperCase();
      const topic = meta ? meta.topic : (parts[1] || s.shortTitle || s.id);
      return `<button type="button" role="tab" aria-selected="${isSelected ? 'true' : 'false'}" class="session-tab-btn ${isSelected ? 'active' : ''}" id="tab-btn-${escapeHtml(s.id)}" onclick="TapeoutApp.switchSession('${escapeHtml(s.id)}')"><span class="tab-kicker">${escapeHtml(kicker)}</span><span class="tab-topic">${escapeHtml(topic)}</span></button>`;
    }).join('');
  }

  function renderHeroAndKpis(session) {
    const metaEl = document.getElementById('active-session-meta');
    if (metaEl && session.summary) {
      metaEl.textContent = session.summary;
    }

    const specEl = document.getElementById('intro-caption-spec');
    if (specEl) {
      specEl.textContent = session.specTag || `${session.badge} · SkyWater 130nm`;
    }

    const labBtn = document.getElementById('btn-open-lab-pdf');
    if (labBtn) {
      const hasLabGuide = Array.isArray(session.subsections) && session.subsections.some((s) => s.id.includes('lab-guide'));
      labBtn.style.display = hasLabGuide ? '' : 'none';
    }

    const kpiContainer = document.getElementById('master-kpi-deck');
    if (!kpiContainer) return;
    const kpis = (session.kpis && session.kpis.length > 0) ? session.kpis : (COURSE_METADATA.kpis || []);
    kpiContainer.innerHTML = kpis.map((k, idx) => {
      const inkColor = (idx === 0 || idx === kpis.length - 1) ? '#1D4ED8' : '#0C1222';
      return `
        <div class="kpi-card">
          <div class="kpi-num" style="color: ${inkColor}">${escapeHtml(k.value)}</div>
          <div class="kpi-label">${escapeHtml(k.label)}</div>
          <div class="kpi-sub">${escapeHtml(k.sub)}</div>
        </div>
      `;
    }).join('');
  }

  function switchSession(sessionId, scrollToContent = false) {
    const found = SESSIONS_DATA.find((s) => s.id === sessionId);
    if (!found) return;
    activeSessionId = sessionId;
    currentTopicIndex = 0;
    activeSearchQuery = '';
    const searchInput = document.getElementById('quick-search-input');
    if (searchInput) searchInput.value = '';
    const clearBtn = document.getElementById('search-clear-btn');
    if (clearBtn) clearBtn.style.display = 'none';

    try {
      localStorage.setItem('tapeout_active_session_v2', sessionId);
    } catch (e) {}

    document.querySelectorAll('.session-tab-btn').forEach((btn) => {
      const isSelected = btn.id === `tab-btn-${sessionId}`;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    renderCurrentSession();

    if (scrollToContent || window.scrollY > 360) {
      scrollToWorkspace();
    } else {
      scrollToTop();
    }
  }

  function getCompactMenuLabel(sub, idx) {
    const num = String(idx + 1).padStart(2, '0');
    if (sub.id.includes('materials')) {
      return `${num}. Tài liệu & Giáo trình lý thuyết`;
    }
    if (sub.id.includes('lab-guide')) {
      const cfg = LAB_PDF_CATALOG[sub.id];
      return cfg ? `${num}. Bài hướng dẫn ${cfg.labCode} (PDF gốc)` : `${num}. Bài hướng dẫn thực hành Lab`;
    }
    if (sub.id.includes('student-report')) {
      return `${num}. Báo cáo thực chiến học viên`;
    }
    return `${num}. ${sub.title}`;
  }

  function renderMasterTOC(session) {
    const titleEl = document.getElementById('master-toc-title');
    if (titleEl) {
      titleEl.textContent = session.shortTitle || 'Chuyên đề buổi học';
    }

    const listEl = document.getElementById('master-toc-list');
    if (listEl) {
      listEl.innerHTML = `<ul class="toc-flat-list">${session.subsections.map((sub, idx) => {
        const isActive = !activeSearchQuery && idx === currentTopicIndex;
        const label = getCompactMenuLabel(sub, idx);
        return `<li><a class="toc-flat-link ${isActive ? 'active' : ''}" ${isActive ? 'aria-current="page"' : ''} href="#section-${escapeHtml(sub.id)}" onclick="TapeoutApp.selectTopic(${idx}); return false;">${escapeHtml(label)}</a></li>`;
      }).join('')}</ul>`;
    }

    const dlList = document.getElementById('sidebar-downloads-list');
    const dlWrap = document.getElementById('sidebar-downloads-wrap');
    if (dlList && dlWrap) {
      const downloads = session.downloads || [];
      dlWrap.style.display = downloads.length > 0 ? '' : 'none';
      dlList.innerHTML = downloads.map((dl) => {
        const resolvedUrl = dl.url || LAB_DOWNLOAD_LINKS[dl.name];
        if (resolvedUrl) {
          return `
            <a class="sidebar-dl-item" href="${escapeHtml(resolvedUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(dl.desc || dl.name)}">
              <span class="sidebar-dl-info">
                <span class="sidebar-dl-name">${escapeHtml(dl.name)}</span>
                <span class="sidebar-dl-meta">${escapeHtml(dl.type)} · ${escapeHtml(dl.size)}</span>
              </span>
              <span class="sidebar-dl-arrow">↗</span>
            </a>
          `;
        }
        return `
          <button type="button" class="sidebar-dl-item" onclick="TapeoutApp.alertDownload('${escapeHtml(dl.name)}')" title="${escapeHtml(dl.desc || dl.name)}">
            <span class="sidebar-dl-info">
              <span class="sidebar-dl-name">${escapeHtml(dl.name)}</span>
              <span class="sidebar-dl-meta">${escapeHtml(dl.type)} · ${escapeHtml(dl.size)}</span>
            </span>
            <span class="sidebar-dl-arrow">·</span>
          </button>
        `;
      }).join('');
    }
  }

  function renderQuickTOCDrawer(session) {
    const drawerBody = document.getElementById('quick-toc-drawer-body');
    if (!drawerBody) return;
    drawerBody.innerHTML = `<ul class="drawer-flat-list">${session.subsections.map((sub, idx) => {
      const isActive = idx === currentTopicIndex;
      return `<li><a class="drawer-flat-link ${isActive ? 'active' : ''}" href="#section-${escapeHtml(sub.id)}" onclick="TapeoutApp.closeQuickTOC(); TapeoutApp.selectTopic(${idx}); return false;">${escapeHtml(getCompactMenuLabel(sub, idx))} — ${escapeHtml(sub.title)}</a></li>`;
    }).join('')}</ul>`;
  }

  function selectTopic(idx, scrollToPanel = true) {
    const session = getActiveSession();
    if (!session || idx < 0 || idx >= session.subsections.length) return;
    currentTopicIndex = idx;
    if (activeSearchQuery) {
      activeSearchQuery = '';
      const searchInput = document.getElementById('quick-search-input');
      if (searchInput) searchInput.value = '';
      const clearBtn = document.getElementById('search-clear-btn');
      if (clearBtn) clearBtn.style.display = 'none';
    }
    renderMasterTOC(session);
    renderContentStream(session);
    renderQuickTOCDrawer(session);
    if (scrollToPanel) {
      scrollToWorkspace();
    }
  }

  function openLabGuide() {
    const session = getActiveSession();
    if (!session) return;
    const labIdx = session.subsections.findIndex((s) => s.id.includes('lab-guide'));
    selectTopic(labIdx >= 0 ? labIdx : 0, true);
  }

  function renderLabPdfEmbedHtml(secId) {
    const cfg = LAB_PDF_CATALOG[secId];
    if (!cfg) return '';
    const defaultNative = window.location.protocol === 'file:' || !window.pdfjsLib;
    const toggleLabel = defaultNative ? 'Đọc bằng PDF.js' : 'Khung PDF gốc';

    return `
      <section class="lab-pdf-embed-card" data-lab-sec-id="${secId}" aria-label="${escapeHtml(cfg.title)}">
        <div class="lab-pdf-header">
          <div class="lab-pdf-title-wrap">
            <div class="lab-pdf-badges">
              <span class="lab-pdf-code-pill">${escapeHtml(cfg.labCode)} · Tài liệu PDF gốc</span>
              <span class="lab-pdf-filename">${escapeHtml(cfg.fileName)}</span>
              <span class="lab-pdf-meta">${cfg.pages} trang · ${escapeHtml(cfg.sizeLabel)}</span>
            </div>
            <div class="lab-pdf-title">${escapeHtml(cfg.title)}</div>
          </div>
          <div class="lab-pdf-actions">
            <button type="button" class="lab-pdf-btn" id="lab-pdf-mode-btn-${secId}" onclick="TapeoutApp.pdfToggleMode('${secId}')">${toggleLabel}</button>
            <a class="lab-pdf-btn-link" href="${escapeHtml(cfg.url)}" target="_blank" rel="noopener noreferrer">Mở toàn màn hình ↗</a>
            <a class="lab-pdf-btn-link lab-pdf-btn-primary" href="${escapeHtml(cfg.url)}" download="${escapeHtml(cfg.fileName)}">Tải PDF về ↓</a>
          </div>
        </div>
        <div class="lab-pdf-toolbar" id="lab-pdf-toolbar-${secId}">
          <div class="lab-pdf-ctrl-group">
            <button type="button" class="lab-pdf-btn" onclick="TapeoutApp.pdfPrevPage('${secId}')">◀ Trước</button>
            <span class="lab-pdf-page-indicator">
              Trang
              <input type="number" class="lab-pdf-page-input" id="lab-pdf-page-input-${secId}" min="1" max="${cfg.pages}" value="1" onchange="TapeoutApp.pdfGoToPage('${secId}', this.value)" />
              / <span id="lab-pdf-total-pages-${secId}">${cfg.pages}</span>
            </span>
            <button type="button" class="lab-pdf-btn" onclick="TapeoutApp.pdfNextPage('${secId}')">Tiếp ▶</button>
          </div>
          <div class="lab-pdf-ctrl-group">
            <button type="button" class="lab-pdf-btn" onclick="TapeoutApp.pdfZoom('${secId}', -0.2)" aria-label="Thu nhỏ">−</button>
            <span class="lab-pdf-zoom-val" id="lab-pdf-zoom-val-${secId}">100%</span>
            <button type="button" class="lab-pdf-btn" onclick="TapeoutApp.pdfZoom('${secId}', 0.2)" aria-label="Phóng to">+</button>
            <button type="button" class="lab-pdf-btn" onclick="TapeoutApp.pdfZoom('${secId}', 0)">Vừa khung</button>
          </div>
        </div>
        <div class="lab-pdf-viewport" id="lab-pdf-viewport-${secId}">
          <div class="lab-pdf-loading-msg">Đang tải toàn văn tài liệu ${escapeHtml(cfg.fileName)} (${cfg.pages} trang)...</div>
        </div>
      </section>
      <div class="lab-companion-divider">
        <span>Phụ lục hỗ trợ thực hành: Mã nguồn RTL, cấu hình SDC/JSON &amp; sơ đồ kiểm chứng</span>
      </div>
    `;
  }

  function cleanupLabPdfViewers() {
    Object.keys(labPdfStates).forEach((k) => {
      const st = labPdfStates[k];
      if (!st) return;
      st.renderGen += 1;
      if (st.observer) {
        st.observer.disconnect();
        st.observer = null;
      }
      st.loadingTask = null;
      st.pdfDoc = null;
    });
    labPdfStates = {};
  }

  async function renderPdfPageCanvas(secId, pageNum, gen) {
    const st = labPdfStates[secId];
    if (!st || !st.pdfDoc || st.renderGen !== gen || st.renderedPages.has(pageNum)) return;
    st.renderedPages.add(pageNum);

    const slot = document.getElementById(`lab-pdf-slot-${secId}-${pageNum}`);
    if (!slot) return;

    try {
      const page = await st.pdfDoc.getPage(pageNum);
      if (!labPdfStates[secId] || labPdfStates[secId].renderGen !== gen) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const effectiveScale = st.baseFitScale * st.userZoom;
      const cssViewport = page.getViewport({ scale: effectiveScale });
      const hiResViewport = page.getViewport({ scale: effectiveScale * dpr });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(hiResViewport.width));
      canvas.height = Math.max(1, Math.floor(hiResViewport.height));
      canvas.style.width = `${Math.floor(cssViewport.width)}px`;
      canvas.style.height = `${Math.floor(cssViewport.height)}px`;

      const ctx = canvas.getContext('2d', { alpha: false });
      await page.render({ canvasContext: ctx, viewport: hiResViewport }).promise;

      if (!labPdfStates[secId] || labPdfStates[secId].renderGen !== gen) return;
      slot.innerHTML = '';
      slot.appendChild(canvas);

      const label = document.createElement('div');
      label.className = 'lab-pdf-page-label';
      label.textContent = `${st.cfg.fileName} · Trang ${pageNum} / ${st.numPages}`;
      slot.appendChild(label);
    } catch (err) {
      st.renderedPages.delete(pageNum);
      console.warn(`PDF page ${pageNum} render warning:`, err);
    }
  }

  async function renderLabPdfViewport(secId) {
    const st = labPdfStates[secId];
    if (!st) return;
    const viewport = document.getElementById(`lab-pdf-viewport-${secId}`);
    const toolbar = document.getElementById(`lab-pdf-toolbar-${secId}`);
    const modeBtn = document.getElementById(`lab-pdf-mode-btn-${secId}`);
    if (!viewport) return;

    if (st.observer) {
      st.observer.disconnect();
      st.observer = null;
    }
    st.renderGen += 1;
    const gen = st.renderGen;
    st.renderedPages = new Set();

    if (st.mode === 'native') {
      if (toolbar) toolbar.style.display = 'none';
      if (modeBtn) modeBtn.textContent = 'Đọc từng trang (PDF.js)';
      viewport.style.padding = '0';
      viewport.innerHTML = `<iframe class="lab-pdf-native-frame" src="${resolvePdfSourceUrl(st.cfg)}#view=FitH" title="${escapeHtml(st.cfg.title)}"></iframe>`;
      return;
    }

    if (toolbar) toolbar.style.display = 'flex';
    if (modeBtn) modeBtn.textContent = 'Khung PDF gốc';
    viewport.style.padding = '18px 16px';

    try {
      if (!st.pdfDoc) {
        if (!window.pdfjsLib) throw new Error('PDF.js not loaded');
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        viewport.innerHTML = `<div class="lab-pdf-loading-msg">Đang nạp ${escapeHtml(st.cfg.fileName)} (${escapeHtml(st.cfg.sizeLabel)})...</div>`;
        const srcUrl = resolvePdfSourceUrl(st.cfg);
        st.loadingTask = window.pdfjsLib.getDocument({ url: srcUrl });
        st.pdfDoc = await st.loadingTask.promise;
        if (!labPdfStates[secId] || labPdfStates[secId].renderGen !== gen) return;
      }

      st.numPages = st.pdfDoc.numPages;
      const totalSpan = document.getElementById(`lab-pdf-total-pages-${secId}`);
      const pageInput = document.getElementById(`lab-pdf-page-input-${secId}`);
      if (totalSpan) totalSpan.textContent = st.numPages;
      if (pageInput) pageInput.max = st.numPages;

      const page1 = await st.pdfDoc.getPage(1);
      const rawVp = page1.getViewport({ scale: 1.0 });
      const availW = Math.max(280, (viewport.clientWidth || 720) - 44);
      st.baseFitScale = Math.min(1.6, availW / rawVp.width);
      const slotW = Math.floor(rawVp.width * st.baseFitScale * st.userZoom);
      const slotH = Math.floor(rawVp.height * st.baseFitScale * st.userZoom);

      const frag = document.createDocumentFragment();
      for (let p = 1; p <= st.numPages; p++) {
        const slot = document.createElement('div');
        slot.className = 'lab-pdf-page-slot';
        slot.id = `lab-pdf-slot-${secId}-${p}`;
        slot.dataset.pageNum = String(p);
        slot.style.width = `${slotW}px`;
        slot.style.minHeight = `${slotH + 26}px`;
        slot.innerHTML = `<span class="lab-pdf-page-placeholder">Đang tải trang ${p} / ${st.numPages}...</span>`;
        frag.appendChild(slot);
      }
      viewport.innerHTML = '';
      viewport.appendChild(frag);

      st.observer = new IntersectionObserver(
        (entries) => {
          let topVisiblePage = null;
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const pNum = parseInt(entry.target.dataset.pageNum, 10);
              renderPdfPageCanvas(secId, pNum, gen);
              if (topVisiblePage === null || pNum < topVisiblePage) {
                topVisiblePage = pNum;
              }
            }
          });
          if (topVisiblePage !== null) {
            st.currentPage = topVisiblePage;
            const inp = document.getElementById(`lab-pdf-page-input-${secId}`);
            if (inp && document.activeElement !== inp) {
              inp.value = String(topVisiblePage);
            }
          }
        },
        { root: viewport, rootMargin: '420px 0px', threshold: 0.05 }
      );

      viewport.querySelectorAll('.lab-pdf-page-slot').forEach((slot) => st.observer.observe(slot));
      renderPdfPageCanvas(secId, 1, gen);
      if (st.numPages >= 2) renderPdfPageCanvas(secId, 2, gen);

      if (st.currentPage > 1) {
        const curSlot = document.getElementById(`lab-pdf-slot-${secId}-${st.currentPage}`);
        if (curSlot) viewport.scrollTop = curSlot.offsetTop - viewport.offsetTop - 12;
      }
    } catch (err) {
      if (!labPdfStates[secId] || labPdfStates[secId].renderGen !== gen) return;
      console.warn('Falling back to native PDF iframe:', err);
      st.mode = 'native';
      renderLabPdfViewport(secId);
    }
  }

  function initLabPdfViewers(container) {
    cleanupLabPdfViewers();
    const cards = container.querySelectorAll('.lab-pdf-embed-card[data-lab-sec-id]');
    cards.forEach((card) => {
      const secId = card.getAttribute('data-lab-sec-id');
      const cfg = LAB_PDF_CATALOG[secId];
      if (!cfg) return;
      const defaultNative = window.location.protocol === 'file:' || !window.pdfjsLib;
      labPdfStates[secId] = {
        secId,
        cfg,
        pdfDoc: null,
        numPages: cfg.pages,
        currentPage: 1,
        userZoom: 1.0,
        baseFitScale: 1.0,
        mode: defaultNative ? 'native' : 'pdfjs',
        observer: null,
        renderGen: 0,
        renderedPages: new Set()
      };
      renderLabPdfViewport(secId);
    });
  }

  function pdfGoToPage(secId, pageInputVal) {
    const st = labPdfStates[secId];
    if (!st) return;
    let p = parseInt(pageInputVal, 10);
    if (isNaN(p)) p = 1;
    p = Math.max(1, Math.min(st.numPages, p));
    st.currentPage = p;
    const inp = document.getElementById(`lab-pdf-page-input-${secId}`);
    if (inp) inp.value = String(p);
    const viewport = document.getElementById(`lab-pdf-viewport-${secId}`);
    const slot = document.getElementById(`lab-pdf-slot-${secId}-${p}`);
    if (viewport && slot) {
      viewport.scrollTo({ top: slot.offsetTop - viewport.offsetTop - 12, behavior: 'smooth' });
      renderPdfPageCanvas(secId, p, st.renderGen);
    }
  }

  function pdfPrevPage(secId) {
    const st = labPdfStates[secId];
    if (st) pdfGoToPage(secId, st.currentPage - 1);
  }

  function pdfNextPage(secId) {
    const st = labPdfStates[secId];
    if (st) pdfGoToPage(secId, st.currentPage + 1);
  }

  function pdfZoom(secId, delta) {
    const st = labPdfStates[secId];
    if (!st || st.mode !== 'pdfjs') return;
    if (delta === 0) {
      st.userZoom = 1.0;
    } else {
      st.userZoom = Math.min(2.2, Math.max(0.6, Math.round((st.userZoom + delta) * 100) / 100));
    }
    const label = document.getElementById(`lab-pdf-zoom-val-${secId}`);
    if (label) label.textContent = `${Math.round(st.userZoom * 100)}%`;
    renderLabPdfViewport(secId);
  }

  function pdfToggleMode(secId) {
    const st = labPdfStates[secId];
    if (!st) return;
    st.mode = st.mode === 'pdfjs' ? 'native' : 'pdfjs';
    renderLabPdfViewport(secId);
  }

  function scheduleMathJaxTypeset(targetEl, attempt = 0) {
    if (!targetEl || !document.body.contains(targetEl)) return;
    if (targetEl.dataset.mathTypeset === 'true') return;

    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
      targetEl.dataset.mathTypeset = 'true';
      window.MathJax.typesetPromise([targetEl]).catch((err) => {
        console.warn('MathJax typeset warning:', err);
      });
      return;
    }

    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise = window.MathJax.startup.promise.then(() => {
        if (window.MathJax.typesetPromise && targetEl.dataset.mathTypeset !== 'true') {
          targetEl.dataset.mathTypeset = 'true';
          return window.MathJax.typesetPromise([targetEl]).catch((err) => {
            console.warn('MathJax typeset warning:', err);
          });
        }
      }).catch((err) => {
        console.warn('MathJax startup warning:', err);
      });
      return;
    }

    if (attempt < 20) {
      setTimeout(() => scheduleMathJaxTypeset(targetEl, attempt + 1), 250);
    }
  }

  function postProcessStream(container) {
    if (!container) return;

    const mermaidBlocks = container.querySelectorAll('pre code.language-mermaid, pre.mermaid');
    mermaidBlocks.forEach((codeEl) => {
      const preEl = codeEl.tagName === 'PRE' ? codeEl : codeEl.parentElement;
      const mermaidDiv = document.createElement('div');
      mermaidDiv.className = 'mermaid';
      mermaidDiv.textContent = codeEl.textContent.trim();
      mermaidDiv.title = 'Nhấp để phóng to toàn màn hình';
      mermaidDiv.onclick = () => {
        const svg = mermaidDiv.querySelector('svg');
        if (svg) openSvgLightbox(svg);
      };
      preEl.replaceWith(mermaidDiv);
    });

    if (window.mermaid) {
      const nodes = Array.from(container.querySelectorAll('.mermaid'));
      if (nodes.length > 0) {
        Promise.all(
          nodes.map(async (node) => {
            const code = node.textContent.trim();
            if (!code) return;
            try {
              const id = `mermaid-svg-${++mermaidRenderSeq}`;
              const { svg, bindFunctions } = await mermaid.render(id, code);
              node.innerHTML = svg;
              if (typeof bindFunctions === 'function') bindFunctions(node);
            } catch (err) {
              console.warn('Mermaid diagram warning:', err && err.str ? err.str : err);
            }
          })
        );
      }
    }

    // Hide duplicate top-level H1 inside chapter body while keeping its anchor ID in the DOM
    container.querySelectorAll('.chapter-body-content > h1:first-child').forEach((h1) => {
      h1.classList.add('sr-only-heading');
    });

    scheduleMathJaxTypeset(container);
  }

  function updateOutlineScrollSpy() {
    if (activeOutlineHeadings.length === 0) return;
    const links = Array.from(document.querySelectorAll('#article-outline-list a'));
    if (links.length === 0) return;

    let currentId = activeOutlineHeadings[0].id;
    for (const h of activeOutlineHeadings) {
      if (h.getBoundingClientRect().top <= 128) {
        currentId = h.id;
      }
    }
    links.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('data-target-id') === currentId);
    });
  }

  function renderArticleOutline(container) {
    const listEl = document.getElementById('article-outline-list');
    if (!listEl || !container) return;

    const h1List = Array.from(container.querySelectorAll('.chapter-body-content > h1[id]:not(.sr-only-heading)'));
    const h2List = Array.from(container.querySelectorAll('.chapter-body-content > h2[id]'));
    const h3List = Array.from(container.querySelectorAll('.chapter-body-content > h3[id]'));

    let selector = '.chapter-body-content > h2[id], .chapter-body-content > h3[id]';
    let primaryTags = new Set(['H1', 'H2']);
    if (h1List.length > 0) {
      selector = '.chapter-body-content > h1[id]:not(.sr-only-heading), .chapter-body-content > h2[id], .chapter-body-content > h3[id]';
    } else if (h2List.length <= 1 && h3List.length >= 2) {
      selector = '.chapter-body-content > h3[id], .chapter-body-content > h4[id]';
      primaryTags = new Set(['H3']);
    }

    const headings = Array.from(container.querySelectorAll(selector));
    activeOutlineHeadings = headings;

    if (headings.length === 0) {
      listEl.innerHTML = '<li class="outline-empty">Đọc liền mạch toàn bài</li>';
      return;
    }

    listEl.innerHTML = headings.map((h, idx) => {
      const isSub = !primaryTags.has(h.tagName);
      const labelHtml = formatOutlineHeadingHtml(h.textContent);
      const cls = [isSub ? 'outline-sub' : '', idx === 0 ? 'active' : ''].filter(Boolean).join(' ');
      return `<li><a href="#${escapeHtml(h.id)}" data-target-id="${escapeHtml(h.id)}" class="${cls}" onclick="TapeoutApp.scrollToAnchor('${escapeHtml(h.id)}'); return false;">${labelHtml}</a></li>`;
    }).join('');
  }

  function buildTopicArticleHtml(session, sec, idx, total, showPager) {
    const pdfViewerHtml = renderLabPdfEmbedHtml(sec.id);
    const prevDisabled = idx <= 0 ? 'disabled' : '';
    const nextDisabled = idx >= total - 1 ? 'disabled' : '';

    return `
      <article class="active-topic-panel chapter-stream-block" id="section-${escapeHtml(sec.id)}">
        <header class="doc-header active-topic-header">
          <h2 class="active-topic-title">${escapeHtml(sec.title)}</h2>
          ${sec.summary ? `<p class="doc-subtitle active-topic-summary">${escapeHtml(sec.summary)}</p>` : ''}
          <div class="spec-ribbon">
            <span><strong>Hạng mục:</strong> Chuyên đề ${idx + 1} / ${total} · ${escapeHtml(normalizeScreamingCaps(sec.category || session.badge))}</span>
            <span><strong>Buổi học:</strong> ${escapeHtml(session.shortTitle)} (${escapeHtml(session.date)})</span>
            ${sec.readTime ? `<span><strong>Thời lượng đọc:</strong> ${escapeHtml(sec.readTime)}</span>` : ''}
          </div>
        </header>
        <div class="chapter-body-content">
          ${pdfViewerHtml}
          ${sec.htmlContent}
        </div>
        ${showPager ? `
          <footer class="chapter-pager">
            <button type="button" class="pager-btn" ${prevDisabled} onclick="TapeoutApp.selectTopic(${idx - 1})">← Chuyên đề trước</button>
            <span class="pager-status">Chuyên đề ${idx + 1} / ${total}</span>
            <button type="button" class="pager-btn" ${nextDisabled} onclick="TapeoutApp.selectTopic(${idx + 1})">Chuyên đề tiếp theo →</button>
          </footer>
        ` : ''}
      </article>
    `;
  }

  function renderContentStream(session) {
    const container = document.getElementById('session-content-stream');
    if (!container) return;

    const total = session.subsections.length;
    if (total === 0) {
      container.innerHTML = '';
      return;
    }

    if (activeSearchQuery) {
      const q = activeSearchQuery.toLowerCase();
      const matched = session.subsections
        .map((sec, idx) => ({ sec, idx }))
        .filter(({ sec }) => (sec.title + ' ' + sec.summary + ' ' + sec.htmlContent.replace(/<[^>]+>/g, ' ')).toLowerCase().includes(q));

      if (matched.length === 0) {
        container.innerHTML = `
          <div class="search-results-banner">
            <span>Không tìm thấy chuyên đề nào khớp với từ khóa <strong>"${escapeHtml(activeSearchQuery)}"</strong> trong ${escapeHtml(session.shortTitle)}.</span>
            <button type="button" onclick="TapeoutApp.clearSearch()">Xóa bộ lọc</button>
          </div>
        `;
        renderArticleOutline(container);
        cleanupLabPdfViewers();
        return;
      }

      container.innerHTML = `
        <div class="search-results-banner">
          <span>Tìm thấy <strong>${matched.length} / ${total}</strong> chuyên đề chứa từ khóa <strong>"${escapeHtml(activeSearchQuery)}"</strong>.</span>
          <button type="button" onclick="TapeoutApp.clearSearch()">Đóng tìm kiếm</button>
        </div>
        ${matched.map(({ sec, idx }) => buildTopicArticleHtml(session, sec, idx, total, false)).join('')}
      `;
    } else {
      if (currentTopicIndex < 0 || currentTopicIndex >= total) currentTopicIndex = 0;
      const activeSec = session.subsections[currentTopicIndex];
      container.innerHTML = buildTopicArticleHtml(session, activeSec, currentTopicIndex, total, true);
    }

    delete container.dataset.mathTypeset;
    postProcessStream(container);
    renderArticleOutline(container);
    initLabPdfViewers(container);
    updateOutlineScrollSpy();
  }

  function renderCurrentSession() {
    const session = getActiveSession();
    if (!session) return;

    renderHeroAndKpis(session);
    renderMasterTOC(session);
    renderContentStream(session);
    renderQuickTOCDrawer(session);
  }

  function scrollToAnchor(elementId) {
    closeQuickTOC();
    const session = getActiveSession();
    if (session) {
      const matchIdx = session.subsections.findIndex(
        (sub) => sub.id === elementId || `section-${sub.id}` === elementId || (sub.htmlContent || '').includes(`id="${elementId}"`)
      );
      if (matchIdx >= 0 && (matchIdx !== currentTopicIndex || activeSearchQuery)) {
        activeSearchQuery = '';
        const searchInput = document.getElementById('quick-search-input');
        if (searchInput) searchInput.value = '';
        const clearBtn = document.getElementById('search-clear-btn');
        if (clearBtn) clearBtn.style.display = 'none';
        currentTopicIndex = matchIdx;
        renderMasterTOC(session);
        renderContentStream(session);
        renderQuickTOCDrawer(session);
      }
    }

    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function scrollToWorkspace() {
    const ws = document.getElementById('editorial-workspace');
    if (ws) ws.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openQuickTOC() {
    const modal = document.getElementById('quick-toc-modal');
    if (modal) modal.classList.add('active');
  }

  function closeQuickTOC() {
    const modal = document.getElementById('quick-toc-modal');
    if (modal) modal.classList.remove('active');
  }

  function setupScrollProgress() {
    window.addEventListener('scroll', () => {
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrolled = height > 0 ? (winScroll / height) * 100 : 0;
      const bar = document.getElementById('read-progress-bar');
      if (bar) bar.style.width = scrolled + '%';
      updateOutlineScrollSpy();
    }, { passive: true });
  }

  function updateLightboxTransform() {
    const img = document.getElementById('lightbox-img-element');
    const svgStage = document.getElementById('lightbox-svg-stage');
    const t = `translate(${translateX}px, ${translateY}px) scale(${lightboxScale})`;
    if (img && img.style.display !== 'none') {
      img.style.transform = t;
    }
    if (svgStage && svgStage.style.display !== 'none') {
      svgStage.style.transform = t;
    }
  }

  function resetLightbox() {
    lightboxScale = 1.0;
    translateX = 0;
    translateY = 0;
    updateLightboxTransform();
  }

  function openSvgLightbox(svgElement) {
    const lightbox = document.getElementById('img-lightbox');
    const lightboxImg = document.getElementById('lightbox-img-element');
    const svgStage = document.getElementById('lightbox-svg-stage');
    if (!lightbox || !svgStage) return;

    if (lightboxImg) lightboxImg.style.display = 'none';
    svgStage.innerHTML = '';

    const clonedSvg = svgElement.cloneNode(true);
    const oldId = svgElement.getAttribute('id');
    const lbSvgId = 'lightbox-mermaid-svg';
    clonedSvg.setAttribute('id', lbSvgId);
    if (oldId) {
      clonedSvg.querySelectorAll('style').forEach((stEl) => {
        stEl.textContent = stEl.textContent.replaceAll(`#${oldId}`, `#${lbSvgId}`);
      });
    }
    clonedSvg.style.maxWidth = 'none';
    clonedSvg.style.maxHeight = 'none';
    clonedSvg.style.backgroundColor = '#ffffff';

    const rect = svgElement.getBoundingClientRect();
    const vb = svgElement.viewBox && svgElement.viewBox.baseVal;
    const natW = (vb && vb.width > 0) ? vb.width : (rect.width || 800);
    const natH = (vb && vb.height > 0) ? vb.height : (rect.height || 450);
    const maxW = Math.floor(window.innerWidth * 0.86);
    const maxH = Math.floor(window.innerHeight * 0.80);
    const fitScale = Math.min(maxW / natW, maxH / natH, 2.2);
    clonedSvg.setAttribute('width', String(Math.round(natW * fitScale)));
    clonedSvg.setAttribute('height', String(Math.round(natH * fitScale)));

    svgStage.appendChild(clonedSvg);
    svgStage.style.display = 'flex';
    svgStage.style.cursor = 'grab';

    resetLightbox();
    lightbox.classList.add('active');
  }

  function setupLightboxEvents() {
    const lightbox = document.getElementById('img-lightbox');
    const lightboxImg = document.getElementById('lightbox-img-element');
    const svgStage = document.getElementById('lightbox-svg-stage');
    const closeBtn = document.getElementById('lightbox-close');

    document.addEventListener('click', (e) => {
      const target = e.target;
      if (target.tagName === 'IMG' && (target.classList.contains('responsive-diagram-img') || target.closest('.figure-plate'))) {
        if (lightbox && lightboxImg) {
          if (svgStage) {
            svgStage.style.display = 'none';
            svgStage.innerHTML = '';
          }
          lightboxImg.style.display = 'block';
          const isDarkPlate = !!target.closest('.figure-plate-dark');
          const srcLower = (target.getAttribute('src') || '').toLowerCase();
          lightboxImg.style.background = isDarkPlate ? '#0F172A' : '#FFFFFF';
          lightboxImg.style.padding = '14px';
          lightboxImg.style.width = srcLower.endsWith('.svg') ? '88vw' : '';
          lightboxImg.style.height = srcLower.endsWith('.svg') ? 'auto' : '';
          lightboxImg.src = target.src;
          resetLightbox();
          lightbox.classList.add('active');
        }
        return;
      }

      const mermaidEl = target.closest ? target.closest('.mermaid, .mermaid-box') : null;
      if (mermaidEl && !lightbox.contains(mermaidEl)) {
        const svg = mermaidEl.querySelector('svg');
        if (svg) openSvgLightbox(svg);
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        lightbox.classList.remove('active');
        resetLightbox();
      });
    }

    if (lightbox && (lightboxImg || svgStage)) {
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) {
          lightbox.classList.remove('active');
          resetLightbox();
        }
      });

      lightbox.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
        lightboxScale = Math.min(Math.max(lightboxScale * zoomFactor, 0.4), 6.0);
        updateLightboxTransform();
      }, { passive: false });

      [lightboxImg, svgStage].forEach((el) => {
        if (!el) return;
        el.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          isDragging = true;
          startX = e.clientX - translateX;
          startY = e.clientY - translateY;
          el.style.cursor = 'grabbing';
          e.preventDefault();
        });
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        translateX = e.clientX - startX;
        translateY = e.clientY - startY;
        updateLightboxTransform();
      });

      window.addEventListener('mouseup', () => {
        if (isDragging) {
          isDragging = false;
          if (lightboxImg) lightboxImg.style.cursor = 'grab';
          if (svgStage) svgStage.style.cursor = 'grab';
        }
      });
    }
  }

  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const lightbox = document.getElementById('img-lightbox');
        if (lightbox && lightbox.classList.contains('active')) {
          lightbox.classList.remove('active');
          resetLightbox();
        }
        closeQuickTOC();
      }
      if (e.key === '/' && document.activeElement && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        const searchInput = document.getElementById('quick-search-input');
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    });
  }

  function searchContent(query) {
    activeSearchQuery = String(query || '').trim();
    const clearBtn = document.getElementById('search-clear-btn');
    if (clearBtn) clearBtn.style.display = activeSearchQuery ? 'inline-block' : 'none';
    const session = getActiveSession();
    if (!session) return;
    renderMasterTOC(session);
    renderContentStream(session);
  }

  function clearSearch() {
    const input = document.getElementById('quick-search-input');
    if (input) input.value = '';
    searchContent('');
  }

  function alertDownload(name) {
    alert(`Tệp "${name}" nằm trong thư mục tài nguyên khóa học gốc D:\\Tapeout_chip.`);
  }

  return {
    init,
    switchSession,
    selectTopic,
    openLabGuide,
    scrollToAnchor,
    scrollToWorkspace,
    scrollToTop,
    openQuickTOC,
    closeQuickTOC,
    searchContent,
    clearSearch,
    alertDownload,
    pdfGoToPage,
    pdfPrevPage,
    pdfNextPage,
    pdfZoom,
    pdfToggleMode
  };
})();

document.addEventListener('DOMContentLoaded', TapeoutApp.init);
