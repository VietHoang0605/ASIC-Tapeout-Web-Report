# ASIC Silicon Tapeout — Hành Trình Từ RTL Đến GDSII (SkyWater 130nm)

> *"Trên Silicon không có nút Ctrl+Z."*  
> Điều gì thực sự diễn ra khi biến những dòng code Verilog trừu tượng thành một con chip vật lý sẵn sàng gửi đi xưởng đúc (Foundry)?

> ### 🎓 Người Hướng Dẫn Khóa Học: **HUỲNH QUANG HUY** *(CTW SEMI · SILK-FPGA)*
> Toàn bộ chương trình đào tạo, tài liệu lý thuyết, bộ bài Lab thực hành và định hướng chuyên môn Physical Design được giảng dạy và dẫn dắt trực tiếp bởi **Thầy Huỳnh Quang Huy** tại lớp [**SILK-FPGA/RTL2GDS_CLASS**](https://github.com/SILK-FPGA/RTL2GDS_CLASS).

🔗 **Đọc báo cáo tương tác trực tuyến:** [**asic-tapeout-web-report.vercel.app**](https://asic-tapeout-web-report.vercel.app)  
👤 **Học viên thực hiện:** Trương Công Việt Hoàng · **Công nghệ:** SkyWater 130nm (`sky130A`) · **EDA:** OpenROAD / LibreLane · Magic VLSI · KLayout · CVC64 (CTW SEMI)

---

## 💡 Bạn sẽ tìm thấy gì trong kho tài liệu này?

Không dừng ở lý thuyết sách vở hay chạy tool kiểu "hộp đen", kho tài liệu này là nhật ký thực chiến giải phẫu tận gốc bản chất vật lý bán dẫn qua trọn bộ **8 buổi học (Lab 0 – Lab 4)**:

* **Khi code hóa thành phần cứng (`Buổi 1–2`):** Trình tổng hợp (`Yosys + ABC`) dựa vào đâu trong thư viện `.lib` để chọn từng bóng bán dẫn và đánh đổi giữa **Diện tích (Area)** với **Tốc độ (Delay)**? Cách xử lý lỗi tràn mật độ Placement `DPL-0036`.
* **Cuộc chiến ở thang đo Picosecond (`Buổi 3`):** Vì sao lỗi *Setup* chỉ làm chip chạy chậm, nhưng lỗi *Hold* lại biến chip thành "cục gạch" vĩnh viễn? Cách khóa ràng buộc **SDC**, săn lùng **Critical Path** qua **9 góc PVT** và đóng timing bằng **RTL Pipelining**.
* **Giải cứu chip trên mặt phẳng vật lý & Signoff GLS (`Buổi 4–5`):** Đọc cơ sở dữ liệu `.odb` qua 72 bước PnR, điều khiển **OpenROAD GUI/TCL**, trích xuất ký sinh dây dẫn thực tế (`SPEF/SDF`) và đo kiểm sóng picosecond sau bố trí trên **CVC64 & GTKWave** (`cpu8bit` & `TinyTDC`).
* **Mở nắp hộp đen Standard Cell (`Buổi 6`):** Từ *Symbol → Schematic → Stick Diagram → Layout* qua 7 bước quang khắc **CMOS N-Well**, làm chủ 4 nhóm Design Rules trên `sky130A` (`2.72 µm`, `L = 0.15 µm`, tỷ lệ `Wp/Wn`) và tự tay vẽ Inverter sạch **DRC → PEX → LVS → `ngspice`** trên **Magic VLSI**.
* **Chinh phục Hard Macro & Thiết kế Phân cấp (`Buổi 7 · Lab 4`):** Giải phẫu bộ 5 tệp giao tiếp (`.vh`, `.lib`, `.lef`, `.gds`, `.spice`), bản chất hệ **8 hướng xoay/lật gương**, bắt lỗi hở nguồn `PSM-0069` bằng `floorplan_check.py`, tự đúc Hard Macro `cpu_core` sạch Setup 9 góc và ghép hệ Top **2 Hard Macro (`u_sram` + `u_cpu_core`)** nối nguồn qua tầng `met5 → via4 → PIN met4`.
* **Thiết kế Vi mạch Công suất Thấp (`Buổi 8`):** Giải mã phương trình công suất động $\alpha \cdot C \cdot V^2 \cdot f$ và dòng rò tĩnh $V \cdot I_{\text{leak}}$ tăng `600×` ở `100°C`, cấu trúc cell ICG `sky130_fd_sc_hd__dlclkp_1` chống glitch, và đo công suất bằng **Gate-Level VCD** (chỉ ra sai số `80×` của chế độ Vectorless) để giảm **`−43.1%`** công suất trên khối MAC 8 lane.

---

## 🗺️ Lộ Trình Đầy Đủ 8 Buổi Học (Lab 0 – Lab 4)

* **Buổi 01 · [`Buoi_1/`](./Buoi_1) — Nhập môn RTL-to-GDSII & Floorplanning (`Lab 0`):**
  * Vận hành môi trường CTW SEMI (Docker/WSL2), kiểm thử sóng Iverilog và truy vết hiện trường lỗi Detailed Placement `DPL-0036` trên mạch `counter.v` (`31` cells).
  * Tài liệu: [Giáo trình nền tảng](./Buoi_1/docs/Giao_Trinh_Ly_Thuyet_Buoi_0.md) · [Ghi chép Lab 0](./Buoi_1/docs/Lab0_Ghi_Chep_Kien_Thuc.md) · [Hỏi đáp chuyên sâu](./Buoi_1/docs/Chuyen_Sau_Hoi_Dap_ASIC.md)
* **Buổi 02 · [`buoi_2/`](./buoi_2) — Logic Synthesis & Standard Cells (`Lab 1`):**
  * Giải mã cỗ máy ánh xạ công nghệ `Yosys + ABC`, đọc hiểu 7 thuộc tính tệp Liberty (`.lib`) và khảo sát 8 chiến lược `AREA 0..3` vs `DELAY 0..3` trên bộ cộng `RCA 8-bit`.
  * Tài liệu: [Giáo trình Buổi 2](./buoi_2/docs/Giao_Trinh_Ly_Thuyet_Buoi_2.md) · [Ghi chép Lab 1](./buoi_2/docs/Lab1_Ghi_Chep_Kien_Thuc.md) · [Kế hoạch Lab 1](./buoi_2/docs/Ke_Hoach_Chinh_Phuc_Lab1.md)
* **Buổi 03 · [`buoi_3/`](./buoi_3) — Static Timing Analysis (STA) & Timing Closure (`Lab 2`):**
  * Thiết lập khế ước thời gian `SDC`, phân tích ma trận 9 góc PVT, đối chứng DSE Sweep vs **RTL Pipelining** đóng sạch timing ở `13.0 ns` (`+1.5302 ns` slack, diện tích `1,290 µm²`, `0` vi phạm) trên `mult.v`.
  * Tài liệu: [Giáo trình STA](./buoi_3/docs/Giao_Trinh_STA_Timing_Closure_Buoi_3.md) · [Kinh nghiệm thực chiến Lab 2](./buoi_3/docs/Nhung_Kinh_Nghiem_Rut_Ra_Lab_2.md)
* **Buổi 04 & 05 · [`buoi_4+5/`](./buoi_4+5) — Physical Design, 72 Bước PnR, CVC64 GLS & GTKWave (`Lab 3`):**
  * Giải phẫu `.odb` qua 72 bước LibreLane/OpenROAD, điều khiển OpenROAD GUI/TCL (`2.72 µm` cell, `40 ps` skew), ký duyệt Post-Layout SDF với **CVC64** (`0` lỗi) & **GTKWave** trên `TinyTDC` (`Δt = 248.596 ns`, `556 ps/cell`) và hoàn tất đối chứng `cpu8bit` (`f_max = 28.57 MHz @ 35 ns`, `0` DRC/LVS).
  * Tài liệu: [Cẩm nang 5 bước PnR](./buoi_4+5/docs/Cam_Nang_5_Buoc_Tim_Loi_Va_Dong_Timing_PnR.md) · [Báo cáo tổng hợp Lab 3](./buoi_4+5/docs/Bao_Cao_Tong_Hop_Physical_Design_Lab_3.md)
* **Buổi 06 · [`buoi_6/`](./buoi_6) — Thiết kế Standard Cell & Custom Layout CMOS với Magic VLSI:**
  * Nắm vững 4 cấp độ thiết kế cell, 7 bước quang khắc CMOS N-Well, cấu trúc lớp vật lý Sky130A (`BDC/NDC`, `li1/licon`, `L = 0.15 µm`, `Wp/Wn ≈ 1.5–2×`), 4 nhóm Design Rules và quy trình 8 bước vẽ CMOS Inverter (`2.72 µm`), sửa sạch 3 lỗi DRC kinh điển (`drc why`), trích xuất `PEX/LVS` và mô phỏng `ngspice`.
  * Tài liệu: [Giáo trình Standard Cell](./buoi_6/docs/Giao_Trinh_Standard_Cell_Buoi_6.md) · [Cẩm nang Magic DRC & SPICE](./buoi_6/docs/Cam_Nang_Magic_DRC_SPICE_Buoi_6.md)
* **Buổi 07 · [`buoi_7/`](./buoi_7) — Thiết kế Vật lý với Hard Macro, Lưới Nguồn PDN & Phân Cấp 2 Macro (`Lab 4`):**
  * Giải phẫu bộ 5 tệp Hard Macro (`sram22_256x8m8w1`), lưới nguồn `met1..met5`, hệ 8 hướng đặt & lỗi hở nguồn `PSM-0069` với `floorplan_check.py`.
  * **Thí nghiệm 1 (1 Hard Macro `u_sram`):** DSE 4 hướng mặt thoáng `{S, FS, W, FE}` sạch Signoff — quán quân **`S @ (15, 20)`** (`WL = 26,593 µm`, $f_{\max}(\text{max\_ss}) = 43.78\text{ MHz}$).
  * **Thí nghiệm 2 (Phân cấp 2 Hard Macro):** Đúc sạch Hard Macro `cpu_core` (`138.42 × 149.14 µm`, `Setup = +0.653 ns`, `0` lỗi 9 góc PVT) và tích hợp hệ Top `u_sram (15, 20, W)` + `u_cpu_core (285, 57, N)` trên Die `600 × 360 µm` (`WL = 8,751 µm`, $f_{\max}(\text{max\_ss}) = 33.43\text{ MHz}$, `IR Drop = 0.069 mV`, nối nguồn `met5 m=1 → via4 → PIN met4`, `0/0/0/0` Signoff).
  * Tài liệu: [Giáo trình Hard Macro & PDN](./buoi_7/docs/Giao_Trinh_Hard_Macro_PDN_Buoi_7.md) · [Hướng dẫn Lab 4](./buoi_7/docs/Huong_Dan_Thuc_Hanh_Lab_4.md) · [**Báo cáo thực chiến Lab 4 (12 Chặng tư duy · 17 Câu hỏi mở)**](./buoi_7/docs/Bao_Cao_Tong_Hop_Hard_Macro_Lab_4.md)
* **Buổi 08 · [`buoi_8/`](./buoi_8) — Low Power Design (Clock Gating & Operand Isolation):**
  * So sánh Mux hồi tiếp vs Clock Gating, giải phẫu cấu trúc `NOT + Latch + AND` bên trong cell ICG `sky130_fd_sc_hd__dlclkp_1` chống glitch, phân tích khối **MAC 8 lane (`V0 / V1 / V2`)** đối chiếu Vectorless vs Gate-Level VCD: giảm **`−43.1%`** tổng công suất (`3.77 mW → 2.14 mW`), **`−37.5%`** Sequential và **`−61.8%`** Combinational.
  * Tài liệu: [Lý thuyết Low Power & ICG](./buoi_8/docs/Ly_Thuyet_Low_Power_ICG_Buoi_8.md) · [Phân tích kiến trúc MAC & Đo VCD](./buoi_8/docs/Kien_Truc_MAC_Do_Cong_Suat_VCD_Buoi_8.md)

---

## 🖼️ Dấu Ấn Thực Chiến Mới Nhất — Lab 4: Layout Thật Từ OpenROAD

| Thí nghiệm 1: 1 Hard Macro `u_sram` — Quán quân `S @ (15, 20)` | Thí nghiệm 2: Phân cấp 2 Hard Macro `u_sram (W)` + `u_cpu_core (N)` |
| :---: | :---: |
| <img src="./buoi_7/docs/images/s_15_20_full_layout_openroad_raw.png" alt="Lab 4 Experiment 1 OpenROAD Layout S_15_20" width="420" /> | <img src="./buoi_7/docs/images/hier_2macro_full_layout_openroad.jpg" alt="Lab 4 Experiment 2 OpenROAD Layout 2 Hard Macros" width="420" /> |
| Die `360 × 360 µm` · `WL = 26,593 µm` · **$f_{\max} = 43.78\text{ MHz}$** (`max_ss`) · `0` DRC / LVS / Antenna | Die `600 × 360 µm` · `WL = 8,751 µm` · **$f_{\max} = 33.43\text{ MHz}$** (`max_ss`) · `IR = 0.069 mV` · `0` DRC / LVS / Antenna |

---

## 📊 Tổng Kết Chỉ Số Thực Đo Trọng Tâm (Buổi 1 – Buổi 8)

| Buổi / Lab | Thiết Kế & Mục Tiêu | Kết Quả Thực Đo Nổi Bật |
| :--- | :--- | :--- |
| **Buổi 01 · Lab 0** | `counter.v` (8-bit Counter) | Truy vết & xử lý triệt để lỗi Placement `DPL-0036` (`31` cells, `sky130_fd_sc_hd`) |
| **Buổi 02 · Lab 1** | `RCA 8-bit` (Yosys + ABC) | Ma trận 8 chiến lược `AREA 0..3` vs `DELAY 0..3` & mô hình Liberty NLDM |
| **Buổi 03 · Lab 2** | `mult.v` (STA & Pipelining) | Đóng sạch 9 góc PVT @ `13.0 ns` (`+1.5302 ns` slack, diện tích `1,290 µm²`) |
| **Buổi 04–05 · Lab 3** | `TinyTDC` & `cpu8bit` | `CVC64` GLS `0` lỗi SDF (`248.596 ns`, `556 ps/cell`) · `cpu8bit` `28.57 MHz @ 35 ns` |
| **Buổi 06** | CMOS Inverter (`Magic VLSI`) | Layout chuẩn cao `2.72 µm`, kênh `L = 0.15 µm`, quy trình sạch `DRC → PEX → LVS → ngspice` |
| **Buổi 07 · Lab 4** | `dj8_sram_top` (`u_sram` + `u_cpu_core`) | TN1: `43.78 MHz` (`S @ 15,20`) · TN2: `33.43 MHz`, `WL = 8,751 µm`, `IR = 0.069 mV`, sạch `0/0/0/0` |
| **Buổi 08** | `MAC 8 lane` (`V0 / V1 / V2`) | Giảm **`−43.1%`** công suất (VCD): `3.77 mW → 2.14 mW` (`−37.5%` ICG, `−61.8%` Operand Iso) |

---

## 🖥️ Trải Nghiệm Trên Web Report

Truy cập trực tiếp bản web tương tác tại **[https://asic-tapeout-web-report.vercel.app](https://asic-tapeout-web-report.vercel.app)**:

* **3 góc nhìn trong 1 trang (đủ Buổi 01 – Buổi 08):** *Giáo trình Lý thuyết* · *Hướng dẫn Thực hành Lab (PDF nhúng trực tiếp)* · *Báo cáo Thực chiến Học viên*.
* **Soi chi tiết bản vẽ Silicon & Video 1080p60:** Tích hợp **Lightbox phóng đại $0.4\times - 6.0\times$** cho toàn bộ sơ đồ kiến trúc, layout thật OpenROAD, ảnh CTW SEMI, giản đồ xung GTKWave và **video hoạt ảnh 8 hướng Hard Macro 1080p60** phát trực tiếp trên trình duyệt.
* **Tra cứu kỹ thuật tức thì:** Tìm kiếm nhanh toàn văn theo hiện tượng vật lý, mã lỗi EDA (`DPL-0036`, `PSM-0069`) hoặc kịch bản lệnh (`Verilog`, `SDC`, `TCL`, `Python`).

---

## 🚀 Tải Toàn Bộ Kho Tài Liệu Học Tập (Local)

```bash
git clone https://github.com/VietHoang0605/ASIC-Tapeout-Web-Report.git
cd ASIC-Tapeout-Web-Report
```
Kho lưu trữ bao gồm toàn bộ tài liệu Markdown, slide bài giảng (`.pptx`), đề Lab (`.pdf`), mã nguồn RTL/SDC/Python/TCL, báo cáo timing/signoff và ảnh minh chứng thực hành từ [`Buoi_1/`](./Buoi_1) đến [`buoi_8/`](./buoi_8), cùng tài liệu hướng dẫn môi trường [`CTW_SEMI_Huong_dan_chay.docx`](./CTW_SEMI_Huong_dan_chay.docx) *(các video ghi hình dung lượng lớn được lược bỏ để tối ưu kho lưu trữ)*.
