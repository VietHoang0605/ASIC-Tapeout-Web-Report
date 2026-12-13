import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public');
const IMG_DIR = path.join(OUT_DIR, 'images');
fs.mkdirSync(IMG_DIR, { recursive: true });

// 1. Copy static UI files into public/
for (const file of ['index.html', 'styles.css', 'app.js', '.nojekyll']) {
  if (fs.existsSync(file)) {
    fs.copyFileSync(file, path.join(OUT_DIR, file));
  } else if (file === '.nojekyll') {
    fs.writeFileSync(path.join(OUT_DIR, file), '');
  }
}

// 2. Fetch Cleanroom Silicon Wafer hero image directly onto Vercel static CDN
const WAFER_URL = 'https://cdn.jsdelivr.net/gh/VietHoang0605/Continual-EdgeAI-FallDetection-FPGA@ffb41b6/images/hero_light_2_wafer.png';
const waferRes = await fetch(WAFER_URL);
if (!waferRes.ok) {
  throw new Error(`Failed to fetch hero wafer image: ${waferRes.status}`);
}
fs.writeFileSync(path.join(IMG_DIR, 'hero_light_2_wafer.png'), Buffer.from(await waferRes.arrayBuffer()));

// 3. Fetch baseline report_data.js and upgrade to Direction B 4-Layer Hierarchy
const DATA_URL = 'https://cdn.jsdelivr.net/gh/VietHoang0605/ASIC-Tapeout-Web-Report@f30c1b03f7eb003f0adfb1eef82661378ed0f276/report_data.js';
const dataRes = await fetch(DATA_URL);
if (!dataRes.ok) {
  throw new Error(`Failed to fetch baseline report_data.js: ${dataRes.status}`);
}
const rawJs = await dataRes.text();

const metaMatch = rawJs.match(/const\s+COURSE_METADATA\s*=\s*(\{[\s\S]*?\});\s*\n\s*const\s+SESSIONS_DATA/);
const sessionsMatch = rawJs.match(/const\s+SESSIONS_DATA\s*=\s*(\[[\s\S]*\]);/);
if (!sessionsMatch) {
  throw new Error('Could not locate SESSIONS_DATA in baseline report_data.js');
}

const sessions = JSON.parse(sessionsMatch[1]);

const DARK_SVGS = new Set([
  'bon_nhom_duong_timing_paths.svg',
  'cau_truc_flip_flop_setup_time.svg',
  'cay_xung_nhip_cts_clock_tree.svg',
  'counter_gate_level_schematic.svg',
  'counter_schematic.svg',
  'cts_can_bang_clock_tree_truoc_va_sau.svg',
  'floorplan_architecture.svg',
  'hien_tuong_glitch_va_metastability.svg',
  'kien_truc_bo_nhan_mult_lab2.svg',
  'liberty_7_attributes.svg',
  'mo_hinh_thoi_gian_ff_to_ff.svg',
  'phuong_phap_luan_sta_timing_graph.svg',
  'rca_8bit_architecture.svg',
  'so_do_thoi_gian_setup_100mhz_vs_50mhz.svg',
  'yosys_abc_pipeline.svg'
]);

