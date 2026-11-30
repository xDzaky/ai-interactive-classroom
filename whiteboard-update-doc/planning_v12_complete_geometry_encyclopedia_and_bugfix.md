# Master Mathematical & Engineering Specification V12: Forensik Bug `C→BE vs A→BE`, Sistem Auto-Labeling Kanonik (`A–H` & Titik Abstrak), dan Ensiklopedia Lengkap Rumus Geometri 2D & 3D

Dokumen ini disusun sebagai **referensi matematika murni sekaligus blueprint rekayasa perangkat lunak siap-eksekusi** untuk [xDzaky/ai-interactive-classroom](https://github.com/xDzaky/ai-interactive-classroom/commits/main/), mencakup:
1. **Forensik & Perbaikan Permanen Bug `screenshot_20261129_041108.jpg`** (kesalahan klaim `C ke BE` padahal visual menggambar `A ke BE = AO`, sekaligus kesalahan logika Heron pada $\triangle CBE$).
2. **Standar Auto-Labeling Kanonik & Titik Abstrak** untuk seluruh bangun datar 2D dan bangun ruang 3D (otomatis memberi huruf `A–H`, `T.ABCD`, `O`, titik tengah `M/P/Q`, dan titik rasio $\lambda \in [0,1]$ begitu bangun terdeteksi/dibuat).
3. **Ensiklopedia Lengkap Rumus Semua Bangun Datar (2D)** — sifat, titik sudut, garis istimewa, luas, keliling, diagonal, dan jarak 2D.
4. **Ensiklopedia Lengkap Rumus Semua Bangun Ruang (3D)** — 16 topik *All About Cube* ([mamatematika.wordpress.com](https://mamatematika.wordpress.com/2016/12/01/semua-tentang-bangun-ruang-kubus-all-about-cube/)), Balok, Prisma, Limas, Frustum, Tabung, Kerucut, Bola, Torus, Elipsoid, hingga 5 *Platonic Solids*.
5. **Ensiklopedia Lengkap Jarak & Sudut Dimensi Tiga (Semua Kombinasi Titik Sudut & Titik Abstrak)** — Titik-ke-Titik, Titik-ke-Garis, Titik-ke-Bidang, Garis-ke-Garis Bersilangan, serta Sudut Garis-Bidang & Dihedral.
6. **Arsitektur Kode Zero-Mismatch & Suite Verifikasi Unit Test** agar visual 3D/2D dan kartu penurunan rumus **mustahil lagi tidak sinkron**.

*(Catatan Pre-Flight: Jalankan `git log -n 5 --stat` di lokal sebelum eksekusi untuk memastikan jalur file hasil implementasi V11 terakhir pada `packages/math-core` dan `apps/web/src/components/math`.)*

---

## 1. Forensik Root Cause Bug `screenshot_20261129_041108.jpg`

Pada objek **kiri atas** di `screenshot_20261129_041108.jpg`, terjadi **3 kegagalan berantai** yang harus dibereskan di akar arsitekturnya:

### 1.1 Diagnosis 3 Akar Kesalahan
1. **Desinkronisasi Label Vertex & Raycast Depth (Mengapa `A` terbaca `C`)**:
   - Secara visual, garis merah jelas ditarik dari **pojok kiri-bawah-depan (`A`)** tegak lurus ke titik tengah diagonal sisi depan **`BE`** (terlihat tanda siku-siku di pojok kiri-bawah-depan dan tanda siku-siku di titik potong tengah `BE`). Itu adalah konstruksi **Jarak titik `A` ke garis `BE` = `AO`**.
   - Namun kartu rumus di sebelahnya menulis **`Jarak titik C ke garis BE`**. Ini disebabkan dua hal:
     - **Konvensi sumbu-$Z$ Three.js vs konvensi buku teks Indonesia terbalik/bergeser** (atau `pickVertex` memilih vertex belakang yang berdekatan di proyeksi 2D alih-alih vertex terdepan berdasarkan jarak ke kamera).
     - **Label huruf `A, B, C, D, E, F, G, H` tidak tampil otomatis pada kubus**, sehingga user maupun sistem tidak melihat langsung pemetaan huruf pada tiap pojok.
2. **Kesalahan Klasifikasi Segitiga pada $\triangle CBE$ (Bug Logika Heron)**:
   - Andaikan query *benar-benar* meminta **Jarak titik `C` ke garis `BE`** pada kubus `ABCD.EFGH` berusuk $a$:
     - Panjang sisi-sisi $\triangle CBE$: $CB = a$, $BE = a\sqrt{2}$, $CE = a\sqrt{3}$.
     - Uji Pythagoras:
       $$CB^2 + BE^2 = a^2 + (a\sqrt{2})^2 = a^2 + 2a^2 = 3a^2 = CE^2 \implies \angle CBE = 90^\circ$$
     - Karena $\triangle CBE$ **siku-siku tepat di $B$**, maka proyeksi tegak lurus titik `C` pada garis `BE` adalah **titik `B` itu sendiri ($O \equiv B$)**! Jaraknya langsung $CB = a$ tanpa perlu Rumus Heron dan **tidak boleh** menggambar garis ke titik tengah `BE`.
     - Engine lama hanya mengecek siku-siku di titik target $P$ ($\angle UPV = 90^\circ$), lupa mengecek $\angle PUV = 90^\circ$ ($t = 0$) dan $\angle PVU = 90^\circ$ ($t = 1$)!
3. **Visual dan Rumus Tidak Berasal dari Satu Sumber Kebenaran (*Single Source of Truth*)**:
   - Visual menggambar proyeksi `A → BE`, sedangkan kalkulator rumus menghitung `C → BE`.

### 1.2 Lima Hukum Wajib Perbaikan Arsitektur (Zero-Mismatch Contract)
1. **Hukum 1 — Konvensi Koordinat & Pelabelan Kanonik Tunggal (`RIGHT-HANDED Y-UP`)**:
   Untuk kubus/balok `ABCD.EFGH` dalam sistem koordinat Three.js ($+X$ kanan, $+Y$ atas, $+Z$ menghadap kamera/depan):
   - Alas (CCW dilihat dari atas, dimulai dari **kiri-depan**):
     $$A = (0, 0, l), \quad B = (p, 0, l), \quad C = (p, 0, 0), \quad D = (0, 0, 0)$$
   - Tutup Atas (tepat di atas `A, B, C, D`):
     $$E = (0, t, l), \quad F = (p, t, l), \quad G = (p, t, 0), \quad H = (0, t, 0)$$
   - **Verifikasi**: Sisi depan adalah persegi `ABFE` (di $z = l$), sisi belakang `DCGH` (di $z = 0$), diagonal sisi depan adalah `AF` dan `BE`, sehingga `A` ke `BE` berada di bidang depan `ABFE` dengan $\triangle ABE$ siku-siku di `A` dan $AO = \frac{AB \cdot AE}{BE} = \frac{a\sqrt{2}}{2}$!
2. **Hukum 2 — Auto-Labeling Wajib Aktif Secara Default**:
   Setiap kali bangun datar atau bangun ruang dibuat/terdeteksi (dari Template, Auto-Shape 2D, atau Multi-Stroke 3D), **label huruf kanonik otomatis muncul** dengan vektor geser keluar dari centroid $\mathbf{p}_{\text{label}} = \mathbf{v}_i + \delta \cdot \frac{\mathbf{v}_i - \mathbf{c}}{\|\mathbf{v}_i - \mathbf{c}\|}$ sehingga tidak pernah menutupi rusuk.
3. **Hukum 3 — Front-Most 3D Raycast Picking**:
   Saat user mengklik titik sudut, sortir seluruh kandidat dalam radius layar $18\text{ px}$ berdasarkan jarak Euclidean terdekat ke posisi kamera (`camera.position.distanceTo(worldVertex)`), sehingga klik di pojok depan **selalu** memilih `A`, bukan `D` atau `C` di belakangnya!
4. **Hukum 4 — Single-Source Derivation-to-Geometry Binding**:
   Renderer 3D/2D **dilarang** menghitung ulang titik proyeksi `O` atau segitiga pembantu sendiri; ia **wajib** merender langsung `result.helperGeometry` yang dikeluarkan oleh `solveGeometryDistance(query)` — menjamin 100% visual identik dengan rumus!
5. **Hukum 5 — Klasifikasi Lengkap 6 Kasus Proyeksi Titik $P$ ke Garis $UV$**:
   Hitung parameter proyeksi eksak:
   $$t = \frac{(P - U) \cdot (V - U)}{\|V - U\|^2}, \qquad O = U + t(V - U)$$

| Kondisi Matematis Eksak | Letak Kaki Proyeksi $O$ | Metode Pembuktian Buku Teks yang Dipilih | Rumus yang Ditampilkan |
| :--- | :--- | :--- | :--- |
| **Kasus 1**: $d = \|P - O\| = 0$ | $P \in \overleftrightarrow{UV}$ | Titik terletak pada garis | $d = 0$ |
| **Kasus 2**: $|t| < 10^{-7}$ ($\angle PUV = 90^\circ$) | $O \equiv U$ *(cth: `C → BE` pada kubus!)* | Siku-siku di $U$ ($PU \perp UV$) | $d = PU$ |
| **Kasus 3**: $|t - 1| < 10^{-7}$ ($\angle PVU = 90^\circ$) | $O \equiv V$ | Siku-siku di $V$ ($PV \perp UV$) | $d = PV$ |
| **Kasus 4**: $|(U-P)\cdot(V-P)| < 10^{-7}$ ($\angle UPV = 90^\circ$) | $O$ di dalam segmen $UV$ *(cth: `A → BE`, `B → AG`!)* | **Teknik Luas Segitiga** | $\cancel{\frac{1}{2}} PU \cdot PV = \cancel{\frac{1}{2}} UV \cdot PO \implies PO = \frac{PU \cdot PV}{UV}$ |
| **Kasus 5**: $|\|PU\| - \|PV\|| < 10^{-7}$ (sama kaki / sama sisi) | $O = \frac{U+V}{2}$ *(cth: `G → BE` pada $\triangle BEG$ sama sisi!)* | **Teorema Pythagoras (Segitiga Sama Kaki)** | $PO = \sqrt{PU^2 - \left(\frac{1}{2}UV\right)^2}$ |
| **Kasus 6**: Segitiga sembarang ($0 < t < 1$, atau $t < 0$ / $t > 1$ pada perpanjangan garis) | $O = U + t(V - U)$ *(gambar perpanjangan garis putus-putus jika $t \notin [0,1]$!)* | **Proyeksi / Aturan Kosinus / Rumus Heron** | $\cos U = \frac{PU^2 + UV^2 - PV^2}{2 \cdot PU \cdot UV} \implies UO = PU\cos U,\; PO = \sqrt{PU^2 - UO^2}$ (atau $PO = \frac{2L_{\triangle PUV}}{UV}$) |

---

## 2. Sistem Auto-Labeling Kanonik & Taksonomi Titik Abstrak (2D & 3D)

### 2.1 Aturan Penamaan Otomatis (`packages/geometry-core/src/canonicalLabeling.ts`)
Ketika suatu bangun terdeteksi/dibuat, sistem otomatis membangkitkan 2 lapis titik:
- **Lapis 1 — Titik Primer (Otomatis Tampil)**: Huruf kapital berurutan `A, B, C, ...` (selalu urutan CCW pada alas dimulai dari kiri-bawah/kiri-depan; tutup atas tepat sejajar di atasnya; puncak limas/kerucut selalu **`T`**; pusat lingkaran/bola/elips selalu **`O`**).
- **Lapis 2 — Titik Abstrak & Sekunder (Muncul saat Hover / Snap / Query)**:
  - **Titik Tengah Rusuk (*Midpoint*)**: `P, Q, R, S` atau `M_{AB}` (koordinat $\frac{A+B}{2}$).
  - **Titik Rasio Bebas pada Rusuk**: $K$ membagi $AB$ dengan rasio $m:n \implies K = \frac{nA + mB}{m+n}$ ($\lambda = \frac{m}{m+n} \in (0,1)$).
  - **Titik Pusat Sisi / Alas**: `O` (perpotongan diagonal alas), `O_1, O_2` (pusat alas & tutup tabung/prisma), `O_{\text{ruang}}` (pusat simetri bangun ruang).
  - **Titik Kaki Proyeksi Tegak Lurus**: `O` atau `P'` (otomatis tercipta saat mengukur jarak titik ke garis/bidang).
  - **Titik Istimewa Segitiga**: `G` (*centroid*/titik berat), `H` (*orthocenter*/titik tinggi), `I` (*incenter*/pusat lingkaran dalam), `O` (*circumcenter*/pusat lingkaran luar).

---

## 3. Ensiklopedia Lengkap Bangun Datar (2D): Titik, Sifat, Rumus & Jarak

### 3.1 Katalog Lengkap 12 Bangun Datar 2D

| Bangun Datar | Label Otomatis & Titik Khusus | Sifat Geometris Inti | Rumus Luas ($L$), Keliling ($K$), & Elemen Kunci |
| :--- | :--- | :--- | :--- |
| **1. Persegi** | `A, B, C, D` (CCW) + pusat `O` | 4 sisi sama ($s$), 4 sudut $90^\circ$, 2 diagonal sama & saling tegak lurus ($AC \perp BD$). | $L = s^2 = \frac{1}{2}d^2$; $K = 4s$; Diagonal $d = s\sqrt{2}$; $OA = \frac{s\sqrt{2}}{2}$; Invers: $s = \sqrt{L} = \frac{K}{4} = \frac{d\sqrt{2}}{2}$. |
| **2. Persegi Panjang** | `A, B, C, D` + pusat `O` | $AB = CD = p$, $BC = AD = l$, 4 sudut $90^\circ$, diagonal sama panjang tapi tidak saling tegak lurus ($p \ne l$). | $L = p \cdot l$; $K = 2(p + l)$; Diagonal $d = \sqrt{p^2 + l^2}$; Jarak $A \to BD = \frac{p \cdot l}{\sqrt{p^2+l^2}}$ (Teknik Luas Segitiga). |
| **3. Segitiga Siku-Siku** | `A, B, C` (siku di `B` atau `A`) + kaki tinggi `D` pada sisi miring | $a^2 + b^2 = c^2$ ($c$ hipotenusa). | $L = \frac{1}{2}ab = \frac{1}{2}ch_c$; $K = a+b+c$; Tinggi ke hipotenusa $h_c = \frac{ab}{c}$; Proyeksi $AD = \frac{b^2}{c},\; BD = \frac{a^2}{c},\; h_c^2 = AD \cdot BD$. |
| **4. Segitiga Sama Sisi** | `A, B, C` + tinggi `CD` + pusat `O` | $a=b=c=s$, semua sudut $60^\circ$, $G \equiv H \equiv I \equiv O$. | $t = \frac{s\sqrt{3}}{2}$; $L = \frac{s^2\sqrt{3}}{4}$; $K = 3s$; $r_{\text{dalam}} = \frac{s\sqrt{3}}{6}$; $R_{\text{luar}} = \frac{s\sqrt{3}}{3}$. |
| **5. Segitiga Sama Kaki** | `A, B, C` ($AC = BC = b$, alas $AB = a$) + tengah alas `D` | $\angle A = \angle B$, garis tinggi $CD$ membagi alas sama panjang. | $t = \sqrt{b^2 - \left(\frac{a}{2}\right)^2}$; $L = \frac{1}{2}at$; $K = a + 2b$. |
| **6. Segitiga Sembarang** | `A, B, C` + kaki tinggi `D`, berat `G`, dalam `I`, luar `O` | Sisi $a, b, c$, setengah keliling $s = \frac{a+b+c}{2}$. | **Heron**: $L = \sqrt{s(s-a)(s-b)(s-c)}$; **Trig**: $L = \frac{1}{2}ab\sin C$; **Tinggi**: $h_a = \frac{2L}{a}$; **Garis Berat**: $m_a = \frac{1}{2}\sqrt{2b^2+2c^2-a^2}$; **Aturan Sinus**: $\frac{a}{\sin A} = \frac{b}{\sin B} = \frac{c}{\sin C} = 2R$; **Aturan Kosinus**: $c^2 = a^2+b^2-2ab\cos C$; $r = \frac{L}{s},\; R = \frac{abc}{4L}$. |
| **7. Jajar Genjang** | `A, B, C, D` + kaki tinggi `E` + pusat `O` | $AB \parallel CD$, $AD \parallel BC$, diagonal saling membagi dua. | $L = a \cdot t = a \cdot b \sin\theta$; $K = 2(a + b)$; Hukum Jajar Genjang: $d_1^2 + d_2^2 = 2(a^2 + b^2)$. |
| **8. Belah Ketupat** | `A, B, C, D` + pusat `O` | 4 sisi sama ($s$), diagonal $d_1 \perp d_2$ saling membagi dua. | $L = \frac{1}{2}d_1 d_2 = s^2\sin\theta$; $K = 4s$; Sisi $s = \sqrt{\left(\frac{d_1}{2}\right)^2 + \left(\frac{d_2}{2}\right)^2}$; Tinggi $t = \frac{d_1 d_2}{2s}$. |
| **9. Layang-Layang** | `A, B, C, D` + pusat `O` | 2 pasang sisi berdekatan sama ($a, b$), $d_1 \perp d_2$, satu diagonal membagi dua yang lain. | $L = \frac{1}{2}d_1 d_2$; $K = 2(a + b)$. |
| **10. Trapesium (Siku, Sama Kaki, Sembarang)** | `A, B, C, D` ($AB \parallel DC$) + kaki tinggi `E, F` | Sepasang sisi sejajar $a$ (bawah) & $b$ (atas), tinggi $t$. | $L = \frac{(a+b) \cdot t}{2}$; $K = a+b+c+d$; Garis tengah $m = \frac{a+b}{2}$; Pada trapesium sama kaki: $c = d = \sqrt{t^2 + \left(\frac{a-b}{2}\right)^2}$. |
| **11. Lingkaran, Juring & Tembereng** | Pusat `O`, tepi `A, B`, tali busur `AB`, apotema `OM` | Jari-jari $r$, diameter $d = 2r$, sudut pusat $\alpha$ (derajat) atau $\theta$ (radian). | $L = \pi r^2$; $K = 2\pi r$; Panjang Busur $s = \frac{\alpha}{360^\circ}\cdot 2\pi r = r\theta$; Luas Juring $L_j = \frac{\alpha}{360^\circ}\pi r^2 = \frac{1}{2}r^2\theta$; Tali Busur $AB = 2r\sin\frac{\theta}{2}$; Apotema $OM = r\cos\frac{\theta}{2}$; Luas Tembereng $L_{\text{temb}} = \frac{1}{2}r^2(\theta - \sin\theta)$; Garis Singgung dari titik luar $P$ ($OP = d$): $PT = \sqrt{d^2 - r^2}$. |
| **12. Elips & Poligon Beraturan Segi-$n$** | Elips: `O`, `F_1, F_2`, `A_1, A_2`, `B_1, B_2`. Poligon-$n$: `A_1..A_n`, pusat `O`, apotema `OM` | Elips semi-sumbu $a \ge b$, eksentrisitas $e = \frac{c}{a}$ ($c = \sqrt{a^2-b^2}$). Poligon-$n$ sisi $s$. | **Elips**: $L = \pi ab$; $K \approx \pi\left[3(a+b) - \sqrt{(3a+b)(a+3b)}\right]$ (Ramanujan). **Poligon-$n$**: Sudut dalam $\beta = \frac{(n-2)180^\circ}{n}$; Apotema $a_p = \frac{s}{2\tan(\pi/n)}$; $R = \frac{s}{2\sin(\pi/n)}$; $L = \frac{n s^2}{4\tan(\pi/n)} = \frac{1}{2} K \cdot a_p$; Jumlah Diagonal $= \frac{n(n-3)}{2}$. |

### 3.2 Rumus Universal Jarak & Luas Poligon 2D (Koordinat Analitik)
- **Jarak Titik $P_1(x_1, y_1)$ ke $P_2(x_2, y_2)$**: $d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$.
- **Jarak Titik $P(x_0, y_0)$ ke Garis $ax + by + c = 0$**: $d = \frac{|ax_0 + by_0 + c|}{\sqrt{a^2 + b^2}}$.
- **Luas Poligon Sembarang (*Shoelace Formula*)**: $L = \frac{1}{2}\left|\sum_{i=1}^{n}(x_i y_{i+1} - x_{i+1} y_i)\right|$ (berlaku untuk poligon konveks maupun cekung seperti bentuk mahkota!).

---

## 4. Ensiklopedia Lengkap Bangun Ruang (3D): Semua Rumus, Invers & Titik

### 4.1 Kubus `ABCD.EFGH` — 16 Topik Lengkap ("All About Cube")
Mengacu pada [mamatematika.wordpress.com](https://mamatematika.wordpress.com/2016/12/01/semua-tentang-bangun-ruang-kubus-all-about-cube/) (panjang rusuk = $a$ atau $r$):
- **Sifat Kubus**: $V_{\text{vertex}} = 8$ (`A..H`), $E_{\text{edge}} = 12$, $F_{\text{face}} = 6$ (persegi kongruen), Euler $V - E + F = 8 - 12 + 6 = 2$, $12$ diagonal sisi ($a\sqrt{2}$), $4$ diagonal ruang ($a\sqrt{3}$), $6$ bidang diagonal persegi panjang ($L_{\text{bd}} = a^2\sqrt{2}$).
- **Rumus Langsung & Invers Lengkap (16 Kasus)**:
  1. $V$ dari $r$: $V = r^3$
  2. $V$ dari $L_s$: $r = \sqrt{L_s} \implies V = (\sqrt{L_s})^3$
  3. $V$ dari $L_p$: $L_s = \frac{L_p}{6},\; r = \sqrt{\frac{L_p}{6}} \implies V = r^3$
  4. $V$ dari $L_a$ & $t$: $V = L_a \cdot t$
  5. $r$ dari $V$ (akar pangkat tiga): $r = \sqrt[3]{V}$
  6. $r$ dari $V$ (faktorisasi prima): $V = \prod p_i^{3k_i} \implies r = \prod p_i^{k_i}$
  7. $r$ dari $L_s$: $r = \sqrt{L_s}$
  8. $r$ dari $L_p$: $r = \sqrt{\frac{L_p}{6}}$
  9. Total panjang 12 rusuk ($K_{\text{total}}$): $K_{\text{total}} = 12r = 12\sqrt[3]{V} = 12\sqrt{L_s} = 12\sqrt{\frac{L_p}{6}}$
  10. $L_s$ dari $r$: $L_s = r^2$
  11. $L_s$ dari $V$: $L_s = (\sqrt[3]{V})^2 = V^{2/3}$
  12. $L_s$ dari $L_p$: $L_s = \frac{L_p}{6}$
  13. $L_p$ dari $r$: $L_p = 6r^2$
  14. $L_p$ dari $L_s$: $L_p = 6 L_s$
  15. $L_p$ dari $V$: $L_p = 6(\sqrt[3]{V})^2$
  16. *Properties & Diagonals*: $d_s = r\sqrt{2}$, $d_r = r\sqrt{3}$, $L_{\text{bidang diagonal}} = r^2\sqrt{2}$, $r_{\text{in}} = \frac{r}{2}$, $R_{\text{circum}} = \frac{r\sqrt{3}}{2}$.

### 4.2 Katalog Lengkap Seluruh Bangun Ruang 3D Lainnya

| Bangun Ruang | Label Kanonik & Koordinat Acuan | Volume ($V$), Luas Permukaan ($L_p$), Total Rusuk & Diagonal |
| :--- | :--- | :--- |
| **Balok (`Cuboid`)** | `ABCD.EFGH` ($p \times l \times t$) | $V = plt$; $L_p = 2(pl + pt + lt)$; $K_{\text{total}} = 4(p+l+t)$; 3 jenis diagonal sisi: $d_{pl} = \sqrt{p^2+l^2}$, $d_{pt} = \sqrt{p^2+t^2}$, $d_{lt} = \sqrt{l^2+t^2}$; Diagonal ruang: $d_r = \sqrt{p^2+l^2+t^2}$. |
| **Prisma Segi-$n$ (`Prism`)** | Segi-3: `ABC.DEF`; Segi-5: `ABCDE.FGHIJ`; Segi-6: `ABCDEF.GHIJKL`; Umum: `A_1..A_n.B_1..B_n` | $V = L_{\text{alas}} \cdot t$; $L_p = 2L_{\text{alas}} + K_{\text{alas}} \cdot t$; $V_{\text{vertex}} = 2n$, $E = 3n$, $F = n+2$; Prisma miring sudut $\alpha$: $t_{\text{tegak}} = l_{\text{rusuk}}\sin\alpha$. |
| **Limas Segi-$n$ (`Pyramid`)** | Puncak `T`, alas `A..D` (`T.ABCD`), pusat alas `O`, tengah rusuk alas `M` | $V = \frac{1}{3}L_{\text{alas}} \cdot t$; $L_p = L_{\text{alas}} + \sum L_{\text{sisi tegak}}$; Pada limas persegi beraturan (alas $a$, tinggi $t$): apotema sisi tegak $TM = \sqrt{t^2 + \left(\frac{a}{2}\right)^2}$, rusuk tegak $TA = \sqrt{t^2 + \frac{a^2}{2}}$, $L_p = a^2 + 2a\cdot TM$; $V_{\text{vertex}} = n+1$, $E = 2n$, $F = n+1$. |
| **Tetrahedron Beraturan (`T.ABC`)** | `T, A, B, C` (semua 6 rusuk = $a$), pusat alas `O` | Tinggi $TO = \frac{a\sqrt{6}}{3}$; $L_p = a^2\sqrt{3}$; $V = \frac{a^3\sqrt{2}}{12}$; Sudut dihedral $\cos\theta = \frac{1}{3}$ ($\approx 70.53^\circ$). |
| **Limas Terpancung (`Frustum`)** | `ABCD.EFGH` (luas alas $L_1$, luas atas $L_2$, tinggi $t$) | $V = \frac{t}{3}\left(L_1 + L_2 + \sqrt{L_1 L_2}\right)$; Untuk alas persegi ($a_1, a_2$): $s_{\text{miring}} = \sqrt{t^2 + \left(\frac{a_1 - a_2}{2}\right)^2}$, $L_p = a_1^2 + a_2^2 + 2(a_1+a_2)s_{\text{miring}}$. |
| **Tabung (`Cylinder`)** | Pusat alas `O_1`, tutup `O_2`, tepi `A, B` ($r, t$) | $V = \pi r^2 t$; $L_{\text{selimut}} = 2\pi r t$; $L_p = 2\pi r(r + t)$; Tabung tanpa tutup: $L = \pi r(r + 2t)$. |
| **Kerucut (`Cone`)** | Puncak `T`, pusat alas `O`, tepi `A` ($r, t, s$) | Garis pelukis $s = \sqrt{r^2 + t^2}$; $V = \frac{1}{3}\pi r^2 t$; $L_{\text{selimut}} = \pi r s$; $L_p = \pi r(r + s)$; Sudut juring selimut: $\alpha = \frac{r}{s}\cdot 360^\circ$. |
| **Kerucut Terpancung** | `O_1, O_2` ($R > r, t$) | $s = \sqrt{t^2 + (R - r)^2}$; $V = \frac{1}{3}\pi t(R^2 + Rr + r^2)$; $L_{\text{selimut}} = \pi(R + r)s$; $L_p = \pi(R^2 + r^2 + (R+r)s)$. |
| **Bola & Belahan Bola (`Sphere`)** | Pusat `O`, kutub `N, S`, tepi `A` ($R$) | **Bola**: $V = \frac{4}{3}\pi R^3$; $L_p = 4\pi R^2$. **Belahan Bola Pejal**: $V = \frac{2}{3}\pi R^3$; $L_p = 3\pi R^2$. **Tembereng Bola** (tinggi $h$): $V = \frac{\pi h^2}{3}(3R - h)$, $L_{\text{lengkung}} = 2\pi R h$. |
| **Torus & Elipsoid** | Torus: mayor $R$, minor $r$. Elipsoid: semi-sumbu $a, b, c$ | **Torus**: $V = 2\pi^2 R r^2$; $L_p = 4\pi^2 R r$. **Elipsoid**: $V = \frac{4}{3}\pi abc$; $L_p \approx 4\pi \left(\frac{a^p b^p + a^p c^p + b^p c^p}{3}\right)^{1/p}$ ($p \approx 1.6075$). |
| **Platonic Solids (Sisa 3)** | **Octahedron** ($V=6,E=12,F=8$), **Dodecahedron** ($V=20,E=30,F=12$), **Icosahedron** ($V=12,E=30,F=20$) | **Octahedron**: $V = \frac{\sqrt{2}}{3}a^3$, $L_p = 2\sqrt{3}a^2$. **Dodecahedron**: $V = \frac{15+7\sqrt{5}}{4}a^3$, $L_p = 3\sqrt{25+10\sqrt{5}}a^2$. **Icosahedron**: $V = \frac{5(3+\sqrt{5})}{12}a^3$, $L_p = 5\sqrt{3}a^2$. |

---

## 5. Ensiklopedia Lengkap Jarak & Sudut Dimensi Tiga (Titik Sudut + Semua Titik Abstrak)

### 5.1 Tabel Lengkap Semua Kasus Jarak pada Kubus `ABCD.EFGH` (Rusuk $a$)

Tabel ini menjadi **golden test oracle** untuk `packages/math-core/src/geometryDistanceEngine.ts`:

| Kategori | Contoh Query (Termasuk Titik Abstrak) | Segitiga / Bidang Pembantu | Metode Pembuktian | Hasil Eksak |
| :--- | :--- | :--- | :--- | :--- |
| **Titik → Titik** | `A → B` (rusuk) | — | Panjang rusuk | $a$ |
| **Titik → Titik** | `A → C` atau `B → E` atau `F → H` (diagonal sisi) | $\triangle ABC$ siku di `B` | Teorema Pythagoras | $a\sqrt{2}$ |
| **Titik → Titik** | `A → G` atau `C → E` (diagonal ruang) | $\triangle ACG$ siku di `C` | Teorema Pythagoras | $a\sqrt{3}$ |
| **Titik → Midpoint** | `A → P` ($P$ tengah `BC`, sebidang) | $\triangle ABP$ siku di `B` ($a, \frac{a}{2}$) | Teorema Pythagoras | $\frac{a\sqrt{5}}{2}$ |
| **Titik → Midpoint** | `A → Q` ($Q$ tengah `CG` atau `FG`, beda bidang) | $\triangle ACQ$ siku di `C` ($a\sqrt{2}, \frac{a}{2}$) | Teorema Pythagoras | $\frac{3a}{2}$ *(karena $2a^2 + \frac{a^2}{4} = \frac{9a^2}{4}$!)* |
| **Titik → Pusat Sisi** | `A → O_{\text{EFGH}}` ($O$ pusat tutup atas) | $\triangle AEO$ siku di `E` ($a, \frac{a\sqrt{2}}{2}$) | Teorema Pythagoras | $\frac{a\sqrt{6}}{2}$ |
| **Midpoint → Midpoint** | `P` (tengah `AB`) $\to$ `Q` (tengah `CG`) | $\Delta = (\frac{a}{2}, \frac{a}{2}, a)$ | Jarak 3D / Pythagoras | $\frac{a\sqrt{6}}{2}$ |
| **Titik → Garis** | **`A → garis BE`** *(kasus screenshot `c32c11c5.png`)* | $\triangle ABE$ siku di **`A`** | **Teknik Luas Segitiga** | $AO = \frac{AB \cdot AE}{BE} = \frac{a \cdot a}{a\sqrt{2}} = \frac{a\sqrt{2}}{2}$ |
| **Titik → Garis** | **`C → garis BE`** *(kasus bug `screenshot_20261129_041108.jpg`!)* | $\triangle CBE$ siku di **`B`** ($CB \perp BE$) | **Siku-siku di $B$ ($O \equiv B$)** | $CB = a$ |
| **Titik → Garis** | **`G → garis BE`** (diagonal sisi seberang) | $\triangle BEG$ **sama sisi** ($a\sqrt{2}$) | Pythagoras ($O$ tengah `BE`) | $\sqrt{(a\sqrt{2})^2 - (\frac{a\sqrt{2}}{2})^2} = \frac{a\sqrt{6}}{2}$ |
| **Titik → Garis** | **`B → garis AG`** (sudut ke diagonal ruang) | $\triangle ABG$ siku di **`B`** ($a, a\sqrt{2}, a\sqrt{3}$) | **Teknik Luas Segitiga** | $BO = \frac{AB \cdot BG}{AG} = \frac{a \cdot a\sqrt{2}}{a\sqrt{3}} = \frac{a\sqrt{6}}{3}$ |
| **Titik → Garis** | **`P` (tengah `EF`) $\to$ `garis AG`** | $\triangle PAG$ sama kaki ($PA = PG = \frac{a\sqrt{5}}{2}$) | Pythagoras ($O$ tengah `AG`) | $\sqrt{\frac{5a^2}{4} - \frac{3a^2}{4}} = \frac{a\sqrt{2}}{2}$ |
| **Titik → Bidang** | **`A → bidang BCGF`** / **`A → bidang DCGH`** | Tegak lurus langsung di `B` / `D` | Proyeksi Ortogonal ($O \equiv B / D$) | $AB = a$ / $AD = a$ |
| **Titik → Bidang** | **`A → bidang BDHF`** (bidang diagonal) | Diagonal alas `AC ⊥ BD` di `O` | Proyeksi Ortogonal | $AO = \frac{1}{2}AC = \frac{a\sqrt{2}}{2}$ |
| **Titik → Bidang** | **`A → bidang BDE`** (bidang segitiga dekat) | Diagonal ruang `AG ⊥ BDE` ($1:2$) | Luas Segitiga / Proyeksi Diagonal | $\frac{1}{3}AG = \frac{a\sqrt{3}}{3}$ |
| **Titik → Bidang** | **`G → bidang BDE`** (bidang segitiga jauh) | Diagonal ruang `AG ⊥ BDE` ($2:1$) | Proyeksi Diagonal Ruang | $\frac{2}{3}AG = \frac{2a\sqrt{3}}{3}$ |
| **Titik → Bidang** | **`E → bidang BDG`** (segitiga seberang) | Diagonal `EC ⊥ BDG` ($2:1$) | Proyeksi Diagonal Ruang | $\frac{2}{3}EC = \frac{2a\sqrt{3}}{3}$ |
| **Garis ↔ Garis Bersilangan** | `AB` ↔ `CG`; `AE` ↔ `BD`; `BE` ↔ `CH` | Vektor normal bersama $\vec{n} = \vec{u}_1 \times \vec{u}_2$ | $d = \frac{|(\mathbf{p}_2-\mathbf{p}_1)\cdot\vec{n}|}{\|\vec{n}\|}$ | $a$; $\frac{a\sqrt{2}}{2}$; $a$ |

### 5.2 Formulasi Vektor Universal $\mathbb{R}^3$ (Berlaku untuk Balok, Prisma, Limas, Frustum, & Sembarang Polihedron!)
Untuk sembarang titik abstrak $P, U, V, A, B, C \in \mathbb{R}^3$:
1. **Jarak Titik ke Titik**:
   $$d(P_1, P_2) = \|P_2 - P_1\| = \sqrt{(x_2-x_1)^2 + (y_2-y_1)^2 + (z_2-z_1)^2}$$
2. **Jarak Titik ke Garis** $\overleftrightarrow{UV}$:
   $$\vec{w} = V - U, \quad t = \frac{(P - U)\cdot\vec{w}}{\|\vec{w}\|^2}, \quad O = U + t\vec{w}, \quad d = \|P - O\| = \frac{\|(P - U) \times \vec{w}\|}{\|\vec{w}\|}$$
3. **Jarak Titik ke Bidang** $\Pi(A, B, C)$:
   $$\vec{n} = (B - A) \times (C - A), \quad s = \frac{(P - A)\cdot\vec{n}}{\|\vec{n}\|^2}, \quad O = P - s\vec{n}, \quad d = |s|\cdot\|\vec{n}\| = \frac{|(P - A)\cdot\vec{n}|}{\|\vec{n}\|}$$
4. **Jarak 2 Garis Bersilangan (*Skew Lines*)** $L_1(P_1, \vec{u}_1)$ & $L_2(P_2, \vec{u}_2)$:
   $$d = \frac{|(P_2 - P_1)\cdot(\vec{u}_1 \times \vec{u}_2)|}{\|\vec{u}_1 \times \vec{u}_2\|} \quad (\text{jika } \vec{u}_1 \times \vec{u}_2 \ne \vec{0})$$
5. **Sudut Antar-Elemen 3D** *(bonus untuk Dimensi Tiga lanjut)*:
   - **Sudut 2 Garis**: $\cos\theta = \frac{|\vec{u}_1 \cdot \vec{u}_2|}{\|\vec{u}_1\|\|\vec{u}_2\|}$
   - **Sudut Garis & Bidang**: $\sin\alpha = \frac{|\vec{u} \cdot \vec{n}|}{\|\vec{u}\|\|\vec{n}\|}$
   - **Sudut Dihedral 2 Bidang**: $\cos\theta = \frac{|\vec{n}_1 \cdot \vec{n}_2|}{\|\vec{n}_1\|\|\vec{n}_2\|}$

---

## 6. Arsitektur Implementasi Kode (`ExactRadical` + Auto-Labeling + Zero-Mismatch Engine)

### 6.1 Engine Aljabar Akar Eksak (`packages/math-core/src/exactRadical.ts`)
Agar setiap hasil jarak pada kubus/balok/limas tampil dalam bentuk pecahan akar presisi ($\frac{a\sqrt{2}}{2}$, $\frac{a\sqrt{6}}{3}$, $\frac{3a}{2}$) dan tidak berubah menjadi desimal buram:

```ts
// Representasi eksak (num / den) * sqrt(radicand) * symbol
export interface ExactRadical {
  num: number;       // pembilang bulat
  den: number;       // penyebut bulat > 0 (selalu dirasionalkan!)
  radicand: number;  // bebas kuadrat (square-free integer >= 1)
  symbol?: string;   // mis. "a" untuk mode simbolik kubus
}

// Konversi kuadrat jarak rasional p/q menjadi ExactRadical terasionalkan:
// sqrt(p / q) = sqrt(p * q) / q -> keluarkan faktor kuadrat terbesar k^2 dari (p * q)
export function sqrtRational(p: number, q = 1, symbol?: string): ExactRadical;
export function formatExactRadicalLatex(r: ExactRadical): string;
```

### 6.2 Peta File Perubahan & Urutan Sprint

| Paket / Direktori | File Target | Ringkasan Implementasi |
| :--- | :--- | :--- |
| `packages/geometry-core` | `src/canonicalLabeling.ts` *(baru)*, `src/polyhedron.ts` | Standarisasi urutan vertex CCW `ABCD.EFGH` ($A=(0,0,l)$ kiri-depan), generator label otomatis untuk semua bangun 2D & 3D + titik khusus (`O`, `T`, midpoint rusuk, titik rasio $\lambda$). |
| `packages/math-core` | `src/exactRadical.ts` *(baru)*, `src/geometryDistanceEngine.ts`, `src/geometryFormulaEncyclopedia.ts` *(baru)*, `src/v12DistanceOracle.test.ts` *(baru)* | Engine `sqrtRational`, klasifikasi lengkap 6 kasus proyeksi titik-ke-garis (memperbaiki bug $\triangle CBE$ siku di `B`!), jarak titik-ke-bidang, garis bersilangan, sudut 3D, serta katalog rumus lengkap semua bangun 2D & 3D. |
| `apps/web/src/components/math` | `TongchuangSolidWidget.tsx`, `DistanceDerivationCard.tsx`, `GeometryEncyclopediaDrawer.tsx` *(baru)* | Aktifkan auto-label huruf `A–H` default saat objek dibuat; ganti raycast vertex agar memakai **front-most camera depth sorting**; ikat renderer 3D 100% pada `result.helperGeometry` (*single source of truth*); tambah UI picker titik tengah & titik rasio $\lambda$ serta laci ensiklopedia rumus per bangun. |
| `apps/web/src/pages/whiteboard` & `pages/notes` | `WhiteboardCanvas.tsx`, `NotesCanvas.tsx` | Aktifkan auto-labeling `A, B, C, ...` pada bangun datar 2D yang digambar/terdeteksi oleh `Auto-Shape` maupun `TemplateDrawer`, lengkap dengan *radial outward label offset* dan picker jarak 2D. |

### 6.3 Suite Verifikasi Wajib (`v12DistanceOracle.test.ts`)
Sebelum menandai V12 selesai, agent wajib memastikan seluruh assertion berikut **lulus 100%** (plus `pnpm test:all && pnpm build`):
1. **Regresi Bug `screenshot_20261129_041108.jpg`**:
   - Klik pojok kiri-bawah-depan kubus pada sudut pandang isometrik default **selalu** mengembalikan vertex **`A`** (bukan `C` atau `D`).
   - Query `A → BE`: `methodBadge === "Teknik Luas Segitiga"`, `footPoint === midpoint(B, E)`, `symbolicResultLatex === "\\frac{a\\sqrt{2}}{2}"`, dan `helperGeometry.distanceSegment[0] === vertex(A)`.
   - Query `C → BE`: `methodBadge === "Siku-siku di B"`, `footPoint === vertex(B)` ($t = 0$), `symbolicResultLatex === "a"`, **bukan** Rumus Heron dan **bukan** midpoint `BE`!
2. **Oracle Lengkap Kubus & Titik Abstrak**:
   - `A → C` $= a\sqrt{2}$, `A → G` $= a\sqrt{3}$, `G → BE` $= \frac{a\sqrt{6}}{2}$, `B → AG` $= \frac{a\sqrt{6}}{3}$, `A → Q(mid CG)` $= \frac{3a}{2}$, `A → BCGF` $= a$, `A → BDHF` $= \frac{a\sqrt{2}}{2}$, `A → BDE` $= \frac{a\sqrt{3}}{3}$, `G → BDE` $= \frac{2a\sqrt{3}}{3}$, `AE ↔ BD` $= \frac{a\sqrt{2}}{2}$.
3. **Auto-Labeling 2D & 3D**: Membuat segitiga, persegi, trapesium, kubus, balok, prisma segitiga, limas segiempat, tabung, kerucut, dan bola langsung menampilkan label huruf kanonik (`A–C`, `A–D`, `A–H`, `ABC.DEF`, `T.ABCD`, `O_1/O_2`, `T/O`, `O`) tanpa tumpang tindih dengan rusuk.
