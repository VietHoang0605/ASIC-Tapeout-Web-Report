# TÀI LIỆU & GIÁO TRÌNH THIẾT KẾ STANDARD CELL (BUỔI 6)
*(Tổng hợp từ Slide `RTL_to_GDS_training_buoi6` & Bài giảng Thiết kế Ô chuẩn trên tiến trình SkyWater 130nm)*

---

> [!NOTE]
> **ĐỊNH VỊ BUỔI 6 TRONG CHUỖI RTL-TO-GDSII:**
> Từ Buổi 1 đến Buổi 5, chúng ta sử dụng các ô chuẩn (`sky130_fd_sc_hd__*`) như những hộp đen có sẵn để tổng hợp và chạy Place & Route. Tại **Buổi 6**, ta mở nắp hộp đen đó ra để đi sâu vào cấu trúc bán dẫn vật lý bên trong một Standard Cell đơn lẻ, nắm vững quy trình quang khắc CMOS, bộ luật hình học Design Rules và tự tay vẽ layout Inverter trên công cụ **Magic VLSI**. *(Buổi 6 tập trung thực hành trực tiếp trên lớp, không có tài liệu Lab PDF riêng).*

---

## 1. ĐỊNH HƯỚNG NGHỀ NGHIỆP & KINH NGHIỆM THỰC TẾ TỪ GIẢNG VIÊN

* **Bức tranh nhân lực Digital vs. Analog / Custom Layout:**
  * Kỹ sư **Digital** chủ yếu làm việc ở mức RTL và điều khiển luồng tự động (chỉ thỉnh thoảng tự vẽ một số cell đặc thù). Ngược lại, kỹ sư **Analog / Mixed-Signal** thực hiện vẽ layout thủ công, căn chỉnh từng micromet và xử lý lỗi DRC trên từng lớp vật lý hàng ngày — đây là mảng đang có nhu cầu tuyển dụng rất lớn.
  * Nắm vững cả tư duy hệ thống số (Digital) lẫn bản chất vật lý mặt nạ (Custom Layout) giúp kỹ sư linh hoạt xử lý các lỗi signoff phức tạp ở mức silicon.
* **Tầm quan trọng của việc làm chủ Magic VLSI:**
  * Công cụ vẽ layout mã nguồn mở **Magic** có ít tài liệu hướng dẫn chi tiết trên mạng và đòi hỏi hiểu rõ từng lớp mặt nạ. Khi đã làm chủ bản chất thao tác trên Magic, kỹ sư có thể chuyển đổi rất nhanh sang các bộ công cụ công nghiệp như **Cadence Virtuoso**.
* **Lộ trình mở rộng sang công nghệ tiên tiến (28nm / 22nm):**
  * Sau khi thuần thục quy trình thiết kế và Design Rules trên **SkyWater 130nm**, học viên có nền tảng để tiếp cận các PDK công nghệ cao hơn (như Intel 28nm / 22nm) nhằm đối chiếu sự khác biệt về kích thước, quy tắc FinFET/Planar và ký sinh vật lý.

---

## 2. QUY TRÌNH THIẾT KẾ CHUẨN 4 BƯỚC CỦA MỘT STANDARD CELL

Để tạo ra một Standard Cell hoàn chỉnh đưa được vào thư viện số, người thiết kế đi qua **4 cấp độ biểu diễn** từ trừu tượng đến vật lý:

```mermaid
flowchart LR
    S1["1. Symbol\nKý hiệu logic\n(A, Y, VPWR, VGND)"] --> S2["2. Schematic\nMạch CMOS mức transistor\n4 cực: G, S, D, B"]
    S2 --> S3["3. Stick Diagram\nSơ đồ que giản lược\nĐịnh hướng kết nối Metal/Poly/Via"]
    S3 --> S4["4. Physical Layout\nBản vẽ mặt bằng 2D/3D\nTuân thủ DRC của PDK Sky130"]
```

