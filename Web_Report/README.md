# ASIC Silicon Tapeout Web Report (SkyWater 130nm · RTL to GDSII)

> 🌐 **Xem Web Báo Cáo Trực Tiếp (Vercel):** **https://asic-tapeout-web-report.vercel.app**

Trang web tổng hợp giáo trình, hướng dẫn Lab 0–Lab 4 và báo cáo kỹ thuật thực hành Physical Design xuyên suốt **8 buổi học** trên tiến trình **SkyWater 130nm (`sky130A`)** với chuỗi công cụ **Yosys, OpenROAD, LibreLane, OpenSTA, CVC64, GTKWave, Magic VLSI & KLayout**.

## Nội dung chính (Buổi 01 – Buổi 08)
- **Buổi 01 (Lab 0):** Nhập môn RTL-to-GDSII, Floorplanning & truy vết lỗi `DPL-0036` trên `counter.v`.
- **Buổi 02 (Lab 1):** Logic Synthesis (`Yosys + ABC`), Standard Cells & 7 thuộc tính file Liberty `.lib` trên bộ cộng 8-bit `RCA`.
- **Buổi 03 (Lab 2):** Static Timing Analysis (STA), Setup/Hold, 9 góc PVT, DSE Sweep & RTL Pipelining trên bộ nhân `mult` (`+1.5302 ns @ 13 ns`).
- **Buổi 04 & 05 (Lab 3):** Giải phẫu `.odb` & 72 bước PnR, OpenROAD GUI/TCL, CVC64 Post-Layout GLS (`0` SDF errors), đo xung picosecond trên GTKWave (`TinyTDC`, `248.596 ns`), phân tích `cpu8bit` (`28.57 MHz @ 35 ns`).
- **Buổi 06:** Thiết kế Standard Cell & Custom Layout CMOS với **Magic VLSI** (`2.72 µm`, `L = 0.15 µm`, 7 bước quang khắc N-Well, 4 nhóm Design Rules, quy trình `DRC → PEX → LVS → ngspice`).
- **Buổi 07 (Lab 4):** Thiết kế vật lý với **Hard Macro & Phân cấp 2 Macro** — bộ 5 tệp giao tiếp, hệ 8 hướng + video hoạt ảnh 1080p60 trên layout OpenROAD thật, DSE `u_sram` (quán quân `S @ (15, 20)`: `43.78 MHz`), tự đúc Hard Macro `cpu_core` (`+0.653 ns`) và tích hợp Top 2 Hard Macro `u_sram (W)` + `u_cpu_core (N)` (`33.43 MHz`, `WL = 8,751 µm`, `IR Drop = 0.069 mV`, sạch Signoff `0/0/0/0`).
- **Buổi 08:** **Low Power Design** — Clock Gating (`sky130_fd_sc_hd__dlclkp_1` chống glitch) & Operand Isolation, phân tích khối MAC 8 lane (`V0/V1/V2`) bằng Gate-Level VCD (`−43.1%` tổng công suất).

## Triển khai
- Repository được liên kết trực tiếp với Vercel (`main` branch auto-deploy): https://asic-tapeout-web-report.vercel.app
