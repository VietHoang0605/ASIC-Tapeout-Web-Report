# GIÁO TRÌNH HARD MACRO, TỌA ĐỘ 8 HƯỚNG & LƯỚI NGUỒN PDN (BUỔI 7)
*(Biên soạn hệ thống từ 50 Slides `RTL_to_GDS_training_buoi7` — CTW SEMI · LibreLane · OpenROAD · SKY130)*

---

> [!IMPORTANT]
> **BÀI TOÁN CỐT LÕI CỦA BUỔI 7:**
> Cùng một khối **SRAM Hard Macro (`sram22_256x8m8w1`)** ghép với CPU 8-bit trên tiến trình `sky130`, khi thử 5 cách đặt khác nhau:
> * **3 cấu hình ĐẠT (`W-left`, `E-left`, `W-center`):** Nguồn nối đủ, LVS sạch.
> * **2 cấu hình HỞ NGUỒN VPWR (`N-top`, `S-top`):** Cùng bị **`28,854` vi phạm lưới nguồn (`PSM-0069`)**.
> * **Thứ duy nhất thay đổi:** Chỉ `location` và `orientation` — toàn bộ CPU, macro và lưới nguồn core giữ nguyên!

---

## 1. GIẢI PHẪU HARD MACRO & BỘ 5 FILE ĐI KÈM

**Hard Macro** là khối chức năng đã được layout hoàn chỉnh trước (`CLASS BLOCK`); flow PnR chỉ đặt vị trí, xoay hướng, nối nguồn và đi dây bên ngoài chứ không được phép sửa ruột bên trong. Một gói macro chuẩn đi kèm **5 loại tệp**:

| Loại file | Đuôi thực tế trong `cpu8bit_sram_lab/macro/` | Nội dung chứa bên trong | Công cụ / Giai đoạn sử dụng |
| :--- | :--- | :--- | :--- |
| **LEF** | `.pinfix.lef` | Mô tả hình học vỏ ngoài: kích thước, tọa độ pin, vùng cấm `OBS` (không có transistor) | Floorplan, Placement, Route, PDN |
| **GDS** | `_prboundary.gds` | Bản vẽ layout vật lý thật chứa đầy đủ transistor và dây nội bộ | Ghép chip cuối (Magic, KLayout) |
| **LIB ($\times 3$)** | `*_tt / ss / ff.lib` | Mô hình timing & công suất tại 3 góc `tt 25°C 1.80V`, `ss 100°C 1.60V`, `ff -40°C 1.95V` | STA (OpenSTA) |
| **Verilog** | `.vh` | Khai báo giao diện module (coi như hộp đen) | Logic Synthesis (Yosys) |
| **SPICE** | `.spice` | Netlist chi tiết ở mức transistor | Kiểm tra LVS (Netgen) |

### Đọc hiểu `sram22_256x8m8w1.pinfix.lef`
* **Kích thước gốc (hướng `N`, dòng 7):** `SIZE 261.720 BY 225.680` $\rightarrow$ diện tích **$59,065\ \mu\text{m}^2$**, chiếm tới **50%** diện tích Core (`117,603 µm²` = `348.68 × 337.28 µm`), lớn gấp 5 lần toàn bộ `1,529` standard cell gộp lại (`11,237 µm²`).
* **Hướng xoay hợp lệ (dòng 8):** `SYMMETRY X Y R90 ;` $\rightarrow$ cho phép lật trục `X`, `Y` và xoay `90°`, tức **cả 8 hướng (`N, S, FN, FS, W, E, FW, FE`) đều hợp lệ**.
* **Vùng cấm `OBS` (dòng 1438–1442):** Lớp `met1` và `met2` phủ kín toàn khối `0 0 261.720 225.680`. Router bị cấm vẽ dây hay đặt via ở `met1`/`met2` trên khối macro, nhưng `met3`, `met4`, `met5` bỏ trống nên dây tín hiệu và strap nguồn của core được đi ngang qua trên đầu macro.
* **36 Pin tín hiệu (`met1`):** Tất cả 36 pin (`addr[0]`, `dout[0]`, `clk`...) đều có `y = 0.000 .. 0.320` $\rightarrow$ **toàn bộ nằm sát mép dưới** ở hướng `N`. Bản `.pinfix.lef` kéo pin dữ liệu sâu tới `0.50 µm` để router dễ bắt vào.
* **Rail nguồn nội bộ (`met2`):** `PIN vdd` và `PIN vss` gồm **`177` dải `met2` chạy NGANG** mỗi net, rộng `0.32 µm`, bước lặp `1.36 µm` xen kẽ nhau.

---

## 2. HAI HỆ TỌA ĐỘ, CÔNG THỨC XOAY 8 HƯỚNG & CHỌN HƯỚNG PIN

