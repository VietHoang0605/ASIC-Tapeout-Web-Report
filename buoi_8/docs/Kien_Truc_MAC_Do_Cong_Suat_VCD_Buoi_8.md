# KIẾN TRÚC KHỐI MAC 8 LANE & ĐO CÔNG SUẤT VECTORLESS VS. VCD (BUỔI 8)
*(Phân tích thực nghiệm 3 phiên bản `V0`, `V1`, `V2` trên OpenSTA + Gate-Level VCD)*

---

## 1. KIẾN TRÚC KHỐI `mac_demo_top` (8 LANE) & 3 PHIÊN BẢN `mac_core`

Để quan sát rõ chênh lệch công suất không bị chìm trong sai số của công cụ, thiết kế thử nghiệm đặt **8 lane `mac_core` chạy song song** trong `mac_demo_top.v`:
* Mỗi lane nhận hai số 8-bit `a, b` từ 2 bộ sinh giả ngẫu nhiên **LFSR** (đổi giá trị ở mọi chu kỳ), nhân ra tích `prod` `16 bit` và cộng dồn vào `acc` `24 bit`.
* Bộ đếm `slot` quay vòng `0 → 7` (`valid = (slot == lane_id)`): mỗi chu kỳ chỉ **1 lane** có `valid = 1` $\rightarrow$ **7 / 8 thời gian còn lại là lãng phí** nếu không áp dụng kỹ thuật Low Power.

| Phiên bản | Cơ chế can thiệp trong `mac_core` | Giảm $\alpha$ của | Nhóm công suất kỳ vọng giảm |
| :--- | :--- | :--- | :--- |
| **`V0` (Baseline)** | `else if (valid) acc <= acc + prod;` (Mux hồi tiếp; bộ nhân chạy mọi chu kỳ) | — | Mốc đối chiếu |
| **`V1` (Clock Gating)** | Chèn `sky130_fd_sc_hd__dlclkp_1 u_icg (.CLK(clk), .GATE(valid), .GCLK(gclk))`; `acc` chạy bằng `gclk` | Clock của `192` FF `acc` | **Sequential** |
| **`V2` (+ Operand Isolation)** | Giữ nguyên `V1`, thêm Latch cô lập đầu vào bộ nhân:<br>`always @(*) if (valid) {a_l, b_l} = {a, b}; prod = a_l * b_l;` | Dữ liệu vào `8` bộ nhân `8×8` | **Combinational** |

---

## 2. NGHỊCH LÝ ĐO CÔNG SUẤT: BÁO CÁO VECTORLESS VS. FILE VCD THỰC TẾ

### 2.1 Báo cáo Vectorless mặc định của LibreLane (`corner nom_tt_025C_1v80`)
Ở chế độ mặc định (`report_power` không có VCD), OpenSTA biết chính xác tần số clock từ `create_clock`, nhưng phải **tự đoán xác suất chuyển mức $\alpha$** của các đường dữ liệu:

| Nhóm công suất ($\mu\text{W}$) | `V0` | `V1` | `V2` | Nhận xét sai lệch của Vectorless |
| :--- | :---: | :---: | :---: | :--- |
| **Sequential** | `695.5` | `357.7` | `357.7` | Phản ánh đúng phần clock gating |
| **Combinational** | **`27.0`** | **`27.3`** | **`27.2`** | **Lệch tới 80 lần!** Tool không biết LFSR đổi nửa số bit mỗi chu kỳ |
| **Clock** | `679.1` | `683.9` | `680.9` | Chính xác (`~680 µW`) |
| **Tổng công suất** | `1,401.7` | `1,068.9` (`−23.7%`) | `1,065.8` (`−24.0%`) | Dễ kết luận sai rằng **Operand Isolation (`V2`) vô dụng!** |

### 2.2 Báo cáo có file VCD từ mô phỏng Gate-Level (`cocotb` · `2000` chu kỳ)
Khi chạy mô phỏng Gate-Level Netlist kèm model SkyWater xuất file `.vcd` ghi lại từng lần chuyển mức thật (`15,834` pin trên `V1`, **`0` pin chưa gán activity**), sự thật lộ diện hoàn toàn:

| Nhóm công suất ($\mu\text{W}$) | `V0` | `V1` | `V2` | Tác động thật sự |
| :--- | :---: | :---: | :---: | :--- |
| **Sequential** | `906.0` | **`566.6`** | `629.8` | `V1` giảm **`−37.5%`** nhờ ICG |
| **Combinational** | **`2,181.5`** | `2,181.2` | **`834.0`** | Tổ hợp chiếm **`58%`** tổng `V0`; `V2` giảm tới **`−61.8%`**! |
| **Clock** | `679.1` | `684.1` | `679.9` | Giống hệt Vectorless |
| **Tổng công suất** | **`3,766.7`** | **`3,432.0` (`−8.9%`)** | **`2,143.7` (`−43.1%`)** | **`V2` tiết kiệm tới 43.1% tổng điện năng toàn chip** |

> [!IMPORTANT]
> **Bài học cốt lõi khi đánh giá Low Power:**
> Mức tiết kiệm tuyệt đối từ Clock Gating ở cả hai phép đo đều là `~338 µW`, nhưng trên Vectorless nó trông như `24%` vì phần công suất tổ hợp bị đoán hụt mất `80 lần`. **Đánh giá hiệu quả kỹ thuật Low Power bắt buộc phải dùng VCD từ mô phỏng thực tế.**

---

## 3. ĐÁNH ĐỔI PPA, LƯU Ý STA TRÊN LATCH `V2` & BỘ LỆNH KIỂM CHỨNG

| Chỉ số PPA & Signoff | `V0` | `V1` | `V2` |
| :--- | :---: | :---: | :---: |
| **Diện tích cell ($\mu\text{m}^2$)** | `86,348` | `83,688` | `87,966` |
| **Số cell sau synthesis** | `3,859` | `3,697` | `3,853` |
| **Cell đặc biệt** | — | `8 ICG` | `8 ICG + 128 latch` |
| **Clock skew (worst)** | `0.29 ns` | `0.54 ns` | `0.51 ns` |
| **Setup slack (`max_ss`)** | `+1.82 ns` | `+3.46 ns` | `+7.55 ns *` |
| **DRC / LVS / Antenna** | `0 / 0 / 0` | `0 / 0 / 0` | `0 / 0 / 0` |

> [!WARNING]
> **Cảnh báo quan trọng về con số Setup Slack `+7.55 ns*` ở `V2`:**
> Chân `enable` của `128 latch` cô lập nối vào tín hiệu dữ liệu `valid`, nên OpenSTA coi chúng là **`unclocked`** (`128 unclocked, 128 unconstrained` trong `checks.rpt`) và bỏ qua không kiểm tra đường timing xuyên qua bộ nhân. **Cách khắc phục chuẩn:** thay latch bằng cổng AND (`a & {8{valid}}` — phiên bản `V2b`) hoặc bổ sung constraint cho latch để STA kiểm tra trọn vẹn đường dữ liệu.

### Bộ lệnh tự tái lập phép đo (tại thư mục `mac8x8/`)
```bash
source ~/venvs/cocotb/bin/activate
make MAC_CORE=v0                  # Mô phỏng RTL kiểm tra acc_out
make MAC_CORE=v0 GATES=yes VCD=1  # Mô phỏng Gate-Level xuất tb/mac_v0_gl.vcd
make power MAC_CORE=v0            # Chạy OpenSTA read_vcd -> power/power_v0.rpt
make power_all                    # Chạy cả 3 bản + make power_summary so sánh
```

---

## 4. KHI NÀO NÊN ÁP DỤNG CLOCK GATING & OPERAND ISOLATION?

* **Nên dùng Clock Gating khi:** Có nhiều thanh ghi rộng dùng chung 1 `enable` hiếm khi bật (cấu hình, bộ đệm, thanh ghi tích lũy). **Tránh dùng** cho thanh ghi đổi mọi chu kỳ (LFSR, counter) hoặc nhóm chỉ vài bit (chi phí ICG + skew lớn hơn mux).
* **Nên dùng Operand Isolation khi:** Khối tổ hợp lớn (bộ nhân, chia, so sánh rộng) nhận dữ liệu đổi liên tục nhưng kết quả chỉ được lấy thỉnh thoảng (xác định tỷ lệ hoạt động thật qua VCD).
