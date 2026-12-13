# CẨM NANG THỰC HÀNH MAGIC VLSI, SỬA LỖI DRC & TRÍCH XUẤT SPICE (BUỔI 6)
*(Tổng hợp chi tiết từ Slide `RTL_to_GDS_training_buoi6` Phần 3 & Hướng dẫn thao tác trên Sky130A)*

---

## 1. KHỞI ĐỘNG MÔI TRƯỜNG MAGIC VLSI ĐÚNG CHUẨN SKY130A

Magic VLSI hoạt động đồng thời với **2 cửa sổ** (tuyệt đối không đóng bất kỳ cửa sổ nào trong lúc làm việc):
1. **Cửa sổ dòng lệnh TCL (`tkcon / Tcl:`):** Dùng để gõ lệnh, kiểm tra tọa độ và đọc báo cáo DRC chi tiết.
2. **Cửa sổ đồ họa (`Layout window`):** Hiển thị mặt bằng các lớp bán dẫn và thao tác chuột.

Không bao giờ chỉnh sửa trực tiếp file trong thư mục gốc của PDK; luôn tạo thư mục lab riêng và nạp đúng file cấu hình `sky130A.magicrc`:

```bash
MAGIC_ROOT="$HOME/ctwsemi-data/.ciel"
MAGIC_RC=$(find "$MAGIC_ROOT" -name sky130A.magicrc -print -quit)
mkdir -p "$HOME/ctwsemi-data/standard-cell-lab"
cd "$HOME/ctwsemi-data/standard-cell-lab"
magic -rcfile "$MAGIC_RC" inverter
```

> [!IMPORTANT]
> **Kiểm tra thanh tiêu đề trước khi vẽ:** Thanh tiêu đề của cửa sổ Layout phải hiển thị đúng công nghệ **`sky130A`** và tên cell **`inverter`**. Nếu sai technology file, toàn bộ các luật DRC sẽ bị sai lệch hoàn toàn.

---

## 2. BẢNG THAO TÁC CHUỘT, PHÍM TẮT & LỆNH CƠ BẢN TRONG MAGIC

| Thao tác / Lệnh | Chức năng & Tác dụng thực tế |
| :--- | :--- |
| **Chuột trái (`Left Click`)** | Đặt và cố định điểm neo góc **dưới-trái** của khung chọn (`Cursor Box`). |
| **Chuột phải (`Right Click`)** | Kéo giãn và định hình góc **trên-phải** của khung chọn (`Cursor Box`). |
| **Con lăn giữa (`Middle Click`)** | Chọn vật liệu ở bảng màu bên cạnh rồi click chuột giữa lên `Box` để tô nhanh không cần gõ lệnh. |
| `grid 0.15um 0.15um` | Bật lưới tọa độ với kích thước mỗi ô vuông đúng bằng `0.15 µm` ($L_{\min}$). |
| `snap to grid on` / `off` | Bật/tắt chế độ hít cạnh vào mắt lưới để tránh vẽ lệch tọa độ gây lỗi kích thước. |
| `box size <W> <H>` | Đặt kích thước chính xác tuyệt đối cho Box (ví dụ: `box size 0.15um 2.25um` hoặc `box size 0.17 0.20`). |
| `paint <layer>` | Tô lớp vật liệu lên vùng Box đang chọn (`paint poly`, `paint pdiff`, `paint ndiff`, `paint nwell`, `paint li`). |
| `erase <layer>` | Xóa **riêng** một lớp vật liệu chỉ định bên trong Box mà không ảnh hưởng các lớp nằm đè phía dưới. |
| **Phím `s`** (`Select`) | Đưa trỏ chuột tới gần hình và bấm `s` để chọn đối tượng; bấm nhiều lần liên tiếp để highlight toàn bộ **net** đang nối thông điện. |
| **Phím `c`** (`Copy`) | Chọn đối tượng bằng `s`, di chuột tới vị trí đích và bấm `c` để sao chép nhanh. |
| **Phím `u` / `Shift + U`** | `Undo` (hoàn tác) và `Redo` (làm lại bước vừa hoàn tác). |

---

## 3. QUY TRÌNH 8 BƯỚC VẼ LAYOUT CMOS INVERTER TRÊN SKY130A

Trước khi `paint`, luôn chốt bố cục tổng thể: **PMOS đặt ở nửa trên**, **NMOS đặt ở nửa dưới**, `Poly` chạy dọc cắt qua cả hai để dùng chung ngõ vào `A`, một bên diffusion nối chung thành `Y`, hai bên còn lại nối ra rail nguồn `VPWR` (trên) và `VGND` (dưới).