### 2.1 Hai hệ tọa độ và ý nghĩa của `location`
* **Hệ tọa độ Macro (LEF):** Gốc `(0, 0)` là góc dưới-trái của macro ở hướng `N`.
* **Hệ tọa độ Die (DEF / `config.json`):** Gốc `(0, 0)` là góc dưới-trái của **DIE** (`360 × 360 µm`, trong DEF `1000 dbu = 1 µm`), **không phải của Core** (`Core` bắt đầu tại `(5.52, 10.88)`).
* **Quy tắc đặt `location`:** Công cụ xoay macro quanh gốc `(0, 0)` của macro trước, sau đó dịch chuyển toàn bộ hộp bao sao cho **góc dưới-trái của hộp bao SAU khi xoay** trùng với `location`.

### 2.2 Bảng tra cứu 8 hướng xoay (với $W = 261.72\ \mu\text{m}, H = 225.68\ \mu\text{m}$)

| Hướng (`config`) | Tên OpenDB | Rộng $\times$ Cao ($\mu\text{m}$) | Mép có 36 pin | Tọa độ pin $(x, y)$ trong hộp bao sau xoay |
| :---: | :---: | :---: | :---: | :--- |
| **`N`** | `R0` | `261.72 × 225.68` | **Dưới** | $(x,\; y)$ |
| **`S`** | `R180` | `261.72 × 225.68` | **Trên** | $(W - x,\; H - y)$ |
| **`FN`** | `MY` | `261.72 × 225.68` | **Dưới** | $(W - x,\; y)$ |
| **`FS`** | `MX` | `261.72 × 225.68` | **Trên** | $(x,\; H - y)$ |
| **`W`** | `R90` | **`225.68 × 261.72`** | **Phải** | $(H - y,\; x)$ |
| **`E`** | `R270` | **`225.68 × 261.72`** | **Trái** | $(y,\; W - x)$ |
| **`FW`** | `MXR90` | **`225.68 × 261.72`** | **Trái** | $(y,\; x)$ |
| **`FE`** | `MYR90` | **`225.68 × 261.72`** | **Phải** | $(H - y,\; W - x)$ |

> [!TIP]
> **Nguyên tắc chọn hướng đặt Macro:** **Mép có pin phải quay vào phía vùng logic!**
> Nếu đặt macro sát mép trái mà quay pin ra mép die (`E-left` thay vì `W-left` tại cùng `location (15, 49)`), dây tín hiệu từ logic phải đi vòng qua cả khối macro `225–262 µm`: chiều dài dây nối SRAM vọt từ **`1,762 µm` lên `7,355 µm` (gấp 4 lần)**, tổng dây toàn chip tăng **+49%** (`27.4 → 40.9 mm`) và số lỗi `max_slew` tăng vọt từ **`5` lên `90`**.

---

## 3. LƯỚI NGUỒN CORE (PDN) & CÁCH NỐI NGUỒN MACRO

### 3.1 Cấu trúc 5 lớp kim loại của Core
* **`met5` (ngang):** Strap nguồn `1.6 µm`, bước lặp `153.18 µm`.
* **`met4` (dọc):** Cặp strap `VPWR` + `VGND` rộng `1.6 µm`, khe `1.7 µm`, bước lặp `PDN_VPITCH = 50 µm`, `PDN_VOFFSET = 15 µm` $\rightarrow$ tâm strap `VPWR` nằm cố định tại $x = 5.52 + 15 + 50k = 20.52,\; 70.52,\; \dots,\; 320.52\ \mu\text{m}$.
* **`met3` (ngang):** Cầu strap riêng cho SRAM khi macro xoay `W`/`E`.
* **`met2` (dọc):** Dây tín hiệu & rail nguồn nội bộ của SRAM.
* **`met1` (ngang):** Rail `0.48 µm` dọc theo từng hàng cell (`2.72 µm`), hai hàng kề nhau dùng chung rail.

### 3.2 Xoay Macro có làm đổi hướng Metal bên trong không?
1. **Tên lớp giữ nguyên (`met2` vẫn là `met2`):** Xoay macro không biến `met2` thành `met3`.
2. **Hình học có sẵn xoay theo macro:** `522` dải `met2` nằm **NGANG** ở hướng `N, S, FN, FS` sẽ biến thành **DỌC** khi macro xoay sang `W, E, FW, FE`.
3. **Hệ quả kết nối nguồn trong `pdn_cpu_sram.tcl`:**
   * **Hướng `N, S, FN, FS`:** Rail `met2` **NGANG** $\perp$ strap `met4` **DỌC** $\rightarrow$ cắt nhau trực tiếp $\rightarrow$ nối thẳng `met2 → met4` (`add_pdn_connect -layers "met2 met4"`), đạt `~1,940 cut` trên `met3 → met4`.
   * **Hướng `W, E, FW, FE`:** Rail `met2` **DỌC** $\parallel$ strap `met4` **DỌC** $\rightarrow$ song song nhau, không có điểm giao $\rightarrow$ `pdn_cpu_sram.tcl` bắt buộc phải vẽ thêm **7 cặp strap `met3` ngang** (`width 1.6`, `pitch 40`, `offset 10`) làm cầu nối `met2 → met3 → met4`. Lưu ý phải đánh giá độ chắc nguồn qua **tầng hẹp nhất** (`met3 → met4` chỉ có `35 via / 560 cut`) và báo cáo **IR drop** ở bước 56 chứ không chỉ đếm tổng số via.

