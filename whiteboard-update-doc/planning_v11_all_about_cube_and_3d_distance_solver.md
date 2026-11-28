# Master Engineering Plan V11: Studio Lengkap "All About Cube" (16 Topik) & Interactive Distance Solver (Titik-ke-Titik, Titik-ke-Garis, Titik-ke-Bidang) untuk Bangun Datar 2D & Bangun Ruang 3D

Dokumen spesifikasi teknis ini dibangun di atas baseline commit terbaru pada repositori [xDzaky/ai-interactive-classroom](https://github.com/xDzaky/ai-interactive-classroom/commits/main/) (terverifikasi hingga `77de98c` + V10; jalankan `git log -n 5 --stat` di lokal sebelum eksekusi untuk menyelaraskan nama file terbaru) dan mengintegrasikan secara menyeluruh:
1. **16 Topik Materi Kubus** dari referensi [SEMUA TENTANG BANGUN RUANG KUBUS (All About Cube)](https://mamatematika.wordpress.com/2016/12/01/semua-tentang-bangun-ruang-kubus-all-about-cube/) beserta sub-halaman volume, rusuk akar pangkat tiga/faktorisasi prima, total panjang rusuk, luas sisi, luas permukaan, dan sifat kubus.
2. **Interactive Geometry Distance Engine** untuk **Bangun Datar 2D** maupun **Bangun Ruang 3D** (*Jarak Titik ke Titik*, *Jarak Titik ke Garis* dengan *Teknik Luas Segitiga*, dan *Jarak Titik ke Bidang*) yang otomatis menggambar garis bantu + segitiga siku-siku + simbol $90^\circ$ sekaligus memunculkan **kartu rumus & langkah penyelesaian di sebelah objek** secara real-time.

---

## 1. Modul 1 — "All About Cube" Interactive Studio (16 Topik Lengkap)

### 1.1 Matriks 16 Topik → Solver Deterministik & Sorotan Visual 3D (`packages/math-core/src/cubeAllAboutEngine.ts`)

Seluruh 16 topik dari [mamatematika.wordpress.com](https://mamatematika.wordpress.com/2016/12/01/semua-tentang-bangun-ruang-kubus-all-about-cube/) disatukan ke dalam **1 mesin solver eksak** (`solveCubeTopic(topicId, inputs)`) yang mengembalikan `{ symbolicStepsLatex, numericStepsLatex, exactRadical, decimalValue, highlight3D }`:

| # | Topik Materi Kubus | Input Diketahui | Rumus & Alur Penyelesaian Eksak | Sorotan Visual Otomatis pada Kubus 3D |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Volume kubus dari panjang rusuk | $r$ | $V = r \times r \times r = r^3$ | Animasi isian kubus satuan $r\times r\times r$ + label rusuk $r$ |
| 2 | Volume kubus dari luas 1 sisi | $L_s$ | $r = \sqrt{L_s} \implies V = r^3$ | Sorot 1 sisi (kuning) → sorot rusuk $r$ → isi volume |
| 3 | Volume kubus dari luas permukaan | $L_p$ | $L_s = \frac{L_p}{6} \implies r = \sqrt{L_s} \implies V = r^3$ | Sorot 6 sisi (bisa *unfold* sebentar) → 1 sisi → volume |
| 4 | Volume kubus dari luas alas & tinggi | $L_a, t$ | $V = L_a \times t$ | Sorot alas `ABCD` kuning + panah vertikal tinggi $t$ |
| 5 | Panjang rusuk via akar pangkat tiga | $V$ | $r = \sqrt[3]{V}$ (tampilkan tabel pangkat tiga $1^3..10^3$ & trik digit satuan!) | Sorot volume penuh → sorot 1 rusuk `AB` |
| 6 | Panjang rusuk via faktorisasi prima | $V$ | Pohon faktor prima $V = p_1^{3a}\cdot p_2^{3b} \implies r = p_1^a \cdot p_2^b$ *(integrasi `FactorTreeWidget` V9!)* | Munculkan mini pohon faktor di sebelah kubus + sorot rusuk $r$ |
| 7 | Panjang rusuk dari luas 1 sisi | $L_s$ | $r = \sqrt{L_s}$ | Sorot sisi alas kuning → sorot 2 rusuk pembentuknya |
| 8 | Panjang rusuk dari luas permukaan | $L_p$ | $L_s = \frac{L_p}{6} \implies r = \sqrt{\frac{L_p}{6}}$ | Sorot 6 sisi → 1 sisi → 1 rusuk |
| 9 | Total panjang semua rusuk (multi-cara) | $r$ / $V$ / $L_s$ / $L_p$ | $K_{\text{total}} = 12r$ (atau $12\sqrt[3]{V}$, $12\sqrt{L_s}$, $12\sqrt{L_p/6}$) | Sorot ke-12 rusuk menyala berurutan `1..12`! |
| 10 | Luas 1 sisi dari panjang rusuk | $r$ | $L_s = r \times r = r^2$ | Sorot alas `ABCD` warna kuning + label $r \times r$ |
| 11 | Luas 1 sisi dari volume | $V$ | $r = \sqrt[3]{V} \implies L_s = r^2$ | Volume → rusuk → sorot 1 sisi kuning |
| 12 | Luas 1 sisi dari luas permukaan | $L_p$ | $L_s = \frac{L_p}{6}$ | Sorot 6 sisi → fokus 1 sisi kuning |
| 13 | Luas permukaan dari panjang rusuk | $r$ | $L_p = 6 \times r^2$ | Sorot 6 sisi warna berbeda + tombol 1-klik **Buka Jaring** |
| 14 | Luas permukaan dari luas 1 sisi | $L_s$ | $L_p = 6 \times L_s$ | 1 sisi kuning → duplikasi sorot ke 6 sisi |
| 15 | Luas permukaan dari volume | $V$ | $r = \sqrt[3]{V} \implies L_p = 6r^2$ | Volume → rusuk → 6 sisi |
| 16 | Sifat-sifat bangun ruang kubus | Interaktif | 6 sisi persegi kongruen, 12 rusuk sama panjang, 8 titik sudut $90^\circ$, 12 diagonal sisi ($r\sqrt{2}$), 4 diagonal ruang ($r\sqrt{3}$), 6 bidang diagonal ($r^2\sqrt{2}$) | Daftar klik-untuk-sorot (*interactive property checklist*) yang menyalakan langsung elemen pada kubus 3D! |

### 1.2 UI "All About Cube" Drawer/Panel (`CubeStudyPanel.tsx`)
- Muncul saat kubus dipilih dan guru mengklik tombol **`Materi Kubus (16)`** pada toolbar 3D (tanpa mengotori toolbar utama):
  - **Mode Kalkulator Terbalik**: Guru cukup mengisi **salah satu** kotak input (`r`, `L_s`, `L_p`, `V`, atau `K_total`) → seluruh nilai lain + ukuran kubus 3D terbarui seketika.
  - **Selector 16 Topik**: Memilih topik langsung menyorot bagian 3D kubus dan memunculkan **Kartu Rumus Step-by-Step** di sisi kanan kubus (`always-beside` layout dari commit `2044fbe`), dengan mode *Hide/Reveal* per langkah!

---

## 2. Modul 2 — Interactive Geometry Distance Engine (Bangun Datar 2D & Bangun Ruang 3D)

Fitur inti yang langsung meniru alur penjelasan guru di 4 tangkapan layar (`185936`, `185955`, `190327`, `190307`): **ketika objek 2D/3D terdeteksi dan guru mengaktifkan alat `Jarak Titik` lalu memilih titik/garis/bidang pada objek, sistem otomatis menggambar konstruksi segitiga siku-siku pembantu + memunculkan kartu rumus & cara pengerjaan lengkap tepat di sebelah objek**.

### 2.1 Representasi Titik Terpilih (*Pickable Anchor Points* pada 2D & 3D)
Setiap bangun datar (`rect`, `triangle`, `trapezoid`, `polygon`, dll.) dan bangun ruang (`cube`, `cuboid`, `prism`, `pyramid`, dll.) mengekspor himpunan **Pickable Anchors**:
- **Titik Sudut Kanonik**: `A, B, C, D` (alas) dan `E, F, G, H` (atas) — lengkap dengan koordinat exact $(x, y, z)$ dalam satuan simbolik $a$ (atau $p, l, t$) dan numerik (cm).
- **Titik Tengah Rusuk & Bidang (*Midpoint Snap*)**: Klik di dekat tengah rusuk `AB` otomatis menghasilkan titik `P` (titik tengah `AB`), tengah alas `O` (perpotongan diagonal `AC` & `BD`), dll.

### 2.2 Tiga Mode Pengukuran & Pembuktian Otomatis (`packages/math-core/src/geometryDistanceEngine.ts`)

```ts
export type DistanceQuery =
  | { mode: "point_to_point"; p1: AnchorRef; p2: AnchorRef }
  | { mode: "point_to_line"; point: AnchorRef; lineStart: AnchorRef; lineEnd: AnchorRef }
  | { mode: "point_to_plane"; point: AnchorRef; planeVertices: AnchorRef[]; planeName: string };

export interface DistanceDerivationResult {
  title: string;                 // mis. "Jarak titik A ke titik G -> Diagonal Ruang"
  methodBadge: "Teorema Pythagoras" | "Teknik Luas Segitiga" | "Proyeksi Ortogonal" | "Aturan Kosinus";
  symbolicResultLatex: string;   // mis. "a\\sqrt{3}" atau "\\frac{1}{2}a\\sqrt{2}"
  numericResultLatex?: string;   // mis. "6\\sqrt{3} \\approx 10.39\\text{ cm}"
  stepsLatex: string[];          // Setiap baris penurunan (mendukung \cancel{\frac{1}{2}}!)
  helperGeometry: {
    distanceSegment: [Vec3, Vec3];         // Ruas jarak utama (merah tegas)
    footPoint?: { label: string; pos: Vec3 }; // Titik proyeksi O
    helperTriangle?: [Vec3, Vec3, Vec3];   // Segitiga pembantu (mis. ΔABC, ΔACG, ΔABE)
    rightAngleMarkers: Array<{ vertex: Vec3; u: Vec3; v: Vec3 }>; // Simbol 90° otomatis
    highlightedPlane?: Vec3[];             // Bidang target (mis. BCGF, BDHF)
    edgeLabels: Array<{ p1: Vec3; p2: Vec3; latex: string }>;
  };
}
```

#### Logika Matematika Exact per Mode:

1. **Mode 1 — Jarak Titik ke Titik ($P_1 \to P_2$)**:
   - Hitung vektor $\vec{d} = P_2 - P_1 = (\Delta x, \Delta y, \Delta z)$ dan panjang exact $d = \sqrt{\Delta x^2 + \Delta y^2 + \Delta z^2}$ (disederhanakan ke bentuk radikal eksak $k\sqrt{m}$ oleh `simplifyRadical(n)`!).
   - **Deteksi Segitiga Siku-Siku Pembantu Otomatis**:
     - Jika $\Delta z = 0$ dan $\Delta x \ne 0, \Delta y \ne 0$ (contoh `A → C`, **Diagonal Sisi**): pilih titik siku-siku $B = (P_{2,x}, P_{1,y}, P_{1,z})$, gambar $\triangle ABC$ merah + tanda siku-siku di $B$, lalu hasilkan langkah Pythagoras:
       $$AC^2 = AB^2 + BC^2 \implies AC^2 = a^2 + a^2 = 2a^2 \implies AC = \sqrt{2a^2} = a\sqrt{2}$$
     - Jika $\Delta x \ne 0, \Delta y \ne 0, \Delta z \ne 0$ (contoh `A → G`, **Diagonal Ruang**): pilih kaki proyeksi alas $C = (P_{2,x}, P_{2,y}, P_{1,z})$, gambar $\triangle ACG$ merah + tanda siku-siku di $C$, lalu hasilkan langkah Pythagoras bertingkat:
       $$AG^2 = AC^2 + CG^2 \implies AG^2 = (a\sqrt{2})^2 + a^2 = 3a^2 \implies AG = \sqrt{3a^2} = a\sqrt{3}$$
     - **Pada Bangun Datar 2D**: Jika $P_1, P_2$ berseberangan (mis. diagonal persegi/persegi panjang/trapesium), otomatis gambar segitiga siku-siku pembantu + tanda $90^\circ$ + penurunan Pythagoras!

2. **Mode 2 — Jarak Titik ke Garis ($P \to \overline{UV}$)**:
   - Hitung kaki proyeksi tegak lurus exact:
     $$t = \frac{(P - U) \cdot (V - U)}{\|V - U\|^2}, \qquad O = U + t(V - U)$$
   - Hitung panjang ketiga sisi segitiga $\triangle PUV$: $s_1 = \|P - U\|$, $s_2 = \|P - V\|$, $s_3 = \|V - U\|$.
   - **Pemilihan Metode Pembuktian Buku Teks Otomatis**:
     - **Kasus A — Segitiga Siku-Siku di $P$** ($|(U-P)\cdot(V-P)| < 10^{-6}$, contoh `A` ke garis `BE` pada `screenshot_20261128_190327.png`):
       Gunakan **TEKNIK LUAS SEGITIGA** dengan notasi coret `\cancel{\frac{1}{2}}` KaTeX:
       $$\cancel{\tfrac{1}{2}}\cdot AB \cdot AE = \cancel{\tfrac{1}{2}}\cdot BE \cdot AO \implies AB \cdot AE = BE \cdot AO \implies AO = \frac{AB \cdot AE}{BE}$$
     - **Kasus B — Segitiga Sama Kaki** ($|s_1 - s_2| < 10^{-6}$): $O$ adalah titik tengah $UV$, gunakan **Teorema Pythagoras**: $PO = \sqrt{PU^2 - (\frac{1}{2}UV)^2}$.
     - **Kasus C — Segitiga Sembarang**: Gunakan **Aturan Kosinus / Rumus Heron** ($L = \sqrt{s(s-s_1)(s-s_2)(s-s_3)} \implies PO = \frac{2L}{UV}$).
   - Gambar ruas `UV` merah, ruas tegak lurus `PO` merah, label titik `O`, dan **kotak siku-siku $90^\circ$ di `O`** (plus di `P` jika siku-siku).

3. **Mode 3 — Jarak Titik ke Bidang ($P \to \Pi$, khusus 3D)**:
   - User dapat mengklik **3–4 titik sudut** pembentuk bidang (mis. `B-C-G-F` atau `B-D-H-F`) **atau** memilih dari *quick chips* bidang populer (`BCGF`, `DCGH`, `EFGH`, `BDHF`, `ACGE`, `AFH`, `BDG`).
   - Hitung normal bidang $\vec{n} = (V_2 - V_1) \times (V_3 - V_1)$ dan proyeksi ortogonal:
     $$O = P - \frac{(P - V_1) \cdot \vec{n}}{\|\vec{n}\|^2}\vec{n}, \qquad d = \|P - O\|$$
   - Deteksi relasi khusus untuk penyederhanaan penjelasan persis `screenshot_20261128_190307.png`:
     - Jika $O$ berimpit dengan titik sudut $V_k$ (mis. `A` ke bidang `BCGF` $\to O = B$) → tampilkan langsung: `Jarak titik A ke bidang BCGF = AB = a`.
     - Jika bidang adalah bidang diagonal (mis. `A` ke bidang `BDHF` $\to O$ di tengah `BD` & `AC`) → tampilkan langsung: `Jarak titik A ke bidang BDHF = AO = ½ AC = ½ a√2`.
     - Jika bidang miring (mis. `A` ke bidang `BDE` / `CFH`) → tampilkan konstruksi segitiga siku-siku penampang diagonal + hasil exact ($\frac{1}{3}a\sqrt{3}$ / $\frac{2}{3}a\sqrt{3}$)!

### 2.3 Auto-Spawn Kartu Rumus di Sebelah Objek (`DistanceDerivationCard.tsx`)
- Begitu pengukuran selesai, sistem **otomatis menempatkan kartu rumus terikat (`linkedObjectId`) tepat di sisi kanan objek 2D/3D** (mengikuti pola `always-beside` dari commit `2044fbe` agar tidak menutupi bangun).
- Fitur kartu:
  - Toggle **`Simbolik (a)` ↔ `Angka (cm)`** (sinkron live saat ukuran rusuk bangun diubah!).
  - Mode **`Step-by-Step Reveal`** (klik untuk memunculkan baris penurunan rumus satu per satu saat menjelaskan di kelas).
  - Dukungan **Multi-Query Stack**: Guru bisa mengukur 2–3 jarak berturut-turut (mis. `A→BCGF`, `A→DCGH`, `A→BDHF` seperti `screenshot_20261128_190307.png`) dan seluruh hasilnya tersusun rapi dalam satu kartu perbandingan!
  - Tombol **`Kirim ke Blok Rumus`** untuk mengubah kartu menjadi `MathTextBlockWidget` permanen di Whiteboard atau Notes.

---

## 3. Pemetaan File Target & Roadmap Implementasi V11

### 3.1 Pemetaan File Baru & Modifikasi
| Paket / Direktori | File Target | Ringkasan Implementasi |
| :--- | :--- | :--- |
| `packages/math-core` | `src/radicalSimplify.ts` *(baru)*, `src/cubeAllAboutEngine.ts` *(baru)*, `src/geometryDistanceEngine.ts` *(baru)*, `src/v11Geometry.test.ts` *(baru)* | Penyederhana bentuk akar ($k\sqrt{m}$, $\sqrt[3]{V}$ via faktorisasi prima); solver 16 topik kubus; engine jarak 2D/3D (*Titik-Titik*, *Titik-Garis Teknik Luas Segitiga/Pythagoras/Heron*, *Titik-Bidang* + deteksi kasus khusus `BCGF`, `BDHF`, `BDE`). |
| `packages/whiteboard-core` | `src/distanceTypes.ts` *(baru)*, `src/index.ts` | Tambah `object_type: "viz_distance_card"` & properti `activeDistanceOverlays[]` pada `viz_solid` dan `shape2d` agar garis bantu + kartu rumus tersimpan di undo/redo & Group/Ungroup. |
| `apps/web/src/components/math` | `TongchuangSolidWidget.tsx`, `CubeStudyPanel.tsx` *(baru)*, `DistanceDerivationCard.tsx` *(baru)* | Tambah *raycast vertex/midpoint/plane picker* di Three.js, renderer `helperGeometry` (ruas merah, segitiga pembantu, simbol siku-siku 3D, sorotan bidang & 16-topik kubus), panel *All About Cube*, dan kartu penurunan rumus KaTeX (`\cancel{}` aktif!) di sebelah objek. |
| `apps/web/src/pages/whiteboard` & `pages/notes` | `WhiteboardCanvas.tsx`, `WhiteboardOverlay.tsx`, `NotesCanvas.tsx`, `TongchuangRadialWheel.tsx` | Tambah *2D vertex/edge distance picker* pada bangun datar Konva, posisi otomatis kartu `always-beside`, serta tombol **`Jarak Titik`** & **`Materi Kubus (16)`** pada konteks objek di Whiteboard & Notes. |

### 3.2 Urutan Sprint & Kriteria Verifikasi

- **Sprint 1 — Radical Simplifier & "All About Cube" 16-Topic Studio**:
  - Implementasi `radicalSimplify.ts`, `cubeAllAboutEngine.ts`, `CubeStudyPanel.tsx`, dan sorotan 3D terikat pada `TongchuangSolidWidget.tsx` (alas kuning, 12 rusuk berurutan, isian kubus satuan, 6 bidang diagonal, pohon faktor akar pangkat tiga).
  - *Verifikasi*: Unit test seluruh 16 topik kubus lolos 100% (termasuk $V=1728 \Rightarrow r=12$ via faktorisasi prima $2^6 \cdot 3^3$, $L_p=150 \Rightarrow V=125$, $K_{\text{total}}=96 \Rightarrow r=8$).
- **Sprint 2 — 3D & 2D Interactive Distance Engine + Auto-Spawn Side Formula Card**:
  - Implementasi `geometryDistanceEngine.ts`, picker titik/garis/bidang di `TongchuangSolidWidget.tsx` & `WhiteboardCanvas.tsx`, renderer konstruksi segitiga siku-siku + kotak $90^\circ$, dan `DistanceDerivationCard.tsx` dengan KaTeX `\cancel{}`.
  - *Verifikasi*: Unit test & E2E memverifikasi 100% ke-4 kasus screenshot:
    1. Kubus rusuk $a$: `A → C` menghasilkan $a\sqrt{2}$ (`Teorema Pythagoras`, $\triangle ABC$).
    2. Kubus rusuk $a$: `A → G` menghasilkan $a\sqrt{3}$ (`Teorema Pythagoras`, $\triangle ACG$).
    3. Kubus rusuk $a$: `A → garis BE` menghasilkan `AO = (AB·AE)/BE = ½ a√2` (`Teknik Luas Segitiga` dengan $\cancel{\frac{1}{2}}$).
    4. Kubus rusuk $a$: `A → BCGF` ($AB$), `A → DCGH` ($AD$), `A → BDHF` ($AO = \frac{1}{2}AC = \frac{1}{2}a\sqrt{2}$).
- **Sprint 3 — Full Notes Parity, Multi-Query Stack, & PPTX/MCP Integration**:
  - Pastikan alat `Jarak Titik` & `All About Cube` bekerja identik di `/notes`, mendukung *multi-query stack* pada 1 kartu, ekspor ke PPTX, serta terdaftar di `packages/canvas-mcp` (`canvas.measure_geometry_distance`, `canvas.open_cube_topic`), lalu jalankan `pnpm test:all && pnpm build`.
