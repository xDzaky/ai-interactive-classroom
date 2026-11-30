# Master Engineering Plan V13: Studio Koordinat Kartesius & Transformasi Geometri + Sistem Visualisasi Bersih (Bilangan, Aljabar & Geometri Dasar)

Dokumen spesifikasi teknis ini dirancang untuk [xDzaky/ai-interactive-classroom](https://github.com/xDzaky/ai-interactive-classroom/commits/main/) dengan prinsip desain **ultra-clean, presisi buku teks, dan bebas embel-embel visual** (*zero clutter*), sehingga guru dapat menulis, menggambar garis matematika, dan memvisualisasikan seluruh materi **A. Bilangan (1–18)**, **B. Aljabar (1–10)**, dan **C. Geometri (1–16)** secara leluasa di **Whiteboard** maupun **Notes**.

*(Catatan Pre-Flight: Jalankan `git log -n 5 --stat` di lokal sebelum eksekusi untuk menyelaraskan jalur file terbaru dari implementasi V12.)*

---

## 1. Pemetaan Cakupan Materi (Audit Tanpa Duplikasi dengan V9–V12)

Agar arsitektur tetap ramping dan tidak membangun ulang modul yang sudah ada:

| Kelompok Materi | Sudah Ada di V9–V12 (Pertahankan & Tautkan) | Modul Baru yang Dibangun di V13 |
| :--- | :--- | :--- |
| **A. Bilangan (A.1–A.18)** | Bilangan bulat, positif/negatif, operasi $\pm/\times$ garis bilangan & keping muatan (`IntegerOpsWidget` V10), Faktor/FPB/KPK/Prima/Faktorisasi Prima (`FactorTreeWidget` V9), Pangkat & Akar (`exactRadical.ts` V12). | 1. **PEMDAS Step-by-Step Evaluator** (A.5)<br>2. **Fraction–Decimal–Percent–Ratio Bar** (A.6–A.11)<br>3. **Rounding & Estimation Number Line** (A.18) |
| **B. Aljabar (B.1–B.10)** | Tabel Nilai Fungsi (V9), SPtLSV / Garis Bilangan Interval (V9/V10), MathLive Auto-Format Block. | 1. **Algebra Expression Anatomy & Simplifier** (variabel, koefisien, konstanta, suku sejenis, substitusi: B.1–B.7)<br>2. **Linear Equation Balance Scale** ($ax + b = c$: B.9–B.10)<br>3. **Number Pattern Visualizer** (pola titik/barisan: B.8) |
| **C. Geometri (C.1–C.16)** | Bangun datar 2D, auto-labeling `A..H`, luas/keliling & jarak 2D/3D (V11/V12), Diagram Batang (`StatChartWidget`). | 1. **Interactive Cartesian Plane & Transformation Studio** (Koordinat Kartesius, Translasi, Refleksi, Rotasi, Komposisi Rotasi, Dilatasi: C.13–C.16)<br>2. **Lines, Angles, Virtual Protractor, Clock Angle & Parallel-Transversal Lab** (C.1–C.5)<br>3. **Circle Anatomy 8-Elements & Fold/Rotate Symmetry Lab** (C.11–C.12) + **Pictogram Chart** |

---

## 2. Prinsip Desain Visual "Clean & Bebas Embel-Embel"

Seluruh widget V13 wajib mematuhi *Design Token* buku teks modern:
- **Permukaan**: Putih bersih `#FFFFFF`, border tipis `1px solid #E2E8F0`, radius konsisten `10px`, tanpa *drop shadow* berat atau gradien dekoratif.
- **Palet Semantik Maksimal 3 Warna**:
  - **Objek Asal / Positif / Sumbu Utama**: Biru `#2563EB` & Slate Gelap `#0F172A`.
  - **Bayangan Transformasi / Sumbu Cermin / Negatif**: Merah-Pink `#E11D48`.
  - **Garis Proyeksi / Busur Sudut / Langkah Benar**: Hijau `#16A34A` (garis putus-putus `strokeDasharray="4 4"`).
- **Tipografi**: `Inter` (teks UI & label) + `KaTeX` (semua rumus, matriks, sudut, dan koordinat).
- **Toolbar Terpadu**: Tambahkan 1 tombol **`Kartesius`** yang bersih di toolbar utama Whiteboard & Notes (membuka langsung kanvas bidang Kartesius interaktif), sementara modul lainnya diakses rapi melalui tab `Alat Bantu` di `TemplateDrawer`.

---

## 3. Modul 1 — Interactive Cartesian Coordinate Plane & Geometric Transformation Studio (`object_type: "viz_cartesian"`)

Mengacu persis pada referensi `screenshot_20261129_144949.jpg` (Refleksi), `screenshot_20261129_150139.png` (Rotasi), dan `screenshot_20261129_150335.jpg` (Komposisi Rotasi).

### 3.1 Skema Data Kanonik (`packages/whiteboard-core/src/cartesianTypes.ts`)

```ts
export type TransformOp =
  | { kind: "translate"; dx: number; dy: number }
  | { kind: "reflect"; axis: "x" | "y" | "origin" | "y=x" | "y=-x" | "x=k" | "y=h"; k?: number }
  | { kind: "rotate"; center: [number, number]; angleDeg: number }
  | { kind: "dilate"; center: [number, number]; scale: number };

export interface CartesianEntity {
  id: string;
  type: "point" | "segment" | "polygon" | "vector";
  label: string;                // mis. "A", "B", "ΔABC"
  coords: [number, number][];   // 1 titik untuk point, n titik untuk polygon
  color: string;
}

export interface CartesianPlaneProps {
  cx: number; cy: number; width: number; height: number; rotation: number;
  xRange: [number, number];     // default [-6, 6]
  yRange: [number, number];     // default [-5, 5]
  gridStep: number;             // default 1
  snapToGrid: boolean;          // default true (snap 0.5 / 1 satuan)
  entities: CartesianEntity[];
  transforms: TransformOp[];    // mendukung 1 transformasi ATAU komposisi berantai (A -> A' -> A'')!
  animationT: number;           // [0..1] slider animasi halus (geser / cermin / busur putar)
  showProjections: boolean;     // garis putus-putus ke sumbu x & y
  showConnectorGuides: boolean; // garis putus-putus hijau A <-> A' (refleksi) atau busur α, β (rotasi)
  showSideTable: boolean;       // tabel Objek | Bayangan otomatis di kanan (seperti 144949.jpg)
  showMatrixCard: boolean;      // kartu matriks transformasi & langkah hitung (seperti 150139.png)
}
```

### 3.2 Engine Matematika Transformasi Eksak (`packages/math-core/src/transform2dEngine.ts`)
1. **Translasi** $T(a, b)$:
   $$(x', y') = (x + a,\; y + b)$$
2. **Refleksi (7 Sumbu Lengkap)**:
   - Sumbu $X$ ($M_x$): $(x, -y)$ | Sumbu $Y$ ($M_y$): $(-x, y)$ | Titik Asal $O(0,0)$: $(-x, -y)$
   - Garis $y = x$: $(y, x)$ | Garis $y = -x$: $(-y, -x)$
   - Garis $x = k$: $(2k - x,\; y)$ | Garis $y = h$: $(x,\; 2h - y)$
   - Visual: garis cermin berwarna merah tegas, titik asal biru, bayangan pink, garis hubung putus-putus hijau tegak lurus cermin, plus tabel `Objek | Bayangan` + rumus $A(x,y) \xrightarrow{M_y} A'(-x,y)$!
3. **Rotasi Tunggal & Komposisi Rotasi** ($R[O, \alpha]$ & $R[P(p,q), \alpha] \circ R[P(p,q), \beta]$):
   - Terhadap $O(0,0)$:
     $$\begin{pmatrix} x' \\ y' \end{pmatrix} = \begin{pmatrix} \cos\alpha & -\sin\alpha \\ \sin\alpha & \cos\alpha \end{pmatrix}\begin{pmatrix} x \\ y \end{pmatrix}$$
   - Terhadap $P(p,q)$ & Komposisi $R[P, \beta] \circ R[P, \alpha]$ (persis `screenshot_20261129_150335.jpg`):
     $$\begin{pmatrix} x'' - p \\ y'' - q \end{pmatrix} = \begin{pmatrix} \cos(\alpha+\beta) & -\sin(\alpha+\beta) \\ \sin(\alpha+\beta) & \cos(\alpha+\beta) \end{pmatrix}\begin{pmatrix} x - p \\ y - q \end{pmatrix}$$
   - Visual: ruas putus-putus jari-jari dari pusat ke $A, A', A''$, **busur lingkaran lintasan** dengan panah arah sudut $\alpha$ & $\beta$, proyeksi putus-putus ke sumbu $x, y$, dan kartu substitusi matriks step-by-step (pakai nilai eksak untuk sudut istimewa $0^\circ, \pm 30^\circ, \pm 45^\circ, \pm 60^\circ, \pm 90^\circ, \pm 180^\circ, \pm 270^\circ$ via `exactRadical.ts`!).
4. **Dilatasi** $D[P(p,q), k]$:
   $$(x', y') = \big(p + k(x - p),\; q + k(y - q)\big)$$
   - Visual: sinar proyeksi putus-putus dari pusat $P$ melewati tiap titik sudut bangun asal dan bayangan.
5. **Interaksi Langsung di Kanvas Kartesius**:
   - Klik di grid untuk menaruh titik `A, B, C, ...` otomatis; tarik titik secara bebas di grid → seluruh bayangan (`A', A''`), tabel koordinat, dan perhitungan matriks di samping ikut terbarui 60fps secara real-time!

---

## 4. Modul 2 — Studio Geometri Dasar Bersih (Sudut, Garis Sejajar, Lingkaran & Simetri)

### 4.1 Garis, Sudut, Busur Derajat, Jam & Garis Sejajar Transversal (`AngleTransversalWidget.tsx`)
Mengacu pada `LKPD_Pengukuran_dan_Jenis_Sudut.pdf`, `Garis-Dan-Sudut.pdf`, dan `MATERI-MATEMATIKA-KELAS-3-BAB-8.pdf`:
1. **Virtual Protractor (`Busur Derajat` 0°–180°)**:
   - Transparan, *draggable*, *rotatable*, skala ganda (dalam & luar), *auto-snap* pusat busur ke titik sudut bangun/sinar garis, otomatis membaca besar sudut & menampilkan klasifikasi: **Nol ($0^\circ$), Lancip ($0^\circ < \theta < 90^\circ$), Siku-Siku ($90^\circ$), Tumpul ($90^\circ < \theta < 180^\circ$), Lurus ($180^\circ$), Refleks ($180^\circ < \theta < 360^\circ$), Putaran Penuh ($360^\circ$)**.
2. **Sudut Jarum Jam Interaktif**:
   - Jam analog minimalis yang jarumnya bisa diputar/diatur (`HH:MM`, mis. `02:00` atau `03:25`) → menampilkan perhitungan exact:
     $$\theta_{\text{pendek}} = \left(H + \frac{M}{60}\right)\cdot 30^\circ, \quad \theta_{\text{panjang}} = M \cdot 6^\circ, \quad \Delta\theta = \min\big(|\theta_1-\theta_2|,\; 360^\circ - |\theta_1-\theta_2|\big)$$
3. **Lab Garis Sejajar & Transversal (`A1..A4`, `B1..B4`)**:
   - Dua garis sejajar ($a \parallel b$) dipotong garis transversal yang kemiringannya bisa ditarik live.
   - Tombol sorot 1-klik: **Berpelurus ($180^\circ$)**, **Berpenyiku ($90^\circ$)**, **Bertolak Belakang**, **Sehadap**, **Berseberangan Dalam/Luar**, **Dalam/Luar Sepihak** → pasangan sudut menyala warna serasi + solver otomatis persamaan sudut aljabar (mis. $(5x + 20^\circ) + (8x + 30^\circ) = 180^\circ \Rightarrow x = 10^\circ$)!

### 4.2 Anatomi 8 Unsur Lingkaran (`CircleAnatomyWidget.tsx`)
Mengacu pada `screenshot_20261129_140558.png` & `140636.png`:
- Lingkaran bersih dengan 3 titik tepi *draggable* (`A, B, C`) & pusat `O`:
  - Daftar klik-untuk-sorot 8 unsur: **(1) Titik Pusat `O`**, **(2) Jari-jari $\overline{AO}=\overline{BO}=\overline{CO}$**, **(3) Diameter $\overline{AC}=2r$**, **(4) Apotema $\overline{OD} \perp \overline{BC}$ + tanda $90^\circ$**, **(5) Tali Busur $\overline{BC}$**, **(6) Busur $\widehat{AC}$ (merah)**, **(7) Juring (hijau)**, **(8) Tembereng (kuning)**.
  - Panel samping menampilkan hubungan live $r = \frac{1}{2}d$, $d = 2r$, $K = 2\pi r = \pi d$, dan $L = \pi r^2 = \frac{1}{4}\pi d^2$.

### 4.3 Simulator Simetri Lipat & Simetri Putar (`SymmetryLabWidget.tsx`)
Mengacu pada `Materi-Simetri-Lipat-Dan-Putar-Bangun-Datar.pdf`:
- Mendukung seluruh bangun datar (Persegi, Persegi Panjang, Belah Ketupat, Jajar Genjang, Segitiga Sama Kaki/Sama Sisi/Siku-Siku/Sembarang, Trapesium Sama Kaki/Siku/Sembarang, Layang-Layang, Lingkaran) + tabel ringkasan otomatis.
- **Mode Simetri Lipat**: Garis putus-putus sumbu simetri dapat diklik → animasi lipat separuh bangun ($0^\circ \to 180^\circ$ dengan perspektif 3D halus) membuktikan apakah kedua sisi saling menutupi kongruen!
- **Mode Simetri Putar**: Slider rotasi $0^\circ \to 360^\circ$ (dengan *ghost outline* posisi awal dan huruf `A, B, C` yang ikut berputar) otomatis memberi tanda centang hijau tiap kali bangun menempati bingkainya kembali (mis. segitiga sama sisi di $120^\circ, 240^\circ, 360^\circ \Rightarrow 3$ simetri putar!).
- **Bonus Bangun Datar (`MATERI-MATEMATIKA-KELAS-3-BAB-8.pdf`)**: Toggle *tick-marks* sisi sama panjang (`|`, `||`), tanda sejajar (`>`), dan tipe chart **Diagram Gambar (*Pictogram*)** pada `StatChartWidget`!

---

## 5. Modul 3 — Clean Visual Builders untuk Bilangan (A) & Aljabar Dasar (B)

| Widget Bersih Baru | Materi yang Dicakup | Mekanik Visual & Interaksi |
| :--- | :--- | :--- |
| **`PemdasStepperWidget.tsx`** | A.5 Urutan Operasi (PEMDAS/KABATAKU) | Guru ketik ekspresi mis. `12 + 3 × (8 - 2^2) ÷ 2` → parser AST menyorot sub-ekspresi prioritas tertinggi lalu menurunkannya baris demi baris secara bersih (*Step-by-Step Reveal*). |
| **`FractionRatioWidget.tsx`** | A.6–A.11 Pecahan, Desimal, Persen, Rasio & Proporsi + A.18 Pembulatan | Batang/lingkaran pecahan interaktif (atur pembilang/penyebut via slider) → konversi serentak `3/4 = 0,75 = 75%`; mode **Proporsi** ($a:b = c:d$) dengan visual pita perbandingan; mode **Pembulatan** pada garis bilangan memperlihatkan titik tengah `.5` dan jarak ke puluhan/ratusan terdekat. |
| **`AlgebraStudioWidget.tsx`** | B.1–B.10 Aljabar Dasar (Variabel, Suku Sejenis, Substitusi, Pola Bilangan, PLSV & PtLSV) | **Tab 1 — Anatomi & Penyederhanaan**: Sorot warna berbeda untuk **Koefisien**, **Variabel**, **Konstanta**, & kelompokkan **Suku Sejenis** ($3x + 2y + 5x - y \to 8x + y$) + kotak **Substitusi** ($x = 4$).<br>**Tab 2 — Timbangan PLSV**: Visual timbangan bersih untuk $2x + 3 = 11$ — guru klik `−3` lalu `÷2` di kedua ruas dan timbangan tetap seimbang hingga tersisa $x = 4$!<br>**Tab 3 — Pola Bilangan**: Visualisasi susunan titik (*dot pattern*) untuk pola aritmetika, geometri, persegi ($n^2$), segitiga ($\frac{n(n+1)}{2}$), dan Fibonacci beserta rumus suku ke-$n$ ($U_n$). |

---

## 6. Pemetaan File Target & Roadmap Implementasi V13

### 6.1 Pemetaan File Baru & Modifikasi
| Paket / Direktori | File Target | Ringkasan Implementasi |
| :--- | :--- | :--- |
| `packages/whiteboard-core` | `src/cartesianTypes.ts` *(baru)*, `src/index.ts` | Tambah `object_type: "viz_cartesian"` (`CartesianPlaneProps`) serta jenis helper baru (`angle_transversal`, `circle_anatomy`, `symmetry_lab`, `pemdas_stepper`, `fraction_ratio`, `algebra_studio`). |
| `packages/math-core` | `src/transform2dEngine.ts` *(baru)*, `src/angleClockEngine.ts` *(baru)*, `src/pemdasAlgebraEngine.ts` *(baru)*, `src/v13CoreMath.test.ts` *(baru)* | Engine transformasi 2D eksak (7 refleksi, rotasi $O(0,0)$ & $P(p,q)$, komposisi rotasi, translasi, dilatasi + nilai akar eksak); kalkulator sudut jam & transversal; evaluator AST PEMDAS, penyederhana suku sejenis, solver PLSV, & pola bilangan. |
| `apps/web/src/components/math` | `CartesianPlaneWidget.tsx` *(baru)*, `AngleTransversalWidget.tsx` *(baru)*, `CircleAnatomyWidget.tsx` *(baru)*, `SymmetryLabWidget.tsx` *(baru)* | Renderer SVG/Canvas ultra-clean untuk Bidang Kartesius + Transformasi + tabel/matriks samping, Busur/Jam/Transversal, 8 Unsur Lingkaran, dan Animasi Simetri Lipat/Putar. |
| `apps/web/src/components/helpers` | `PemdasStepperWidget.tsx` *(baru)*, `FractionRatioWidget.tsx` *(baru)*, `AlgebraStudioWidget.tsx` *(baru)* | Modul *lazy-loaded* bersih untuk Bilangan (A) dan Aljabar Dasar (B). |
| `apps/web/src/pages/whiteboard` & `pages/notes` | `PersonalRoomPage.tsx`, `WhiteboardOverlay.tsx`, `NotesCanvas.tsx`, `TemplateDrawer.tsx`, `StatChartWidget.tsx` | Tambah tombol bersih **`Kartesius`** di toolbar Whiteboard & Notes; daftarkan semua widget V13 di `TemplateDrawer` & `WhiteboardOverlay`/`NotesCanvas`; tambah tipe **Diagram Gambar (*Pictogram*)** di `StatChartWidget`. |

### 6.2 Urutan Sprint & Kriteria Verifikasi

- **Sprint 1 — Interactive Cartesian Coordinate Plane & Transformation Studio (`CartesianPlaneWidget`)**:
  - Implementasi `cartesianTypes.ts`, `transform2dEngine.ts`, dan `CartesianPlaneWidget.tsx` + tombol **`Kartesius`** di toolbar Whiteboard & Notes.
  - *Verifikasi*: Unit test `transform2dEngine`: refleksi `A(-3,4)` terhadap sumbu $Y \to A'(3,4)$; rotasi `A(3,4)` sebesar $90^\circ$ pusat $O(0,0) \to A'(-4,3)$; komposisi rotasi $R[P(1,2), 90^\circ] \circ R[P(1,2), 90^\circ]$ sesuai matriks $\cos(\alpha+\beta)$; drag titik di grid memperbarui bayangan, busur, tabel, dan matriks 60fps tanpa flicker.
- **Sprint 2 — Geometry Visualizers (Protractor/Clock/Transversal, 8 Circle Elements, Fold/Rotate Symmetry & Pictogram)**:
  - Bangun `AngleTransversalWidget`, `CircleAnatomyWidget`, `SymmetryLabWidget`, dan *Pictogram* mode pada `StatChartWidget`.
  - *Verifikasi*: Jam `02:00` menghasilkan $60^\circ$ & `03:25` menghasilkan $47.5^\circ$; transversal memverifikasi seluruh 5 hubungan sudut; `SymmetryLab` memverifikasi tabel simetri lipat/putar (Persegi 4/4, Jajar Genjang 0/2, Segitiga Sama Sisi 3/3); semua 8 unsur lingkaran tersorot akurat.
- **Sprint 3 — Clean Number & Algebra Builders (`PEMDAS`, `Fraction/Ratio`, `Algebra Studio`) + Polish**:
  - Bangun `pemdasAlgebraEngine.ts`, `PemdasStepperWidget`, `FractionRatioWidget`, dan `AlgebraStudioWidget` (Suku Sejenis, Substitusi, Timbangan PLSV, Pola Bilangan), verifikasi responsivitas PC/Tablet/HP dan kelulusan penuh `pnpm test:all && pnpm build`.
