# BÁO CÁO KỸ THUẬT TỔNG HỢP: THIẾT KẾ VẬT LÝ VỚI HARD MACRO & PHÂN CẤP HỆ THỐNG (LAB 4 — BUỔI 7)
*Dự án Tape-out Chip ASIC | Khóa đào tạo RTL-to-GDSII (SkyWater 130nm · `sky130_fd_sc_hd`)*  
*Biên soạn theo Quy tắc Xâu chuỗi Kiến thức (ASIC Knowledge Chain Rules) & Mô hình Spec-First*

---

> [!IMPORTANT]
> **TÔN CHỈ KỸ THUẬT:**
> Tích hợp Hard Macro không phải là việc chép thư mục IP vào dự án rồi bấm chạy flow cầu may. Mỗi khối Hard Macro là một thực thể vật lý đã "đông cứng" ở cấp độ mặt nạ silicon, mang theo đồng thời **5 góc nhìn chuyên biệt** (`.vh`, `.lib`, `.lef`, `.gds`, `.spice`) phục vụ 5 công đoạn khác nhau của dây chuyền RTL-to-GDSII. Hiểu sâu bản chất từng góc nhìn và kiểm định tính nhất quán 1-đối-1 của chúng trước khi đặt xuống mặt Die là điều kiện tiên quyết để tránh lỗi hở nguồn, tắc định tuyến, mù timing hoặc chip xuất xưởng bị lỗi LVS/DRC.

---

## PHẦN I: XÂU CHUỖI TIẾN TRÌNH TỪ BUỔI 1 ĐẾN BUỔI 7

Trước khi bước vào bài toán Hard Macro ở Lab 4, cần định vị chính xác chặng học này trong chuỗi tiến hóa của toàn bộ khóa học thiết kế vi mạch:

```mermaid
flowchart LR
    B1["Buổi 1: RTL & Sim\nCode hành vi, Testbench\nTrễ = 0"] --> B2["Buổi 2: Synthesis\nYosys + ABC, Liberty .lib\nArea vs Delay"]
    B2 --> B3["Buổi 3: STA & SDC\nSetup/Hold, 9 góc PVT\nTiming Closure"]
    B3 --> B45["Buổi 4 & 5: PnR & GLS\nFlow ODB, OpenROAD GUI/TCL\nCVC64 + SDF + GTKWave"]
    B45 --> B6["Buổi 6: Standard Cell\nCustom Layout trên Magic\nDRC, PEX, LVS, ngspice"]
    B6 --> B7["Buổi 7 (Lab 4): Hard Macro\nTích hợp SRAM & Phân cấp\nLEF/GDS/LIB/VH/SPICE + PDN"]
```

1. **Từ Buổi 1 đến Buổi 5 (Thiết kế phẳng chỉ dùng Standard Cells):** Toàn bộ mạch (`counter`, `RCA`, `mult`, `cpu8bit` bản ROM, `TinyTDC`) đều được tổng hợp và trải phẳng 100% thành các **Standard Cells** xếp hàng ngang trên Core.
2. **Tại Buổi 6 (Custom Layout một Standard Cell):** Ta đi sâu vào bên trong cấu trúc vật lý của một ô chuẩn đơn lẻ trên công cụ **Magic** (`N-well`, `P/N-Diffusion`, `Poly`, `li1/licon`, `BDC/NDC`, kiểm tra `DRC/PEX/LVS` và mô phỏng `ngspice`) để hiểu cách tạo ra một viên gạch bán dẫn hoàn chỉnh.
3. **Tại Buổi 7 & Lab 4 (Hard Macro & Hierarchical Design):** Ta bước lên quy mô **SoC thực thụ**: thay vì để toàn bộ thiết kế chạy phẳng bằng Standard Cells, ta học cách tích hợp một khối **Hard Macro có sẵn** (SRAM silicon-proven `sram22_256x8m8w1`) và **tự đóng gói một khối Digital thành Hard Macro chuẩn (`cpu_core`)** để ghép đa-macro ở cấp Top.

---

## PHẦN II: TỔNG QUAN CHẶNG LAB 4 & TIẾN ĐỘ THỰC HIỆN (STAGE OVERVIEW)

### 1. Bốn trụ cột tổng quan của Lab 4
* **Nhiệm vụ chặng:** Làm chủ quy trình tích hợp Hard Macro trên hệ thống CPU 8-bit DJ-8 (`dj8_sram_top`) qua 2 thí nghiệm: (1) tích hợp 1 Hard Macro sẵn có (`u_sram` — `sram22_256x8m8w1`) và tối ưu đặt/xoay/lưới nguồn; (2) tự đóng gói riêng phần logic CPU thành Hard Macro chuẩn (`u_cpu_core`) và tích hợp hệ thống Top gồm cả 2 Hard Macro.
* **Lý do cần công cụ & thực hiện chặng này:** Các hệ thống chip thực tế không thể tổng hợp bộ nhớ lớn bằng cổng logic tổ hợp (tốn diện tích, trễ sâu, cố định dữ liệu) và không thể chạy PnR phẳng hàng triệu cổng trong một lần. Kỹ sư PD bắt buộc phải làm chủ quản lý gói giao tiếp Hard Macro, tính toán cắt hàng (`cut_rows`), halo, phân tích hướng pin và thiết kế lưới cấp nguồn riêng cho Macro (`PDN`).
* **Liên kết chặng trước (Đã có gì & Đang thiếu gì):** Các buổi 1–6 đã trang bị nền tảng RTL, Synthesis, STA/PVT, OpenROAD PnR trên thiết kế phẳng (flat) và hiểu cấu trúc lớp vật lý bên trong 1 cell. Khuyết thiếu duy nhất trước Buổi 7 là kỹ năng **đọc/kiểm định gói Hard Macro**, xử lý **tương tác giữa khối cứng lớn với lưới nguồn/hàng cell của Core**, và **quy trình thiết kế phân cấp (Hierarchical Flow)**.
* **Mục tiêu đầu ra dự kiến:** Sau khi hoàn thành Lab 4, kỹ sư nắm vững bộ 5 tệp đại diện của Hard Macro, tự chủ đánh giá hình học/PDN trước khi chạy flow, và có khả năng tự đóng gói lẫn tích hợp đa Hard Macro đạt chuẩn Signoff.

### 2. Bảng Đánh Giá Tiến Độ Lab 4

| Chặng | Hạng Mục | Trạng Thái | Ghi Nhận Hiện Tại |
| :--- | :--- | :---: | :--- |
| **Chặng 1** | **Hồ sơ Đầu vào: Hard Macro & Bộ 5 File đi kèm** | **ĐÃ XONG 100%** | • Hoàn tất giải phẫu khái niệm Hard Macro (so sánh Standard Cell / Soft Macro / Hard Macro).<br/>• Giải phẫu đầy đủ vai trò, cấu trúc và rủi ro của bộ 5 tệp `.vh`, `.lib`, `.lef`, `.gds`, `.spice` cùng nguyên tắc Incoming IP QA. |
| **Chặng 2** | **Thí nghiệm 1 (1 Hard Macro `u_sram` + CPU Logic)** | **ĐÃ XONG 100%** | • Hoàn tất **Phần IV (5 chặng tư duy vật lý)** & **Phần V (Chặng 6–8)**: thực nghiệm cấu hình gốc `(15, 20, FS)` kèm OpenROAD GUI (**Hình 5–7**) và mở rộng **DSE 4 ứng viên mặt thoáng `{S, FS, W, FE}`** kèm minh chứng CTW SEMI (**Hình 8–10**).<br/>• Chốt Câu hỏi 2 & Câu hỏi 3: quán quân **`S @ (15, 20)`** (`Wirelength = 26,593 µm`, $f_{\max}(\text{max\_ss}) = 43.78\text{ MHz}$, sạch `LVS/KLayout DRC/Antenna/Hold = 0`). |
| **Chặng 3** | **Thí nghiệm 2 (Tự tạo Macro `cpu_core` & Top 2 Macro)** | **ĐÃ XONG 100%** | • Hoàn tất **Pha A (`6.3`)**: đúc sạch Hard Macro `cpu_core` (`138.42×149.14 µm`, `Setup = +0.653 ns`, `Hold = +0.046 ns`, `0` lỗi Setup/Hold/DRC/LVS/Antenna) kèm minh chứng CTW SEMI (**Hình 11–12**).<br/>• Hoàn tất **Pha B (`6.4`)**: giải phẫu OpenROAD `cpu_core` (**Hình 13**), phân tích loại trừ PDN `met5`, tích hợp sạch Signoff hệ 2 Hard Macro `u_sram (15, 20, W)` + `u_cpu_core (285, 57, N)` trên Die `600×360 µm` (**Hình 14–15**, `0/0/0/0`, `WL = 8,751 µm`), chốt Câu hỏi 1 ($f_{\max} = 33.43\text{ MHz}$ tại `max_ss`) & Câu hỏi 2 (`met5 m=1 → via4 → PIN met4`). |

---

## PHẦN III: HỒ SƠ KỸ THUẬT ĐẦU VÀO — BẢN CHẤT HARD MACRO & GIẢI PHẪU BỘ 5 FILE ĐI KÈM (`.vh`, `.lib`, `.lef`, `.gds`, `.spice`)

### 1. Bản chất Vật lý của Hard Macro (SRAM không phải là Hard Macro duy nhất)

**Hard Macro** là **bất kỳ khối chức năng lớn nào đã được hoàn thiện và "đóng cứng" ở cấp độ Layout vật lý** — cố định kích thước hình học, cố định toàn bộ cấu trúc transistor, dây nối nội bộ và vị trí chân pin ở lớp vỏ ngoài. Khi đưa vào chip tổng (Top-level), công cụ PnR xử lý nó như một **"khối bê tông đúc sẵn"** (`CLASS BLOCK` trong file `.lef`):
* **Công cụ được phép:** Đặt tọa độ (`location`), xoay hướng (`orientation`), nối lưới cấp nguồn (`PDN`) và đi dây từ logic bên ngoài tới các chân pin trên biên macro.
* **Công cụ cấm tuyệt đối:** Mở ruột macro ra tổng hợp lại, thay đổi kích thước hay xê dịch linh kiện bên trong.

> [!NOTE]
> **Tránh nhầm lẫn phổ biến:** SRAM là ví dụ phổ biến nhất của Hard Macro, nhưng **Hard Macro không đồng nghĩa với SRAM**. Trong thực tế thiết kế SoC, Hard Macro bao gồm 3 nhóm chính:
> 1. **Khối Bộ nhớ (Memory Macro):** SRAM (`sram22_256x8m8w1`), ROM cứng, Flash.
> 2. **Khối Analog / Mixed-Signal IP:** PLL tạo xung nhịp, ADC/DAC, LDO, Bandgap, SerDes.
> 3. **Khối Digital đã chạy PnR riêng và đóng gói lại (Hierarchical Macro):** Chính là mô hình **`cpu_core`** trong Thí nghiệm 2 của Lab 4 — khi cụm logic số (`ALU + FSM + Register File`) được chạy PnR riêng ra bộ file `.lef`/`.gds`/`.lib` sạch, nó trở thành một Hard Macro đặt cạnh `u_sram` ở cấp Top.

#### Bảng phân biệt 3 cấp độ khối mạch trong thiết kế ASIC

| Tiêu Chí | Standard Cell (Buổi 6) | Soft Macro / Soft IP | Hard Macro (`CLASS BLOCK`) |
| :--- | :--- | :--- | :--- |
| **Hình thái bàn giao** | Thư viện cổng cơ bản (`INV`, `NAND`, `DFF`...) | Mã nguồn RTL (`.v`, `.vhdl`) | Gói layout & mô hình đã đóng cứng (`.vh`, `.lib`, `.lef`, `.gds`, `.spice`) |
| **Kích thước vật lý** | Chiều cao cố định đúng 1 hàng (`2.72 µm` trên `sky130_fd_sc_hd`), xếp theo `Rows` | Chưa có hình dạng cố định; thay đổi sau mỗi lần tổng hợp & PnR | Kích thước lớn cố định (chiếm hàng chục đến hàng trăm hàng cell), cần `Halo` xung quanh |
| **Quyền can thiệp của PnR** | Tự do đặt vị trí, đổi drive strength, chèn buffer | Tổng hợp lại, tối ưu logic, đặt và đi dây hoàn toàn từ đầu | Chỉ đặt `location`, chọn `orientation`, nối nguồn PDN và nối dây vỏ ngoài |
| **Lý do sử dụng trong doanh nghiệp** | Xây dựng mọi khối logic số chuẩn | Linh hoạt thay đổi kiến trúc, dễ chuyển đổi giữa các tiến trình | Tái sử dụng IP đã kiểm chứng silicon (*silicon-proven*) & chia để trị (Hierarchical Design) |

---

### 2. Tại sao một Hard Macro phải đi kèm Bộ 5 Góc Nhìn (5 Views)?

Một khối Hard Macro chứa hàng chục nghìn đến hàng triệu transistor. Nếu bắt mọi công cụ trong dây chuyền RTL-to-GDSII (từ tổng hợp logic đến phân tích thời gian và đi dây) đều đọc trực tiếp toàn bộ bản vẽ chi tiết mức transistor thì máy tính sẽ quá tải và không đúng thông tin cần thiết. Do đó, mỗi giai đoạn của flow chỉ nạp đúng **một góc nhìn (View)** chuyên biệt:

```mermaid
flowchart LR
    HM["Hard Macro IP\n(Ví dụ: sram22_256x8m8w1)"] --> VH[".vh\nVỏ khai báo chân\n(Verilator / Yosys)"]
    HM --> LIB[".lib (tt / ss / ff)\nThời gian & Công suất\n(OpenSTA / OpenROAD)"]
    HM --> LEF[".lef\nVỏ hình học, Pin, OBS\n(Floorplan / PDN / Route)"]
    HM --> GDS[".gds\nLayout thật mọi lớp\n(Magic / KLayout DRC)"]
    HM --> SPICE[".spice\nNetlist mức transistor\n(Netgen LVS / ngspice)"]
```

---

### 3. Giải phẫu chi tiết 5 tệp đi kèm Hard Macro (Minh họa thực tế từ `sram22_256x8m8w1`)