const SESSION_UPGRADES = {
  'buoi-01': {
    shortTitle: 'Buổi 01 · Floorplan & Lab 0',
    specTag: 'Counter 8-bit · DPL-0036 · Lab 0',
    pdfFile: 'Tapeout_LAB0.pdf',
    pdfUrl: 'labs/Tapeout_LAB0.pdf',
    kpis: [
      { label: 'Netlist Counter 8-bit', value: '31 Cells', sub: '8 D-FF dfxtp_2 + 23 cổng tổ hợp' },
      { label: 'Thư viện tế bào chuẩn', value: 'sky130_fd_sc_hd', sub: 'PDK mã nguồn mở SkyWater 130nm' },
      { label: 'Truy vết lỗi Placement', value: 'DPL-0036', sub: 'Giải mã xung đột Die Area vs Core Area' },
      { label: 'Chuỗi công cụ CTW SEMI', value: 'RTL → GDSII', sub: 'Yosys · OpenROAD · Magic · KLayout' }
    ]
  },
  'buoi-02': {
    shortTitle: 'Buổi 02 · Synthesis & Lab 1',
    specTag: 'Yosys/ABC · Liberty .lib · RCA 8-bit',
    pdfFile: 'Tapeout_LAB1.pdf',
    pdfUrl: 'labs/Tapeout_LAB1.pdf',
    kpis: [
      { label: 'Khảo sát DSE Yosys/ABC', value: '8 Chiến lược', sub: 'AREA 0..3 đối chiếu DELAY 0..3' },
      { label: 'Mô hình Liberty NLDM', value: '7 Thuộc tính .lib', sub: 'Area · Delay · Slew · Capacitance' },
      { label: 'Đường găng truyền nhớ', value: 'RCA 8-bit', sub: 'Phân tích trễ chuỗi 8 tầng Full Adder' },
      { label: 'Ánh xạ công nghệ', value: 'Auto vs Manual', sub: 'Đối chiếu suy luận RTL với ép cell fa_1' }
    ]
  },
  'buoi-03': {
    shortTitle: 'Buổi 03 · STA & Lab 2',
    specTag: '9 PVT Corners · RTL Pipelining · Lab 2',
    pdfFile: 'Tapeout_LAB2.pdf',
    pdfUrl: 'labs/Tapeout_LAB2.pdf',
    kpis: [
      { label: 'Ma trận kiểm định Signoff', value: '9 Góc PVT', sub: 'nom_tt · max_ss 100°C · min_ff -40°C' },
      { label: 'Đóng Timing @ 13.0 ns', value: '+1.5302 ns', sub: 'Xử lý vi phạm Setup In2Reg (-0.1477 ns)' },
      { label: 'Diện tích tối ưu RTL Fix', value: '1.290 µm²', sub: 'Tiết kiệm hơn DELAY 3 (1.386 µm²)' },
      { label: 'Nghiệm thu Tape-out Lab 2', value: '0 Vi phạm', sub: 'Sạch 100% Setup & Hold trên 9 góc' }
    ]
  },
  'buoi-04': {
    shortTitle: 'Buổi 04–05 · PnR & Lab 3',
    specTag: '72-Step .odb · CVC64 SDF · 248.596 ns',
    pdfFile: 'Tapeout_LAB3.pdf',
    pdfUrl: 'labs/Tapeout_LAB3.pdf',
    kpis: [
      { label: 'Chuỗi Physical Design', value: '72 Bước .odb', sub: 'Floorplan · Placement · CTS · TritonRoute' },
      { label: 'Cây xung nhịp & Cell chuẩn', value: '40 ps Skew', sub: 'Standard Cell 2.72 µm · OpenROAD GUI' },
      { label: 'Post-Layout CVC64 & GTKWave', value: '248.596 ns', sub: 'TinyTDC SDF 0 lỗi · 556 ps/cell' },
      { label: 'Nghiệm thu cpu8bit 0 DRC/LVS', value: '28.57 MHz', sub: 'Chu kỳ an toàn 35 ns · Tách Half-Cycle' }
    ]
  }
};

const CALLOUT_LABELS = [
  ['TRỰC GIÁC & BẢN CHẤT VẬT LÝ', 'Ghi chú bản chất vật lý'],
  ['TRỰC GIÁC &amp; BẢN CHẤT VẬT LÝ', 'Ghi chú bản chất vật lý'],
  ['ĐỘT PHÁ TƯ DUY & KỸ THUẬT THỰC CHIẾN', 'Điểm nhấn kỹ thuật'],
  ['ĐỘT PHÁ TƯ DUY &amp; KỸ THUẬT THỰC CHIẾN', 'Điểm nhấn kỹ thuật'],
  ['CƠ CHẾ VI MẠCH & MẮT XÍCH CỐT TỬ', 'Cơ chế vi mạch'],
  ['CƠ CHẾ VI MẠCH &amp; MẮT XÍCH CỐT TỬ', 'Cơ chế vi mạch'],
  ['CẠM BẪY KỸ THUẬT & LỖI NGUY HIỂM', 'Lưu ý thiết kế'],
  ['CẠM BẪY KỸ THUẬT &amp; LỖI NGUY HIỂM', 'Lưu ý thiết kế'],
  ['GHI CHÚ KIẾN TRÚC SƯ TRƯỞNG', 'Ghi chú Signoff']
];

const cardRe = /<div class="interactive-diagram-card">(?:(?!<div class="interactive-diagram-card">)[\s\S])*?<div class="diagram-card-footer">[\s\S]*?<\/div>\s*<\/div>/g;

let totalEq = 0;
let totalPlates = 0;

