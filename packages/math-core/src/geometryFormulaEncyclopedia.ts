/**
 * geometryFormulaEncyclopedia.ts — V12 Complete 2D, 3D & Dimensi Tiga Formula Encyclopedia
 *
 * Covers:
 * - All 12 2D Shapes (Bangun Datar) + Analytic 2D formulas (Distance, Line Distance, Shoelace)
 * - All 15 3D Solids (Bangun Ruang): Kubus (16 Topik), Balok, Prisma Segi-n, Limas Segi-n,
 *   Tetrahedron, Limas Terpancung (Frustum), Tabung, Kerucut, Kerucut Terpancung,
 *   Bola/Belahan/Tembereng, Torus, Elipsoid, Octahedron, Dodecahedron, Icosahedron
 * - All Dimensi Tiga Distance & Angle Rules (6 Cases Titik-Garis, Titik-Bidang, Skew Lines, Angles)
 */

export type EncyclopediaCategory = "2d" | "3d" | "dimensi3";

export interface EncyclopediaFormulaItem {
  label: string;
  latex: string;
  note?: string;
}

export interface GeometryEncyclopediaEntry {
  id: string;
  category: EncyclopediaCategory;
  name: string;
  englishName: string;
  canonicalLabels: string;
  summary: string;
  properties: string[];
  formulas: EncyclopediaFormulaItem[];
  keywords: string[];
}

