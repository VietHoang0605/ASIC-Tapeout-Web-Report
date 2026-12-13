# LÝ THUYẾT THIẾT KẾ CÔNG SUẤT THẤP (LOW POWER DESIGN) & CELL ICG (BUỔI 8)
*(Biên soạn hệ thống từ 40 Slides `RTL_to_GDS_training_buoi8` — CTW SEMI · LibreLane · OpenROAD · SKY130)*

---

> [!NOTE]
> **ĐỊNH VỊ BUỔI 8 TRONG CHUỖI RTL-TO-GDSII:**
> Sau khi làm chủ Timing (STA), Floorplan/PDN, Custom Standard Cell và Hard Macro, **Buổi 8** hoàn thiện bức tranh **PPA (Power – Performance – Area)** ở trụ cột **Power**: phân tích bản chất vật lý của công suất động & công suất tĩnh, thiết kế **Clock Gating** bằng cell tích hợp **ICG**, **Operand Isolation** cho khối tổ hợp lớn, và cách đo công suất chính xác bằng **VCD** thay vì kết luận sai từ báo cáo *vectorless*. *(Buổi 8 là chuyên đề bài giảng & phân tích thực nghiệm MAC 8 lane, không có file Lab PDF tách riêng).*

---

## 1. HAI CÁCH FLIP-FLOP GIỮ GIÁ TRỊ: MUX HỒI TIẾP VS. CLOCK GATING

Flip-Flop D chuẩn (ví dụ `sky130_fd_sc_hd__dfrtp`) **không có chân `enable`**: tại mọi cạnh lên của `clk`, nó luôn thực hiện `Q ← D`. Khi thanh ghi `acc` chỉ cần cập nhật ở `1 / 8` chu kỳ (`valid = 1`) và giữ nguyên ở `7 / 8` chu kỳ còn lại:

```verilog
always @(posedge clk or negedge rst_n)
  if (!rst_n) acc <= 0;
  else if (valid) acc <= acc + prod;
```

* **Cách 1 — Mux hồi tiếp (`V0`, mặc định của Yosys):** Chèn `mux 2:1` cho mỗi bit (`84 mux2` cho 8 lane). Khi `valid = 0`, mux đưa `Q` cũ quay lại `D` để FF tự nạp lại chính mình. **Nhược điểm:** Chân `CLK` của cả `192` FF vẫn nhận cạnh clock ở mọi chu kỳ và tiêu thụ năng lượng vô ích `7 / 8` thời gian.
* **Cách 2 — Clock Gating (`V1`, dùng cell ICG `dlclkp_1`):** Dùng 1 cell ICG chung cho cả nhóm thanh ghi `24 bit`. Khi `valid = 0`, `gclk` đứng yên ở `0`, FF không có cạnh lên nên tự giữ giá trị.

| Tiêu chí so sánh (MAC 8 lane) | Mux hồi tiếp (`V0`) | Clock Gating (`V1`) |
| :--- | :---: | :---: |
| **Cách giữ giá trị** | Nạp lại `Q` cũ qua Mux | Chặn không cho nhận cạnh clock |
| **Chân `CLK` của `192` FF `acc`** | Nhận cạnh mọi chu kỳ | Nhận cạnh `1 / 8` chu kỳ |
| **Cell thêm (8 lane)** | `84 mux2` + logic gộp | `8 ICG` + `38 clkbuf` |
| **Tổng số cell sau synthesis** | `3,859` | `3,697` |
| **Clock skew (worst)** | `0.29 ns` | `0.54 ns` *(tăng do thêm 1 tầng ICG)* |
| **Công suất Sequential (đo VCD)** | `906.0 µW` | **`566.6 µW` (`−37.5%`)** |

---

## 2. CÔNG SUẤT ĐỘNG ($P_{\text{dyn}}$) & KIỂM CHỨNG QUY LUẬT $V^2$

Tổng công suất trên chip gồm **3 thành phần** trong `report_power`: **Switching** (nạp/xả tụ tải), **Internal** (ngắn mạch + tụ nội bộ cell) và **Leakage** (dòng rò tĩnh). Trong đó công suất động tuân theo phương trình nền tảng:

$$P_{\text{dyn}} = \alpha \cdot C \cdot V^2 \cdot f$$

* **$\alpha$ (Hệ số hoạt động):** Số lần chuyển mức $0 \rightarrow 1$ mỗi chu kỳ (nếu tính cả hai chiều có thêm hệ số $\tfrac{1}{2}$). **Đây là đòn bẩy trực tiếp của kỹ sư RTL:** `Clock gating` giảm $\alpha$ của clock; `Operand isolation` giảm $\alpha$ của dữ liệu tổ hợp.
* **$C$ (Điện dung tải):** Phụ thuộc *fanout*, độ dài dây và kích thước cell (do PnR tối ưu).
* **$V$ (Điện áp nguồn):** Tác động theo **bình phương** — đòn bẩy mạnh nhất ở cấp hệ thống (DVFS, Multi-voltage / Voltage Island). Giảm `V` đi `10%` làm $P_{\text{dyn}}$ giảm khoảng `20%`.
* **$f$ (Tần số):** Số chu kỳ mỗi giây (trong bài MAC: `50 MHz`, chu kỳ `20 ns`).