---

## 4. GIẢI MÃ LỖI HỞ NGUỒN `PSM-0069` & QUY TRÌNH KIỂM TRA 6 BƯỚC

### 4.1 Macro + Halo cắt hàng cell và điều kiện an toàn $\ge 56\ \mu\text{m}$
Vành **`Halo = 10 µm`** quanh macro kết hợp thân macro sẽ cắt các hàng Standard Cell thành đoạn trái và đoạn phải (làm tròn theo `site = 0.46 µm`). Mỗi đoạn hàng bị cắt **bắt buộc phải chứa trọn ít nhất một cặp strap `VPWR` + `VGND`** (cách mép đoạn $\ge 0.5\ \mu\text{m}$):
* Nếu đoạn hàng rộng **$\ge 56\ \mu\text{m}$** (`pitch 50 + cặp strap 4.9 + 2 × 0.5`): **Luôn đạt**, chắc chắn có ít nhất 1 cặp strap rơi trọn vào đoạn.
* Nếu đoạn hàng rộng **$< 56\ \mu\text{m}$**: Phải tính toán chính xác tọa độ cắt hàng so với lưới strap!

### 4.2 Nguyên nhân `N-top` & `S-top` cùng lỗi `28,854` vi phạm `PSM-0069`
Tại `location (49, 113)`, macro (`261.72 × 225.68`) + `Halo 10 µm` làm **đoạn hàng bên phải** (từ hàng `34` đến `123`) bị cắt bắt đầu ở `x = 321.08 µm`:
* Trong khi đó, strap `VPWR` cuối cùng của Core nằm cố định ở `x = 319.72 .. 321.32 µm` $\rightarrow$ **rơi gần hết vào vùng cắt**, chỉ chồng lên đoạn hàng bên phải **`0.24 µm`** (hoặc `0.28 µm` theo rail `met1`)!
* Diện tích chồng quá hẹp không thể đặt vừa một lỗ via $\rightarrow$ toàn bộ `901` instance (`N-top`) / `930` instance (`S-top`) trên đoạn phải bị **hở nguồn VPWR** (`VGND` ở `323.02..324.62` vẫn nối bình thường nên lỗi chỉ báo `VPWR`).

### 4.3 Ba cách sửa lỗi & Công cụ dự đoán nhanh `floorplan_check.py`
1. **Dời macro sang trái:** Chuyển `location x` về khoảng `35.3 .. 47.0` (ví dụ `x = 45`): đoạn phải bắt đầu ở `316.94 µm`, bao trọn strap `VPWR`.
2. **Dời lưới strap:** Giữ macro, đổi `PDN_VOFFSET` sang `16.9 .. 28.5` (ví dụ `25`).
3. **Tăng mật độ strap:** Giảm `PDN_VPITCH = 30`.

Trước khi chạy flow OpenROAD 56 bước, luôn chạy `python3 scripts/floorplan_check.py config.json --lef macro/sram22_256x8m8w1.pinfix.lef` (mất `< 1 giây`, dự đoán chính xác **`5 / 5` run** gồm cả lỗi `PSM-0069` của `N-top` và `S-top`).

### 4.4 Tổng kết đối chiếu 5 Run mẫu

| Run | `location`, hướng | Pin quay về | Tổng dây ($\mu\text{m}$) | Dây SRAM ($\mu\text{m}$) | Slew vi phạm | Nguồn (PSM) |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: |
| **`W-left`** | `(15, 49) W` | Phải $\rightarrow$ vào logic | **`27,362`** | **`1,762`** | **`5`** | **Đạt** |
| **`W-center`** | `(67, 49) W` | Phải $\rightarrow$ vào logic | `33,706` | `1,905` | `47` | **Đạt** |
| **`E-left`** | `(15, 49) E` | Trái $\rightarrow$ mép die | `40,873` | `7,355` | `90` | **Đạt** |
| **`N-top`** | `(49, 113) N` | Dưới $\rightarrow$ vào logic | `27,832` | `2,182` | `38` | **Hở VPWR (`28,854`)** |
| **`S-top`** | `(49, 113) S` | Trên $\rightarrow$ mép die | `42,061` | `8,155` | `107` | **Hở VPWR (`28,854`)** |