export const GEOMETRY_ENCYCLOPEDIA: GeometryEncyclopediaEntry[] = [
  // =========================================================================
  // PART A — 12 BANGUN DATAR (2D) + ANALITIK 2D
  // =========================================================================
  {
    id: "2d-persegi",
    category: "2d",
    name: "Persegi",
    englishName: "Square",
    canonicalLabels: "A, B, C, D (CCW) + pusat O",
    summary: "4 sisi sama panjang (s), 4 sudut 90°, dua diagonal sama panjang & saling tegak lurus (AC ⊥ BD).",
    properties: [
      "AB = BC = CD = DA = s",
      "∠A = ∠B = ∠C = ∠D = 90°",
      "AC = BD = s√2 dan AC ⊥ BD di titik pusat O",
    ],
    formulas: [
      { label: "Luas", latex: "L = s^2 = \\frac{1}{2}d^2" },
      { label: "Keliling", latex: "K = 4s" },
      { label: "Diagonal", latex: "d = s\\sqrt{2}" },
      { label: "Setengah Diagonal (OA)", latex: "OA = \\frac{s\\sqrt{2}}{2}" },
      { label: "Invers Sisi", latex: "s = \\sqrt{L} = \\frac{K}{4} = \\frac{d\\sqrt{2}}{2}" },
    ],
    keywords: ["persegi", "square", "bujur sangkar", "sisi", "diagonal"],
  },
  {
    id: "2d-persegi-panjang",
    category: "2d",
    name: "Persegi Panjang",
    englishName: "Rectangle",
    canonicalLabels: "A, B, C, D + pusat O",
    summary: "Dua pasang sisi berhadapan sejajar & sama panjang (p, l), 4 sudut 90°, diagonal sama panjang.",
    properties: [
      "AB = CD = p dan BC = AD = l",
      "4 sudut siku-siku (90°)",
      "Diagonal sama panjang tetapi tidak saling tegak lurus jika p ≠ l",
    ],
    formulas: [
      { label: "Luas", latex: "L = p \\cdot l" },
      { label: "Keliling", latex: "K = 2(p + l)" },
      { label: "Diagonal", latex: "d = \\sqrt{p^2 + l^2}" },
      { label: "Jarak Sudut A ke Diagonal BD", latex: "AO = \\frac{p \\cdot l}{\\sqrt{p^2 + l^2}}", note: "Teknik Luas Segitiga" },
    ],
    keywords: ["persegi panjang", "rectangle", "panjang", "lebar"],
  },
  {
    id: "2d-segitiga-siku",
    category: "2d",
    name: "Segitiga Siku-Siku",
    englishName: "Right Triangle",
    canonicalLabels: "A, B, C (siku di A atau B) + kaki tinggi D",
    summary: "Memiliki satu sudut 90°, memenuhi Teorema Pythagoras a² + b² = c² dengan c sisi miring (hipotenusa).",
    properties: [
      "a² + b² = c² (Teorema Pythagoras)",
      "Garis tinggi h_c ke sisi miring membagi menjadi 2 segitiga sebangun",
      "h_c² = AD · BD (dalil proyeksi Euklides)",
    ],
    formulas: [
      { label: "Teorema Pythagoras", latex: "a^2 + b^2 = c^2" },
      { label: "Luas", latex: "L = \\frac{1}{2}ab = \\frac{1}{2}c \\cdot h_c" },
      { label: "Keliling", latex: "K = a + b + c" },
      { label: "Tinggi ke Hipotenusa", latex: "h_c = \\frac{a \\cdot b}{c}" },
      { label: "Proyeksi pada Hipotenusa", latex: "AD = \\frac{b^2}{c},\\quad BD = \\frac{a^2}{c},\\quad h_c^2 = AD \\cdot BD" },
    ],
    keywords: ["segitiga siku", "pythagoras", "hipotenusa", "right triangle"],
  },
  {
    id: "2d-segitiga-sama-sisi",
    category: "2d",
    name: "Segitiga Sama Sisi",
    englishName: "Equilateral Triangle",
    canonicalLabels: "A, B, C + tinggi CD + pusat O",
    summary: "Ketiga sisi sama panjang (s), semua sudut 60°, titik berat/tinggi/dalam/luar berimpit di O.",
    properties: [
      "a = b = c = s",
      "∠A = ∠B = ∠C = 60°",
      "Titik berat G ≡ titik tinggi H ≡ pusat dalam I ≡ pusat luar O",
    ],
    formulas: [
      { label: "Tinggi", latex: "t = \\frac{s\\sqrt{3}}{2}" },
      { label: "Luas", latex: "L = \\frac{s^2\\sqrt{3}}{4}" },
      { label: "Keliling", latex: "K = 3s" },
      { label: "Jari-jari Lingkaran Dalam", latex: "r_{\\text{dalam}} = \\frac{s\\sqrt{3}}{6}" },
      { label: "Jari-jari Lingkaran Luar", latex: "R_{\\text{luar}} = \\frac{s\\sqrt{3}}{3}" },
    ],
    keywords: ["segitiga sama sisi", "equilateral", "60 derajat"],
  },
  {
    id: "2d-segitiga-sama-kaki",
    category: "2d",
    name: "Segitiga Sama Kaki",
    englishName: "Isosceles Triangle",
    canonicalLabels: "A, B, C (AC = BC = b, alas AB = a) + tengah alas D",
    summary: "Dua sisi kaki sama panjang (b), dua sudut alas sama besar (∠A = ∠B), garis tinggi membagi alas tepat dua.",
    properties: [
      "AC = BC = b dan ∠A = ∠B",
      "Garis tinggi CD sekaligus garis berat dan garis bagi sudut puncak C",
    ],
    formulas: [
      { label: "Tinggi", latex: "t = \\sqrt{b^2 - \\left(\\frac{a}{2}\\right)^2}" },
      { label: "Luas", latex: "L = \\frac{1}{2} a \\cdot t" },
      { label: "Keliling", latex: "K = a + 2b" },
    ],
    keywords: ["segitiga sama kaki", "isosceles"],
  },
  {
    id: "2d-segitiga-sembarang",
    category: "2d",
    name: "Segitiga Sembarang",
    englishName: "Scalene / General Triangle",
    canonicalLabels: "A, B, C + kaki tinggi D, berat G, dalam I, luar O",
    summary: "Berlaku umum untuk semua segitiga bersisi a, b, c dengan setengah keliling s = (a+b+c)/2.",
    properties: [
      "Jumlah sudut dalam = 180°",
      "Pertidaksamaan segitiga: a + b > c, a + c > b, b + c > a",
      "Titik istimewa: G (berat), H (tinggi), I (dalam), O (luar)",
    ],
    formulas: [
      { label: "Rumus Heron", latex: "L = \\sqrt{s(s-a)(s-b)(s-c)},\\quad s = \\frac{a+b+c}{2}" },
      { label: "Luas Trigonometri", latex: "L = \\frac{1}{2}ab\\sin C" },
      { label: "Tinggi terhadap sisi a", latex: "h_a = \\frac{2L}{a}" },
      { label: "Garis Berat", latex: "m_a = \\frac{1}{2}\\sqrt{2b^2 + 2c^2 - a^2}" },
      { label: "Aturan Sinus", latex: "\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R" },
      { label: "Aturan Kosinus", latex: "c^2 = a^2 + b^2 - 2ab\\cos C" },
      { label: "Lingkaran Dalam & Luar", latex: "r = \\frac{L}{s},\\quad R = \\frac{abc}{4L}" },
    ],
    keywords: ["segitiga sembarang", "heron", "sinus", "kosinus", "garis berat"],
  },
  {
    id: "2d-jajar-genjang",
    category: "2d",
    name: "Jajar Genjang",
    englishName: "Parallelogram",
    canonicalLabels: "A, B, C, D + kaki tinggi E + pusat O",
    summary: "Dua pasang sisi sejajar & sama panjang (AB ∥ CD, AD ∥ BC); diagonal saling membagi dua sama panjang.",
    properties: [
      "Sudut berhadapan sama besar, sudut berdekatan berjumlah 180°",
      "Hukum Jajar Genjang menghubungkan jumlah kuadrat diagonal & sisi",
    ],
    formulas: [
      { label: "Luas", latex: "L = a \\cdot t = a \\cdot b \\sin\\theta" },
      { label: "Keliling", latex: "K = 2(a + b)" },
      { label: "Hukum Jajar Genjang", latex: "d_1^2 + d_2^2 = 2(a^2 + b^2)" },
    ],
    keywords: ["jajar genjang", "parallelogram"],
  },
  {
    id: "2d-belah-ketupat",
    category: "2d",
    name: "Belah Ketupat",
    englishName: "Rhombus",
    canonicalLabels: "A, B, C, D + pusat O",
    summary: "4 sisi sama panjang (s), diagonal saling tegak lurus (d₁ ⊥ d₂) dan saling membagi dua sama panjang.",
    properties: [
      "AB = BC = CD = DA = s",
      "AC ⊥ BD di titik pusat O",
    ],
    formulas: [
      { label: "Luas", latex: "L = \\frac{1}{2} d_1 d_2 = s^2 \\sin\\theta" },
      { label: "Keliling", latex: "K = 4s" },
      { label: "Sisi dari Diagonal", latex: "s = \\sqrt{\\left(\\frac{d_1}{2}\\right)^2 + \\left(\\frac{d_2}{2}\\right)^2}" },
      { label: "Tinggi", latex: "t = \\frac{d_1 d_2}{2s}" },
    ],
    keywords: ["belah ketupat", "rhombus", "ketupat"],
  },
  {
    id: "2d-layang-layang",
    category: "2d",
    name: "Layang-Layang",
    englishName: "Kite",
    canonicalLabels: "A, B, C, D + pusat O",
    summary: "Dua pasang sisi berdekatan sama panjang (a, b), diagonal saling tegak lurus (d₁ ⊥ d₂).",
    properties: [
      "Satu diagonal menjadi sumbu simetri dan membagi dua diagonal lainnya sama panjang",
      "Sepasang sudut berhadapan sama besar",
    ],
    formulas: [
      { label: "Luas", latex: "L = \\frac{1}{2} d_1 d_2" },
      { label: "Keliling", latex: "K = 2(a + b)" },
    ],
    keywords: ["layang-layang", "kite"],
  },
  {
    id: "2d-trapesium",
    category: "2d",
    name: "Trapesium (Siku, Sama Kaki, Sembarang)",
    englishName: "Trapezoid",
    canonicalLabels: "A, B, C, D (AB ∥ DC) + kaki tinggi E, F",
    summary: "Memiliki tepat sepasang sisi sejajar a (bawah) & b (atas) dengan tinggi tegak lurus t.",
    properties: [
      "AB ∥ DC dengan panjang a dan b",
      "Garis tengah (median) sejajar alas dengan panjang (a+b)/2",
    ],
    formulas: [
      { label: "Luas", latex: "L = \\frac{(a + b) \\cdot t}{2}" },
      { label: "Keliling", latex: "K = a + b + c + d" },
      { label: "Garis Tengah", latex: "m = \\frac{a + b}{2}" },
      { label: "Kaki Trapesium Sama Kaki", latex: "c = d = \\sqrt{t^2 + \\left(\\frac{a - b}{2}\\right)^2}" },
    ],
    keywords: ["trapesium", "trapezoid"],
  },
  {
    id: "2d-lingkaran",
    category: "2d",
    name: "Lingkaran, Juring & Tembereng",
    englishName: "Circle, Sector & Segment",
    canonicalLabels: "Pusat O, tepi A, B, tali busur AB, apotema OM",
    summary: "Himpunan titik berjarak konstan r dari pusat O; diameter d = 2r, sudut pusat α° atau θ rad.",
    properties: [
      "Garis singgung di titik T selalu tegak lurus jari-jari OT",
      "Sudut keliling = ½ × sudut pusat yang menghadap busur sama",
    ],
    formulas: [
      { label: "Luas & Keliling", latex: "L = \\pi r^2,\\quad K = 2\\pi r = \\pi d" },
      { label: "Panjang Busur", latex: "s = \\frac{\\alpha}{360^\\circ}\\cdot 2\\pi r = r\\theta" },
      { label: "Luas Juring", latex: "L_j = \\frac{\\alpha}{360^\\circ}\\pi r^2 = \\frac{1}{2}r^2\\theta" },
      { label: "Tali Busur & Apotema", latex: "AB = 2r\\sin\\frac{\\theta}{2},\\quad OM = r\\cos\\frac{\\theta}{2}" },
      { label: "Luas Tembereng", latex: "L_{\\text{temb}} = \\frac{1}{2}r^2(\\theta - \\sin\\theta)" },
      { label: "Garis Singgung dari Luar P", latex: "PT = \\sqrt{OP^2 - r^2}" },
    ],
    keywords: ["lingkaran", "circle", "juring", "tembereng", "busur", "singgung", "apotema"],
  },
  {
    id: "2d-elips-poligon",
    category: "2d",
    name: "Elips & Poligon Beraturan Segi-n",
    englishName: "Ellipse & Regular n-gon",
    canonicalLabels: "Elips: O, F₁, F₂, A₁, A₂, B₁, B₂ | Poligon-n: A₁..Aₙ, O, apotema OM",
    summary: "Elips dengan semi-sumbu a ≥ b & eksentrisitas e = c/a; Poligon beraturan n sisi sama panjang s.",
    properties: [
      "Elips: c² = a² − b², e = c/a ∈ [0, 1)",
      "Poligon-n: jumlah sudut dalam = (n − 2)·180°",
    ],
    formulas: [
      { label: "Luas Elips", latex: "L = \\pi a b" },
      { label: "Keliling Elips (Ramanujan)", latex: "K \\approx \\pi\\left[3(a+b) - \\sqrt{(3a+b)(a+3b)}\\right]" },
      { label: "Sudut Dalam Poligon-n", latex: "\\beta = \\frac{(n - 2)\\cdot 180^\\circ}{n}" },
      { label: "Apotema & Jari-jari Luar", latex: "a_p = \\frac{s}{2\\tan(\\pi/n)},\\quad R = \\frac{s}{2\\sin(\\pi/n)}" },
      { label: "Luas Poligon-n", latex: "L = \\frac{n s^2}{4\\tan(\\pi/n)} = \\frac{1}{2}K \\cdot a_p" },
      { label: "Jumlah Diagonal Poligon-n", latex: "D = \\frac{n(n - 3)}{2}" },
    ],
    keywords: ["elips", "ellipse", "poligon", "segilima", "segienam", "pentagon", "hexagon"],
  },
  {
    id: "2d-analitik",
    category: "2d",
    name: "Geometri Analitik 2D (Universal)",
    englishName: "2D Analytic Distance & Shoelace",
    canonicalLabels: "P₁(x₁, y₁), P₂(x₂, y₂), Poligon P₁..Pₙ",
    summary: "Rumus koordinat Kartesius universal untuk jarak 2 titik, jarak titik ke garis, dan luas poligon sembarang.",
    properties: [
      "Shoelace Formula berlaku untuk poligon konveks maupun cekung (seperti bentuk bintang/mahkota)",
    ],
    formulas: [
      { label: "Jarak 2 Titik", latex: "d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}" },
      { label: "Jarak Titik ke Garis ax+by+c=0", latex: "d = \\frac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}" },
      { label: "Luas Poligon Sembarang (Shoelace)", latex: "L = \\frac{1}{2}\\left|\\sum_{i=1}^{n}(x_i y_{i+1} - x_{i+1} y_i)\\right|" },
    ],
    keywords: ["analitik", "koordinat", "shoelace", "jarak 2d"],
  },

  // =========================================================================
  // PART B — 15 BANGUN RUANG (3D)
  // =========================================================================
  {
    id: "3d-kubus",
    category: "3d",
    name: "Kubus (All About Cube — 16 Topik)",
    englishName: "Cube (ABCD.EFGH)",
    canonicalLabels: "ABCD.EFGH (alas A-B-C-D CCW dari kiri-depan, tutup E-F-G-H)",
    summary: "V=8, E=12, F=6 persegi kongruen, Euler V−E+F=2, 12 diagonal sisi, 4 diagonal ruang, 6 bidang diagonal.",
    properties: [
      "12 rusuk sama panjang r (atau a), total rusuk K_total = 12r",
      "6 sisi persegi kongruen (L_s = r²), 6 bidang diagonal persegi panjang (L_bd = r²√2)",
      "12 diagonal sisi (r√2) & 4 diagonal ruang (r√3) saling berpotongan di pusat kubus",
    ],
    formulas: [
      { label: "Volume (4 cara)", latex: "V = r^3 = (\\sqrt{L_s})^3 = \\left(\\sqrt{\\frac{L_p}{6}}\\right)^3 = L_a \\cdot t" },
      { label: "Panjang Rusuk Invers", latex: "r = \\sqrt[3]{V} = \\sqrt{L_s} = \\sqrt{\\frac{L_p}{6}} = \\frac{K_{\\text{total}}}{12}" },
      { label: "Luas Sisi & Permukaan", latex: "L_s = r^2 = V^{2/3} = \\frac{L_p}{6},\\quad L_p = 6r^2 = 6L_s = 6(\\sqrt[3]{V})^2" },
      { label: "Diagonal Sisi & Ruang", latex: "d_s = r\\sqrt{2},\\quad d_r = r\\sqrt{3}" },
      { label: "Bidang Diagonal & Bola Dalam/Luar", latex: "L_{\\text{bd}} = r^2\\sqrt{2},\\quad r_{\\text{in}} = \\frac{r}{2},\\quad R_{\\text{circum}} = \\frac{r\\sqrt{3}}{2}" },
    ],
    keywords: ["kubus", "cube", "16 topik", "diagonal ruang", "diagonal sisi", "volume"],
  },
  {
    id: "3d-balok",
    category: "3d",
    name: "Balok",
    englishName: "Cuboid / Rectangular Prism",
    canonicalLabels: "ABCD.EFGH (p × l × t)",
    summary: "V=8, E=12, F=6 persegi panjang (3 pasang kongruen), 3 jenis diagonal sisi, 4 diagonal ruang sama panjang.",
    properties: [
      "AB = CD = EF = GH = p; BC = AD = FG = EH = l; AE = BF = CG = DH = t",
      "Euler: V(8) − E(12) + F(6) = 2",
    ],
    formulas: [
      { label: "Volume", latex: "V = p \\cdot l \\cdot t" },
      { label: "Luas Permukaan", latex: "L_p = 2(pl + pt + lt)" },
      { label: "Total Panjang Rusuk", latex: "K_{\\text{total}} = 4(p + l + t)" },
      { label: "3 Jenis Diagonal Sisi", latex: "d_{pl} = \\sqrt{p^2+l^2},\\quad d_{pt} = \\sqrt{p^2+t^2},\\quad d_{lt} = \\sqrt{l^2+t^2}" },
      { label: "Diagonal Ruang", latex: "d_r = \\sqrt{p^2 + l^2 + t^2}" },
    ],
    keywords: ["balok", "cuboid", "panjang lebar tinggi"],
  },
  {
    id: "3d-prisma",
    category: "3d",
    name: "Prisma Segi-n",
    englishName: "n-gonal Prism",
    canonicalLabels: "Segi-3: ABC.DEF | Segi-5: ABCDE.FGHIJ | Segi-6: ABCDEF.GHIJKL",
    summary: "Bangun ruang dengan alas & tutup kongruen sejajar segi-n. V=2n, E=3n, F=n+2.",
    properties: [
      "V = 2n titik sudut, E = 3n rusuk, F = n + 2 sisi",
      "Prisma miring dengan sudut kemiringan α: tinggi tegak t = l_rusuk · sin α",
    ],
    formulas: [
      { label: "Volume", latex: "V = L_{\\text{alas}} \\cdot t" },
      { label: "Luas Permukaan", latex: "L_p = 2L_{\\text{alas}} + K_{\\text{alas}} \\cdot t" },
      { label: "Prisma Miring", latex: "t_{\\text{tegak}} = l_{\\text{rusuk}} \\cdot \\sin\\alpha" },
    ],
    keywords: ["prisma", "prism", "segitiga", "segienam", "segilima"],
  },
  {
    id: "3d-limas",
    category: "3d",
    name: "Limas Segi-n",
    englishName: "n-gonal Pyramid",
    canonicalLabels: "Puncak T, alas A..D (T.ABCD), pusat alas O, tengah rusuk alas M",
    summary: "Alas segi-n dengan satu titik puncak T. V=n+1, E=2n, F=n+1.",
    properties: [
      "Pada limas persegi beraturan (alas a, tinggi t): TO = t, OM = a/2",
      "Apotema sisi tegak TM = √(t² + (a/2)²)",
    ],
    formulas: [
      { label: "Volume", latex: "V = \\frac{1}{3} L_{\\text{alas}} \\cdot t" },
      { label: "Luas Permukaan Umum", latex: "L_p = L_{\\text{alas}} + \\sum L_{\\text{sisi tegak}}" },
      { label: "Limas Persegi Beraturan", latex: "TM = \\sqrt{t^2 + \\left(\\frac{a}{2}\\right)^2},\\quad TA = \\sqrt{t^2 + \\frac{a^2}{2}},\\quad L_p = a^2 + 2a\\cdot TM" },
    ],
    keywords: ["limas", "pyramid", "puncak", "apotema"],
  },
  {
    id: "3d-tetrahedron",
    category: "3d",
    name: "Tetrahedron Beraturan (Bidang Empat)",
    englishName: "Regular Tetrahedron",
    canonicalLabels: "T.ABC (semua 6 rusuk = a), pusat alas O",
    summary: "Platonic solid dengan 4 sisi segitiga sama sisi kongruen (V=4, E=6, F=4).",
    properties: [
      "Semua 6 rusuk sama panjang a",
      "Sudut dihedral antar sisi: cos θ = 1/3 (≈ 70,53°)",
    ],
    formulas: [
      { label: "Tinggi TO", latex: "TO = \\frac{a\\sqrt{6}}{3}" },
      { label: "Luas Permukaan", latex: "L_p = a^2\\sqrt{3}" },
      { label: "Volume", latex: "V = \\frac{a^3\\sqrt{2}}{12}" },
      { label: "Sudut Dihedral", latex: "\\cos\\theta = \\frac{1}{3} \\approx 70.53^\\circ" },
    ],
    keywords: ["tetrahedron", "bidang empat", "platonic"],
  },
  {
    id: "3d-frustum",
    category: "3d",
    name: "Limas Terpancung",
    englishName: "Square / General Frustum",
    canonicalLabels: "ABCD.EFGH (luas alas L₁, luas atas L₂, tinggi t)",
    summary: "Bagian bawah limas yang dipotong sejajar alas dengan luas L₁ (bawah) dan L₂ (atas).",
    properties: [
      "Sisi tegak berbentuk trapesium",
    ],
    formulas: [
      { label: "Volume Umum", latex: "V = \\frac{t}{3}\\left(L_1 + L_2 + \\sqrt{L_1 L_2}\\right)" },
      { label: "Tinggi Miring (Alas Persegi a₁, a₂)", latex: "s_{\\text{miring}} = \\sqrt{t^2 + \\left(\\frac{a_1 - a_2}{2}\\right)^2}" },
      { label: "Luas Permukaan (Alas Persegi)", latex: "L_p = a_1^2 + a_2^2 + 2(a_1 + a_2)s_{\\text{miring}}" },
    ],
    keywords: ["limas terpancung", "frustum"],
  },
  {
    id: "3d-tabung",
    category: "3d",
    name: "Tabung (Silinder)",
    englishName: "Cylinder",
    canonicalLabels: "Pusat alas O₁, tutup O₂, tepi A, B (r, t)",
    summary: "Bangun ruang sisi lengkung dengan alas & tutup lingkaran berjari-jari r dan tinggi t.",
    properties: [
      "Selimut tabung bila dibuka berbentuk persegi panjang (2πr × t)",
    ],
    formulas: [
      { label: "Volume", latex: "V = \\pi r^2 t" },
      { label: "Luas Selimut", latex: "L_{\\text{selimut}} = 2\\pi r t" },
      { label: "Luas Permukaan", latex: "L_p = 2\\pi r(r + t)" },
      { label: "Tabung Tanpa Tutup", latex: "L = \\pi r(r + 2t)" },
    ],
    keywords: ["tabung", "silinder", "cylinder"],
  },
  {
    id: "3d-kerucut",
    category: "3d",
    name: "Kerucut",
    englishName: "Cone",
    canonicalLabels: "Puncak T, pusat alas O, tepi A (r, t, s)",
    summary: "Bangun ruang sisi lengkung dengan alas lingkaran r, tinggi t, dan garis pelukis s = √(r²+t²).",
    properties: [
      "Selimut kerucut bila dibuka berbentuk juring lingkaran berjari-jari s dengan sudut α = (r/s)·360°",
    ],
    formulas: [
      { label: "Garis Pelukis", latex: "s = \\sqrt{r^2 + t^2}" },
      { label: "Volume", latex: "V = \\frac{1}{3}\\pi r^2 t" },
      { label: "Luas Selimut", latex: "L_{\\text{selimut}} = \\pi r s" },
      { label: "Luas Permukaan", latex: "L_p = \\pi r(r + s)" },
      { label: "Sudut Juring Selimut", latex: "\\alpha = \\frac{r}{s}\\cdot 360^\\circ" },
    ],
    keywords: ["kerucut", "cone", "pelukis"],
  },
  {
    id: "3d-kerucut-terpancung",
    category: "3d",
    name: "Kerucut Terpancung",
    englishName: "Conical Frustum",
    canonicalLabels: "O₁, O₂ (R > r, tinggi t)",
    summary: "Kerucut yang dipotong sejajar alas dengan jari-jari bawah R, atas r, dan tinggi t.",
    properties: [
      "Garis pelukis miring s = √(t² + (R − r)²)",
    ],
    formulas: [
      { label: "Garis Pelukis", latex: "s = \\sqrt{t^2 + (R - r)^2}" },
      { label: "Volume", latex: "V = \\frac{1}{3}\\pi t(R^2 + Rr + r^2)" },
      { label: "Luas Selimut", latex: "L_{\\text{selimut}} = \\pi(R + r)s" },
      { label: "Luas Permukaan", latex: "L_p = \\pi(R^2 + r^2 + (R + r)s)" },
    ],
    keywords: ["kerucut terpancung", "ember", "conical frustum"],
  },
  {
    id: "3d-bola",
    category: "3d",
    name: "Bola, Belahan Bola & Tembereng Bola",
    englishName: "Sphere, Hemisphere & Spherical Cap",
    canonicalLabels: "Pusat O, kutub N, S, tepi ekuator A (R)",
    summary: "Himpunan titik di ruang berjarak konstan R dari pusat O.",
    properties: [
      "Belahan bola pejal memiliki luas alas lingkaran πR² + lengkung 2πR² = 3πR²",
    ],
    formulas: [
      { label: "Volume & Luas Bola", latex: "V = \\frac{4}{3}\\pi R^3,\\quad L_p = 4\\pi R^2" },
      { label: "Belahan Bola Pejal", latex: "V = \\frac{2}{3}\\pi R^3,\\quad L_p = 3\\pi R^2" },
      { label: "Tembereng Bola (tinggi h)", latex: "V = \\frac{\\pi h^2}{3}(3R - h),\\quad L_{\\text{lengkung}} = 2\\pi R h" },
    ],
    keywords: ["bola", "sphere", "hemisphere", "belahan bola", "tembereng bola"],
  },
  {
    id: "3d-torus-elipsoid",
    category: "3d",
    name: "Torus & Elipsoid",
    englishName: "Torus & Ellipsoid",
    canonicalLabels: "Torus: mayor R, minor r | Elipsoid: semi-sumbu a, b, c",
    summary: "Bentuk donat (Torus) dan bola lonjong 3 sumbu (Elipsoid).",
    properties: [
      "Torus dibentuk oleh rotasi lingkaran berjari-jari r mengelilingi sumbu berjarak R",
      "Aproksimasi Knud Thomsen (p ≈ 1,6075) akurat hingga ~1% untuk luas permukaan elipsoid",
    ],
    formulas: [
      { label: "Volume & Luas Torus", latex: "V = 2\\pi^2 R r^2,\\quad L_p = 4\\pi^2 R r" },
      { label: "Volume Elipsoid", latex: "V = \\frac{4}{3}\\pi a b c" },
      { label: "Luas Elipsoid (Thomsen)", latex: "L_p \\approx 4\\pi\\left(\\frac{a^p b^p + a^p c^p + b^p c^p}{3}\\right)^{1/p},\\; p \\approx 1.6075" },
    ],
    keywords: ["torus", "donat", "elipsoid", "ellipsoid"],
  },
  {
    id: "3d-platonic",
    category: "3d",
    name: "Platonic Solids (Octahedron, Dodecahedron, Icosahedron)",
    englishName: "Platonic Polyhedra",
    canonicalLabels: "Octa (V=6,E=12,F=8) | Dodeca (V=20,E=30,F=12) | Icosa (V=12,E=30,F=20)",
    summary: "Tiga bangun ruang Platonik beraturan selain Kubus dan Tetrahedron; semua memenuhi V − E + F = 2.",
    properties: [
      "Octahedron: 8 sisi segitiga sama sisi",
      "Dodecahedron: 12 sisi segilima beraturan",
      "Icosahedron: 20 sisi segitiga sama sisi",
    ],
    formulas: [
      { label: "Octahedron (rusuk a)", latex: "V = \\frac{\\sqrt{2}}{3}a^3,\\quad L_p = 2\\sqrt{3}\\,a^2" },
      { label: "Dodecahedron (rusuk a)", latex: "V = \\frac{15 + 7\\sqrt{5}}{4}a^3,\\quad L_p = 3\\sqrt{25 + 10\\sqrt{5}}\\,a^2" },
      { label: "Icosahedron (rusuk a)", latex: "V = \\frac{5(3 + \\sqrt{5})}{12}a^3,\\quad L_p = 5\\sqrt{3}\\,a^2" },
    ],
    keywords: ["platonic", "octahedron", "dodecahedron", "icosahedron"],
  },

  // =========================================================================
  // PART C — ENSIKLOPEDIA DIMENSI TIGA (JARAK & SUDUT 3D)
  // =========================================================================
  {
    id: "d3-titik-ke-titik",
    category: "dimensi3",
    name: "Jarak Titik ke Titik (Termasuk Midpoint & Pusat Sisi)",
    englishName: "3D Point-to-Point Distance",
    canonicalLabels: "P₁(x₁, y₁, z₁) → P₂(x₂, y₂, z₂)",
    summary: "Panjang ruas garis lurus terpendek antara 2 titik di ruang 3D menggunakan Teorema Pythagoras bertingkat.",
    properties: [
      "Pada kubus rusuk a: rusuk = a, diagonal sisi = a√2, diagonal ruang = a√3",
      "Sudut ke midpoint rusuk sebidang (A → M_BC) = (a√5)/2",
      "Sudut ke midpoint rusuk beda bidang (A → M_CG) = 3a/2",
      "Sudut ke pusat sisi seberang (A → O_EFGH) = (a√6)/2",
    ],
    formulas: [
      { label: "Rumus Vektor R³", latex: "d(P_1, P_2) = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2 + (z_2-z_1)^2}" },
      { label: "Diagonal Sisi & Ruang Kubus", latex: "AC = a\\sqrt{2},\\quad AG = a\\sqrt{3}" },
      { label: "Ke Titik Tengah Rusuk", latex: "AM_{BC} = \\frac{a\\sqrt{5}}{2},\\quad AM_{CG} = \\frac{3a}{2},\\quad AO_{EFGH} = \\frac{a\\sqrt{6}}{2}" },
    ],
    keywords: ["jarak titik ke titik", "midpoint", "titik tengah", "dimensi tiga"],
  },
  {
    id: "d3-titik-ke-garis",
    category: "dimensi3",
    name: "Jarak Titik ke Garis (6 Kasus Klasifikasi Eksak)",
    englishName: "3D Point-to-Line Distance",
    canonicalLabels: "Titik P → Garis UV, proyeksi tegak lurus O = U + t(V − U)",
    summary: "Panjang ruas tegak lurus PO dengan t = ((P−U)·(V−U))/‖V−U‖². Memilih metode buku teks otomatis sesuai jenis △PUV.",
    properties: [
      "Kasus t=0 (cth: C → BE): siku-siku di B (O ≡ B) → d = CB = a!",
      "Kasus ∠UPV=90° (cth: A → BE, B → AG): Teknik Luas Segitiga (½ dicoret)",
      "Kasus sama kaki/sisi (cth: G → BE): Pythagoras dengan O di tengah UV",
      "Kasus sembarang (t di dalam atau perpanjangan): Proyeksi / Aturan Kosinus / Heron",
    ],
    formulas: [
      { label: "Parameter Proyeksi Eksak", latex: "t = \\frac{(P-U)\\cdot(V-U)}{\\|V-U\\|^2},\\quad O = U + t(V-U),\\quad d = \\frac{\\|(P-U)\\times(V-U)\\|}{\\|V-U\\|}" },
      { label: "Teknik Luas Segitiga (∠P = 90°)", latex: "\\cancel{\\frac{1}{2}} PU \\cdot PV = \\cancel{\\frac{1}{2}} UV \\cdot PO \\implies PO = \\frac{PU \\cdot PV}{UV}" },
      { label: "Kubus Klasik", latex: "d(A,BE) = \\frac{a\\sqrt{2}}{2},\\; d(C,BE) = a,\\; d(G,BE) = \\frac{a\\sqrt{6}}{2},\\; d(B,AG) = \\frac{a\\sqrt{6}}{3}" },
    ],
    keywords: ["jarak titik ke garis", "luas segitiga", "proyeksi", "siku-siku", "heron"],
  },
  {
    id: "d3-titik-ke-bidang",
    category: "dimensi3",
    name: "Jarak Titik ke Bidang",
    englishName: "3D Point-to-Plane Distance",
    canonicalLabels: "Titik P → Bidang Π(A, B, C), normal n = (B−A)×(C−A)",
    summary: "Panjang garis tegak lurus dari titik P ke kaki proyeksi ortogonal O pada bidang Π.",
    properties: [
      "Kubus rusuk a: A → BCGF = a, A → BDHF = (a√2)/2",
      "Diagonal ruang AG tegak lurus bidang BDE dan CFH dengan perbandingan 1 : 1 : 1",
      "Sehingga A → BDE = (a√3)/3 dan G → BDE = (2a√3)/3",
    ],
    formulas: [
      { label: "Proyeksi Ortogonal Vektor", latex: "\\vec{n} = (B-A)\\times(C-A),\\quad d = \\frac{|(P-A)\\cdot\\vec{n}|}{\\|\\vec{n}\\|}" },
      { label: "Kubus (Bidang Sisi & Diagonal)", latex: "d(A, BCGF) = a,\\quad d(A, BDHF) = \\frac{a\\sqrt{2}}{2}" },
      { label: "Kubus (Bidang Segitiga BDE/CFH)", latex: "d(A, BDE) = \\frac{a\\sqrt{3}}{3},\\quad d(G, BDE) = \\frac{2a\\sqrt{3}}{3}" },
    ],
    keywords: ["jarak titik ke bidang", "ortogonal", "bde", "bdhf", "bcgf"],
  },
  {
    id: "d3-garis-bersilangan-sudut",
    category: "dimensi3",
    name: "Jarak Garis Bersilangan & Sudut Dimensi Tiga",
    englishName: "Skew Lines & 3D Angles",
    canonicalLabels: "L₁(P₁, u₁) ↔ L₂(P₂, u₂), Bidang Π₁(n₁), Π₂(n₂)",
    summary: "Jarak terpendek antara dua garis bersilangan via normal bersama u₁ × u₂, serta sudut garis-garis, garis-bidang, dan dihedral.",
    properties: [
      "Dua garis bersilangan tidak sejajar dan tidak berpotongan (u₁ × u₂ ≠ 0)",
      "Contoh kubus: AB ↔ CG = a, AE ↔ BD = (a√2)/2, BE ↔ CH = a",
    ],
    formulas: [
      { label: "Jarak 2 Garis Bersilangan", latex: "d = \\frac{|(P_2 - P_1)\\cdot(\\vec{u}_1 \\times \\vec{u}_2)|}{\\|\\vec{u}_1 \\times \\vec{u}_2\\|}" },
      { label: "Sudut 2 Garis", latex: "\\cos\\theta = \\frac{|\\vec{u}_1 \\cdot \\vec{u}_2|}{\\|\\vec{u}_1\\|\\|\\vec{u}_2\\|}" },
      { label: "Sudut Garis & Bidang", latex: "\\sin\\alpha = \\frac{|\\vec{u} \\cdot \\vec{n}|}{\\|\\vec{u}\\|\\|\\vec{n}\\|}" },
      { label: "Sudut Dihedral 2 Bidang", latex: "\\cos\\theta = \\frac{|\\vec{n}_1 \\cdot \\vec{n}_2|}{\\|\\vec{n}_1\\|\\|\\vec{n}_2\\|}" },
    ],
    keywords: ["bersilangan", "skew", "sudut", "dihedral", "garis bidang"],
  },
];

export function searchGeometryEncyclopedia(
  query: string,
  category?: EncyclopediaCategory | "all",
): GeometryEncyclopediaEntry[] {
  const q = query.trim().toLowerCase();
  return GEOMETRY_ENCYCLOPEDIA.filter((entry) => {
    if (category && category !== "all" && entry.category !== category) return false;
    if (!q) return true;
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.englishName.toLowerCase().includes(q) ||
      entry.summary.toLowerCase().includes(q) ||
      entry.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
      entry.formulas.some((f) => f.label.toLowerCase().includes(q))
    );
  });
}

export function getEncyclopediaEntryById(id: string): GeometryEncyclopediaEntry | undefined {
  return GEOMETRY_ENCYCLOPEDIA.find((e) => e.id === id);
}