| Bước | Hạng mục thực hiện | Lệnh Tcl minh họa & Lưu ý kỹ thuật |
| :---: | :--- | :--- |
| **1** | **Vẽ Polysilicon (`poly`) dọc** | Đặt bề rộng tại vùng active đúng $L = 0.15\ \mu\text{m}$:<br>`box size 0.15um 2.25um` $\rightarrow$ `paint poly` |
| **2** | **Vẽ `pdiff`, `ndiff` và `nwell`** | `pdiff` ở trên, `ndiff` ở dưới; `nwell` bao trùm toàn bộ PMOS; chừa phần `poly` nhô vượt active $\ge 0.13\ \mu\text{m}$:<br>`paint pdiff` · `paint ndiff` · `paint nwell` · `drc check` |
| **3** | **Đặt Diffusion Contacts** | Đặt `ndc` trong `ndiff`, `pdc` trong `pdiff`, kèm lớp `li` đủ enclosure:<br>`paint ndc` · `paint pdc` · `paint li` · `drc check` |
| **4** | **Nối 2 cực Drain thành ngõ ra `Y`** | Chọn cùng một phía của PMOS và NMOS, dùng `paint li` nối thông hai contact, sau đó dùng `select clear` và bấm `s` trên `li` để kiểm tra toàn bộ net `Y` sáng lên đồng nhất. |
| **5** | **Tạo Poly Contact cho ngõ vào `A`** | Mở rộng `poly` ở vùng không cắt active, đặt poly contact `0.17 × 0.17 µm`, phủ `li` hai phía, giữ khoảng cách an toàn tới `diffusion` và `gate`:<br>`paint poly` · `paint pc` · `paint li` · `drc check` |
| **6** | **Vẽ Rail nguồn `VPWR` và `VGND`** | `VPWR` đặt trên PMOS, `VGND` đặt dưới NMOS (tutorial dùng rail `li` cao `0.34 µm`). Mọi cell trong cùng thư viện phải thống nhất cao độ rail này. |
| **7** | **Đặt N-well Tap & Substrate Tap** | Nối thân PMOS lên `VPWR` và thân NMOS xuống `VGND` (diffusion phải nằm trọn dưới contact):<br>`paint nsd` · `paint nsc` (N-well tap) và `paint psd` · `paint psc` (Substrate tap). |
| **8** | **Gắn nhãn (`Labels`) & Lưu cell** | Đặt tên trùng 100% với Schematic để chạy LVS:<br>`label A` · `label Y` · `label VPWR` · `label VGND` · `save inverter` |

---

## 4. KỸ THUẬT SỬA LỖI DRC & 3 LỖI KINH ĐIỂN TRONG BÀI THỰC HÀNH

Nguyên tắc sống còn khi vẽ custom layout là **"vẽ đến đâu, sửa dứt điểm DRC đến đó"**. Tuyệt đối không để tồn đọng `10–20` lỗi DRC cùng lúc vì sẽ rất khó cô lập nguyên nhân.

### Vòng lặp chuẩn để truy vết lỗi DRC:
```tcl
drc on
drc check
drc count
drc find     ;# Nhảy con trỏ tới vùng có vạch trắng báo lỗi DRC
drc why      ;# In chính xác điều luật PDK đang bị vi phạm trong cửa sổ Tcl
```

### 3 lỗi DRC phổ biến nhất & Cách khắc phục:
1. **Thiếu N-well bao phủ (`Nwell overlap of B diffusion < 0.18um`):**
   * *Cách sửa:* Kéo mở rộng lớp `nwell` bao phủ trùm ra ngoài mép `pdiff` tối thiểu **`0.18 µm`** theo cả 4 hướng.
2. **Thiếu tiếp xúc Local Interconnect (`Local interconnect overlap of diffusion contact < 0.08um`):**
   * *Cách sửa:* Vẽ lớp `li`/`licon` đủ rộng làm nền trước, sau đó mới đặt contact (`BDC`/`NDC`) lọt trọn vẹn vào bên trong.
3. **Kích thước Contact dưới mức tối thiểu (`B diffusion contact width < 0.17um`):**
   * *Cách sửa:* Dùng lệnh `box size 0.17 0.20` trước khi `paint` contact để đảm bảo diện tích lỗ tiếp xúc luôn đạt chuẩn nhà máy đúc.

---

## 5. TRÍCH XUẤT SPICE (PEX), KIỂM TRA LVS & MÔ PHỎNG NGSPICE

Sau khi đạt **`DRC = 0`**, kỹ sư thực hiện quy trình ký sinh và đối chiếu điện học để khép kín vòng thiết kế cell:

```tcl
extract all      ;# Trích xuất thông số hình học & ký sinh ra file .ext
ext2spice lvs    ;# Cấu hình xuất netlist chuẩn phục vụ đối chiếu LVS
ext2spice        ;# Sinh file inverter.spice
```

1. **Kiểm tra Netlist `inverter.spice`:** Phải thấy đúng **1 PMOS** và **1 NMOS** dùng chung cực Gate `A`, nối Drain `Y` và đúng các chân nguồn/thân `VPWR`, `VGND`.
2. **Chạy LVS (Layout Versus Schematic):** Xác nhận mạng lưới transistor trích xuất từ Layout khớp 1-đối-1 về mặt kết nối điện với Schematic.
3. **Mô phỏng đặc tính trên `ngspice`:**
   * **Pre-layout Simulation:** Mô phỏng đặc tính chuyển mạch lý tưởng từ Schematic.
   * **Post-layout Simulation (PEX):** Mô phỏng lại `inverter.spice` đã gắn tụ điện và điện trở ký sinh thực tế từ Layout, sau đó đối chiếu tốc độ chuyển mạch và đường đặc tuyến VTC với ô chuẩn công nghiệp **`sky130_fd_sc_hd__inv_2`** trong thư viện Sky130.