for (const s of sessions) {
  const up = SESSION_UPGRADES[s.id];
  if (up) {
    s.shortTitle = up.shortTitle;
    s.specTag = up.specTag;
    s.kpis = up.kpis;
    if (Array.isArray(s.downloads)) {
      for (const dl of s.downloads) {
        if (dl.name === up.pdfFile) {
          dl.url = up.pdfUrl;
        }
      }
    }
  }

  for (const sub of s.subsections) {
    let h = sub.htmlContent || '';

    // 1. Strip legacy highlight chips & metrics (including nested spans)
    while (/<span class="hl-(?:chip|metric)[^"]*">/.test(h)) {
      h = h.replace(/<span class="hl-(?:chip|metric)[^"]*">([\s\S]*?)<\/span>/g, '$1');
    }

    // 2. Fix escaped subscript underscores in LaTeX
    h = h.replace(/_\{([A-Za-z0-9]+)\\_([A-Za-z0-9]+)\}/g, '_{\\text{$1_$2}}');

    // 3. Soften callout titles
    for (const [oldLbl, newLbl] of CALLOUT_LABELS) {
      h = h.split(`<div class="callout-title">${oldLbl}</div>`).join(`<div class="callout-title">${newLbl}</div>`);
    }

    // 4. Convert legacy diagram cards into Cleanroom Figure Plates
    h = h.replace(cardRe, (blk) => {
      const im = blk.match(/<img\s+[^>]*src="([^"]+)"[^>]*alt="([^"]*)"/);
      if (!im) return blk;
      const [, src, alt] = im;
      const fn = path.posix.basename(src);
      const darkCls = DARK_SVGS.has(fn) ? ' figure-plate-dark' : '';
      totalPlates += 1;
      return `<figure class="figure-plate${darkCls}"><img src="${src}" alt="${alt}" class="responsive-diagram-img" loading="lazy" /><figcaption><strong>${alt}</strong> — <span>SkyWater 130nm · Nhấp ảnh để phóng to</span></figcaption></figure>`;
    });

    // 5. Protect tables, wrap display equations into .equation-stage, wrap blockquotes, mark .section-lead
    const protectedBlocks = [];
    h = h.replace(/<table[\s\S]*?<\/table>|<figure class="literature-quote">[\s\S]*?<\/figure>/g, (m) => {
      protectedBlocks.push(m);
      return `___DIRB_BLK_${protectedBlocks.length - 1}___`;
    });

    let eqIdx = 0;
    h = h.replace(/(?:<br\s*\/?>\s*)?(\$\$[\s\S]*?\$\$)(?:\s*<br\s*\/?>)?/g, (_, mathExpr) => {
      eqIdx += 1;
      totalEq += 1;
      return `<span class="equation-stage"><span class="equation-math">${mathExpr}</span><span class="equation-num">Eq. (${eqIdx})</span></span>`;
    });
    h = h.replace(/<p>\s*(<span class="equation-stage">[\s\S]*?<\/span>\s*<\/span>)\s*<\/p>/g, '$1');
    h = h.replace(/<blockquote>\s*([\s\S]*?)\s*<\/blockquote>/g, '<figure class="literature-quote"><blockquote>$1</blockquote></figure>');
    h = h.replace(/(<h[12][^>]*>[\s\S]*?<\/h[12]>\s*)<p>/g, '$1<p class="section-lead">');

    for (let i = protectedBlocks.length - 1; i >= 0; i--) {
      h = h.split(`___DIRB_BLK_${i}___`).join(protectedBlocks[i]);
    }

    sub.htmlContent = h;
  }
}

const courseMetadata = {
  title: 'BÁO CÁO TOÀN DIỆN KHÓA HỌC: ASIC SILICON TAPEOUT',
  subtitle: 'Hành Trình Thực Chiến Từ RTL Đến GDSII Trên Tiến Trình SkyWater 130nm & Nền Tảng CTW SEMI (OpenROAD Flow)',
  student: 'Trương Công Việt Hoàng (Lead System Architect & ASIC Trainee)',
  instructor: 'Huỳnh Quang Huy (CTW SEMI / SILK-FPGA)',
  academicYear: '2026',
  targetPDK: 'SkyWater 130nm (sky130A / sky130_fd_sc_hd)',
  totalSessions: sessions.length,
  kpis: SESSION_UPGRADES['buoi-04'].kpis
};

const outJs = `// Auto-built Direction B Specification Data for ASIC-Tapeout-Web-Report\nconst COURSE_METADATA = ${JSON.stringify(courseMetadata, null, 2)};\nconst SESSIONS_DATA = ${JSON.stringify(sessions, null, 2)};\n`;
fs.writeFileSync(path.join(OUT_DIR, 'report_data.js'), outJs, 'utf-8');

console.log(`Built Direction B report_data.js successfully: sessions=${sessions.length}, figurePlates=${totalPlates}, eqStages=${totalEq}`);