#### 3.1. File `.vh` — Verilog Header / Blackbox Stub *(Vỏ khai báo chân cho Front-End)*
* **Nội dung:** Chỉ khai báo tên module, thuộc tính hộp đen `(* blackbox *)` và danh sách cổng vào/ra (`input`, `output`, độ rộng bus, kèm chân nguồn trong khối `` `ifdef USE_POWER_PINS ``). Bên trong **hoàn toàn rỗng**, không chứa mã hành vi.
* **Công cụ sử dụng:** **Verilator** (Lint) và **Yosys** (Logic Synthesis — Buổi 2). Yosys dùng `.vh` để nhận biết giao diện chân nối của macro mà không cố tổng hợp bên trong.
* **Trích xuất thực tế từ `macro/sram22_256x8m8w1.vh`:**
  ```verilog
  (* blackbox *)
  module sram22_256x8m8w1 (
  `ifdef USE_POWER_PINS
      inout wire       vdd,
      inout wire       vss,
  `endif
      input  wire       clk,
      input  wire       rstb,
      input  wire       ce,
      input  wire       we,
      input  wire [7:0] wmask,
      input  wire [7:0] addr,
      input  wire [7:0] din,
      output wire [7:0] dout
  );
  endmodule
  ```
* **Tại sao kỹ sư phải quan tâm:** Sai tên chân, lệch độ rộng bit hoặc thiếu khai báo chân nguồn (`vdd`/`vss` vs `VPWR`/`VGND`) sẽ làm lỗi Lint/Synthesis ngay đầu flow hoặc nối sai tín hiệu. *(Lưu ý: `.vh` không dùng được cho mô phỏng chức năng bằng `iverilog` — mô phỏng Front-End cần file behavioral model `.v` đầy đủ.)*

#### 3.2. File `.lib` — Liberty Timing & Power Model *(Hồ sơ thời gian & điện học)*
* **Nội dung:** Mô tả đặc tính điện và thời gian của toàn khối macro theo mô hình tra bảng phi tuyến **NLDM (`table_lookup`)** tương tự file `.lib` của Standard Cell (Buổi 2 & 3):
  * Điện dung chân đầu vào (`pin capacitance`) — tải điện dung mà mạch số ngoài phải gánh khi lái vào macro.
  * Ràng buộc **Setup / Hold** tại các chân đầu vào (`addr`, `din`, `we`, `wmask`, `ce`) so với cạnh xung `clk`.
  * Độ trễ từ xung nhịp ra dữ liệu (**`clk -> dout`**) phụ thuộc vào *Input Slew* và *Output Load*.
  * Giới hạn `default_max_transition` và công suất tiêu thụ.
  * Bắt buộc đi kèm theo **bộ đa góc PVT** (`tt_025C_1v80`, `ss_100C_1v60`, `ff_n40C_1v95`).
* **Công cụ sử dụng:** **OpenSTA** và **OpenROAD** (CTS, Timing Optimization, Post-PnR STA).
* **Trích xuất thực tế từ đầu file `macro/sram22_256x8m8w1_tt_025C_1v80.lib`:**
  ```text
  library (sram22_256x8m8w1) {
    delay_model : table_lookup;
    capacitive_load_unit (1,pf);
    time_unit : "1ns";
    voltage_unit : "1V";
    default_input_pin_cap : 0.005;
    default_max_transition : 0.351;
    nom_process : 1;
    nom_temperature : 25;
    nom_voltage : 1.8;
    ...
  ```
* **Tại sao kỹ sư phải quan tâm:** Thiếu `.lib` (hoặc thiếu góc chậm `ss` / góc nhanh `ff`) sẽ khiến OpenSTA bị **"mù" timing tại ranh giới macro**, không tính được vi phạm Setup/Hold giữa logic ngoài và macro, dễ dẫn đến lỗi chức năng trên silicon thật.

#### 3.3. File `.lef` — Library Exchange Format *(Bản vẽ vỏ hình học trừu tượng)*
* **Nội dung:** Chỉ mô tả lớp vỏ hình học và các vùng tương tác bên ngoài của macro (rất nhẹ, không chứa transistor), gồm 4 phần cốt tử:
  1. **Kích thước & Đối xứng:** `CLASS BLOCK`, `SIZE W BY H`, `SYMMETRY X Y R90`.
  2. **Chân tín hiệu (`PIN`):** Tọa độ hình chữ nhật (`RECT`), tầng kim loại (`LAYER met1`...) và thông số `ANTENNADIFFAREA` / `ANTENNAPARTIALMETALAREA` phục vụ kiểm tra Antenna.
  3. **Thanh nguồn nội bộ (`PIN ... USE POWER / USE GROUND`):** Chỉ rõ tên chân nguồn (`vdd`, `vss`), **nằm trên tầng kim loại nào** (`LAYER met2`) và tọa độ chạy theo **phương ngang hay dọc**.
  4. **Vùng cấm đi dây (`OBS` — Obstruction):** Khai báo các tầng kim loại bên trong khung macro đã bị chiếm dụng để router cấm bắc dây đâm xuyên gây đoản mạch.
* **Công cụ sử dụng:** **OpenROAD** xuyên suốt các bước **Floorplan, Placement, Cut Rows, PDN, CTS, Global & Detailed Routing**.
* **Trích xuất thực tế từ `macro/sram22_256x8m8w1.pinfix.lef`:**
  ```text
  MACRO sram22_256x8m8w1
      CLASS BLOCK  ;
      FOREIGN sram22_256x8m8w1   ;
      SIZE 261.720 BY 225.680 ;
      SYMMETRY X Y R90 ;
      PIN dout[0]
          DIRECTION OUTPUT ;
          ANTENNADIFFAREA 0.448000 LAYER met2 ;
          PORT
              LAYER met1 ;
                  RECT 163.990 0.000 164.130 0.500 ;
          END
      END dout[0]
      ...
      PIN vdd
          DIRECTION INOUT ;
          USE POWER ;
          PORT
              LAYER met2 ;
                  RECT 0.160 5.920 163.320 6.240 ;
          ...
      OBS
          LAYER met1 ;
              RECT 0.000 0.000 261.720 225.680 ;
          LAYER met2 ;
              RECT 0.000 0.000 261.720 225.680 ;
      END
  END sram22_256x8m8w1
  ```
* **Tại sao kỹ sư phải quan tâm:** Đây là file **sinh tử nhất đối với kỹ sư Physical Design**. Không đọc kỹ `.lef` trước khi đặt macro sẽ dẫn tới:
  * Không biết mép chứa chân pin quay về hướng nào (đặt quay ra sát mép die buộc dây tín hiệu phải đi vòng quanh lưng macro, tăng điện trở $R$, tụ $C$ và độ dài dây).
  * Không biết thanh rail nguồn nằm ở tầng nào và chạy ngang hay dọc $\rightarrow$ xoay macro khiến thanh nguồn bên trong chạy song song với strap nguồn của core $\rightarrow$ công cụ **không sinh được via** tại điểm giao cắt $\rightarrow$ hở nguồn!
  * Không biết độ sâu/kích thước hình học pin (`RECT`) $\rightarrow$ dễ dính lỗi không chạm được dây vào pin (*pin access / stub*).

#### 3.4. File `.gds` — Graphic Data System II *(Bản vẽ chế tạo thật gửi xưởng đúc)*
* **Nội dung:** Chứa toàn bộ hình học vật lý thật của hàng chục nghìn đến hàng triệu transistor bên trong macro trên đầy đủ các lớp bán dẫn (`N-well`, `P/N-Diffusion`, `Poly`, `Contact`, `li1`, `met1..metN`, `via` — đúng các lớp đã thực hành ở Buổi 6) kèm khung biên `prBoundary`.
* **Công cụ sử dụng:** **Magic** và **KLayout** ở giai đoạn cuối (**GDS Streamout** và **Physical Verification DRC**). Khi xuất bản vẽ cuối cùng của chip, công cụ thay cái "vỏ `.lef`" bằng cái "ruột `.gds`" thật ghép vào vị trí đã đặt macro.
* **Tại sao kỹ sư phải quan tâm:** Nếu thiếu `.gds`, lệch tên cell hoặc thiếu khung `prBoundary` so với `.lef`, chip xuất xưởng sẽ bị **"rỗng ruột"** tại vị trí macro; hoặc nếu bản thân `.gds` không sạch luật thiết kế thì khi ghép vào chip top sẽ sinh lỗi DRC/chồng lấn bất hợp pháp.

#### 3.5. File `.spice` — Transistor-Level Netlist *(Sơ đồ mạch điện mức bóng bán dẫn)*
* **Nội dung:** Danh sách kết nối mạch điện chi tiết ở cấp độ từng linh kiện bán dẫn (`.SUBCKT`, các transistor NMOS/PMOS như `sky130_fd_pr__pfet_01v8`, `sky130_fd_pr__nfet_01v8_lvt`, chiều dài kênh `l=0.150`, chiều rộng `w` và các chân kết nối).
* **Công cụ sử dụng:** **Netgen** cho bước **LVS (Layout Versus Schematic)** và **ngspice** khi cần mô phỏng đặc tính điện ở mức transistor (nối mạch với Buổi 6).
* **Trích xuất thực tế từ đầu file `macro/sram22_256x8m8w1.spice`:**
  ```spice
  .SUBCKT sky130_fd_sc_hs__buf_16 A VGND VNB VPB VPWR X
    X0 VPWR a_83_260# X VPB sky130_fd_pr__pfet_01v8 l=0.150 nf=1 w=1.120
    X2 X a_83_260# VGND VNB sky130_fd_pr__nfet_01v8_lvt l=0.150 nf=1 w=0.740
  ```
* **Tại sao kỹ sư phải quan tâm:** Ở chặng cuối Signoff, LVS đối chiếu giữa mạch điện trích xuất từ `.gds` với netlist thiết kế. Nếu lệch tên chân nguồn (`vdd/vss` của macro không được khai báo nối đúng vào `VPWR/VGND` của core) hoặc netlist `.spice` không khớp với `.gds`, LVS sẽ báo lỗi không tương đương và chặn Tape-out.

---

### 4. Bảng Tổng Hợp & Nguyên Tắc Kiểm Định Đầu Vào ("Incoming IP QA")

| File | Vai Trò Cốt Lõi (1 câu) | Công Cụ / Chặng Dùng | Rủi Ro Nếu Thiếu Hoặc Sai |
| :--- | :--- | :--- | :--- |
| **`.vh`** | Vỏ khai báo tên module & cổng (rỗng ruột) | Verilator, Yosys (Lint & Synthesis) | Gãy Lint/Synthesis, nối sai tên chân hoặc độ rộng bus |
| **`.lib`** | Mô hình trễ NLDM, Setup/Hold, Cap, Power theo PVT | OpenSTA, OpenROAD (CTS, STA) | Mù timing ở biên macro $\rightarrow$ lỗi tần số hoặc chết Hold |
| **`.lef`** | Vỏ hình học: `SIZE`, `SYMMETRY`, `PIN`, rail nguồn, `OBS` | OpenROAD (Floorplan, PDN, Routing) | Quay sai pin, dây đâm xuyên macro, không sinh được via nguồn |
| **`.gds`** | Bản vẽ mặt nạ silicon thật cấp transistor | Magic, KLayout (Streamout, DRC) | Chip xuất xưởng bị rỗng ruột hoặc vi phạm DRC |
| **`.spice`** | Sơ đồ kết nối mạch mức transistor | Netgen (LVS), ngspice | LVS thất bại do sai mạch hoặc lệch tên chân nguồn |

> [!TIP]
> **Nguyên tắc vàng khi nhận IP ngoài (Thí nghiệm 1) hoặc tự xuất xưởng Hard Macro (Thí nghiệm 2):**
> Trước khi chạy PnR, kỹ sư phải kiểm tra **tính đồng bộ 1-đối-1** của cả 5 tệp trên 4 trục:
> 1. **Tên Macro** trùng khớp hoàn toàn giữa `.vh`, `.lib`, `.lef`, `.gds`, `.spice`.
> 2. **Danh sách chân tín hiệu & độ rộng bus** khớp tuyệt đối.
> 3. **Tên chân nguồn/đất** (`vdd`/`vss` hay `VPWR`/`VGND`) khớp với khai báo `PDN_MACRO_CONNECTIONS`.
> 4. **Khung kích thước (`SIZE` trong `.lef`)** khớp với đường biên vật lý (`prBoundary` trong `.gds`).

---

## PHẦN IV: TƯ DUY VẬT LÝ & KHẢO SÁT THỰC ĐỊA — HÀNH TRÌNH ĐI TÌM GỐC RỄ BÀI TOÁN ĐẶT HARD MACRO

> *Sau khi đã đọc hiểu hồ sơ 5 tệp đầu vào ở Phần III, thay vì đổ ra ngay một loạt kết luận khô khan, tôi sẽ dẫn các bạn đi lại đúng lộ trình tư duy thực chiến mà tôi đã tự trải qua: mỗi câu hỏi mở xuất hiện sẽ lập tức kéo theo chính bức ảnh, bảng tọa độ thực đo OpenROAD và hoạt ảnh trực quan tương ứng để bóc tách từng lớp bản chất 3D của bài toán đặt Hard Macro.*

---

### 4.1. Chặng tư duy 1: Nghịch lý đầu tiên — *"Macro chỉ nằm từ `met2` đổ xuống, tại sao đặt macro lại phải soi kỹ lưới nguồn `met4`/`met5` và `via4`?"*

Khi mới bước vào bài toán tích hợp khối Hard Macro `sram22_256x8m8w1` (`261.72 × 225.68 µm`) vào vùng Core của `dj8_sram_top` (`348.68 × 337.28 µm`), ngay sau khi đọc tệp `.lef` ở Phần III và đối chiếu với bộ thông số lưới nguồn PDN gốc của dự án, một nghịch lý rất đáng suy ngẫm hiện ra:

> **Câu hỏi mở 1:** *"Trong tệp `sram22_256x8m8w1.pinfix.lef`, toàn bộ hình học và lớp chặn `OBS` của Hard Macro chỉ tồn tại từ tầng `met2` đổ xuống (`li1`, `met1`, `met2`). Còn lưới nguồn PDN chính với các thanh dọc `met4`, thanh ngang `met5` và các cụm `via4` lại nằm hoàn toàn ở các tầng cao bên trên — bay qua trên nóc macro mà không hề va chạm trực tiếp. Vậy tại sao khi đi tìm vị trí đặt Hard Macro, tài liệu và quy trình thiết kế lại bắt chúng ta phải đo đạc, soi xét cực kỳ chi tiết tọa độ của tầng `met4`/`met5` và `via4` đến như vậy?"*

Để trả lời câu hỏi này bằng số liệu thật thay vì đoán mò, tôi tiến hành **giải phẫu bộ 4 thông số lưới nguồn dọc `PDN_V*`** và trích xuất trực tiếp bản đồ tọa độ lưới nguồn từ cơ sở dữ liệu OpenROAD (`21-openroad-generatepdn/dj8_sram_top.odb`, độ phân giải `1000 DBU/µm`):

#### Khảo sát thực địa 1A: Giải phẫu 4 thông số `PDN_V*` (`met4` chạy dọc)

| Thông Số | Giá Trị Mặc Định | Ý Nghĩa Hình Học & Bản Chất Vật Lý |
| :--- | :---: | :--- |
| **`PDN_VWIDTH`** | **`1.6 µm`** | Bề rộng của **mỗi** thanh dẫn dọc `VPWR` hoặc `VGND` trên `met4`. Thanh càng rộng thì tiết diện dẫn điện càng lớn, giúp giảm điện trở dây $R$ và giảm sụt áp **IR drop**; đổi lại chiếm nhiều track đi dây tín hiệu trên `met4`. |
| **`PDN_VSPACING`** | **`1.7 µm`** | Khe hở cách điện **mép-đến-mép** giữa thanh `VPWR` và thanh `VGND` trong cùng một cặp. Tổng bề rộng chiếm chỗ của 1 cặp là **`1.6 + 1.7 + 1.6 = 4.9 µm`**, khoảng cách **tâm-đến-tâm** trong cặp là **`3.3 µm`**. |
| **`PDN_VOFFSET`** | **`15.0 µm`** | Khoảng dịch từ **mép trái vùng Core** (`x_core,left = 5.52 µm`) đến **tâm** của thanh `VPWR` đầu tiên (`k = 0`) tại `x = 20.52 µm`. Mép trái thanh `VPWR` nằm tại `20.52 - 0.80 = 19.72 µm`, tạo khoảng trống ngang sạch **`14.20 µm`** tính từ mép trái Core. |
| **`PDN_VPITCH`** | **`50.0 µm`** | Bước lặp **tâm-đến-tâm** giữa 2 cặp strap dọc `met4` liên tiếp (`VPWR(k)` đến `VPWR(k+1)`), quyết định mật độ phân bố lưới nguồn theo phương ngang. |

**Công thức tọa độ tâm của cặp thanh nguồn dọc `met4` thứ $k$ ($k = 0, 1, \dots, 6$):**

$$x_{\text{center, VPWR}}(k) = x_{\text{core,left}} + \text{PDN\_VOFFSET} + k \times \text{PDN\_VPITCH}$$

$$x_{\text{center, VGND}}(k) = x_{\text{center, VPWR}}(k) + \text{PDN\_VWIDTH} + \text{PDN\_VSPACING}$$

Trong đó $x_{\text{core,left}} = 5.52\ \mu\text{m}$, $x_{\text{left}}(k) = x_{\text{center}}(k) - \frac{\text{PDN\_VWIDTH}}{2}$ và $x_{\text{right}}(k) = x_{\text{center}}(k) + \frac{\text{PDN\_VWIDTH}}{2}$.

![Giải phẫu 4 thông số lưới nguồn dọc PDN (met4) trích từ OpenROAD](./images/pdn_vertical_straps_openroad_annotated.png)

* **Hình 1:** *Cấu trúc lưới nguồn dọc PDN (`met4`) trích xuất trực tiếp từ OpenROAD (`21-openroad-generatepdn/dj8_sram_top.odb`, bật các lớp `met4`, `via3`, `met3`, `via2`, `met2`, `via`, `met1`, ẩn `met5/via4`). Khung (A) minh họa góc nhìn từ mép trái Core (`5.52 µm`) qua 2 cặp `k = 0` và `k = 1` thể hiện `PDN_VOFFSET = 15.0 µm` và `PDN_VPITCH = 50.0 µm`; khung (B) phóng to cặp `k = 0` thể hiện `PDN_VWIDTH = 1.6 µm`, `PDN_VSPACING = 1.7 µm` cùng chồng via kết nối từ `met4` xuống các rail `met1`.*

#### Khảo sát thực địa 1B: Bản đồ Toàn cảnh Lưới nguồn PDN Toàn Core (`360 × 360 µm`)

![Bản đồ toàn cảnh lưới nguồn PDN toàn Core 360 × 360 µm trích từ OpenROAD](./images/pdn_full_core_overview_openroad_annotated.png)

* **Hình 2:** *Bản đồ toàn cảnh lưới nguồn PDN trên toàn vùng Core (`360 × 360 µm`) trích xuất trực tiếp từ OpenROAD (`21-openroad-generatepdn/dj8_sram_top.odb`, chỉ bật lớp lưới nguồn thuần `met4`, `met5`, `via4` và biên `Die/Core Area`), hiển thị đầy đủ 7 cặp strap dọc `met4`, 3 cặp strap ngang `met5`, 42 cụm `via4` và các khoảng trống sạch thực đo.*

**Bảng tổng hợp tọa độ thực đo từ ODB (`1000 DBU/µm`):**

1. **Thông số hình học Die & Core:**
   * **Die Area:** `(0.00, 0.00) – (360.00, 360.00) µm` (`360.00 × 360.00 µm`).
   * **Core Area:** `(5.52, 10.88) – (354.20, 348.16) µm` (`348.68 × 337.28 µm`).
   * **Lưới Standard Cell Site (`unithd`):** `0.46 × 2.72 µm` $\rightarrow$ **`758` cột site × `124` hàng row** chuẩn trên Core (`348.68 / 0.46 = 758`; `337.28 / 2.72 = 124`).

2. **7 cặp strap dọc `met4` (`y ∈ [10.64, 348.40] µm`, rộng mỗi thanh `1.60 µm`, rộng cả cặp `4.90 µm`):**

| Cặp (`k`) | Tọa độ X `VPWR` (µm) | Tọa độ X `VGND` (µm) | Tâm `VPWR / VGND` (µm) |
| :---: | :---: | :---: | :---: |
| **`k = 0`** | `[19.72 – 21.32]` | `[23.02 – 24.62]` | `20.52 / 23.82` |
| **`k = 1`** | `[69.72 – 71.32]` | `[73.02 – 74.62]` | `70.52 / 73.82` |
| **`k = 2`** | `[119.72 – 121.32]` | `[123.02 – 124.62]` | `120.52 / 123.82` |
| **`k = 3`** | `[169.72 – 171.32]` | `[173.02 – 174.62]` | `170.52 / 173.82` |
| **`k = 4`** | `[219.72 – 221.32]` | `[223.02 – 224.62]` | `220.52 / 223.82` |
| **`k = 5`** | `[269.72 – 271.32]` | `[273.02 – 274.62]` | `270.52 / 273.82` |
| **`k = 6`** | `[319.72 – 321.32]` | `[323.02 – 324.62]` | `320.52 / 323.82` |

* **Khoảng trống ngang sạch giữa các cặp `met4`:** Mép trái Core (`5.52 µm`) $\rightarrow$ `k = 0` (`19.72 µm`): **`14.20 µm`**; 6 khoang giữa: **`45.10 µm`**; `k = 6` (`324.62 µm`) $\rightarrow$ mép phải Core (`354.20 µm`): **`29.58 µm`**.

3. **3 cặp strap ngang `met5` (`x ∈ [5.52, 354.20] µm`, `HWIDTH = 1.60 µm`, `HSPACING = 1.70 µm`, `HPITCH = 153.18 µm`):**

| Cặp (`m`) | Tọa độ Y `VPWR` (dưới, µm) | Tọa độ Y `VGND` (trên, µm) | Khoảng Y cả cặp (µm) |
| :---: | :---: | :---: | :---: |
| **`m = 0`** | `[26.73 – 28.33]` | `[30.03 – 31.63]` | `[26.73 – 31.63]` |
| **`m = 1`** | `[179.91 – 181.51]` | `[183.21 – 184.81]` | `[179.91 – 184.81]` |
| **`m = 2`** | `[333.09 – 334.69]` | `[336.39 – 337.99]` | `[333.09 – 337.99]` |

* **Giao điểm `via4` & khoảng trống dọc sạch:** Tổng **`42` cụm `via4`** (`7 × 3 = 21` cụm `VPWR` + `21` cụm `VGND`). Khoảng trống dọc sạch: đáy Core (`10.88 µm`) $\rightarrow$ `m = 0`: **`15.85 µm`**; 2 khoang giữa: **`148.28 µm`**; `m = 2` $\rightarrow$ đỉnh Core (`348.16 µm`): **`10.17 µm`**.

**Điểm mở khóa tư duy 3D của ngăn xếp kim loại (`met1 → met5`):**
* Đúng là tầng `met4`, `via4`, `met5` **không bị Hard Macro cản đường** — chúng chạy xuyên qua trên nóc macro bình thường.
* Nhưng mạng lưới `met4`/`met5`/`via4` trên cao chính là **hệ thống đường trục dẫn điện từ trên xuống** nuôi sống đồng thời **hai đối tượng ở tầng thấp**: (1) các thanh nguồn `met2` ngay trên nóc Hard Macro, và (2) toàn bộ mạng ray nguồn `met1` của hàng trăm standard cell nằm xung quanh macro.
* Chính vì vậy, việc đo chính xác tọa độ của từng cặp `met4` trên bản đồ toàn Core (**Hình 2**) không phải để *"né `met4` cho macro"*, mà là chìa khóa quyết định số phận cấp nguồn ở tầng đáy ngay bên dưới: **`met1`**!

---

### 4.2. Chặng tư duy 2: Nhìn xuống tầng đáy `met1` — và lầm tưởng về *"via xuyên qua macro"*

Khi biết `met4` ở trên cao là cố định và không bị macro chặn, tư duy của tôi lập tức dịch chuyển xuống tầng `met1` — nơi nuôi sống hàng trăm standard cell của CPU 8-bit:

> **Câu hỏi mở 2:** *"Vậy gốc rễ vấn đề phải nằm ngay ở `met1`! Khi ta đặt Hard Macro đè xuống lõi Core, nó sẽ cắt ngang các ray nguồn ngang `met1` của standard cell. Liệu có cách nào đặt macro để không cắt dây `met1` nào không? Còn nếu bắt buộc bị cắt khiến một số standard cell mất nguồn, thì nhiệm vụ của ta là phải đục via từ `met4` xuyên qua macro (hoặc vòng qua một lớp metal trung gian) để cứu nguồn cho chúng, đúng không?"*

**Hai sự thật vật lý đã sửa lại hoàn toàn góc nhìn này của tôi:**
1. **Không thể tránh cắt `met1`, và TUYỆT ĐỐI KHÔNG CÓ CHUYỆN "đục via xuyên qua macro" xuống `met1`:**
   * Toàn bộ `124` hàng standard cell trải kín từ đáy (`y = 10.88 µm`) lên đỉnh Core (`y = 348.16 µm`) đều mang ray nguồn ngang `met1`. Đặt khối macro cao hơn `225 µm` ở đâu cũng chắc chắn cắt ngang hàng chục ray `met1`.
   * Quan trọng hơn: **không có bất kỳ standard cell nào được phép nằm dưới bụng macro** (cả bụng macro lẫn vành đệm `halo` đều là vùng cấm đặt cell), và lớp `OBS` phủ kín `met1`/`met2` bên trong macro cấm tiệt việc đục via xuyên qua vì sẽ chọc thẳng vào mạch transistor bên trong gây chập mạch (`DRC Short`).
2. **Bản chất thực sự không phải là *"bị cắt"*, mà là *"bị cô lập nguồn (Floating / Unpowered Rail)"*:**
   * Khi đặt macro vào giữa, một đường ray ngang `met1` bị chặt làm các đoạn thừa nằm ở **vùng đất trống BÊN NGOÀI macro** (nơi đặt standard cell CPU).
   * Vì các ray `met1` chạy ngang liên tục dọc từng hàng cell, nên trên **mỗi đoạn `met1` liên tục bên ngoài macro có đặt standard cell**, chỉ cần có **ít nhất `1` cặp sọc dọc `met4` (`VPWR` + `VGND`) rơi trúng vào chính dải đất trống đó** để thả via (`met4 → met3 → met2 → met1`) ngay ở vùng ngoài macro, là toàn bộ đoạn `met1` ấy đã được cấp điện hợp lệ về mặt kết nối! *(Tất nhiên `≥ 1` cặp là điều kiện cần tối thiểu để không mở mạch; còn để giảm sụt áp **IR Drop** trên lớp `met1` mỏng có điện trở cao thì các đoạn `met1` không nên kéo quá dài mà thiếu cọc cấp nguồn).*

```text
  met5  ═══════════  (Ngang — đi thoải mái trên nóc macro)
  met4  ║   ║   ║    (Dọc   — cấp nguồn xuống met1 ở NGOÀI macro & xuống met2 ở TRÊN NÓC macro)
  met3  ───────────  (Ngang — dùng pad nối trung gian cho via chồng tầng)
  met2  [███████]    ← LÒNG MACRO: OBS + PIN vdd/vss của chính SRAM (via cấp nguồn SRAM DỪNG TẠI ĐÂY)
  met1  ─[█████]─    ← NGOÀI MACRO: ray nguồn Standard Cell | TRONG MACRO: OBS (CẤM ĐÂM XUỐNG)
```

---

### 4.3. Chặng tư duy 3: Bài toán hình học trục X — *"Chừa đất cả 2 bên"* hay *"Ép sát 1 biên để triệt tiêu khe chết"*?

Nắm được quy luật `≥ 1` cặp `met4` cho mỗi đoạn `met1` bên ngoài macro, giải pháp đầu tiên nảy ra trong đầu tôi rất tự nhiên:

> **Câu hỏi mở 3:** *"Nếu vậy thì ta đừng đặt macro sát mép trái quá! Cứ dịch macro sang phải một chút, chừa ra ở mép trái một khoảng đủ rộng để đón trọn cặp `met4` đầu tiên (`k = 0` tại `19.72 – 24.62 µm`), như thế thì cả bên trái lẫn bên phải macro đều có `met4` thả via xuống `met1` — cả hai bên đều có điện!"*

**Đối chiếu trực tiếp với bảng tọa độ thực đo ở Mục 4.1, một sự đánh đổi cực lớn lập tức lộ diện:**
* Nếu macro đặt ngang (`W = 261.72 µm`) trong Core rộng `348.68 µm`, tổng quỹ đất ngang thừa ra chỉ đúng **`86.96 µm`**.
* Chừa đất ở bên trái để vượt qua cặp `k = 0` (`24.62 µm`), cộng thêm bề rộng `261.72 µm` và `2 × halo`, mép phải vùng cấm lập tức tiến sát (thậm chí đè lên) cặp `met4` cuối cùng `k = 6` (`319.72 µm`) → **rủi ro cứu được bên trái lại làm mất nguồn bên phải**, đồng thời **chẻ vụn `86.96 µm` đất sống của CPU thành 2 khe hẹp kẹp hai bên sườn macro**, buộc dây tín hiệu CPU phải chạy vòng qua bụng macro.
* Từ đó, tôi lật ngược điều kiện ban đầu theo tư duy Floorplan thực chiến: *"Điều kiện là mọi đoạn `met1` **có đặt standard cell** phải có `≥ 1` cặp `met4`."* Vậy nếu **dồn hẳn macro ép sát về một biên Core** sao cho vùng cấm (`macro + halo`) chạm khít mép biên, không còn khe hở nào cho standard cell lọt vào phía đó thì sao?
  * **Phía bị ép sát:** Triệt tiêu hoàn toàn vùng đặt cell → không còn đoạn `met1` thừa nào bị cô lập.
  * **Phía còn lại:** Gom trọn toàn bộ đất trống thành **một mảng liền mạch rộng lớn**, dư sức đón các cặp `met4` cấp nguồn cho `met1` và tập trung gọn CPU vào một khối!
  * **Cái bẫy vi mô cần ghi nhớ suốt đời:** Ở mỗi bên mép macro chỉ có đúng **2 vùng an toàn** (chạm khít biên Core `0 µm` khe đặt cell, HOẶC mở rộng đủ chứa trọn ít nhất `1` cặp `met4`) và **1 vùng chết ở giữa** — đó là **"khe lỡ cỡ"** chỉ rộng vài µm bên ngoài `halo`: đủ rộng để chứa vài `site` (`0.46 µm`) sinh ra ray `met1`, nhưng lại chứa **`0` cặp `met4`**, dẫn tới mất nguồn ngay tại khe siêu hẹp đó!

---

### 4.4. Chặng tư duy 4: Giải mã 8 hướng đặt & cú phản biện 3D về `met2`, `met1`, `met3` và lỗ Via

Sau khi nhìn rõ bài toán nguồn `met1` cho CPU, tôi quay sang câu hỏi tiếp theo về **xoay hướng macro** (liệu xoay đứng `225.68 × 261.72 µm` để mở rộng đất trục X lên `123.00 µm` có lợi hơn không?) — và lập tức chạm tới câu hỏi về **hệ 8 hướng đặt trong LEF**:

> **Câu hỏi mở 4:** *"Tôi nghĩ xoay một khối chữ nhật trên mặt phẳng chip chỉ có 4 hướng cơ bản `N, W, S, E` — tại sao dòng `SYMMETRY X Y R90 ;` trong `.lef` lại cho phép tới **8 hướng đặt**? Phép lật gương là lật úp 3D hay xoay tròn? Và quan trọng nhất: khi xoay macro đi `90°`, các lớp bên trong như `met2` (và `met1`) có xoay theo không?"*

#### Khảo sát thực địa 2: Hệ 8 Hướng Đặt Hard Macro (LEF / OpenDB Orientations) trên layout thật OpenROAD

Trong hệ tọa độ LEF / OpenDB, 8 hướng hợp lệ của `sram22_256x8m8w1` chia làm 2 nhóm phép biến đổi đối xứng trên mặt phẳng chip:
1. **Nhóm 1 — 4 phép xoay phẳng `+90°` ngược chiều kim đồng hồ (`N`, `W`, `S`, `E`):** Xoay góc `0°` (`R0`), `+90°` (`R90`), `+180°` (`R180`), `+270°` (`R270`). Các phép xoay `W` và `E` hoán đổi kích thước (`261.72 × 225.68` $\rightarrow$ `225.68 × 261.72 µm`) đồng thời xoay phương thanh nguồn `met2` nội bộ từ **Ngang** sang **Dọc**.
2. **Nhóm 2 — 4 phép lật gương trục Y (`N → FN`) rồi xoay `+90°` (`FN`, `FE`, `FS`, `FW`):** Phép lật gương trong LEF/OpenDB là **phép phản chiếu phẳng 2D trên từng lớp mặt nạ quang khắc** (KHÔNG phải lật úp 3D làm đảo thứ tự chồng tầng kim loại — `met1` vẫn ở dưới, `met2` vẫn ở trên). Giá trị lớn nhất của nó là **giữ nguyên cạnh chứa `36` chân tín hiệu** nhưng **hoán đổi hoàn toàn thứ tự hai cụm chân Trái ↔ Phải** (`12` chân `Addr/Ctrl` vs `24` chân `Data/Mask`) để triệt tiêu bắt chéo dây (*routing crossing*).

| Hướng Đặt | Mã OpenDB / LEF | Kích Thước `W × H` (µm) | Cạnh Chứa 36 Chân Tín Hiệu (Thứ Tự Cụm Chân) | Hướng Ray Nguồn `met2` | Vị Trí Góc `Origin (0, 0)` |
| :---: | :---: | :---: | :--- | :---: | :---: |
| **`N`** | `R0` | `261.72 × 225.68` | **Cạnh Đáy** (`Addr/Ctrl` trái $\rightarrow$ `Data/Mask` phải) | Ngang | Dưới – Trái |
| **`W`** | `R90` | `225.68 × 261.72` | **Cạnh Phải** (`Addr/Ctrl` dưới $\rightarrow$ `Data/Mask` trên) | Dọc | Dưới – Phải |
| **`S`** | `R180` | `261.72 × 225.68` | **Cạnh Đỉnh** (`Data/Mask` trái $\rightarrow$ `Addr/Ctrl` phải) | Ngang | Trên – Phải |
| **`E`** | `R270` | `225.68 × 261.72` | **Cạnh Trái** (`Addr/Ctrl` trên $\rightarrow$ `Data/Mask` dưới) | Dọc | Trên – Trái |
| **`FN`** | `MY` | `261.72 × 225.68` | **Cạnh Đáy** (`Data/Mask` trái $\rightarrow$ `Addr/Ctrl` phải) | Ngang | Dưới – Phải |
| **`FE`** | `MYR90` | `225.68 × 261.72` | **Cạnh Phải** (`Addr/Ctrl` trên $\rightarrow$ `Data/Mask` dưới) | Dọc | Trên – Phải |
| **`FS`** | `MX` | `261.72 × 225.68` | **Cạnh Đỉnh** (`Addr/Ctrl` trái $\rightarrow$ `Data/Mask` phải) | Ngang | Trên – Trái |
| **`FW`** | `MXR90` | `225.68 × 261.72` | **Cạnh Trái** (`Data/Mask` trên $\rightarrow$ `Addr/Ctrl` dưới) | Dọc | Dưới – Trái |

![So sánh hướng đặt Hard Macro sram22_256x8m8w1: N (R0) vs. Lật gương FN (MY) trích từ OpenROAD](./images/sram_flip_comparison_openroad_annotated.png)

* **Hình 3:** *Đối chiếu trực tiếp từ OpenROAD giữa hướng `N (R0)` và hướng lật gương ngang `FN (MY)` trên `sram22_256x8m8w1` (`261.72 × 225.68 µm`, `36` chân tín hiệu `met1` dọc cạnh đáy). Phép lật gương trục Y dịch chuyển `Origin (0, 0)` từ góc Dưới–Trái sang Dưới–Phải và đảo ngược vị trí 2 cụm chân: `Addr/Ctrl` (12 chân cam) và `Data/Mask` (24 chân xanh) từ `(65.9–124.4 | 163.3–240.4 µm)` sang `(21.4–98.4 | 137.3–195.8 µm)`.*

![Bảng tổng kết 8 hướng đặt Hard Macro trên layout thật OpenROAD](./images/sram_8_orientations_summary_openroad.png)

* **Hình 4:** *Bảng tổng kết `2 × 4` toàn bộ 8 hướng đặt Hard Macro (`N`, `W`, `S`, `E` và `FN`, `FE`, `FS`, `FW`) trích xuất từ layout OpenROAD thật của `sram22_256x8m8w1`, minh họa rõ vị trí `Origin (0, 0)`, cạnh chứa cụm chân cam (`Addr/Ctrl`) / xanh (`Data/Mask`) và phương ray nguồn `met2` (Ngang ở cột 1 & 3, Dọc ở cột 2 & 4).*
* **Video hoạt ảnh minh họa trực quan (1080p60):** Xem diễn hoạt phép xoay 2D và lật gương trên layout thật tại [hardmacro_8_orientations_real_openroad_3b1b.mp4](videos/hardmacro_8_orientations_real_openroad_3b1b.mp4) (`1920×1080`, `60 fps`, thời lượng `32.27s`).

#### Hai cú phản biện vật lý then chốt từ Hình 4 & Video 8 hướng

1. **`met2` đúc cứng bên trong macro vs. `met1` bên ngoài macro:**
   * Các thanh nguồn xanh lá `met2` (và `met1` nội bộ) **chính là một phần đúc cứng bên trong viên gạch Hard Macro (`.gds`)**. Do đó, khi xoay macro `90°` (`N → W`), **ray nguồn `met2` của SRAM bắt buộc xoay từ Ngang sang Dọc**, trong khi lưới PDN `met4` (dọc) và `met5` (ngang) thuộc tầng chip bên ngoài nên **luôn giữ nguyên phương cố định**.
   * Còn ray nguồn `met1` của standard cell nằm **ở vùng đất trống bên ngoài macro** (thuộc tầng chip) nên **không hề xoay theo macro**. Trong khi đó, `met1` bên trong ruột SRAM đã được nối cứng sẵn lên `met2` bởi tác giả macro — lưới `met4` bên ngoài **không nối xuống `met1` trong macro**, mà chỉ cần thả via dừng đúng ở **chân `PIN vdd/vss` trên lớp `met2` của SRAM**!
2. **Tháo nút thắt về lỗ Via — *"Nếu để `met2` của SRAM nằm ngang thì nó vô tình song song với quy ước `met3` ngang — vậy chẳng phải việc thả via `met2 ↔ met3` là bất khả thi sao?"***
   * Về mặt vật lý bán dẫn, lỗ via là trụ kim loại đâm thẳng đứng theo trục Z. Xưởng đúc **KHÔNG hề cấm** hai lớp song song đục via với nhau — điều kiện vật lý duy nhất là có đủ **diện tích chồng phủ (`overlap area`)** đạt chuẩn DRC.
   * Quan trọng hơn nữa: trong lưới nguồn PDN của chip, **không hề có đường sọc nguồn `met3` nào chạy dài**! Tại mỗi giao điểm chữ thập **`+`** giữa sọc dọc **`met4`** (trên nóc) và thanh ngang **`met2`** (của SRAM), công cụ PDN chỉ đặt một **miếng đệm vuông nhỏ (`via landing pad`) trên lớp `met3`** ngay tại giao điểm đó để nối cột via chồng tầng (`met4 → via3 → pad met3 → via2 → met2`).
   * Lý do thực sự ta ưu tiên **`met2` vuông góc với `met4`** không phải vì "luật cấm song song", mà vì **tính chắc chắn về hình học giao cắt**: hai hệ đường vuông góc (`met4` dọc $\perp$ `met2` ngang) đảm bảo **100% cắt nhau tại hàng trăm giao điểm chữ thập `+`** bất kể dịch chuyển tọa độ, cho rất nhiều cọc via song song và điện trở nguồn thấp — thay vì để `met2` dọc song song với `met4` (có nguy cơ lệch khe không trùng pha hoặc phải bám lên chỉ `3` cặp `met5` ngang rất thưa và chồng tầng via dài hơn).

---

### 4.5. Chặng tư duy 5: Chốt Quyết định Kiến trúc số 1 & Điểm xuất phát cho thực nghiệm

Sau toàn bộ chuỗi tự vấn, khảo sát thực địa trên OpenROAD và kiểm chứng bản chất vật lý từ `met1` lên tới `met5`, tôi đi đến **Quyết định thiết kế đầu tiên có đầy đủ cơ sở vật lý**:

* **Quyết định số 1 (Khóa nhóm hướng đặt):** Chọn nhóm hướng xoay sao cho **ray nguồn `met2` của Hard Macro vuông góc với sọc dọc `met4`** (tức `met2` nằm **Ngang**).
* **Hệ quả định lượng:** Thu gọn ngay không gian tìm kiếm từ `8` hướng xuống còn đúng **4 ứng viên: `{N, S, FN, FS}`** với kích thước cố định **`261.72 × 225.68 µm`**, để lại quỹ đất trống trong Core là **`86.96 µm` theo trục ngang X** và **`111.60 µm` theo trục dọc Y**.
* **Hai câu hỏi mở dẫn sang Phần V để hoàn thiện Spec Thí nghiệm 1:**
  1. Dựa trên quy luật **ép sát biên triệt tiêu khe lỡ cỡ** (Mục 4.3) và khoảng trống dọc `111.60 µm` lớn hơn ngang `86.96 µm`, nên chốt tọa độ `(X, Y)` ép về **góc nào** trong Core (và kết hợp với giá trị `halo` như thế nào)?
  2. Trong 4 ứng viên **`{N, S, FN, FS}`**, chọn đúng hướng nào để cạnh chứa **`36` chân tín hiệu** (cùng thứ tự cụm chân `Addr/Ctrl` vs `Data`) đối mặt thuận lợi nhất với vùng đất đặt standard cell CPU và hệ chân I/O của chip?

---

## PHẦN V: TRIỂN KHAI THỰC NGHIỆM, ĐO ĐẠC & NGHIỆM THU — THÍ NGHIỆM 1 (`FS @ (15, 20)`)

### 5.1. Hoàn Thiện Mạch Tư Duy Mở (Chặng 6 – 7): Chốt Bố Cục Hard Macro `(15, 20, FS)` & Kiểm Chứng Tiền-Flow

Nối tiếp **2 câu hỏi mở** còn bỏ ngỏ ở cuối Mục 4.5 sau khi đã khóa nhóm hướng ngang `{N, S, FN, FS}` (`261.72 × 225.68 µm`), tôi tiếp tục tự chất vấn ngược lại chính các giả định của mình để hoàn thiện bố cục đặt Hard Macro trước khi bấm chạy flow:

#### Chặng tư duy 6: Phản biện giả định *"Đặt Trên hay đặt Dưới như nhau?"* qua thông số I/O & `Halo`

Ban đầu, khi nhìn thấy mảng trống dọc `111.60 µm` trải đều phía đối diện macro, phản xạ tự nhiên của tôi là **chọn đặt macro ở góc Dưới–Trái** với nhận định sơ bộ rằng *"đặt trên hay đặt dưới chắc không ảnh hưởng gì tới standard cell"*. Tuy nhiên, ngay lập tức tôi tự chặn lại bằng một câu hỏi mở để kiểm chứng giả định chưa đo này:

> **Câu hỏi mở 5:** *"Liệu đặt Hard Macro ở nửa Trên hay nửa Dưới Core có thực sự giống nhau hoàn toàn không? Nếu các chân I/O ngoài biên chip bị khóa cố định ở một cạnh (giống khung TinyTapeout ở bản ROM trước) thì đặt macro chắn ngay trước cạnh đó sẽ buộc dây nối từ CPU phải vòng qua lưng macro — vậy cấu hình I/O và `halo` thực tế của `dj8_sram_top` đang được thiết lập như thế nào?"*

**Khảo sát thực địa 3 (Tra cứu khách quan từ `src/top_sram.v` & `config.json` / `resolved.json`):**
* **Hệ thống chân I/O (`44` chân tín hiệu):** `ui_in[7:0]`, `uo_out[7:0]`, `uio_in[7:0]`, `uio_out[7:0]`, `uio_oe[7:0]`, `ena`, `clk`, `rst_n`, `prog_en`. Dự án **không dùng** khung khóa chân TinyTapeout (`FP_DEF_TEMPLATE` & `IO_PIN_ORDER_CFG` để trống) mà chạy chế độ **`IO_PIN_PLACEMENT_MODE = "matching"`** (`met2` cho cạnh Đáy/Đỉnh, `met3` cho cạnh Trái/Phải) — công cụ OpenROAD sẽ tự đặt các chân I/O trên cạnh gần nhất với standard cell CPU kết nối tới chúng.
* **Vành đệm bảo vệ mặc định:** `FP_MACRO_HORIZONTAL_HALO = FP_MACRO_VERTICAL_HALO = 10 µm` (đồng bộ với `PDN_*_HALO = 10 µm`).
* **Kết luận mở khóa Chặng 6:** Nhờ chế độ I/O `"matching"` tự do 4 cạnh kết hợp lưới dọc `met4` đều suốt chiều cao Core, việc đặt macro ở nửa Dưới (CPU ở nửa Trên) hay nửa Trên (CPU ở nửa Dưới) là **hoàn toàn đối xứng về mặt I/O và nguồn**. Giả định ban đầu được chứng minh bằng dữ kiện thật $\rightarrow$ tôi chốt **đặt ở góc Dưới–Trái**, lập tức loại `N` và `FN` (chân quay xuống vách đáy), chỉ còn đúng **2 ứng viên có 36 chân quay lên Đỉnh: `S (R180)` và `FS (MX)`**.

---

#### Chặng tư duy 7: Tính tọa độ triệt sạch khe hở `(15, 20)` & Câu hỏi *"Khối Địa chỉ / Dữ liệu CPU nằm ở đâu?"*

1. **Khóa tọa độ `(x_macro = 15, y_macro = 20)` µm bằng số học biên Core + `Halo`:**
   Từ tọa độ biên Core `(5.52, 10.88) – (354.20, 348.16) µm` và `halo = 10 µm`, để áp dụng triệt để quy luật **xóa sạch khe lỡ cỡ** (Mục 4.3), tôi chọn **`(15, 20)`**:
   * **Mép Trái (`halo`):** `15.0 - 10.0 = 5.00 µm < 5.52 µm` $\rightarrow$ trùm kín biên trái Core (**`0.00 µm` khe hở**).
   * **Mép Dưới (`halo`):** `20.0 - 10.0 = 10.00 µm < 10.88 µm` $\rightarrow$ trùm kín biên dưới Core (**`0.00 µm` khe hở**).
   * **Mặt bằng CPU chữ L ngược (`┐`):** Toàn bộ phần đất trống gom liền thành **Mảng Trên cao `92.48 µm`** (`34` hàng, ăn đủ cả 7 cặp `met4`) nối thông sang **Dải Phải rộng `67.16 µm`** ôm trọn cặp `met4` **`k = 6`** (`319.72–324.62 µm`) nằm đúng chính giữa!

2. **Chốt hướng `FS (MX)` trước câu hỏi về bố trí logic CPU:**
   > **Câu hỏi mở 6:** *"Giữa `S` (`24` chân `Data` bên Trái, `12` chân `Addr/Ctrl` bên Phải) và `FS` (`12` chân `Addr/Ctrl` bên Trái, `24` chân `Data` bên Phải), quyết định chọn bản gốc hay bản lật gương chẳng phải phải phụ thuộc vào vị trí khối Địa chỉ và khối Dữ liệu của CPU trong Core hay sao?"*

   * **Điểm vỡ lẽ cốt lõi (Phân biệt Soft Logic ở Thí nghiệm 1 với Hard Macro ở Thí nghiệm 2):** Trong Thí nghiệm 1, CPU 8-bit vẫn là **standard cell mềm** chưa bị đóng cứng vị trí — thuật toán Global Placement chạy *sau* khi khóa SRAM sẽ tự hút cụm logic Địa chỉ (`PC`/`FSM`) và cụm Dữ liệu (`ALU`/`RegFile`) về đứng thẳng trước đúng cụm chân tương ứng của SRAM! *(Ngược lại, ở Thí nghiệm 2 khi `cpu_core` trở thành Hard Macro cố định, ta mới bắt buộc tra tọa độ chân cứng của nó để chọn lật gương tránh bắt chéo bus.)*
   * Xét hình học bất đối xứng của vùng **chữ L ngược**, phía **Phải** là ngã ba thoáng rộng nhất (nối Mảng Trên với Dải Phải), nên tôi chốt hướng **`FS (MX)`** để đưa cụm **`24` chân `Data/Mask`** (đông dây gấp đôi `Addr/Ctrl`) hướng về ngã ba thoáng nhất này.

3. **Tự xây dựng Bộ Tiêu chí Nghiệm thu & Kiểm chứng Tiền-Flow (`floorplan_check.py`):**
   Trước khi chạy toàn trình, tôi khóa **6 tiêu chí nghiệm thu** gồm **3 tiêu chí vật lý cốt lõi tự đặt ra** (nguồn `met1`/IR Drop cho standard cell, nguồn `met2` cho `u_sram`, `0` cell lọt khe Trái/Dưới) bổ sung **3 tiêu chí Signoff** (DRC/LVS/Antenna, Routing/Pin Access `36/36`, Post-PnR STA Hold/Setup & $f_{\max}$). Kết quả chạy tiền-flow xác nhận cấu hình **`(15, 20, FS)` đạt sạch `4/4` hạng mục, `0` cảnh báo**:
   ```text
   Die 360 x 360; core x 5.52..354.20, y 10.88..348.16
   u_sram FS (MX) tại (15, 20) -> khung x 15.00..276.72, y 20.00..245.68
   [A] OK: macro nằm trong core
       hàng bị cắt: y 10.88..255.68 (90 hàng)
   [B] đoạn phải: x 287.04..354.20 (rộng 67.16 µm)
        VPWR: OK  strap 319.72..321.32
        VGND: OK  strap 323.02..324.62
   [C] pin ở mép trên; trước mặt pin còn 102.5 µm tới mép core
   [D] rail met2 của SRAM chạy NGANG -> strap met4 core nối thẳng xuống; 6 cặp met4 đi qua macro

   KẾT LUẬN: đạt, có thể chạy flow.
   ```

---

### 5.2. Kết Quả Chạy Toàn Trình LibreLane (`80/80` bước) & Bảng Nghiệm Thu 6 Tiêu Chí Signoff

Triển khai toàn trình LibreLane (`ghcr.io/librelane/librelane:3.0.14`, `Classic`, `sky130A / sky130_fd_sc_hd`, `config_sram_FS_15_20.json`) qua 2 chặng (`runs/FS_15_20` đến `OpenROAD.IRDropReport` $\rightarrow$ kiểm tra pin/stub $\rightarrow$ `runs/FS_15_20-signoff` hoàn tất `80/80` bước). Đối chiếu đầy đủ **6 hạng mục nghiệm thu** (3 tiêu chí vật lý cốt lõi của Design Owner + 3 tiêu chí Signoff):

| # | Hạng Mục Nghiệm Thu | Số Liệu Thực Đo Từ `runs/FS_15_20-signoff` | Kết Luận |
| :-: | :--- | :--- | :-: |
| **1** | **Nguồn Standard Cell (`met1` & IR Drop)** | • `PSM-0040`: **`100%` shape trên `VPWR` và `VGND` kết nối đầy đủ** (`0` cell mất nguồn).<br/>• `VPWR` (`1.80 V`): Worst IR drop = **`0.145 mV` (`0.01%`)**, Avg = `0.0125 mV`.<br/>• `VGND` (`0.00 V`): Worst IR drop = **`1.45 mV` (`0.08%`)**, Avg = `0.0276 mV`. | **PASS** |
| **2** | **Nguồn Hard Macro `u_sram` (`met2`)** | • **`1,218` via PDN** đóng trong vùng macro (`met4 → met2`), **`0` via lệch pin / sai net**.<br/>• Thông mạch hoàn toàn `VPWR/VGND ↔ vdd/vss` qua Netgen LVS. | **PASS** |
| **3** | **Khe hở mép Trái & mép Dưới** | • Quét toàn bộ `870` logic cell + `4,554` physical cell (`fill`/`decap`/`tap`) trong DEF cuối:<br/>• Khe Trái (`x < 15.00 µm`): **`0`** cell · Khe Dưới (`y < 20.00 µm`): **`0`** cell. | **PASS** |
| **4** | **Signoff Vật lý (DRC / LVS / Antenna)** | • **Detailed Routing DRC:** **`0`** · **KLayout DRC (trên GDS thật):** **`0`** · **Antenna:** **`0`**.<br/>• **Netgen LVS:** **`0`** lỗi (`0` device/net/pin mismatch).<br/>• *(Ghi chú: `Magic DRC = 1,604` gồm `1,525` lỗi giả do đọc LEF abstract SRAM + `79` cảnh báo `nwell.4` — đã xác nhận sạch bằng `KLayout DRC = 0`.)* | **PASS** |
| **5** | **Tiếp cận chân & Định tuyến** | • **`36/36` chân tín hiệu SRAM** có chồng lấn thật (`0` pin hở, **`0` stub cần vá**).<br/>• Tổng dây: **`27,332 µm`** · Tổng via: **`6,693`** · `Utilization`: **`59.85%`** · Công suất (`tt`): **`2.288 mW`**. | **PASS** |
| **6** | **Post-PnR STA (Setup / Hold / $f_{\max}$)** | • **Hold WS (`min_ff_n40C_1v95`):** **`+0.049 ns`** (`0` vi phạm Hold ở cả 9 góc PVT).<br/>• **Setup WS (`nom_tt_025C_1v80`, `20 ns`):** **`+1.977 ns` (MET)**.<br/>• **Setup WS (`max_ss_100C_1v60`, `20 ns`):** **`-1.529 ns`** (`nom_ss`: `-1.445 ns`) trên **half-cycle path** (`clk'` `10 ns → 20 ns`) $\Rightarrow$ $T_{\min} \approx 23.1\text{ ns}$ (**$f_{\max} \approx 43.3\text{ MHz}$**, vượt xa mức silicon-proven `25 MHz` của SRAM).<br/>• *(Ghi nhận thêm `40` cảnh báo `Max Slew / Max Cap` ở góc chậm `ss` cần lưu tâm nếu tối ưu sâu hơn.)* | **PASS Hold** · **$f_{\max} \approx 43.3\text{ MHz}$** |

---

### 5.3. Minh Chứng Trực Quan Trên OpenROAD GUI

![Minh chứng mở trực tiếp layout FS_15_20 trên cửa sổ OpenROAD GUI](./images/fs_15_20_openroad_gui_proof.png)

* **Hình 5:** *Minh chứng trực tiếp trên cửa sổ OpenROAD GUI (`dj8_sram_top.odb`, run `FS_15_20-signoff`) xác nhận đã gán thành công khối Hard Macro `u_sram` hướng `FS (MX)` tại tọa độ `(15, 20)` lên lõi Core `360 × 360 µm`, hoàn thiện đầy đủ Placement, CTS, PDN và Detailed Routing.*

![Toàn cảnh chip FS_15_20 sau Detailed Routing trên ảnh OpenROAD GUI trực tiếp](./images/fs_15_20_full_layout_openroad_annotated.png)

* **Hình 6:** *Bản đồ toàn cảnh chip `FS_15_20` sau Detailed Routing (trích trực tiếp từ ảnh chụp sắc nét trên OpenROAD GUI), làm nổi bật vùng đặt CPU hình **chữ L ngược** (Mảng Trên `92.48 µm` + Dải Phải `67.16 µm`), xác nhận trực quan **`0` cell lọt khe Trái/Dưới**, và phân bố thực tế `44` chân I/O chế độ `"matching"`: **`27` chân hoạt động ở Cạnh Trên (`61.4%`)**, **`8` chân `uio_oe` ở Cạnh Phải (`18.2%`)**, **`9` chân đầu vào không dùng (`ena`, `uio_in[7:0]`) gom gọn ở góc Dưới–Trái (`20.5%`)**, và **`0` chân ở Cạnh Trái**.*

![Kiểm chứng chi tiết lưới PDN thuần và cận cảnh 36 chân tín hiệu cạnh đỉnh u_sram](./images/fs_15_20_pdn_and_pins_zoom_annotated.png)

* **Hình 7:** *Hai góc phóng to kiểm chứng chuyên sâu từ OpenROAD ODB `FS_15_20`: **Khung (A)** (lớp PDN thuần, ẩn signal/clock) cho thấy các cặp dọc `met4` đóng via thẳng xuống thanh ngang xanh lá `met2` của `u_sram`, còn cặp `k = 6` (`319.72–324.62 µm`) nằm đúng tâm Dải Phải nuôi đều toàn bộ ray ngang `met1`; **Khung (B)** (ẩn `met5/via4`) phóng to cạnh Đỉnh `u_sram` (`y ≈ 245.5 µm`) nơi `12` chân `Addr/Ctrl` bên Trái và `24` chân `Data/Mask` bên Phải tỏa dây thẳng qua rãnh đen `halo 10 µm` lên vùng logic CPU phía trên.*

---

### 5.4. Chặng Tư Duy 8 & Mở Rộng DSE 4 Ứng Viên Góc Dưới–Trái (`{S, FS, W, FE}`) — Trả Lời Câu Hỏi 2 & Câu Hỏi 3

Sau khi hoàn tất cấu hình đầu tiên `(15, 20, FS)` sạch Signoff, khi đối chiếu trực diện với **Câu hỏi 2** (*đặt macro sát góc Dưới–Trái sao cho chiều dài dây dẫn ngắn nhất*) và **Câu hỏi 3** (*tần số clock chạy cao nhất đạt ở cấu hình nào*) trong đề bài Lab 4, tôi nhận ra một lỗ hổng quan trọng trong không gian tìm kiếm trước đó:

> **Câu hỏi mở 7:** *"Ban đầu tôi loại nhóm hướng đứng dọc (`W`, `FE`) vì lo ngại thanh `met2` dọc song song với `met4` không thể đóng via nguồn. Nhưng qua khảo sát `pdn_cpu_sram.tcl`, ta đã thấy công cụ có thể tự sinh thêm lưới **`met3` ngang trung gian** (`pitch = 40 µm`) trên nóc macro để nối `met4 → met3 → met2` sạch hoàn toàn! Vậy ngay tại góc Dưới–Trái `(15, 20)`, khi đặt macro đứng dọc (`225.68 × 261.72 µm`) để mở rộng Dải đất bên Phải trước mặt 36 chân lên tới **`103.50 µm`** (ôm trọn 2 cặp `met4` `k = 5, 6`), liệu cặp quay sang Phải (`W`, `FE`) có giúp cụm `Data`/`Addr` của CPU gom gọn hơn, giảm đan chéo dây và đánh bại cặp quay lên Đỉnh (`S`, `FS`) về cả **`Wirelength`** lẫn **$f_{\max}$** hay không?"*

**Cơ chế chọn tập ứng viên & Bộ 3 Tiêu chí kiểm thử chất lượng (DSE):**
* Tại góc Dưới–Trái `(15, 20)`, 4 hướng quay chân úp vào vách biên Dưới hoặc Trái (`N`, `FN`, `E`, `FW`) chắc chắn buộc dây vòng qua lưng macro nên bị loại; đúng **4 hướng quay mặt 36 chân ra vùng đặt CPU** được đưa vào ma trận đối đầu công bằng: **`S`**, **`FS`** *(chân lên Đỉnh, `met4 → met2`)* và **`W`**, **`FE`** *(chân sang Phải, `met4 → met3 → met2`)*.
* Kiểm chứng tiền-flow `floorplan_check.py` xác nhận cả 3 ứng viên bổ sung (`S`, `W`, `FE`) tại `(15, 20)` đều **PASS `4/4` hạng mục, `0` cảnh báo** (triệt sạch khe Trái/Dưới, đủ `met4` cho đoạn phải).
* Toàn bộ 4 cấu hình được chạy cùng một điều kiện (`360 × 360 µm`, `Halo = 10 µm`, `CLOCK_PERIOD = 20 ns`, full `80/80` bước Signoff) và đối chiếu trên **3 tiêu chí**: (1) **Tổng dây & độ gọn định tuyến**, (2) **Thời gian & tần số cực đại $f_{\max}$**, (3) **Độ sạch Vật lý & hiệu quả 2 cơ chế PDN**.

#### Bảng Đối Chiếu Thực Đo DSE 4 Ứng Viên Góc Dưới–Trái `(15, 20)`

| Tiêu Chí / Chỉ Số Thực Đo | **`S_15_20-signoff`** 🏆 | `FS_15_20-signoff` | `W_15_20-signoff` | `FE_15_20-signoff` |
| :--- | :---: | :---: | :---: | :---: |
| **Kích thước & Cạnh 36 chân** | `261.72×225.68` · **Đỉnh** (`Data` Trái / `Addr` Phải) | `261.72×225.68` · **Đỉnh** (`Addr` Trái / `Data` Phải) | `225.68×261.72` · **Phải** (`Addr` Dưới / `Data` Trên) | `225.68×261.72` · **Phải** (`Data` Dưới / `Addr` Trên) |
| **T1 · Tổng dây thật (`route__wirelength`)** | **`26,593 µm` 🏆** | `27,332 µm` (`+739`) | `27,523 µm` (`+930`) | `27,450 µm` (`+857`) |
| **T1 · Số via routing / Số cell chuẩn** | `6,494` / `1,556` | `6,693` / `1,565` | `6,546` / `1,513` | `6,460` / `1,507` |
| **T2 · Setup WS `max_ss_100C_1v60` (`20 ns`)** | **`-1.422 ns` 🏆** | `-1.529 ns` | `-1.596 ns` | `-1.748 ns` |
| **T2 · Setup WS `nom_ss_100C_1v60` (`20 ns`)** | **`-1.355 ns` 🏆** | `-1.445 ns` | `-1.506 ns` | `-1.658 ns` |
| **T2 · Setup WS `nom_tt_025C_1v80` (`20 ns`)** | **`+2.005 ns` 🏆** | `+1.977 ns` | `+1.970 ns` | `+1.833 ns` |
| **T2 · Setup TNS `max_ss` (ns)** | **`-48.74 ns` 🏆** | `-48.96 ns` | `-51.12 ns` | `-62.13 ns` |
| **T2 · Hold WS `min_ff_n40C_1v95` (ns)** | `+0.034 ns` (`0` vio) | **`+0.049 ns`** (`0` vio) | `+0.046 ns` (`0` vio) | `+0.039 ns` (`0` vio) |
| **T2 · $f_{\max}$ góc xấu nhất `max_ss` (half-cycle)** | **`43.78 MHz` 🏆** (`22.84 ns`) | `43.37 MHz` (`23.06 ns`) | `43.12 MHz` (`23.19 ns`) | `42.56 MHz` (`23.50 ns`) |
| **T3 · Cơ chế PDN & Via trên macro** | `met4→met2` · `1,204` via (`0` lệch) | `met4→met2` · `1,218` via (`0` lệch) | `met4→met3→met2` · `1,246` via (`0` lệch) | `met4→met3→met2` · `1,234` via (`0` lệch) |
| **T3 · Worst IR Drop (`VPWR` / `VGND`)** | `0.143 mV` (`0.01%`) / `1.26 mV` (`0.07%`) | `0.145 mV` (`0.01%`) / `1.45 mV` (`0.08%`) | `0.156 mV` (`0.01%`) / **`0.183 mV` (`0.01%`)** | `0.170 mV` (`0.01%`) / **`0.185 mV` (`0.01%`)** |
| **T3 · Sliver L/B · Pin · Stub vá** | `0/0` · `36/36` · `0` | `0/0` · `36/36` · `0` | `0/0` · `36/36` · `0` | `0/0` · `36/36` · `0` |
| **T3 · LVS / KLayout DRC / Routing DRC / Antenna** | **`0 / 0 / 0 / 0`** | **`0 / 0 / 0 / 0`** | **`0 / 0 / 0 / 0`** | **`0 / 0 / 0 / 0`** |
| **T3 · Tổng công suất (`power__total`, `tt`)** | `2.339 mW` | `2.288 mW` | **`2.221 mW`** | `2.246 mW` |

#### Minh Chứng Trực Tiếp Từ Giao Diện CTW SEMI (Hình 8 – Hình 10)

![Thẻ Summary CTW SEMI của cấu hình quán quân S_15_20-signoff](./images/ctwsemi_S_15_20_summary.png)

* **Hình 8:** *Ảnh chụp trực tiếp thẻ `Summary` từ CTW SEMI cho cấu hình quán quân **`S_15_20-signoff`**, chứng minh **`FINAL ROUTED WIRELENGTH = 26,593 µm`**, `WORST SETUP SLACK = -1.422 ns` (`max_ss_100C_1v60`), `WORST HOLD SLACK = +0.034 ns` (`min_ff_n40C_1v95`), `DRC ERRORS (ROUTING) = 0`, `DRC ERRORS (KLAYOUT) = 0`, `LVS ERRORS = 0` và `ANTENNA VIOLATIONS = 0`.*

![Bảng đối chiếu side-by-side 4 cấu hình góc Dưới-Trái trên CTW SEMI](./images/ctwsemi_dse4_summary_table.png)

* **Hình 9:** *Bảng đối chiếu tổng hợp `Summary (headline metrics, side by side)` cùng `Key configuration` chụp trực tiếp từ tab `Compare runs` trên CTW SEMI, xác nhận điều kiện thí nghiệm đồng nhất cho cả 4 ứng viên `FE`, `W`, `S`, `FS` tại góc Dưới–Trái `(15, 20)`.*

![Biểu đồ cột Comparison charts 4 cấu hình góc Dưới-Trái trên CTW SEMI](./images/ctwsemi_dse4_comparison_charts.png)

* **Hình 10:** *Bộ 8 biểu đồ cột `Comparison charts` chụp trực tiếp từ CTW SEMI, cho thấy trực quan **`S_15_20-signoff`** đạt đồng thời cột `Routing wirelength` ngắn nhất và cột `Worst setup slack` tốt nhất trong cả 4 ứng viên.*

#### Chốt Kết Luận Trả Lời Câu Hỏi 2 & Câu Hỏi 3 (Thí Nghiệm 1)

1. **Đáp án Câu hỏi 2 (Sát góc Dưới–Trái, hướng nào cho `Wirelength` ngắn nhất?):**
   * **Cấu hình thắng cuộc: `S (R180)` tại `(15, 20)` — `Wirelength = 26,593 µm`** (ngắn hơn `FS` `739 µm`, ngắn hơn `FE` `857 µm`, ngắn hơn `W` `930 µm`), đã chứng minh trực tiếp bằng ảnh chụp CTW SEMI (**Hình 8 – Hình 10**) với sạch Signoff `0/0/0/0`.
   * **Lý giải vật lý:** Mặc dù lưới `met3` trung gian giúp cặp hướng dọc (`W`, `FE`) đạt IR Drop `VGND` cực thấp (`0.01%`, giảm ~7 lần so với `0.07–0.08%`) và tăng mật độ via macro lên `1,234–1,246` via, nhưng hướng ngang **`S`** gom trọn logic CPU vào Mảng Trên rộng `348.68 × 92.48 µm` ngay phía trên `36` chân (tránh bị kéo dọc suốt `337 µm` như ở Dải Phải), đồng thời đặt cụm `24` chân `Data/Mask` dưới mảng phẳng rộng trên–trái và `12` chân `Addr/Ctrl` sát góc trên–phải giúp tối thiểu hóa cả dây nội bộ CPU lẫn dây nối SRAM.
2. **Đáp án Câu hỏi 3 (Tần số Clock chạy cao nhất là bao nhiêu? Đạt ở cấu hình nào?):**
   * **Cấu hình đạt clock cao nhất: chính là `S (R180)` tại `(15, 20)`.**
   * **Kiểm chứng trực tiếp bằng OpenSTA period sweep** trên `runs/S_15_20-signoff` tại góc PVT xấu nhất **`max_ss_100C_1v60`**:
     * `T = 20.00 ns (50.00 MHz)` $\rightarrow$ `WS = -1.42 ns` · `T = 22.80 ns (43.86 MHz)` $\rightarrow$ `WS = -0.02 ns`
     * **`T = 22.90 ns (43.67 MHz)` $\rightarrow$ `WS = +0.03 ns` (MET!)**
     * **Ngưỡng tần số cực đại thực đo:** **$T_{\min} = 22.84\text{ ns} \Rightarrow f_{\max}(\text{max\_ss\_100C\_1v60}) = 43.78\text{ MHz}$** *(tại góc `nom_ss`: `~44.0 MHz`; tại góc `nom_tt`: pass vượt `50 MHz` với slack `+2.005 ns`)*.
   * **Bản chất đường tới hạn (mở cầu sang Thí nghiệm 2):** Đường tới hạn của `S_15_20` là **`_1200_/Q (ir) → uio_out[7]`** (half-cycle path `clk' 10 ns → 20 ns`) — nằm hoàn toàn trong tổ hợp logic CPU, **không đi qua SRAM**, khẳng định tốc độ trần bị giới hạn bởi logic CPU chứ không phải tốc độ truy cập bộ nhớ.

---

## PHẦN VI: CHẶNG 3 — THÍ NGHIỆM 2: TỰ ĐÓNG GÓI HARD MACRO `cpu_core` & TÍCH HỢP HỆ THỐNG PHÂN CẤP 2 MACRO

### 6.1. Tổng Quan Chặng 3 (Stage Overview) & Đầu Bài Khách Hàng (Client Brief)

#### 1. Bốn trụ cột tổng quan của Chặng 3
* **Nhiệm vụ chặng:** Tự tách và đóng gói riêng phần logic số của CPU thành một **Hard Macro chuẩn Signoff (`cpu_core`)** xuất đủ bộ tệp giao tiếp (`.lef`, `.gds`, `.vh`, `.lib` 3 góc PVT), sau đó tích hợp hệ thống phân cấp cấp Top (`dj8_sram_top`) gồm **2 Hard Macro đặt cạnh nhau (`u_sram` + `u_cpu_core`)**.
* **Lý do cần công cụ & thực hiện chặng này:** Ở quy mô SoC doanh nghiệp (hàng triệu đến hàng chục triệu cổng), không thể chạy PnR phẳng toàn chip trong một lần. Kỹ sư Physical Design bắt buộc phải làm chủ **luồng thiết kế phân cấp từ dưới lên (Bottom-Up Hierarchical Flow)** — tự đóng cứng từng khối con thành Hard Macro sạch trước khi đưa lên ghép nối ở cấp Top.
* **Liên kết Chặng 2 (Đã có gì & Đang thiếu gì):** Ở Chặng 2 (Thí nghiệm 1), tôi đã làm chủ việc giải phẫu bộ 5 tệp Hard Macro, thiết lập tọa độ/halo, nối nguồn PDN cho 1 macro đi nhận từ bên ngoài (`u_sram`, nguồn trên `met2`), thực hiện DSE 4 hướng mặt thoáng sạch Signoff và phát hiện nút thắt timing nằm ngay trong logic CPU. Khuyết thiếu cuối cùng của Lab 4 là kỹ năng **tự xuất xưởng một Hard Macro đạt chuẩn Signoff từ RTL** và xử lý **cấp nguồn PDN + ghép nối đa-Macro có cấu trúc tầng kim loại khác nhau**.
* **Mục tiêu đầu ra:** Làm chủ trọn vẹn chu trình **tạo Hard Macro `cpu_core` → tích hợp Top 2 Macro** sạch Signoff và giải thích tường tận bản chất vật lý kết nối lưới nguồn lẫn giới hạn xung nhịp của hệ phân cấp.

#### 2. Yêu cầu Khách hàng (Client Brief — 3 thành phần)
1. **Mục đích (Objective):**
   * **Pha A (Đúc Macro `cpu_core`):** Chạy PnR độc lập riêng khối logic CPU (`cpu_core`), đóng sạch Timing/DRC/LVS và xuất bộ tệp Hard Macro chuẩn (`.lef`, `.gds`, `.vh`, `.lib` tại 3 góc `tt / ss / ff`).
   * **Pha B (Tích hợp Top 2 Macro):** Ghép `u_sram` và `u_cpu_core` vào thiết kế phân cấp `dj8_sram_top` sạch Signoff, từ đó trả lời 2 câu hỏi nghiệm thu:
     * **Câu hỏi 1 (TN2):** Hệ thống 2 Hard Macro chạy được ở **tần số clock cao nhất là bao nhiêu**?
     * **Câu hỏi 2 (TN2):** **Giải thích cách nối lưới nguồn của macro `cpu_core` vào Die cấp Top** (tại sao nó khác với cách nối vào `u_sram`)?
2. **Ràng buộc & Tài nguyên hiện có (Constraints & Resources):**
   * Toolchain LibreLane `3.0.14` (`sky130A / sky130_fd_sc_hd`), không gian làm việc `cpu8bit_sram_lab` trên WSL, mã RTL `cpu_core.v` cùng khung kích thước Die cấp Top `600.0 × 360.0 µm` và `pdn_cpu_sram.tcl` trong đề bài Lab 4.
3. **Kết quả đo đạc nghiệm thu (Measurable Acceptance Deliverables):**
   * **Pha A (`cpu_core`):** Đạt sạch `Setup ≥ 0`, `Hold ≥ 0` (cả 9 góc PVT), `KLayout DRC = 0`, `LVS = 0`, `Antenna = 0` và đầy đủ bộ tệp Hard Macro chuẩn.
   * **Pha B (Top 2 Macro):** Sạch `LVS = 0`, `KLayout DRC = 0`, `Antenna = 0`, `Hold ≥ 0`, đo chính xác **$f_{\max}$ thực tế** kèm bằng chứng phân tích trực tiếp từ `cpu_core.lef` & OpenROAD về đường nối lưới nguồn PDN vào `u_cpu_core`.

---

### 6.2. Mạch Tư Duy Mở Khởi Phát Cho Thí Nghiệm 2 (Chặng Tư Duy 9)

Kết thúc Thí nghiệm 1 với một phát hiện tưởng chừng đơn giản — *đường tới hạn `_1200_/Q (ir) → uio_out[7]` nằm hoàn toàn trong tổ hợp logic CPU chứ không đi qua SRAM* — ngay trước khi bước sang Thí nghiệm 2, tôi tự đặt ra câu hỏi chuyển tiếp:

> **Câu hỏi mở 8:** *"Nếu nút thắt tốc độ không phải do SRAM gây ra, thì phát hiện đó thực sự mở ra điều gì khi ta bước sang Thí nghiệm 2?"*

**Ba hệ quả kiến trúc mở màn cho toàn bộ Thí nghiệm 2:**
1. **Luật sắt *"Clean Macro Before Top-Level"*:** Khi `cpu_core` đã được đóng gói thành Hard Macro (`.lef`, `.gds`, `.lib`), lên tới cấp chip Top nó trở thành một "khối bê tông đóng kín" — công cụ PnR cấp Top **không được phép mở ruột `cpu_core` ra sửa cổng hay tối ưu timing bên trong nữa**. Vì bệnh timing nằm ngay trong ruột `cpu_core`, nếu ta mang một khối `cpu_core` còn âm Setup đi đóng gói thì lên cấp Top chip sẽ chết timing vĩnh viễn. Do đó, **Pha A buộc phải đóng sạch timing ngay bên trong riêng `cpu_core` trước khi xuất xưởng**.
2. **Sức mạnh *"Chia để trị" (Divide & Conquer)*:** Chính vì đường tới hạn không dính tới SRAM, ta có thể cô lập riêng `cpu_core` ra một luồng chạy nhỏ, tối ưu cực nhanh mà không cần kéo cả khối SRAM lớn vào mỗi vòng lặp.
3. **Chuyển hình thái bài toán Floorplan:** Ở Thí nghiệm 1 là **`1` viên gạch cứng + hàng trăm standard cell mềm tự chảy** lấp đầy vùng chữ L ngược. Sang Thí nghiệm 2, cấp Top trở thành bài toán **`2` viên gạch cứng đặt cạnh nhau (`u_sram` + `u_cpu_core`)** — lúc này ngay cả chân tín hiệu và lưới nguồn nội bộ của `u_cpu_core` cũng đã bị đóng cứng!

Từ nhận thức đó, tôi đặt ra **3 câu hỏi mở dẫn đường** sẽ trực tiếp tự giải đáp bằng đo đạc thực nghiệm trong Pha A & Pha B:
* **Câu hỏi mở 9 (Khóa timing nội bộ cho `cpu_core`):** Dựa vào ngưỡng $T_{\min} \approx 22.84\text{ ns}$ đã đo ở Thí nghiệm 1, ta cần chọn `CLOCK_PERIOD` và ràng buộc như thế nào ở Pha A để khối `cpu_core` đạt sạch tuyệt đối `Setup ≥ 0`, `Hold ≥ 0`, `DRC = 0`, `LVS = 0` trước khi đóng gói?
* **Câu hỏi mở 10 (Cấu trúc nguồn của Hard Macro tự đúc):** `u_sram` nhận từ ngoài có thanh nguồn nằm ở `met2`; vậy `u_cpu_core` do chính LibreLane tự đúc ra sẽ có lưới nguồn nội bộ nằm ở những tầng kim loại nào, và ở cấp Top lưới PDN sẽ móc xuống `u_cpu_core` khác gì so với `u_sram`?
* **Câu hỏi mở 11 (Hiệu năng hệ phân cấp 2 Macro):** Khi ghép cứng 2 khối `u_sram` + `u_cpu_core` trên Die `600 × 360 µm` với các chân đã cố định sẵn trên biên mỗi khối, tần số clock cực đại $f_{\max}$ của hệ thống 2 Hard Macro sẽ thay đổi như thế nào so với Thí nghiệm 1?

---

### 6.3. Pha A — Đúc Hard Macro `cpu_core` & Khép Sạch Vi Phạm Setup (`30 ns` + Đòn Bẩy 1)

Tách riêng mã nguồn `src/cpu_core.v` (bổ sung dòng `module cpu_core (` bị thiếu trong tài liệu Lab 4, khớp 1-đối-1 với `top_sram.v`), tôi tiến hành chạy đóng gói độc lập (`CORE_UTILIZATION = 40`, `PL_TARGET_DENSITY_PCT = 55`) và xử lý dứt điểm vi phạm Setup qua 4 bước đo đạc thực nghiệm:

| Phiên Bản Chạy | `CLOCK_PERIOD` & Điều Chỉnh Chính | Setup WS (`max_ss`) | Setup Vio (1 góc / 9 góc) | Hold WS (`min_ff`) | DRC / LVS / Ant | Wirelength / Power |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **`cpu_core_20ns`** | `20 ns` *(mặc định Lab 4)* | `-1.846 ns` | `97` / `291` | `+0.051 ns` (`0`) | `0 / 0 / 0` | `26,826 µm` · `2.49 mW` |
| **`cpu_core_26p5ns`** | Nới lên `26.5 ns` *(theo quỹ `0.3T`)* | `-0.560 ns` | `15` / `45` | `+0.052 ns` (`0`) | `0 / 0 / 0` | `25,206 µm` |
| **`cpu_core_30ns`** | Nới lên `30 ns` *(dính `clkdlybuf4s50`)* | `-0.625 ns` | `16` / `48` | `+0.051 ns` (`0`) | `0 / 0 / 0` | `24,795 µm` |
| **`cpu_core_30ns_m15`** 🏆 | **`30 ns` + chặn `clkdlybuf*`/`dly*` + `SETUP_SLACK_MARGIN = 1.5 ns`** | **`+0.653 ns` 🏆** | **`0` / `0` 🏆** | **`+0.046 ns` (`0`)** | **`0 / 0 / 0`** | **`25,842 µm` · `1.43 mW`** |

**Ba điểm mấu chốt rút ra từ quá trình fix Setup:**
1. **Xác nhận nguồn gốc lỗi ở `20 ns`:** Khi chạy tách rời (`138.42 × 149.14 µm`), riêng `cpu_core` vẫn âm `-1.846 ns` (`97` endpoint/góc `ss`, cộng 3 góc `ss` = `291`), khẳng định nút thắt timing nằm ngay trong ruột CPU.
2. **Hai "bẫy" thực chiến phát hiện ở `26.5 ns` & `30 ns`:** (a) Cấu hình gốc chỉ chặn `clkdlybuf4s25_*`, để lọt `clkdlybuf4s50_1` (`+1.141 ns`) bị Resizer chèn thẳng lên đường tới hạn; (b) Biên dự phòng mặc định `PL_RESIZER_SETUP_SLACK_MARGIN = 0.05 ns` quá mỏng, khiến slack trước đi dây (`+0.621 ns`) bị kéo tụt `~1.29 ns` thành âm sau khi trích RC ký sinh thật (`.spef`).
3. **Đòn bẩy 1 chốt sạch Signoff:** Giữ `30 ns`, chặn trọn họ `clkdlybuf*`/`dly*` và nâng `PL/GRT_RESIZER_SETUP_SLACK_MARGIN = 1.5 ns` $\rightarrow$ đạt **`Setup WS = +0.653 ns`**, **`0` vi phạm trên cả 9 góc PVT**, xuất đầy đủ bộ 5 tệp Hard Macro chuẩn (`cpu_core.lef`, `.gds`, `.vh`, `.spice`, `.lib` 3 góc `tt/ss/ff`).

![Minh chứng CTW SEMI của cpu_core ở 20ns với khung vàng chỉ rõ vi phạm Setup](./images/ctwsemi_cpu_core_20ns_setup_vio.png)

* **Hình 11:** *Ảnh chụp CTW SEMI của `cpu_core_20ns` (trước khi sửa) với khung vàng làm nổi bật khối `2 × 2` vi phạm Setup (`-1.846 ns`, `97` endpoint vi phạm ở góc chậm `ss_100C_1v60`) dù DRC/LVS/Antenna/Hold đều sạch `0`.*

![Minh chứng CTW SEMI của cpu_core sau Đòn bẩy 1 sạch 0 lỗi toàn tập](./images/ctwsemi_cpu_core_30ns_m15_clean.png)

* **Hình 12:** *Ảnh chụp CTW SEMI của `cpu_core_30ns_m15` (sau Đòn bẩy 1) với khung vàng xác nhận đạt sạch tuyệt đối: `WORST SETUP SLACK = +0.653 ns`, `WORST HOLD SLACK = +0.046 ns` và `0.000` trên cả 7 thẻ Signoff (`Magic / Routing / KLayout DRC`, `LVS`, `Antenna`, `Setup Violations`, `Hold Violations`).*

---

### 6.4. Pha B — Tích Hợp Hệ Thống Top 2 Hard Macro (`u_sram` + `u_cpu_core`)

Hoàn tất Pha A với viên gạch `cpu_core` đạt sạch `0` lỗi trên cả 9 góc PVT, tôi bước sang Pha B — đưa đồng thời **2 viên gạch cứng (`u_sram` + `u_cpu_core`)** lên khuôn Die `600 × 360 µm` (`CORE_AREA = [5.52..594.32] × [10.88..348.16]`). Thay vì chép tọa độ mẫu có sẵn, tôi tiếp tục tự dẫn dắt bằng chuỗi câu hỏi mở đi từ bản chất lớp kim loại nguồn đến hình học chân tín hiệu.

---

#### 6.4.1. Chặng tư duy 10: Phẫu thuật vỏ cứng `cpu_core.lef` & bẫy xung đột trên tầng `met5`

Ngay khi cầm trên tay tệp `cpu_core.lef` do chính LibreLane vừa xuất xưởng, câu hỏi đầu tiên nảy ra khi đặt nó cạnh `u_sram` là sự khác biệt về cấu trúc kim loại ở phần nóc macro:

> **Câu hỏi mở 12:** *"Sau khi đóng gói xong `cpu_core.v` sạch sẽ thành Hard Macro, trình PnR đã tạo ra cấu trúc vật lý gì bên trong nó? Nếu vùng cấm `OBS` của `u_cpu_core` kéo dài lên tới tận `met4`, thì đó có phải là điều bắt buộc phải chấp nhận không — và lúc này ở tầng `met4` trên nóc `u_cpu_core` có còn các đường sọc nguồn `VPWR/VGND` chạy băng qua như ở Thí nghiệm 1 nữa không?"*

**Giải mã trực tiếp từ `cpu_core.lef` (`138.42 × 149.14 µm`):**
* Khác hoàn toàn với `u_sram` (layout thủ công chỉ dùng tới `met2`), `cpu_core` là khối Digital tự động đi dây nên phải dùng `met1..met3` cho tín hiệu và dựng lưới nguồn nội bộ lên tận `met4`/`met5`. Do đó, vùng cấm **`OBS` của `cpu_core` phủ kín từ `nwell` lên tới hết `met4`** (chỉ hở duy nhất tầng `met5`) — đây là đặc tính tự nhiên bắt buộc của Hard Macro kỹ thuật số.
* Trên tầng `met4`, chip Top **không còn** các sọc nguồn dọc chạy băng qua nóc `u_cpu_core` nữa (toàn bộ `met4` Top đều bị cắt dừng trước vành `halo = 10 µm`). Thay vào đó, `cpu_core.lef` chỉ để lộ ra ngoài đúng **2 cặp chân nguồn (Power Pins)**:
  * **`PIN met4` (chạy DỌC):** đúng **`1` cặp duy nhất** nằm lệch bên trái — `VPWR` tại `x = 21.04..22.64 µm`, `VGND` tại `x = 24.34..25.94 µm`, chiều cao **`y_local = 10.64..136.24 µm`** *(tức hụt mép đỉnh `12.90 µm` và hụt mép đáy `10.64 µm`)*.
  * **`PIN met5` nội bộ (chạy NGANG):** đúng **`1` cặp có sẵn** gần đáy — `VPWR` tại `y_local = 26.73..28.33 µm` (dưới), `VGND` tại `y_local = 30.03..31.63 µm` (trên), trải ngang `x = 5.52..132.48 µm`.

Nhìn vào cấu trúc trên, một giải pháp có vẻ rất đơn giản lập tức xuất hiện trong đầu tôi:

> **Câu hỏi mở 13:** *"Vậy thì bài toán cấp nguồn cho `u_cpu_core` hóa ra lại đơn giản hơn nhiều: ta chỉ cần xếp `u_cpu_core` sao cho có ít nhất `1` đường nguồn ngang `met5` trên chip Top cắt qua sọc nguồn dọc `met4` duy nhất của `u_cpu_core` là xong, đúng không?"*

**Phản biện vật lý — đúng cốt lõi mạch điện, nhưng còn 3 lỗ hổng nếu nói *"chỉ cần thế là xong"*:**
1. **Lỗ hổng 1 (Điều kiện hướng xoay):** Đường `met5` Top chạy cố định theo phương **ngang**. Để `met5` cắt vuông góc qua `PIN met4` thả được `via4`, `u_cpu_core` bắt buộc phải giữ `PIN met4` chạy **dọc** $\Rightarrow$ khóa cứng vào 4 hướng `{N, S, FN, FS}` (loại nhóm xoay `90°`).
2. **Lỗ hổng 2 (Bẫy xung đột cùng lớp ngay trên `met5`):** Vì bản thân `u_cpu_core` đã mang sẵn `1` cặp thanh **`PIN met5` nằm ngang** trên nóc, nên nếu đặt tọa độ $Y$ tùy ý để `PIN met5` nội bộ trùng sát hoặc đè lên sọc `met5` của chip Top (đặc biệt khi xoay `180°` làm đảo ngược thứ tự `VPWR/VGND`), chip sẽ dính ngay lỗi **Same-Layer DRC Spacing** hoặc **chập thẳng nguồn `VPWR–VGND` (Power Short)**!
3. **Lỗ hổng 3 (Tương tác 2 viên gạch trên cùng khuôn):** Cấp nguồn sống cho `u_cpu_core` mới là điều kiện cần — còn bài toán vùng trống còn lại bên cạnh `u_sram`, khoảng cách `halo`, và hướng đối mặt của 25 chân tín hiệu giao tiếp giữa `u_cpu_core` với `u_sram`.

---

#### 6.4.2. Chặng tư duy 11: Phép toán đất trống trên Die `600 × 360 µm` & cú lật kèo đường `met5 m = 2`

Bắt đầu từ điều kiện giữ `u_cpu_core` trong nhóm `{N, S, FN, FS}` (`138.42 × 149.14 µm`, cộng `halo = 10 µm` mỗi phía thành `158.42 × 169.14 µm`) và vẫn giữ `u_sram` ở góc Dưới–Trái `(15, 20)` như Thí nghiệm 1, tôi đặt câu hỏi về bài toán sắp chỗ và chọn đường `met5`:

> **Câu hỏi mở 14:** *"Sau khi xếp `u_sram` vào góc Dưới–Trái của khuôn `600 × 360 µm`, ta còn những góc trống nào để đưa `u_cpu_core` vào? Nếu tôi đặt `u_cpu_core` vào góc **Trên–Phải** và chọn đường trên cùng **`met5 m = 2`** — như thế vừa ép sát mép phải triệt khe hở không cho standard cell lọt vào, vừa để thanh `PIN met5` nội bộ (nằm ở phía dưới của `cpu_core`) cách xa hoàn toàn đường `m = 2` ở trên — thì có khả thi không?"*

**Phép toán diện tích vùng trống trong Core (`[5.52..594.32] × [10.88..348.16]`):**

| Hướng `u_sram` tại `(15, 20)` | Vùng trống PHÍA TRÊN `u_sram` | Vùng trống BÊN PHẢI `u_sram` | Kết luận đặt `u_cpu_core` (`158.42 × 169.14 µm` gồm halo) |
| :--- | :--- | :--- | :--- |
| Ngang (`S / FS`, `261.72 × 225.68`) | Cao còn **`92.48 µm`** | Rộng **`307.60 µm`** × Cao **`337.28 µm`** | Trên: ❌ Bất khả thi · Phải: ✅ Lọt thoải mái |
| Dọc (`W / FE`, `225.68 × 261.72`) | Cao còn **`56.44 µm`** | Rộng **`343.64 µm`** × Cao **`337.28 µm`** | Trên: ❌ Bất khả thi · Phải: ✅ Lọt thoải mái *(dư rộng thêm `36 µm`!)* |

Toàn bộ đất trống khả dụng cho `u_cpu_core` nằm ở **dải bên PHẢI `u_sram`**, nơi có 3 cặp đường ngang `met5` cố định của chip Top: **`m = 0`** (`26.73..31.63`), **`m = 1`** (`179.91..184.81`) và **`m = 2`** (`333.09..337.99`). Thoạt nhìn bằng mắt trên ảnh layout, tôi vẫn hoài nghi khi phương án **`m = 2`** bị bác bỏ:

> **Câu hỏi mở 15:** *"Nhìn vào ảnh thật của `cpu_core`, khoảng hụt ở đỉnh `PIN met4` đâu có lớn — nếu chọn `met5 m = 2` cắt qua `PIN met4` thì hoàn toàn lọt bên trong khuôn `360 µm`, đâu cần phải đẩy tràn khỏi khuôn Top đâu?"*

**Cú lật kèo vật lý — Mép Khuôn Die (`360.00 µm`) vs. Mép Vùng Core (`348.16 µm`):**
* Mắt nhìn dễ tưởng lọt vì khoảng trống tới **Mép Khuôn Die (`360.00 µm`)** là `360.00 - 337.99 = 22.01 µm > 12.90 µm`.
* Nhưng luật Floorplan của OpenROAD/LibreLane không cho phép đặt Hard Macro vượt ra ngoài **Mép Vùng Core (`y_core_max = 348.16 µm`)** vì dải `11.84 µm` trên cùng là vành đệm chân I/O của chip Top.
* Đối chiếu tại biên Core thực tế: khoảng trống từ thanh `VGND` của đường **`m = 2`** (`337.99 µm`) lên tới biên Core chỉ còn:
  $$348.16 - 337.99 = \mathbf{10.17\;\mu\text{m}} < \mathbf{12.90\;\mu\text{m}} \;\text{(khoảng hụt đỉnh } \texttt{PIN met4}\text{)}$$
* **Hệ quả bất đẳng thức cứng:** Nếu giữ thân `u_cpu_core` nằm gọn trong Core (`y_top ≤ 348.16`, kể cả bỏ `halo`), đầu trên `PIN met4` chỉ vươn tới `335.26 µm` $\Rightarrow$ **bỏ sót hoàn toàn `VGND (m = 2)` (`336.39..337.99`)**; còn nếu cố đẩy cao để vớt `VGND` thì đỉnh macro vọt lên **`350.89 µm > 348.16 µm`** (lòi khỏi Core)! Đường **`m = 2` bị loại dứt khoát bằng toán học**.

---

#### 6.4.3. Chặng tư duy 12: Soi ảnh giải phẫu thật OpenROAD (**Hình 13**), đảo từ `S (180°)` về `N` & bài toán đối mặt với `u_sram` hướng `W`

Loại xong `m = 2`, tư duy của tôi lập tức chuyển xuống đường giữa **`met5 m = 1`** (`179.91..184.81 µm`):

> **Câu hỏi mở 16:** *"Vậy nếu dùng `met5 m = 1` thì tôi xoay `u_cpu_core` đi `180°` (`S`) rồi căn chỉnh tọa độ $Y$ sao cho `PIN met5` nội bộ cách xa `m = 1` là xong đúng không? Nhưng khối `cpu_core` này phức tạp hơn SRAM nhiều — trước khi chốt hướng xoay, tôi cần truy cập thẳng vào OpenROAD lấy hình ảnh giải phẫu chính xác của `cpu_core` để nhìn tận mắt vị trí tất cả chân tín hiệu trên 4 cạnh!"*

![Ảnh giải phẫu thật OpenROAD của Hard Macro cpu_core hướng gốc N](./images/cpu_core_openroad_anatomy.png)

* **Hình 13:** *Ảnh giải phẫu layout thật 100% trích xuất từ OpenROAD (`cpu_core.odb` & `cpu_core.lef`, hướng gốc `N`, `138.42 × 149.14 µm`), hiển thị rõ cặp sọc dọc hồng `PIN met4` (hụt đỉnh `12.90 µm`, hụt đáy `10.64 µm`), cặp sọc ngang cyan `PIN met5` nội bộ gần đáy, và bản đồ phân bố 60 chân tín hiệu làm nổi bật 25 chân giao tiếp SRAM trên 4 cạnh.*

**Bước ngoặt từ Hình 13 — tại sao tôi lập tức từ bỏ `S (180°)` để chốt hướng `N`:**
* Về mặt PDN với đường **`met5 m = 1`**, thực tế **cả 4 hướng `{N, FS, S, FN}` đều cắt trọn `m = 1` và tách xa `PIN met5` nội bộ hàng chục µm**.
* Nhưng khi soi trực tiếp **Hình 13**, một thực tế quyết định lộ rõ: **`20 / 25` chân giao tiếp SRAM** tập trung dồn hẳn về **cạnh TRÁI** (`10` chân `sram_addr[7:0]`, `sram_we`, `sram_din[0]` tại `y = 54.44..89.04 µm`) và **góc TRÊN–TRÁI** (`10` chân `sram_dout[7:0]` tại `x = 28.61..47.29 µm` + `sram_din[1:2]`).
* Nếu xoay **`180° (S)`**, toàn bộ cụm `18` chân cốt lõi này bị **quay lưng ngoắt sang mép phải ngoài cùng của chip** (xa `u_sram` nhất có thể), đồng thời thanh `PIN met5` nội bộ bị đảo cực `VGND/VPWR`! Ngược lại, giữ **hướng gốc `N`** giúp cạnh TRÁI quay thẳng trực diện vào `u_sram`, `PIN met5` nội bộ giữ nguyên cực và nằm an toàn giữa `m = 0` và `m = 1` trong dải rộng `y_cpu ∈ [48.6..142 µm]`.

Chốt xong `u_cpu_core` hướng **`N`** đặt bên phải, tôi quay sang đối chiếu với viên gạch bên trái (`u_sram`) và gặp ngay câu hỏi cuối cùng:

> **Câu hỏi mở 17:** *"Nếu xoay `u_sram` để mặt `36` chân quay sang phải đối diện trực diện với cạnh trái của `u_cpu_core (N)` thì lúc này bên phải `u_sram` có còn chỗ cho `u_cpu_core` đứng không? Nếu đủ chỗ thì chọn hướng nào để không bị bắt chéo dây giữa cụm `Addr` và `Data`, và đặt tọa độ `(x, y)` của `u_cpu_core` tại đâu để toàn bộ dây nối giữa 2 khối thẳng hàng nhất có thể?"*

**Phá giải nút thắt cuối cùng & Chốt bản Spec Floorplan 2 Macro:**
1. **Dựng dọc `u_sram` sang hướng `W (R90)` còn tạo thêm chỗ trống:** Cạnh `36` chân của `u_sram` là cạnh **dài (`261.72 µm`)**; khi xoay quay mặt chân sang phải (`W`), chiều ngang `u_sram` co lại chỉ còn **`225.68 µm`** (hẹp hơn `36.04 µm` so với nằm ngang), mở rộng dải đất bên phải lên tới **`343.64 µm`** — dư sức đặt gần 2 khối `cpu_core`! Đồng thời, trên cạnh phải của hướng **`W`**, cụm **`Addr/Ctrl`** nằm ở **giữa–dưới** (`y = 85.9..140.3 µm`) và **`Data/Mask`** nằm ở **nửa trên** (`y = 183.6..260.4 µm`) — khớp cùng chiều trên–dưới với `sram_dout` (trên) và `sram_addr` (giữa–trái) của `u_cpu_core (N)`, triệt tiêu bắt chéo dây!
2. **Tối ưu tọa độ căn thẳng hàng từ 2 tệp `.lef`:** Giữ nguyên **`u_sram = (15, 20, W)`**, phép tối ưu độ lệch dọc cho toàn bộ 25 dây nối SRAM–CPU tìm ra nghiệm tối ưu **`y_cpu = 57 µm`** (`sram_addr[7:0]+we` ở `111.7..145.7` ngang mặt `addr+we` `85.9..140.3`; `sram_dout[7:0]` ở `206.0` nằm chính giữa dải `dout[0..7]` `184.1..260.4`; `PIN met4` vươn tới `193.24` vượt `VGND m = 1` `+8.43 µm`; `PIN met5` nội bộ tại `83.7..88.6` cách `m = 0` `52.1 µm` và cách `m = 1` `91.3 µm`). Trên trục $X$, chọn **`x_cpu = 285 µm`** tạo hành lang **`44.32 µm`** giữa 2 thân (chứa gọn 2 halo `10 µm` + sọc `met4` Top tại `x = 265 µm` sạch ở chính giữa khe). Giữ `CLOCK_PERIOD = 30 ns` và toàn bộ tiêu chí Signoff của Thí nghiệm 1.

---

#### 6.4.4. Kết quả Signoff `0/0/0/0`, ảnh thật OpenROAD (**Hình 14 – Hình 15**) & Chốt đáp án Câu hỏi 1–2 (Thí nghiệm 2)

Đóng gói bộ 5 file Hard Macro `cpu_core` (kèm cả 9 góc `.lib`), cập nhật `pdn_cpu_sram.tcl` (bật `cpu_core_grid` nối `met4 ↔ met5`) và dựng `src/top_sram_hier.v`, luồng LibreLane hoàn tất sạch Signoff ngay lần chạy đầu tiên (`2 phút 48 giây`):

| Hạng Mục Nghiệm Thu | Kết Quả Thực Đo (`hier_W15_20_N285_57-signoff`) | Trạng Thái |
| :--- | :--- | :---: |
| **Vị trí 2 Hard Macro (`600 × 360 µm`)** | `u_sram`: **`W @ (15, 20)`** · `u_cpu_core`: **`N @ (285, 57)`** | ✅ |
| **KLayout DRC / Routing DRC** | **`0` / `0`** | ✅ PASS |
| **LVS Errors / Antenna Violations** | **`0` / `0`** | ✅ PASS |
| **Setup WS (`max_ss_100C_1v60`)** | **`+0.026 ns`** *(0 vi phạm trên cả 9 góc · `nom_ss = +0.124 ns` · `nom_tt = +4.200 ns`)* | ✅ PASS |
| **Hold WS (`min_ff_n40C_1v95`)** | **`+0.222 ns`** *(0 vi phạm trên cả 9 góc)* | ✅ PASS |
| **Tổng chiều dài dây & via cấp Top** | **`8,751 µm`** · **`493` via tín hiệu** *(cực gọn nhờ căn thẳng hàng)* | ✅ |
| **Kiểm định chân & PDN `u_sram`** | **`36 / 36` pin chồng lấn thật**, `0` stub vá, **`1,246` via PDN (`lệch = 0`)** | ✅ PASS |
| **IR Drop xấu nhất (Worst)** | **`0.069 mV`** *(`0.0038%` nguồn `1.8 V`)* | ✅ PASS |

![Bằng chứng mở trực tiếp khuôn 2 Hard Macro trên OpenROAD GUI](./images/hier_2macro_openroad_gui_proof.jpg)

* **Hình 14:** *Bằng chứng nạp trực tiếp cơ sở dữ liệu Signoff `runs/hier_W15_20_N285_57-signoff/final/odb/dj8_sram_top.odb` trên giao diện OpenROAD GUI thật.*

![Toàn cảnh layout thật 2 Hard Macro u_sram và u_cpu_core trên Die 600x360 um](./images/hier_2macro_full_layout_openroad.jpg)

* **Hình 15:** *Ảnh layout thật từ OpenROAD của hệ thống phân cấp 2 Hard Macro (`600 × 360 µm`): `u_sram` (trái, hướng `W` dùng cầu `met3` ngang) đối diện thẳng mặt với `u_cpu_core` (phải, hướng `N`) qua hành lang 25 dây nối ngang ngắn gọn; đường `met5 m = 1` (cyan) cắt ngang đục `via4` trực tiếp xuống `PIN met4` dọc của `u_cpu_core`, trong khi `PIN met5` nội bộ gần đáy `u_cpu_core` nằm tách biệt an toàn giữa `m = 0` và `m = 1`.*

#### Chốt Kết Luận Trả Lời Câu Hỏi 1 & Câu Hỏi 2 (Thí Nghiệm 2)

1. **Đáp án Câu hỏi 1 (Hệ thống 2 Hard Macro chạy được ở tần số clock cao nhất là bao nhiêu?):**
   * **Đường giao tiếp giữa 2 Hard Macro siêu nhanh nhờ căn thẳng hàng:** Đo trực tiếp trên OpenSTA (`.spef` thật), dây nối `u_cpu_core/sram_addr[3] → u_sram/addr[3]` và `u_sram/dout[0] → u_cpu_core/sram_dout[0]` chỉ tốn **`0.001 ns` (`1 ps`)**, slack dư lần lượt **`+6.574 ns`** và **`+7.489 ns`**.
   * **Đường tới hạn thực tế** vẫn là half-cycle path **`u_cpu_core (clk ↓) → uio_out[0]`** với tổng trễ `8.724 ns` (`0.683 ns` cây clock Top + `7.530 ns` đóng cứng trong `.lib` của `cpu_core` + `0.511 ns` đệm output cấp Top) nằm trong quỹ `0.3T - 0.25 ns`:
     * **Tại góc Signoff xấu nhất (`max_ss_100C_1v60`, kèm 5% OCV derate):** **$T_{\min} = 29.91\;\text{ns} \Rightarrow f_{\max} = 33.43\;\text{MHz}$** *(tại góc tiêu chuẩn `nom_tt_025C_1v80`, slack dư `+4.20 ns`, chạy được tới `~62 MHz`)*.
   * **Lý giải so với Thí nghiệm 1 (`43.78 MHz`):** Hệ phân cấp chậm hơn chạy phẳng vì hai đánh đổi cố hữu: (a) ở Pha A ta đóng cứng `cpu_core` tại `30 ns` nên nội bộ `.lib` không bị ép gắt như bản chạy phẳng `20 ns`, và (b) xuất hiện thêm độ trễ lớp vỏ phân cấp (`+0.683 ns` cây clock cấp Top + `+0.511 ns` tầng đệm nối chân ra biên Die).

2. **Đáp án Câu hỏi 2 (Giải thích cách nối lưới nguồn của `u_cpu_core` vào Die cấp Top — khác gì với `u_sram`?):**
   * **`u_sram` (tầng cao nhất là `met2`):** Không cản `met3` và `met4`. Khi xoay `W` (`met2` dọc // `met4` Top), `pdn_cpu_sram.tcl` trải các thanh cầu **`met3` ngang** trên nóc SRAM rồi đục **`1,246` via (`via3` + `via2`)** dẫn nguồn từ `met4` Top xuống `met2` của SRAM.
   * **`u_cpu_core` (vùng cấm `OBS` kéo lên tận `met4`):** Toàn bộ thanh nguồn `met4` dọc của chip Top bị cắt dừng ngoài halo của `u_cpu_core`. Thay vào đó, `cpu_core_grid` trong `pdn_cpu_sram.tcl` nối thẳng từ đường nguồn ngang **`met5 m = 1`** của chip Top xuống thanh **`PIN met4` dọc** bên trong `u_cpu_core` qua **`via4` (`met4 ↔ met5`)** — bằng chứng trực tiếp trong `SPECIALNETS` của `dj8_sram_top.stub.def`:
     * **`VPWR`:** `via4` đặt chính xác tại **`(306.840, 180.710)`** *(tâm `PIN met4 VPWR` `285 + 21.84` cắt ngang `met5 m = 1 VPWR` `180.71`)*.
     * **`VGND`:** `via4` đặt chính xác tại **`(310.140, 184.010)`** *(tâm `PIN met4 VGND` `285 + 25.14` cắt ngang `met5 m = 1 VGND` `184.01`)*.
     * Từ `PIN met4` dọc này, điện được phân phối ngược xuống toàn bộ lưới nội bộ `met4 → met1` đã đóng cứng bên trong `u_cpu_core`, đồng thời thanh `PIN met5` nội bộ tại `y = 83.73..88.63 µm` nằm hoàn toàn trong khoảng trống giữa `m = 0` và `m = 1` nên sạch tuyệt đối `0` DRC / `0` Short.