### Kiểm chứng quy luật $V^2$ trên phiên bản `V0` (Vectorless)

| Corner | Công suất `V0` ($\mu\text{W}$) | Tỉ lệ đo được so với `tt` | Giá trị lý thuyết $(V / 1.8)^2$ |
| :--- | :---: | :---: | :---: |
| **`ss · 1.60 V · 100 °C`** | `1,126.0` | **`0.80`** | `0.79` |
| **`tt · 1.80 V · 25 °C`** | `1,401.7` | **`1.00`** | `1.00` |
| **`ff · 1.95 V · −40 °C`** | `1,631.6` | **`1.16`** | `1.17` |

---

## 3. CÔNG SUẤT TĨNH ($P_{\text{stat}}$) & HIỆU ỨNG TĂNG 600 LẦN THEO NHIỆT ĐỘ

$$P_{\text{stat}} = V \cdot I_{\text{leak}}$$

Dòng rò ($I_{\text{leak}}$, chủ yếu là *subthreshold leakage* khi transistor đang tắt) **không phụ thuộc $\alpha$ và $f$** (mạch đứng yên vẫn rò), nhưng tăng theo **hàm mũ** khi nhiệt độ tăng hoặc điện áp ngưỡng $V_{th}$ giảm:

* **`FF · −40 °C · 1.95 V`:** `0.09 µW` (lạnh nên rò rất nhỏ dù $V$ cao nhất).
* **`TT · 25 °C · 1.80 V`:** `0.05 µW` (chỉ chiếm **`0.003%`** tổng công suất của `V0`).
* **`SS · 100 °C · 1.60 V`:** **`28.7 µW`** — tăng **gấp ~600 lần** so với $25^\circ\text{C}$, chiếm `2.5%` tổng công suất.

> [!IMPORTANT]
> **Hệ quả cho SKY130 (130nm @ 50 MHz):** Ở nhiệt độ phòng, công suất tĩnh gần như bằng `0`. Do đó `Clock gating` và `Operand isolation` (nhắm vào công suất động) là vũ khí chủ lực để giảm điện năng; các kỹ thuật giảm leakage như *Power Gating*, *Multi-Vt* hay *Body Biasing* nằm ngoài phạm vi thư viện đơn $V_{th}$ mặc định của lab.

---

## 4. TẠI SAO KHÔNG GATE CLOCK BẰNG CỔNG `AND` & CẤU TẠO CELL ICG

### 4.1 Nguy hiểm của cổng `AND` thường: Xung cụt & Glitch
Tín hiệu `en` (`valid`) sinh ra từ logic tổ hợp nên luôn **đổi trễ sau cạnh lên của `clk`** (ngay trong lúc `clk = 1`). Nếu nối thẳng `gclk = clk & en`, `gclk` sẽ bị **cụt xung** hoặc sinh ra **gai glitch** hẹp hơn độ rộng xung tối thiểu $\rightarrow$ Flip-Flop nạp sai dữ liệu hoặc rơi vào *metastability*.

### 4.2 Cấu tạo bên trong Cell ICG (`sky130_fd_sc_hd__dlclkp_1`)
Để `gclk` luôn là xung trọn vẹn, cell **ICG (Integrated Clock Gating)** tích hợp **3 phần tử: `NOT + Latch + AND`**:

```verilog
not not0 (clkn, CLK);
udp_dlatch$P_pp$PG$N dlatch0 (m0, GATE, clkn, ...);
and and0 (GCLK, m0, CLK);
```

* **Nửa chu kỳ thấp (`CLK = 0`):** `clkn = 1` $\rightarrow$ **Latch mở**, chép giá trị `GATE` (`valid`) vào `m0` (`q`). Lúc này `GCLK = 0` do `CLK = 0`.
* **Nửa chu kỳ cao (`CLK = 1`):** `clkn = 0` $\rightarrow$ **Latch khóa cứng `q`**, mọi thay đổi hay glitch của `GATE` trong nửa cao đều bị chặn đứng; `GCLK` truyền nguyên vẹn xung `CLK` nếu `q = 1`.
* **Hỗ trợ STA từ Liberty:** File `.lib` gắn thuộc tính `clock_gating_integrated_cell : "latch_posedge"` cùng `clock_gate_enable_pin` (`GATE`), `clock_gate_clock_pin` (`CLK`) và `clock_gate_out_pin` (`GCLK`), giúp **OpenSTA** tự động kiểm tra Setup/Hold của `GATE` so với `CLK` và hiểu `GCLK` là nhánh xung nhịp hợp lệ. (Thư viện có 2 kích cỡ `dlclkp_1` và `dlclkp_2` mạnh hơn để kéo nhiều FF).
