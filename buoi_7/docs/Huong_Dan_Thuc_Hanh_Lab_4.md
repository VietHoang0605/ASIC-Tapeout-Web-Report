# BÀI HƯỚNG DẪN THỰC HÀNH LAB 4: DESIGN WITH HARD MACRO
*(Chuẩn hóa từ `Tapeout_LAB4.pdf` · 27 Trang — Tích hợp SRAM Macro & Tự đúc Hard Macro `cpu_core`)*

---

## 1. MỤC TIÊU BÀI LAB 4
1. **Hiểu cấu trúc gói Hard Macro:** Phân tích bộ 5 tệp `.lef`, `.gds`, `.lib`, `.vh`, `.spice` của SRAM `sram22_256x8m8w1` (*silicon-proven* tại `sram22.com`).
2. **Làm chủ thuật toán đặt & xoay macro:** Tính tọa độ đặt theo 8 hướng, dự đoán cắt hàng (`cutrows`) và tránh lỗi hở nguồn `PSM-0069` bằng `floorplan_check.py` và script `pdn_cpu_sram.tcl`.
3. **Thí nghiệm 1 (1 Hard Macro `u_sram` + CPU Logic):** Thực nghiệm các biến thể vị trí/hướng xoay và tối ưu hóa dây nối, clock tối đa.
4. **Thí nghiệm 2 (Tự tạo Hard Macro `cpu_core`):** Đóng gói riêng phần logic điều khiển & tính toán của CPU thành một Hard Macro độc lập (`cpu_core.v` + `config.json`) để phục vụ ghép đa-macro phân cấp.

---

## 2. CẤU TRÚC THƯ MỤC `cpu8bit_sram_lab/` & CÔNG CỤ KIỂM ĐỊNH

* `macro/`: Chứa `sram22_256x8m8w1.pinfix.lef`, `_prboundary.gds`, 3 file `.lib`, `.vh`, `.spice`.
* `configs/`: Chứa sẵn các cấu hình mẫu (`config_sram_v1_W_left.json` .. `config_sram_v4_N_top.json`).
* `scripts/make_variants.py`: Tự động sinh các file `.json` ứng với tọa độ và hướng xoay mong muốn.
* `scripts/run_lab.sh`: Chạy toàn bộ flow LibreLane/OpenROAD qua terminal.
* `scripts/floorplan_check.py`: Mô phỏng hình học bước 13, 17, 18, 21 bằng Python (`< 1 giây`) để dự đoán trước lỗi hở nguồn PDN:
  ```bash
  python3 floorplan_check.py config.json --lef macro/sram22_256x8m8w1.pinfix.lef
  ```
* `pdn_cpu_sram.tcl`: Tự động phát hiện hướng macro (`R90/R270/MXR90/MYR90`) để chèn cầu strap `met3` ngang khi rail `met2` song song `met4`.

---

## 3. CÁC CÂU HỎI & YÊU CẦU TRỌNG TÂM CỦA LAB 4

### Thí nghiệm 1 — Tích hợp & Tối ưu `u_sram` (`sram22_256x8m8w1`)
1. Sửa lại tọa độ `x` sao cho cấu hình `N-top` và `S-top` **không còn lỗi hở nguồn**.
2. Đặt macro sát góc dưới cùng bên trái, chọn hướng xoay sao cho **chiều dài dây dẫn (`wirelength`) ngắn nhất**, chứng minh bằng hình ảnh chụp từ công cụ CTW SEMI / OpenROAD.
3. Tìm **tần số clock cao nhất ($f_{\max}$)** đạt được trong thí nghiệm này và chỉ rõ cấu hình đạt được.

### Thí nghiệm 2 — Tự đóng gói Hard Macro `cpu_core`
Tách riêng phần logic CPU (`register8.v`, `register_file.v`, `alu.v`, `cpu_core.v`) và chạy PnR độc lập với `config.json` (`CLOCK_PERIOD = 20 ns`, `FP_SIZING = relative`, `CORE_UTILIZATION = 40`, `PL_TARGET_DENSITY_PCT = 55`, giữ nguyên cấu hình `DECAP_CELL` và `HOLD_SLACK_MARGIN` để đối chứng công bằng).