1. **Symbol (Ký hiệu logic):** Xác định rõ các chân tín hiệu ngõ vào (`A`), ngõ ra (`Y`), chân cấp nguồn (`VPWR`) và nối đất (`VGND`).
2. **Schematic (Sơ đồ nguyên lý CMOS):** Biểu diễn kết nối ở mức transistor MOSFET. Ví dụ cổng **Inverter**:
   * **PMOS** kéo ngõ ra `Y` lên `VPWR` khi `A = 0`; cực thân (**Body**) nối về `VPWR`.
   * **NMOS** kéo ngõ ra `Y` xuống `VGND` khi `A = 1`; cực thân (**Body**) nối về `VGND`.
   * Mỗi MOSFET thực tế có đủ **4 cực**: Gate (`G`), Source (`S`), Drain (`D`) và Body (`B`). Hai cực `G` nối chung thành `A`, hai cực `D` nối chung thành `Y`.
3. **Stick Diagram (Sơ đồ que giản lược):** Bản phác thảo topology thể hiện vị trí tương đối giữa các lớp bán dẫn, `Poly`, `Local Interconnect` và `Contact` trước khi áp kích thước vật lý thực tế.
4. **Layout (Mặt bằng vật lý 2D/3D):** Bản vẽ hình học chính xác của từng lớp mặt nạ (mask), bắt buộc thỏa mãn toàn bộ **Design Rules** của nhà máy đúc.

---

## 3. QUY TRÌNH CHẾ TẠO CMOS N-WELL (FABRICATION PROCESS FLOW)

Bản vẽ Layout thực chất là tập hợp hình học của các lớp **mask** dùng trong dây chuyền quang khắc từ tấm wafer tới lớp kim loại:

$$\text{P-substrate} \;\rightarrow\; \text{N-well} \;\rightarrow\; \text{Gate Oxide & Poly} \;\rightarrow\; \text{Diffusion } (N^+/P^+) \;\rightarrow\; \text{Contact & Metal} \;\rightarrow\; \text{Passivation}$$

| Bước | Công đoạn chế tạo | Bản chất vật lý & Mục đích trong Layout |
| :---: | :--- | :--- |
| **1** | **P-substrate, Oxide & Photoresist** | Bắt đầu từ wafer nền loại P (`P-substrate`), tạo lớp $\text{SiO}_2$ trên bề mặt và phủ `photoresist` để quang khắc mở đúng vùng cần xử lý. |
| **2** | **Tạo giếng N (N-well)** | Quang khắc mở cửa sổ trên oxide $\rightarrow$ cấy/khuếch tán tạp chất donor $\rightarrow$ *drive-in* tạo **N-well** làm vùng Body cho toàn bộ **PMOS**. **NMOS** nằm trực tiếp trên nền `P-substrate`. |
| **3** | **Gate Oxide & Polysilicon** | Tạo lớp điện môi mỏng $\text{SiO}_2$ dưới cực cổng, phủ lớp **Polysilicon (`poly`)** và định hình chiều dài kênh dẫn $L$ tại vùng `poly` cắt ngang vùng tích cực (`Active`). |
| **4** | **Cấy vùng $N^+$ Source / Drain** | Che vùng PMOS, cấy tạp chất $N^+$ để tạo cực Source/Drain cho **NMOS**, đồng thời tạo vùng tiếp xúc `N-well tap` nối lên `VPWR`. |
| **5** | **Cấy vùng $P^+$ Source / Drain** | Che vùng NMOS, cấy tạp chất $P^+$ để tạo cực Source/Drain cho **PMOS**, đồng thời tạo vùng tiếp xúc `P-substrate tap` nối xuống `VGND`. |
| **6** | **Contact & Metal (Local Interconnect)** | Phủ lớp cách điện giữa transistor và kim loại, đục lỗ tiếp điểm (`licon` / `BDC` / `NDC`) và tạo lớp **Local Interconnect (`li1`)** nối cực `D` hai transistor thành `Y`, cũng như đi các đường `VPWR`/`VGND`. |
| **7** | **Kiểm chứng Cross-section vs. Top-view** | Mặt cắt ngang và hình chiếu đứng cùng mô tả một mạch Inverter; **DRC** kiểm tra khả năng chế tạo, **LVS** kiểm tra khớp kết nối điện và **PEX** trích xuất $R, C$ ký sinh thực tế. |

> [!IMPORTANT]
> **Quy tắc bắt buộc về Tiếp điểm (`BDC` / `NDC`) trong vùng Diffusion:**
> * Trong vùng **P-diffusion (`pdiff`)** bắt buộc dùng tiếp điểm **`pdc` / `BDC`**; trong vùng **N-diffusion (`ndiff`)** bắt buộc dùng **`ndc` / `NDC`**. Đặt nhầm loại contact vào sai vùng bán dẫn sẽ gây lỗi DRC ngay lập tức.

---

## 4. QUY CHUẨN KÍCH THƯỚC & BỘ LUẬT DESIGN RULES TRÊN SKY130

### 4.1 Các thông số hình học chuẩn của Standard Cell

| Thông số | Giá trị chuẩn (Sky130 / Tutorial) | Ý nghĩa vật lý & Tác động tới PnR |
| :--- | :--- | :--- |
| **Chiều cao ô chuẩn cố định ($H$)** | **`2.72 µm`** (`sky130_fd_sc_hd`) · **`2.76 µm`** (tutorial) | Mọi cell trong cùng thư viện phải có cùng chiều cao và vị trí rail nguồn để công cụ **Placement** xếp khít vào các hàng ngang (`Rows`). Chiều rộng ($W$) co giãn theo độ phức tạp logic. |
| **Chiều dài kênh dẫn ($L$)** | **`0.15 µm`** (`150 nm`) | Dù tên tiến trình là `130nm`, chiều dài kênh dẫn vật lý tối thiểu của `poly` quy định là `0.15 µm` — là quãng đường hạt dẫn di chuyển từ `S` sang `D`. |
| **Độ rộng kênh dẫn ($W_p$ vs. $W_n$)** | $W_n = 0.42\ \mu\text{m}$, $W_p = 0.68\ \mu\text{m}$ (tỷ lệ $1.5\text{–}2\times$) | Độ linh động của **lỗ trống** (trong PMOS) kém hơn **electron** (trong NMOS), nên vùng `P-Diffusion` phải vẽ rộng gấp `1.5–2` lần `N-Diffusion` để cân bằng thời gian chuyển mạch Rise Time và Fall Time. |
| **Contact tối thiểu** | **`0.17 × 0.17 µm`** | Kích thước tối thiểu đảm bảo lỗ tiếp xúc xuyên tầng không bị đứt khi quang khắc. |
| **Poly overhang tối thiểu** | **`0.13 µm`** | Phần `poly` nhô ra ngoài vùng `Active` để đảm bảo transistor đóng/ngắt hoàn toàn ở mép kênh dẫn. |
| **Local Interconnect (`li1`) spacing** | **`0.17 µm`** | Khoảng cách tối thiểu giữa hai đường `li1` kề nhau tránh chập mạch. |

### 4.2 Bốn nhóm ràng buộc Design Rules (MOSIS $\lambda$ vs. SKY130 $\mu\text{m}$)

Mọi luật DRC đều quy về **4 nhóm ràng buộc hình học** để bảo vệ *Well isolation*, *Active isolation* và *Gate geometry*:

1. **WIDTH:** Kích thước tối thiểu của một hình (`shape`) — tránh đứt nét khi ăn mòn hóa học.
2. **SPACING:** Khoảng cách tối thiểu giữa hai hình — tránh đoản mạch hoặc xuyên thủng điện môi (*punch-through*).
3. **ENCLOSURE:** Lớp ngoài phải phủ trùm lên lớp tiếp xúc bên trong (`contact`) đủ lớn (`N-well` phủ `P-diffusion` tối thiểu `0.18 µm`; `li1` phủ `contact` tối thiểu `0.08 µm`) để bù sai số lệch mask (*misalignment*).
4. **EXTENSION:** `Poly` hoặc `Metal` phải nhô vượt qua vùng giao cắt một đoạn đủ dài.

> [!TIP]
> **Phân biệt MOSIS SCMOS ($\lambda$) và SKY130 ($\mu\text{m}$):**
> Giáo trình đại cương hay dùng hệ số tỉ lệ $\lambda$ (MOSIS SCMOS) để dễ hiểu khái niệm, nhưng trên thực tế tiến trình **SkyWater 130nm** làm việc trực tiếp theo đơn vị vật lý **$\mu\text{m}$** và độ chính xác signoff phụ thuộc hoàn toàn vào bộ DRC trong technology file `sky130A.tech` của PDK.
