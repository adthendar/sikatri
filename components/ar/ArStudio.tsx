"use client";

import { usePesertaId } from "@/components/ui/CakupanPeserta";
import { kepalaPermintaanPeserta, kunciPenyimpananPeserta } from "@/lib/cakupan-peserta";
import { tandaiArLokal } from "@/lib/progres-lokal";

import React, {
  Suspense,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  RotateCcw,
  Sun,
  Glasses,
  Smartphone,
  AlertTriangle,
  Download,
  Images,
  RefreshCw,
  Eye,
  EyeOff,
  Grid,
  Layers,
  Sliders,
  FolderOpen,
  Hand,
  Trash2,
  SplitSquareHorizontal,
  ScanFace,
} from "lucide-react";
import {
  type JangkarEnum,
  type IndeksTahapSikatri,
  type KodeWarnaFoundation,
  type TipeKelainanKulit,
  type TitikLandmark,
  type TitikJerawatKustom,
  DAFTAR_JANGKAR,
  DAFTAR_TAHAP_SIKATRI,
  DAFTAR_WARNA_FOUNDATION,
  getLabelJangkar,
  getInfoJangkar,
  getInfoTahap,
  cariLandmarkTerdekatDariKetukan,
} from "@/components/ar/anchors";
import { useCamera } from "@/components/ar/useCamera";
import { useFaceLandmarker } from "@/components/ar/useFaceLandmarker";
import {
  type PengaturanOverlayAR,
  buatStateSmoothingAwal,
  resetStateSmoothing,
  gambarOverlaySikatri,
  ambilFotoKomposit,
  bidangPratinjauKamera,
} from "@/components/ar/drawOverlay";
import {
  pindaiKelainanKulitWajah,
  gabungkanHasilScanDanManual,
  type HasilAutoScanKulit,
} from "@/components/ar/skinScanner";
import {
  simpanFotoGaleri,
  unduhFotoGaleri,
  type FotoGaleri,
} from "@/lib/galeri-idb";

export interface SikatriItem {
  id: string;
  slug: string;
  nama: string;
  gambarUrl: string;
  jangkarDefault: JangkarEnum;
  skalaDefault: number;
  urutan?: number;
}

export interface ArStudioProps {
  sikatri?: SikatriItem[];
  sikatriList?: SikatriItem[];
  initialSikatri?: SikatriItem[];
  jenisSikatri?: SikatriItem[];
  initialSlug?: string;
  onPhotoSaved?: (foto: FotoGaleri) => void | Promise<void>;
  onSavePhoto?: (foto: FotoGaleri) => void | Promise<void>;
}

type TipeEventLog =
  | "GANTI_SIKATRI"
  | "GANTI_JANGKAR"
  | "ATUR_SLIDER"
  | "AMBIL_FOTO"
  | "TAMBAH_TITIK_MANUAL"
  | "GESER_TITIK"
  | "HAPUS_TITIK"
  | "SCAN_ULANG"
  | "WAJAH_HILANG";

interface ItemEventAR {
  idLokal: string;
  tipe: TipeEventLog;
  waktu: string;
  sikatriId?: string | null;
  jangkar?: JangkarEnum | null;
  data?: Record<string, unknown> | null;
}

interface LogOfflineSesi {
  idLokal: string;
  sesiId?: string | null;
  mulaiAt: string;
  durasiDetik: number;
  rataFps: number | null;
  jumlahFoto: number;
  perangkat: string;
  sikatriIdAwal?: string | null;
  jangkarAwal?: JangkarEnum | null;
  events: ItemEventAR[];
}

const STORAGE_KEY_PENGATURAN = "sal_ar_pengaturan_korektif_v2";
const STORAGE_KEY_ANTRIAN_AR = "sal_ar_antrian_offline";

export const SIKATRI_BAWAAN: SikatriItem[] = [
  {
    id: "default-korektor-hijau",
    slug: "korektor-hijau",
    nama: "Korektor Hijau Jerawat",
    gambarUrl: "/sikatri/korektor-hijau.png",
    jangkarDefault: "PIPI_KIRI",
    skalaDefault: 0.28,
    urutan: 1,
  },
  {
    id: "default-korektor-oranye",
    slug: "korektor-oranye",
    nama: "Korektor Oranye Area Gelap",
    gambarUrl: "/sikatri/korektor-oranye.png",
    jangkarDefault: "PIPI_KANAN",
    skalaDefault: 0.3,
    urutan: 2,
  },
  {
    id: "default-shading-kontur",
    slug: "shading-kontur",
    nama: "Shading Kontur Wajah",
    gambarUrl: "/sikatri/shading-kontur.png",
    jangkarDefault: "DAGU",
    skalaDefault: 0.3,
    urutan: 3,
  },
  {
    id: "default-highlight-glow",
    slug: "highlight-glow",
    nama: "Highlight dan Kunci Bedak",
    gambarUrl: "/sikatri/highlight-glow.png",
    jangkarDefault: "DAHI",
    skalaDefault: 0.3,
    urutan: 4,
  },
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function validUuidAtauNull(id?: string | null): string | null {
  if (!id) return null;
  return UUID_REGEX.test(id) ? id : null;
}

function tahapDariPreset(item: SikatriItem, index: number): IndeksTahapSikatri {
  const s = `${item.slug} ${item.nama}`.toLowerCase();
  if (s.includes("kelainan") || s.includes("identifikasi")) return 0;
  if (s.includes("primer")) return 1;
  if (s.includes("hijau") || s.includes("oranye") || s.includes("korektor"))
    return 2;
  if (s.includes("foundation")) return 3;
  if (s.includes("shading") || s.includes("kontur")) return 4;
  if (s.includes("highlight")) return 5;
  if (s.includes("bedak")) return 6;
  if (s.includes("sebelum") || s.includes("sesudah")) return 7;
  const urutanMap: IndeksTahapSikatri[] = [2, 3, 4, 5];
  return urutanMap[index % urutanMap.length] ?? 2;
}

function ringkasUserAgent(): string {
  if (typeof navigator === "undefined") return "Browser";
  const ua = navigator.userAgent;
  const androidMatch = ua.match(/Android\s+([0-9.]+)/i);
  const iosMatch = ua.match(/OS\s+([0-9_]+)\s+like\s+Mac/i);
  const chromeMatch = ua.match(/Chrome\/([0-9]+)/i);
  const safariMatch = ua.match(/Version\/([0-9.]+).*Safari/i);

  const os = androidMatch
    ? `Android ${androidMatch[1]}`
    : iosMatch
      ? `iOS ${iosMatch[1].replace(/_/g, ".")}`
      : "Desktop";
  const browser = chromeMatch
    ? `Chrome ${chromeMatch[1]}`
    : safariMatch
      ? `Safari ${safariMatch[1]}`
      : "Web";
  return `${os} / ${browser}`.slice(0, 120);
}

function ArStudioInner({
  sikatri,
  sikatriList,
  initialSikatri,
  jenisSikatri,
  initialSlug,
  onPhotoSaved,
  onSavePhoto,
}: ArStudioProps) {
  const pesertaId = usePesertaId();
  const router = useRouter();
  const searchParams = useSearchParams();

  const propSikatri = sikatri ?? sikatriList ?? initialSikatri ?? jenisSikatri;
  const [daftarSikatri, setDaftarSikatri] = useState<SikatriItem[]>(
    propSikatri && propSikatri.length > 0 ? propSikatri : SIKATRI_BAWAAN
  );

  // Query param ?debug=1 (FR-43), ?tahap=0..7, dan ?sikatri=slug (FR-62)
  const debugAktif = searchParams.get("debug") === "1";
  const paramTahapRaw = searchParams.get("tahap");
  const kembaliMateri = validUuidAtauNull(searchParams.get("kembaliMateri"));
  const bagianMateri = searchParams.get("bagianMateri");
  const kembaliPraktik = searchParams.get("kembaliPraktik");
  const tujuanKembali = kembaliMateri
    ? "/materi/" + kembaliMateri + "#" +
      (bagianMateri && /^tahap-[0-7]$/.test(bagianMateri) ? bagianMateri : "latihan-korektor")
    : kembaliPraktik && /^[1-8]$/.test(kembaliPraktik)
      ? "/praktik#langkah-" + kembaliPraktik
      : "/beranda";
  const paramSikatri = searchParams.get("sikatri") ?? initialSlug ?? null;

  // State 8 Tahap Filter AR Rias Wajah Sikatri (Tahap 0 s.d. Tahap 7)
  const [tahapAktif, setTahapAktif] = useState<IndeksTahapSikatri>(0);
  const [warnaFoundation, setWarnaFoundation] =
    useState<KodeWarnaFoundation>("natural");
  const [posisiSplitPersen, setPosisiSplitPersen] = useState<number>(50);
  const [modeTapJerawat, setModeTapJerawat] = useState<boolean>(false);
  const [tipeTapManual, setTipeTapManual] =
    useState<TipeKelainanKulit>("kemerahan");
  const [geserId, setGeserId] = useState("");
  const [autoScanKulit, setAutoScanKulit] = useState<boolean>(false);
  const [hasilAutoScan, setHasilAutoScan] =
    useState<HasilAutoScanKulit | null>(null);
  const [titikJerawatKustom, setTitikJerawatKustom] = useState<
    TitikJerawatKustom[]
  >([]);
  const [tahanWajahAsli, setTahanWajahAsli] = useState<boolean>(false);

  // Pilihan preset sikatri aktif
  const [sikatriIdTerpilih, setSikatriIdTerpilih] = useState<string>(
    () => daftarSikatri[0]?.id ?? SIKATRI_BAWAAN[0].id
  );

  const sikatriAktif = useMemo(
    () =>
      daftarSikatri.find(
        (s) => s.id === sikatriIdTerpilih || s.slug === sikatriIdTerpilih
      ) ??
      daftarSikatri[0] ??
      SIKATRI_BAWAAN[0],
    [daftarSikatri, sikatriIdTerpilih]
  );

  // State pengaturan overlay (FR-35, FR-36, FR-37)
  const [jangkar, setJangkar] = useState<JangkarEnum>("PIPI_KIRI");
  const [ukuranPersen, setUkuranPersen] = useState<number>(28);
  const [rotasiDerajat, setRotasiDerajat] = useState<number>(0);
  const [transparansiPersen, setTransparansiPersen] = useState<number>(90);
  const [kehalusanWebglPersen, setKehalusanWebglPersen] = useState<number>(88);
  const [geserXPersen, setGeserXPersen] = useState<number>(0);
  const [geserYPersen, setGeserYPersen] = useState<number>(0);
  const [cermin, setCermin] = useState<boolean>(true);

  // Toggle Garis Oval Putus-Putus (Face Guide) & 478 Mesh Dots
  const [tampilkanPanduanWajah, setTampilkanPanduanWajah] =
    useState<boolean>(true);
  const [tampilkanMeshWajah, setTampilkanMeshWajah] = useState<boolean>(false);

  // UI state panel bawah & geser halus
  const [bukaGeserHalus, setBukaGeserHalus] = useState<boolean>(false);
  const [panelKecil, setPanelKecil] = useState<boolean>(false);
  const touchStartYRef = useRef<number | null>(null);

  // Status deteksi wajah, FPS, foto
  const [wajahTerdeteksi, setWajahTerdeteksi] = useState<boolean>(false);
  const [tampilkanPetunjukWajah, setTampilkanPetunjukWajah] =
    useState<boolean>(false);
  const [rataFpsSesi, setRataFpsSesi] = useState<number | null>(null);
  const [fotoTerakhir, setFotoTerakhir] = useState<FotoGaleri | null>(null);
  const [pesanNotifikasi, setPesanNotifikasi] = useState<string | null>(null);
  const [sedangAmbilFoto, setSedangAmbilFoto] = useState<boolean>(false);

  // Hook kamera dan MediaPipe Face Landmarker
  const {
    videoRef,
    statusKamera,
    pesanGalat,
    resolusiRendah,
    isFakeCamera,
    bukaKamera,
    tutupKamera,
    turunkanResolusi,
  } = useCamera();

  const {
    statusModel,
    persenMemuat,
    teksStatusMemuat,
    modeSintetis,
    muatModel,
    deteksiWajah,
  } = useFaceLandmarker();

  const simulasiWajah = isFakeCamera || modeSintetis || searchParams.get("testFace") === "1";

  // Refs untuk loop render Canvas 2D dan pencatatan sesi
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const cacheGambarRef = useRef<Record<string, HTMLImageElement>>({});
  const smoothingRef = useRef(buatStateSmoothingAwal());
  const landmarksTerakhirRef = useRef<TitikLandmark[] | null>(null);
  const waktuTerakhirWajahAdaRef = useRef<number>(0);
  const sudahLogWajahHilangRef = useRef<boolean>(false);
  const sudahAutoScanAwalRef = useRef<boolean>(false);
  const autoScanAktifRef = useRef<boolean>(false);

  // Refs pengukuran FPS & auto-downgrade (FR-42)
  const sampelFpsSesiRef = useRef({ frame: 0, durasiMs: 0, rataFps: null as number | null });

  // Refs pencatatan sesi AR ke server (FR-41)
  const sesiIdRef = useRef<string | null>(null);
  const pembukaanSesiRef = useRef<{
    idLokal: string;
    mulaiMs: number;
    sikatriIdAwal: string | null;
    jangkarAwal: JangkarEnum;
    hasil: Promise<string | null>;
  } | null>(null);
  const jumlahFotoSesiRef = useRef<number>(0);
  const antreanEventRef = useRef<ItemEventAR[]>([]);
  const sesiSudahDitutupRef = useRef<boolean>(false);
  const sliderDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const validDbSikatriIdsRef = useRef<Set<string>>(new Set());

  const getValidDbSikatriId = useCallback(
    (id?: string | null): string | null => {
      const candidate = validUuidAtauNull(id);
      if (!candidate) return null;
      if (!validDbSikatriIdsRef.current.has(candidate)) {
        return null;
      }
      return candidate;
    },
    []
  );

  const pengaturanRef = useRef<PengaturanOverlayAR>({
    jangkar,
    tahap: tahapAktif,
    warnaFoundation,
    posisiSplitPersen,
    titikJerawatKustom,
    tahanWajahAsli,
    ukuranPersen,
    rotasiDerajat,
    transparansiPersen,
    kehalusanWebglPersen,
    geserXPersen,
    geserYPersen,
    cermin,
  });

  const panduanRef = useRef({
    tampilkanPanduanWajah,
    tampilkanMeshWajah,
  });

  useEffect(() => {
    pengaturanRef.current = {
      jangkar,
      tahap: tahapAktif,
      warnaFoundation,
      posisiSplitPersen,
      titikJerawatKustom,
      tahanWajahAsli,
      ukuranPersen,
      rotasiDerajat,
      transparansiPersen,
      kehalusanWebglPersen,
      geserXPersen,
      geserYPersen,
      cermin,
    };
  }, [
    jangkar,
    tahapAktif,
    warnaFoundation,
    posisiSplitPersen,
    titikJerawatKustom,
    tahanWajahAsli,
    ukuranPersen,
    rotasiDerajat,
    transparansiPersen,
    kehalusanWebglPersen,
    geserXPersen,
    geserYPersen,
    cermin,
  ]);

  useEffect(() => {
    panduanRef.current = {
      tampilkanPanduanWajah,
      tampilkanMeshWajah,
    };
  }, [tampilkanPanduanWajah, tampilkanMeshWajah]);

  useEffect(() => {
    autoScanAktifRef.current = autoScanKulit;
  }, [autoScanKulit]);

  const tampilkanNotifikasi = useCallback((teks: string) => {
    setPesanNotifikasi(teks);
    setTimeout(() => {
      setPesanNotifikasi((prev) => (prev === teks ? null : prev));
    }, 2600);
  }, []);

  // Preload gambar PNG sebelum sesi kamera dibuka (menjaga NFR-06 & Uji Privasi 11.3)
  const muatGambarSikatri = useCallback((daftar: SikatriItem[]) => {
    if (typeof window === "undefined") return;
    for (const item of daftar) {
      if (!item.gambarUrl || cacheGambarRef.current[item.gambarUrl]) continue;
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.src = item.gambarUrl;
      cacheGambarRef.current[item.gambarUrl] = img;
    }
  }, []);

  useEffect(() => {
    muatGambarSikatri(daftarSikatri);
  }, [daftarSikatri, muatGambarSikatri]);

  // Sinkronisasi daftar sikatri dari server (/api/konten) saat di layar izin kamera
  useEffect(() => {
    let batal = false;
    async function ambilDaftarSikatri() {
      try {
        const res = await fetch("/api/konten", { cache: "no-store", headers: kepalaPermintaanPeserta(pesertaId) });
        if (!res.ok) return;
        const json = await res.json();
        if (
          !batal &&
          Array.isArray(json?.sikatri) &&
          json.sikatri.length > 0
        ) {
          const terformat: SikatriItem[] = json.sikatri.map(
            (s: SikatriItem) => ({
              id: s.id,
              slug: s.slug,
              nama: s.nama,
              gambarUrl: s.gambarUrl,
              jangkarDefault: (s.jangkarDefault as JangkarEnum) ?? "PIPI_KIRI",
              skalaDefault:
                typeof s.skalaDefault === "number" ? s.skalaDefault : 0.28,
              urutan: s.urutan ?? 0,
            })
          );
          validDbSikatriIdsRef.current = new Set(
            terformat.map((item) => item.id)
          );
          setDaftarSikatri(terformat);
          muatGambarSikatri(terformat);
        }
      } catch {
        // Gunakan daftar bawaan jika sedang offline
      }
    }
    ambilDaftarSikatri();
    return () => {
      batal = true;
    };
  }, [muatGambarSikatri, pesertaId]);

  // Terapkan query parameter ?tahap=0..7 atau ?sikatri=slug
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (paramTahapRaw !== null) {
      const angka = Number(paramTahapRaw);
      if (Number.isInteger(angka) && angka >= 0 && angka <= 7) {
        const t = angka as IndeksTahapSikatri;
        setTahapAktif(t);
        setJangkar(getInfoTahap(t).jangkarDefault);
        return;
      }
    }

    if (paramSikatri) {
      const idx = daftarSikatri.findIndex(
        (s) =>
          s.slug.toLowerCase() === paramSikatri.toLowerCase() ||
          s.id === paramSikatri
      );
      if (idx >= 0) {
        const cocok = daftarSikatri[idx];
        setSikatriIdTerpilih(cocok.id);
        setJangkar(cocok.jangkarDefault);
        setTahapAktif(tahapDariPreset(cocok, idx));
        setUkuranPersen(
          Math.min(60, Math.max(10, Math.round(cocok.skalaDefault * 100)))
        );
        return;
      }
    }

    try {
      if (!pesertaId) return;
      const tersimpan = window.localStorage.getItem(kunciPenyimpananPeserta(pesertaId, STORAGE_KEY_PENGATURAN));
      if (tersimpan) {
        const parsed = JSON.parse(tersimpan);
        if (
          typeof parsed.tahapAktif === "number" &&
          parsed.tahapAktif >= 0 &&
          parsed.tahapAktif <= 7
        ) {
          setTahapAktif(parsed.tahapAktif as IndeksTahapSikatri);
        }
        if (parsed.warnaFoundation) setWarnaFoundation(parsed.warnaFoundation);
        if (parsed.jangkar) setJangkar(parsed.jangkar);
        if (typeof parsed.ukuranPersen === "number")
          setUkuranPersen(Math.min(60, Math.max(10, parsed.ukuranPersen)));
        if (typeof parsed.transparansiPersen === "number")
          setTransparansiPersen(
            Math.min(100, Math.max(30, parsed.transparansiPersen))
          );
        if (typeof parsed.cermin === "boolean") setCermin(parsed.cermin);
      }
    } catch {
      // Abaikan
    }
  }, [paramTahapRaw, paramSikatri, daftarSikatri, pesertaId]);

  // Simpan pengaturan terakhir ke localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (!pesertaId) return;
      window.localStorage.setItem(
        kunciPenyimpananPeserta(pesertaId, STORAGE_KEY_PENGATURAN),
        JSON.stringify({
          sikatriId: sikatriAktif.id,
          sikatriSlug: sikatriAktif.slug,
          tahapAktif,
          warnaFoundation,
          jangkar,
          ukuranPersen,
          rotasiDerajat,
          transparansiPersen,
          cermin,
        })
      );
    } catch {
      // Abaikan
    }
  }, [
    pesertaId,
    sikatriAktif.id,
    sikatriAktif.slug,
    tahapAktif,
    warnaFoundation,
    jangkar,
    ukuranPersen,
    rotasiDerajat,
    transparansiPersen,
    cermin,
  ]);

  // Fungsi catat event ke dalam antrean batch
  const tambahEventLog = useCallback(
    (
      tipe: TipeEventLog,
      opsi?: {
        sikatriId?: string | null;
        jangkar?: JangkarEnum | null;
        data?: Record<string, unknown> | null;
      }
    ) => {
      antreanEventRef.current.push({
        idLokal: crypto.randomUUID(),
        tipe,
        waktu: new Date().toISOString(),
        sikatriId: getValidDbSikatriId(opsi?.sikatriId ?? sikatriAktif.id),
        jangkar: opsi?.jangkar ?? pengaturanRef.current.jangkar,
        data: opsi?.data ?? null,
      });
    },
    [getValidDbSikatriId, sikatriAktif.id]
  );

  // Kirim batch event ke server tiap 15 detik (FR-41)
  const kirimBatchEvent = useCallback(async () => {
    const sesiId = sesiIdRef.current;
    if (!sesiId || antreanEventRef.current.length === 0) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const batch = antreanEventRef.current.slice(0, 50);
    try {
      const res = await fetch("/api/ar/sesi", {
        method: "POST",
        headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          action: "event",
          sesiId,
          events: batch,
        }),
      });
      if (res.ok && sesiIdRef.current === sesiId) {
        const terkirim = new Set(batch.map(({ idLokal }) => idLokal));
        antreanEventRef.current = antreanEventRef.current.filter(({ idLokal }) => !terkirim.has(idLokal));
      }
    } catch {
      // Batch tetap tersedia untuk pengiriman ulang.
    }
  }, [pesertaId]);

  const mulaiSesiLogServer = useCallback(() => {
    tandaiArLokal(pesertaId);
    jumlahFotoSesiRef.current = 0;
    sampelFpsSesiRef.current = { frame: 0, durasiMs: 0, rataFps: null };
    setRataFpsSesi(null);
    antreanEventRef.current = [];
    sesiSudahDitutupRef.current = false;
    sesiIdRef.current = null;

    const idLokal = crypto.randomUUID();
    const mulaiMs = Date.now();
    const sikatriIdAwal = getValidDbSikatriId(sikatriAktif.id);
    const jangkarAwal = pengaturanRef.current.jangkar;
    const hasil = fetch("/api/ar/sesi", {
      method: "POST",
      headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
      body: JSON.stringify({
        action: "mulai", idLokal, perangkat: ringkasUserAgent(),
        sikatriId: sikatriIdAwal, jangkar: jangkarAwal,
      }),
      keepalive: true,
    }).then(async (res) => {
      if (!res.ok) return null;
      const data: { sesiId?: string } = await res.json();
      const sesiId = data.sesiId ?? null;
      if (pembukaanSesiRef.current?.idLokal === idLokal) sesiIdRef.current = sesiId;
      return sesiId;
    }).catch(() => null);

    pembukaanSesiRef.current = { idLokal, mulaiMs, sikatriIdAwal, jangkarAwal, hasil };
    return hasil;
  }, [getValidDbSikatriId, pesertaId, sikatriAktif.id]);

  const perbaruiAntrianSesiLokal = useCallback((item: LogOfflineSesi, sudahTerkirim = false) => {
    if (!pesertaId) return;
    try {
      const key = kunciPenyimpananPeserta(pesertaId, STORAGE_KEY_ANTRIAN_AR);
      const raw = window.localStorage.getItem(key);
      const daftar: LogOfflineSesi[] = raw ? JSON.parse(raw) : [];
      const sisa = daftar.filter(({ idLokal }) => idLokal !== item.idLokal);
      if (!sudahTerkirim) sisa.push(item);
      window.localStorage.setItem(key, JSON.stringify(sisa.slice(-25)));
    } catch {
      // Pengiriman ke server tetap berjalan bila penyimpanan lokal tidak tersedia.
    }
  }, [pesertaId]);

  const selesaikanSesiLogServer = useCallback(() => {
    const pembukaan = pembukaanSesiRef.current;
    if (sesiSudahDitutupRef.current || !pembukaan) return;
    sesiSudahDitutupRef.current = true;

    const durasiDetik = Math.max(1, Math.round((Date.now() - pembukaan.mulaiMs) / 1000));
    const { rataFps } = sampelFpsSesiRef.current;
    const jumlahFoto = jumlahFotoSesiRef.current;
    const perangkat = ringkasUserAgent();
    const events = [...antreanEventRef.current];
    antreanEventRef.current = [];
    const catatan: LogOfflineSesi = {
      idLokal: pembukaan.idLokal, sesiId: sesiIdRef.current,
      mulaiAt: new Date(pembukaan.mulaiMs).toISOString(),
      durasiDetik, rataFps, jumlahFoto, perangkat, events,
      sikatriIdAwal: pembukaan.sikatriIdAwal, jangkarAwal: pembukaan.jangkarAwal,
    };
    perbaruiAntrianSesiLokal(catatan);

    const kirim = async (sesiId: string | null) => {
      if (!sesiId || !navigator.onLine) return;
      try {
        const respons = await fetch("/api/ar/sesi", {
          method: "PATCH",
          headers: kepalaPermintaanPeserta(pesertaId, { "Content-Type": "application/json" }),
          body: JSON.stringify({ sesiId, durasiDetik, rataFps, jumlahFoto, perangkat, events }),
          keepalive: true,
        });
        if (respons.ok) perbaruiAntrianSesiLokal(catatan, true);
      } catch {
        // Catatan sudah disimpan untuk sinkronisasi ulang.
      }
    };

    if (catatan.sesiId) {
      void kirim(catatan.sesiId);
    } else {
      void pembukaan.hasil.then(kirim);
    }
  }, [pesertaId, perbaruiAntrianSesiLokal]);

  useEffect(() => {
    if (statusKamera !== "aktif") return;
    const timer = setInterval(() => {
      kirimBatchEvent();
    }, 15000);
    return () => clearInterval(timer);
  }, [statusKamera, kirimBatchEvent]);

  useEffect(() => {
    const handlePageHide = () => {
      selesaikanSesiLogServer();
    };
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      selesaikanSesiLogServer();
    };
  }, [selesaikanSesiLogServer]);

  // Handler tombol "Buka Kamera" pada layar izin (FR-30 -> FR-31 & FR-32)
  const handleBukaKamera = async () => {
    muatGambarSikatri(daftarSikatri);
    sudahAutoScanAwalRef.current = false;
    const [, kameraBerhasil] = await Promise.all([muatModel(), bukaKamera()]);
    if (kameraBerhasil) {
      waktuTerakhirWajahAdaRef.current = performance.now();
      resetStateSmoothing(smoothingRef.current);
      await mulaiSesiLogServer();
    }
  };

  const handleScanUlangKulit = useCallback(
    (tampilkanToast = true) => {
      const lm = landmarksTerakhirRef.current;
      if (!lm) {
        if (tampilkanToast) tampilkanNotifikasi("Posisikan wajah di kamera sebelum memindai.");
        return;
      }
      sudahAutoScanAwalRef.current = true;
      const hasil = pindaiKelainanKulitWajah({
        video: videoRef.current,
        landmarks: lm,
        cermin: pengaturanRef.current.cermin,
      });
      setHasilAutoScan(hasil);
      setTitikJerawatKustom((prev) =>
        gabungkanHasilScanDanManual(hasil.titik, prev)
      );
      if (tampilkanToast && hasil.titik.length) {
        tampilkanNotifikasi(
          `Auto-Scan: ${hasil.jumlahKemerahan} titik merah & ${hasil.jumlahGelap} area gelap terdeteksi`
        );
      }
    },
    [tampilkanNotifikasi, videoRef]
  );

  // Handler toggle Auto-Scan Kulit ON / OFF
  const handleToggleAutoScanKulit = useCallback(() => {
    setAutoScanKulit((prev) => {
      const aktifBaru = !prev;
      autoScanAktifRef.current = aktifBaru;
      if (aktifBaru) {
        handleScanUlangKulit(true);
      } else {
        setTitikJerawatKustom((list) =>
          list.filter((t) => t.sumber === "manual")
        );
        tampilkanNotifikasi("Auto-Scan Kulit dinonaktifkan");
      }
      return aktifBaru;
    });
  }, [handleScanUlangKulit, tampilkanNotifikasi]);

  // Handler keluar dari AR aktif
  const handleKeluarAR = () => {
    selesaikanSesiLogServer();
    tutupKamera();
    router.push(tujuanKembali);
  };

  // Loop deteksi wajah & render Canvas 2D setiap frame (FR-33, FR-39, FR-42)
  useEffect(() => {
    if (statusKamera !== "aktif" || statusModel !== "siap") {
      return;
    }

    let aktif = true;
    waktuTerakhirWajahAdaRef.current = performance.now();

    let awalSampel: number | null = null;
    let jumlahFrame = 0;
    let fps = 0;
    let awalFpsRendah: number | null = null;

    const resetSampel = () => {
      awalSampel = null;
      jumlahFrame = 0;
      awalFpsRendah = null;
    };

    const catatFrame = (now: number) => {
      if (awalSampel === null) {
        awalSampel = now;
        return;
      }
      jumlahFrame += 1;
      const durasiMs = now - awalSampel;
      if (durasiMs < 1000) return;

      fps = jumlahFrame * 1000 / durasiMs;
      const total = sampelFpsSesiRef.current;
      total.frame += jumlahFrame;
      total.durasiMs += durasiMs;
      total.rataFps = Math.round(total.frame * 10_000 / total.durasiMs) / 10;
      setRataFpsSesi(total.rataFps);
      awalSampel = now;
      jumlahFrame = 0;

      if (fps >= 10) {
        awalFpsRendah = null;
      } else {
        awalFpsRendah ??= now - durasiMs;
        if (!resolusiRendah && now - awalFpsRendah >= 5000) turunkanResolusi();
      }
    };

    const loopFrame = (now: number) => {
      if (!aktif) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas) {
        const targetW =
          video.videoWidth > 0 ? video.videoWidth : resolusiRendah ? 320 : 640;
        const targetH =
          video.videoHeight > 0
            ? video.videoHeight
            : resolusiRendah
              ? 240
              : 480;

        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          const landmarks = deteksiWajah(video, now, isFakeCamera);

          if (landmarks && landmarks.length >= 455) {
            landmarksTerakhirRef.current = landmarks;
            waktuTerakhirWajahAdaRef.current = now;
            sudahLogWajahHilangRef.current = false;

            setWajahTerdeteksi((prev) => (prev ? prev : true));
            setTampilkanPetunjukWajah((prev) => (prev ? false : prev));

            if (autoScanAktifRef.current && !sudahAutoScanAwalRef.current) {
              sudahAutoScanAwalRef.current = true;
              const hasilAwal = pindaiKelainanKulitWajah({
                video,
                landmarks,
                cermin: pengaturanRef.current.cermin,
              });
              setHasilAutoScan(hasilAwal);
              setTitikJerawatKustom((prev) =>
                gabungkanHasilScanDanManual(hasilAwal.titik, prev)
              );
            }

            const imgSikatri =
              cacheGambarRef.current[sikatriAktif.gambarUrl] ?? null;

            gambarOverlaySikatri({
              ctx,
              lebarCanvas: canvas.width,
              tinggiCanvas: canvas.height,
              landmarks,
              video,
              gambarSikatri: imgSikatri,
              pengaturan: pengaturanRef.current,
              smoothing: smoothingRef.current,
              alphaSmoothing: 0.5,
              debug: debugAktif,
              fpsSaatIni: fps,
              tampilkanTitikJangkarHalus: true,
              tampilkanPanduanWajah: panduanRef.current.tampilkanPanduanWajah,
              tampilkanMeshWajah: panduanRef.current.tampilkanMeshWajah,
              tampilkanSiluetSintetis: simulasiWajah,
            });
          } else {
            landmarksTerakhirRef.current = null;
            const selisihHilangMs = now - waktuTerakhirWajahAdaRef.current;

            if (selisihHilangMs >= 950) {
              setWajahTerdeteksi((prev) => (prev ? false : prev));
              setTampilkanPetunjukWajah((prev) => (prev ? prev : true));
              resetStateSmoothing(smoothingRef.current);

              if (!sudahLogWajahHilangRef.current) {
                sudahLogWajahHilangRef.current = true;
                tambahEventLog("WAJAH_HILANG");
              }
            }
          }
          if (!document.hidden && video.readyState >= 2 && !video.paused && !video.ended) {
            catatFrame(now);
          } else {
            resetSampel();
          }
        }
      }

      rafIdRef.current = requestAnimationFrame(loopFrame);
    };

    document.addEventListener("visibilitychange", resetSampel);
    rafIdRef.current = requestAnimationFrame(loopFrame);

    return () => {
      aktif = false;
      document.removeEventListener("visibilitychange", resetSampel);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [
    statusKamera,
    statusModel,
    videoRef,
    deteksiWajah,
    isFakeCamera,
    simulasiWajah,
    sikatriAktif.gambarUrl,
    debugAktif,
    resolusiRendah,
    turunkanResolusi,
    tambahEventLog,
  ]);

  // Handler ganti tahap (0..7)
  const handlePilihTahap = useCallback(
    (tahapBaru: IndeksTahapSikatri) => {
      setTahapAktif(tahapBaru);
      const info = getInfoTahap(tahapBaru);
      setJangkar(info.jangkarDefault);
      if (tahapBaru !== 0 && tahapBaru !== 2) {
        setModeTapJerawat(false);
      }
      tambahEventLog("GANTI_SIKATRI", {
        sikatriId: sikatriAktif.id,
        jangkar: info.jangkarDefault,
        data: {
          tahap: tahapBaru,
          nomor: info.nomor,
          instruksi: info.instruksi,
        },
      });
    },
    [sikatriAktif.id, tambahEventLog]
  );

  // Handler ketuk layar kamera: maju ke tahap berikutnya (0 -> 1 -> ... -> 7 -> 0) atau tambah titik jerawat kustom
  const handleTapViewportKamera = (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>
  ) => {
    const dipindah = titikJerawatKustom.find((t) => t.id === geserId);
    if (modeTapJerawat || dipindah) {
      const canvas = canvasRef.current;
      const acuanLandmarks = landmarksTerakhirRef.current;
      if (!canvas || !acuanLandmarks) {
        tampilkanNotifikasi("Posisikan wajah di kamera sebelum menambahkan titik.");
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const bidang = bidangPratinjauKamera(canvas.width, canvas.height, rect.width, rect.height);
      const normTapX = (bidang.x + ((e.clientX - rect.left) / rect.width) * bidang.lebar) / canvas.width;
      const normTapY = (bidang.y + ((e.clientY - rect.top) / rect.height) * bidang.tinggi) / canvas.height;
      const hasil = cariLandmarkTerdekatDariKetukan({
        normTapX,
        normTapY,
        landmarks: acuanLandmarks,
        cermin,
      });
      if (dipindah) {
        setTitikJerawatKustom((prev) => prev.map((t) => t.id === geserId ? { ...t, ...hasil } : t));
        tambahEventLog("GESER_TITIK", { data: { sumber: dipindah.sumber ?? "manual" } });
        setGeserId("");
        return;
      }
      tambahEventLog("TAMBAH_TITIK_MANUAL", { data: { sumber: "manual" } });
      const titikBaru: TitikJerawatKustom = {
        id: `tap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        indeksLandmark: hasil.indeksLandmark,
        offsetX: hasil.offsetX,
        offsetY: hasil.offsetY,
        ukuranFaktor: 0.044,
        tipe: tipeTapManual,
        sumber: "manual",
        label:
          tipeTapManual === "gelap"
            ? "Flek / Area Gelap Manual"
            : "Titik Jerawat / Kemerahan Manual",
      };
      setTitikJerawatKustom((prev) => [...prev.slice(-11), titikBaru]);
      tampilkanNotifikasi(
        tipeTapManual === "gelap"
          ? "Titik area gelap ditambahkan"
          : tahapAktif === 2
            ? "Titik korektor hijau ditambahkan pada wajah"
            : "Titik jerawat ditambahkan pada wajah"
      );
      return;
    }

    const tahapBerikutnya = ((tahapAktif + 1) % 8) as IndeksTahapSikatri;
    handlePilihTahap(tahapBerikutnya);
  };

  // Handler pilih preset sikatri (FR-34 & Uji #9)
  const handlePilihSikatri = (item: SikatriItem, index: number) => {
    setSikatriIdTerpilih(item.id);
    const tahapTarget = tahapDariPreset(item, index);
    setTahapAktif(tahapTarget);
    setJangkar(item.jangkarDefault ?? getInfoTahap(tahapTarget).jangkarDefault);
    tambahEventLog("GANTI_SIKATRI", {
      sikatriId: item.id,
      jangkar: item.jangkarDefault,
      data: { slug: item.slug, nama: item.nama, tahap: tahapTarget },
    });
  };

  // Handler pilih titik jangkar (FR-35 & Uji #10)
  const handlePilihJangkar = (kodeBaru: JangkarEnum) => {
    setJangkar(kodeBaru);
    resetStateSmoothing(smoothingRef.current);
    tambahEventLog("GANTI_JANGKAR", {
      sikatriId: sikatriAktif.id,
      jangkar: kodeBaru,
    });
  };

  // Handler perubahan slider dengan debounce pencatatan event (FR-36 & Uji #11)
  const jadwalkanLogSlider = useCallback(
    (nilaiBaru: Partial<PengaturanOverlayAR>) => {
      if (sliderDebounceRef.current) {
        clearTimeout(sliderDebounceRef.current);
      }
      sliderDebounceRef.current = setTimeout(() => {
        const p = { ...pengaturanRef.current, ...nilaiBaru };
        tambahEventLog("ATUR_SLIDER", {
          sikatriId: sikatriAktif.id,
          jangkar: p.jangkar,
          data: {
            tahap: p.tahap,
            ukuran: p.ukuranPersen,
            rotasi: p.rotasiDerajat,
            opasitas: p.transparansiPersen,
            geserX: p.geserXPersen,
            geserY: p.geserYPersen,
          },
        });
      }, 450);
    },
    [sikatriAktif.id, tambahEventLog]
  );

  // Handler tombol Reset ke nilai bawaan (FR-40)
  const handleResetPengaturan = () => {
    setTahapAktif(0);
    setJangkar("PIPI_KIRI");
    setUkuranPersen(28);
    setRotasiDerajat(0);
    setTransparansiPersen(90);
    setKehalusanWebglPersen(88);
    setGeserXPersen(0);
    setGeserYPersen(0);
    setPosisiSplitPersen(50);
    setTitikJerawatKustom([]);
    setModeTapJerawat(false);
    setCermin(true);
    resetStateSmoothing(smoothingRef.current);
    tampilkanNotifikasi("Filter dikembalikan ke Tahap 0 (1/8)");
  };

  // Handler tombol Cermin (FR-37)
  const handleToggleCermin = () => {
    setCermin((prev) => {
      const baru = !prev;
      resetStateSmoothing(smoothingRef.current);
      tampilkanNotifikasi(
        baru ? "Mode cermin diaktifkan" : "Mode cermin dinonaktifkan"
      );
      return baru;
    });
  };

  // Handler tombol Ambil Foto (FR-38 & Uji #13)
  const handleAmbilFoto = async () => {
    if (sedangAmbilFoto) return;
    const landmarks = landmarksTerakhirRef.current;
    if (!landmarks) {
      tampilkanNotifikasi("Posisikan wajah di kamera sebelum mengambil foto.");
      return;
    }
    setSedangAmbilFoto(true);

    try {
      const imgSikatri =
        cacheGambarRef.current[sikatriAktif.gambarUrl] ?? null;
      const rect = canvasRef.current?.getBoundingClientRect();
      const dataUrl = ambilFotoKomposit({
        ukuranPratinjau: rect ? { lebar: rect.width, tinggi: rect.height } : undefined,
        video: videoRef.current,
        landmarks,
        gambarSikatri: imgSikatri,
        pengaturan: pengaturanRef.current,
        tampilkanSiluetSintetis: simulasiWajah,
      });

      if (!dataUrl) {
        tampilkanNotifikasi("Gagal membuat foto AR");
        return;
      }

      const infoTahap = getInfoTahap(tahapAktif);
      const fotoBaru = await simpanFotoGaleri(pesertaId, {
        dataUrl,
        sikatriNama: (simulasiWajah ? "Simulasi: " : "") + `${infoTahap.labelTombol} (${infoTahap.nomor})`,
        jangkar: getLabelJangkar(jangkar),
      });

      jumlahFotoSesiRef.current += 1;
      setFotoTerakhir(fotoBaru);
      await onPhotoSaved?.(fotoBaru);
      await onSavePhoto?.(fotoBaru);

      tambahEventLog("AMBIL_FOTO", {
        sikatriId: sikatriAktif.id,
        jangkar,
        data: {
          tahap: tahapAktif,
          nomor: infoTahap.nomor,
          ukuran: ukuranPersen,
          opasitas: transparansiPersen,
        },
      });

      tampilkanNotifikasi("Foto tersimpan di Galeri");
    } catch {
      tampilkanNotifikasi("Gagal menyimpan foto ke Galeri");
    } finally {
      setSedangAmbilFoto(false);
    }
  };

  // Gesture tarik naik/turun pada handle bottom sheet mobile
  const handleTouchStartSheet = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEndSheet = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const deltaY = endY - touchStartYRef.current;
    if (deltaY > 35) {
      setPanelKecil(true);
    } else if (deltaY < -35) {
      setPanelKecil(false);
    }
    touchStartYRef.current = null;
  };

  const infoJangkarAktif = getInfoJangkar(jangkar);
  const infoTahapAktif = getInfoTahap(tahapAktif);

  // ============================================================================
  // TAMPILAN 1: LAYAR IZIN KAMERA / MEMUAT MODEL / GALAT (Filter AR Rias Wajah Sikatri Korektif)
  // ============================================================================
  if (statusKamera !== "aktif") {
    const sedangMemuat =
      statusKamera === "meminta" || statusModel === "memuat";

    return (
      <div
        className="ar-studio-dark min-h-dvh w-full bg-[#110F14] text-[#F5EFF1] flex flex-col"
        style={{ colorScheme: "dark", accentColor: "#F43F5E" }}
      >
        <header className="sticky top-0 z-30 h-14 w-full border-b border-white/10 bg-[#17141B]">
          <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => router.push(tujuanKembali)}
                aria-label="Kembali"
                className="-ml-1 flex h-11 w-11 items-center justify-center rounded-lg text-white/90 hover:bg-white/10 active:scale-95 transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <h1 className="font-judul text-lg font-bold tracking-tight text-white">
                AR Studio
              </h1>
            </div>

            <div className="text-xs font-medium text-white/65">
              478 Titik Wajah / 8 Tahap Korektif
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center rounded-2xl border border-white/10 bg-[#1A1620] p-5 sm:p-7">
            {/* Kolom Kiri: Ilustrasi 8 Tahap Rias Wajah Sikatri (Korektif Kelainan Kulit) */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="relative flex h-60 w-60 items-center justify-center rounded-xl border border-white/15 bg-[#1E1924] overflow-hidden">
                <svg
                  viewBox="0 0 220 220"
                  className="relative z-10 h-52 w-52"
                  aria-hidden="true"
                >
                  {/* Bingkai Viewfinder */}
                  <path
                    d="M32 58 V40 Q32 34 38 34 H56"
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M164 34 H182 Q188 34 188 40 V58"
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M32 162 V180 Q32 186 38 186 H56"
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M164 186 H182 Q188 186 188 180 V162"
                    fill="none"
                    stroke="#F43F5E"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Rambut & Wajah */}
                  <ellipse cx="110" cy="112" rx="54" ry="66" fill="#231B20" />
                  <ellipse cx="110" cy="112" rx="44" ry="55" fill="#E8BFA7" />

                  {/* Alis & Mata */}
                  <path
                    d="M82 94 Q92 89 101 93"
                    fill="none"
                    stroke="#3B2520"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M119 93 Q128 89 138 94"
                    fill="none"
                    stroke="#3B2520"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle cx="92" cy="103" r="4" fill="#231815" />
                  <circle cx="128" cy="103" r="4" fill="#231815" />

                  {/* Garis Panduan HIGHLIGHT (Kuning - Dahi, Hidung, Bawah Mata) */}
                  <line
                    x1="110"
                    y1="66"
                    x2="110"
                    y2="92"
                    stroke="#FEF08A"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M105 96 L104 122 Q110 127 116 122 L115 96"
                    fill="none"
                    stroke="#FEF08A"
                    strokeWidth="2"
                  />

                  {/* Zona KOREKTOR HIJAU pada Jerawat (Pipi Kiri) */}
                  <path
                    d="M72 112 Q86 110 96 123 Q88 135 74 127 Z"
                    fill="rgba(52, 211, 153, 0.34)"
                    stroke="#34D399"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />

                  {/* Zona KOREKTOR ORANYE pada Dark Circle & Flek (Pipi Kanan) */}
                  <path
                    d="M148 110 Q134 108 124 121 Q132 133 146 125 Z"
                    fill="rgba(251, 146, 60, 0.34)"
                    stroke="#FB923C"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />

                  {/* Garis SHADING / KONTUR (Amber - Rahang & Dagu) */}
                  <path
                    d="M70 124 Q82 158 110 163 Q138 158 150 124"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />

                  {/* Label Badge Mini */}
                  <rect
                    x="130"
                    y="62"
                    width="52"
                    height="14"
                    rx="4"
                    fill="#FEF08A"
                  />
                  <text
                    x="156"
                    y="72"
                    fontSize="7"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#422006"
                  >
                    HIGHLIGHT
                  </text>

                  <rect
                    x="22"
                    y="108"
                    width="48"
                    height="14"
                    rx="4"
                    fill="#A7F3D0"
                  />
                  <text
                    x="46"
                    y="118"
                    fontSize="7"
                    fontWeight="bold"
                    textAnchor="middle"
                    fill="#064E3B"
                  >
                    KOREKTOR
                  </text>
                </svg>
              </div>

              <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[11px]">
                <span className="rounded-md bg-rose-400/15 border border-rose-400/40 px-2 py-0.5 text-rose-200">
                  1. Primer
                </span>
                <span className="rounded-md bg-emerald-400/15 border border-emerald-400/40 px-2 py-0.5 text-emerald-200">
                  2. Korektor Hijau/Oranye
                </span>
                <span className="rounded-md bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 text-amber-200">
                  3. Foundation & Shading
                </span>
                <span className="rounded-md bg-yellow-400/15 border border-yellow-400/40 px-2 py-0.5 text-yellow-200">
                  4. Highlight & Bedak
                </span>
              </div>
            </div>

            {/* Kolom Kanan: Penjelasan Privasi, Tips & Tombol Buka Kamera */}
            <div className="md:col-span-7 flex flex-col justify-between space-y-5">
              <div>
                <p className="text-xs font-semibold tracking-wide uppercase text-rose-300">
                  Simulasi Rias Wajah Sikatri Korektif 8 Tahap
                </p>

                <h2 className="mt-1.5 font-judul text-2xl sm:text-3xl font-bold text-white">
                  Coba sikatri di wajahmu
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Kamera hanya dipakai di HP ini. Wajahmu tidak direkam, tidak
                  disimpan, dan tidak dikirim ke mana pun. Pelajari langkah
                  menyamarkan jerawat, bekas jerawat, flek, dark circle, dan
                  smile line tahap demi tahap.
                </p>
              </div>

              {sedangMemuat && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
                  <div className="flex items-center justify-between text-sm font-semibold text-rose-200">
                    <span>{teksStatusMemuat}</span>
                    <span>{persenMemuat}%</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all duration-300"
                      style={{ width: `${Math.max(10, persenMemuat)}%` }}
                    />
                  </div>
                </div>
              )}

              {(statusKamera === "ditolak" ||
                statusKamera === "tidak_didukung" ||
                statusKamera === "galat") && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-500/50 bg-amber-500/15 p-4 text-left"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 text-sm text-white">
                      <p className="font-semibold text-amber-200">
                        {statusKamera === "tidak_didukung"
                          ? "Buka aplikasi ini di Google Chrome terbaru"
                          : "Izin kamera ditolak"}
                      </p>
                      <p className="text-xs leading-relaxed text-white/80">
                        {pesanGalat ??
                          "Ketuk ikon gembok di bilah alamat Google Chrome lalu izinkan kamera dan ketuk Coba Lagi."}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-xs font-bold tracking-wider uppercase text-white/60">
                  Tips supaya AR akurat
                </p>
                <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs text-white/90">
                  <li className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] p-2.5 border border-white/5">
                    <Sun
                      className="h-4 w-4 shrink-0 text-amber-400"
                      aria-hidden="true"
                    />
                    <span>Cari tempat yang terang</span>
                  </li>
                  <li className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] p-2.5 border border-white/5">
                    <Glasses
                      className="h-4 w-4 shrink-0 text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>Lepas kacamata sementara</span>
                  </li>
                  <li className="flex items-center gap-2.5 rounded-lg bg-white/[0.03] p-2.5 border border-white/5">
                    <Smartphone
                      className="h-4 w-4 shrink-0 text-rose-400"
                      aria-hidden="true"
                    />
                    <span>Pegang HP sejajar dengan wajah</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-2 text-center">
                <button
                  type="button"
                  disabled={sedangMemuat}
                  onClick={handleBukaKamera}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-utama px-6 py-3.5 text-base font-bold text-white hover:bg-utama-gelap active:scale-[0.99] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {statusKamera === "ditolak" || statusKamera === "galat" ? (
                    <RefreshCw className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Camera className="h-5 w-5" aria-hidden="true" />
                  )}
                  <span>
                    {statusKamera === "ditolak" || statusKamera === "galat"
                      ? "Coba Lagi Buka Kamera"
                      : "Buka Kamera"}
                  </span>
                </button>
                <p className="text-xs text-white/55">
                  Pertama kali butuh internet untuk menyiapkan AR
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ============================================================================
  // TAMPILAN 2: AR STUDIO AKTIF (FILTER AR RIAS WAJAH SIKATRI KOREKTIF 8 TAHAP)
  // ============================================================================
  return (
    <div
      className="ar-studio-dark relative h-dvh w-full overflow-hidden bg-[#121016] text-[#F3EEF0] select-none flex flex-col"
      style={{ colorScheme: "dark", accentColor: "#F43F5E" }}
    >
      {/* 1. TOP STUDIO HEADER BAR */}
      <header className="z-30 flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#18151E] px-2 py-1 sm:px-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleKeluarAR}
            aria-label="Kembali"
            className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/5 text-white hover:bg-white/15 active:scale-95 transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2">
            <span className="hidden font-judul text-sm font-bold text-white sm:inline">
              Sikatri AR Studio
            </span>
            <span className="hidden md:inline-flex items-center rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/80">
              Korektif 8 Tahap
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
          {wajahTerdeteksi ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-1.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-xs font-semibold text-emerald-200"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Wajah terdeteksi</span>
            </div>
          ) : (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-1.5 rounded-md bg-amber-500/20 border border-amber-400/40 px-2.5 py-1 text-xs font-medium text-amber-200"
            >
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span>Mencari wajah...</span>
            </div>
          )}

          <span
            data-testid="badge-webgl-hd"
            className="hidden items-center rounded-md border border-rose-400/40 bg-rose-500/20 px-2 py-1 text-xs font-bold text-rose-200 lg:inline-flex"
          >
            WebGL HD
          </span>

          <span data-testid="fps-rata-sesi" className="text-center text-[11px] text-white/80 tabular-nums">
            {rataFpsSesi === null ? "Mengukur FPS" : `Rata-rata ${rataFpsSesi.toLocaleString("id-ID")} FPS`}
          </span>
        </div>

        {/* Kontrol Cepat Studio: Garis Panduan (Face Guide), Mesh 478, Cermin, Reset */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTampilkanPanduanWajah((prev) => !prev)}
            aria-pressed={tampilkanPanduanWajah}
            aria-label="Face Guide Garis Panduan"
            title="Tampilkan Garis Oval Putus-Putus Panduan Zona (Face Guide)"
            className={[
              "inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer",
              tampilkanPanduanWajah
                ? "bg-amber-400/20 border border-amber-400/50 text-amber-200"
                : "bg-white/5 border border-white/10 text-white/70 hover:bg-white/10",
            ].join(" ")}
          >
            {tampilkanPanduanWajah ? (
              <Eye className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Face Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setTampilkanMeshWajah((prev) => !prev)}
            aria-pressed={tampilkanMeshWajah}
            title="Tampilkan 478 Titik Mesh Wajah"
            className={[
              "hidden h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer sm:inline-flex",
              tampilkanMeshWajah
                ? "bg-sky-400/20 border border-sky-400/50 text-sky-200"
                : "bg-white/5 border border-white/10 text-white/70 hover:bg-white/10",
            ].join(" ")}
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Mesh</span>
          </button>

          <button
            type="button"
            onClick={handleToggleCermin}
            aria-label="Cermin"
            aria-pressed={cermin}
            title="Cermin"
            className={[
              "flex h-11 w-11 items-center justify-center rounded-lg transition-all cursor-pointer",
              cermin
                ? "bg-white/10 text-white hover:bg-white/20"
                : "bg-rose-600 text-white",
            ].join(" ")}
          >
            <FlipHorizontal2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleResetPengaturan}
            aria-label="Reset"
            title="Reset"
            className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* 2. WORKSPACE UTAMA: 3-Pane Grid di Desktop, Bottom Sheet di Mobile */}
      <div className="flex-1 flex flex-col md:grid md:grid-cols-[280px_1fr_320px] overflow-hidden">
        {/* ====================================================================
            TENGAH (Desktop Col 2 / Mobile Top): PREVIEW VIEWPORT & CANVAS AR
           ==================================================================== */}
        <div className="relative flex-1 md:col-start-2 md:row-start-1 w-full overflow-hidden bg-[#1D1922] flex flex-col">
          {/* Banner Instruksi Tahap Aktif + Penghitung Tahap (1/8 s.d. 8/8) */}
          <div className="z-20 flex items-center justify-between gap-2 border-b border-white/10 bg-[#15121B]/95 px-3 py-2 backdrop-blur-md">
            <button
              type="button"
              onClick={() =>
                handlePilihTahap(((tahapAktif + 7) % 8) as IndeksTahapSikatri)
              }
              aria-label="Tahap sebelumnya"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white hover:bg-white/15 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div
              data-testid="banner-tahap-sikatri"
              className="flex flex-1 flex-col items-center text-center min-w-0"
            >
              <div className="flex w-full items-center justify-center gap-2">
                <span
                  data-testid="nomor-tahap-sikatri"
                  className="inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-extrabold text-[#121016]"
                  style={{ backgroundColor: infoTahapAktif.warnaAksen }}
                >
                  {infoTahapAktif.nomor}
                </span>
                <span className="min-w-0 text-xs font-bold leading-snug text-white sm:text-sm">
                  {infoTahapAktif.instruksi}
                </span>
              </div>
              {tahapAktif === 7 && (
                <span className="text-[11px] text-white/85">
                  Kiri: kelainan kulit. Kanan: hasil akhir.
                </span>
              )}
              <span className="mt-0.5 max-w-md text-[11px] leading-snug text-white/75">
                {modeTapJerawat && (tahapAktif === 0 || tahapAktif === 2)
                  ? "Mode titik aktif. Ketuk zona wajah untuk menambah titik."
                  : "Ketuk layar wajah untuk lanjut ke tahap berikutnya"}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                handlePilihTahap(((tahapAktif + 1) % 8) as IndeksTahapSikatri)
              }
              aria-label="Tahap berikutnya"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white hover:bg-white/15 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {simulasiWajah && (
            <p className="shrink-0 bg-amber-950 px-3 py-1 text-center text-xs font-semibold text-amber-100">
              Mode simulasi wajah
            </p>
          )}

          {autoScanKulit && hasilAutoScan?.titik.length === 0 && (
            <p role="status" className="bg-black px-3 py-1 text-center text-xs text-white">
              {hasilAutoScan.alasan === "VIDEO_BELUM_SIAP"
                ? "Kamera belum siap. Tunggu sebentar lalu coba lagi."
                : "Deteksi otomatis belum menemukan titik yang jelas. Coba cahaya lebih merata atau gunakan Tap Jerawat pada tahap 1 atau 3."}
            </p>
          )}
          {/* Area Sentuh Kamera (Tap-to-Advance atau Tap-to-Place Acne Spot) */}
          <div
            onClick={handleTapViewportKamera}
            data-testid="ar-camera-viewport"
            className="relative flex-1 w-full overflow-hidden cursor-pointer"
          >
            {/* Elemen Video Kamera Depan */}
            <video
              ref={videoRef}
              width={640}
              height={480}
              playsInline
              muted
              autoPlay
              className={[
                "absolute inset-0 h-full w-full object-cover",
                cermin ? "-scale-x-100" : "",
              ].join(" ")}
            />

            {/* Canvas 2D Overlay 8 Tahap Rias Wajah Sikatri Korektif */}
            <canvas
              ref={canvasRef}
              width={640}
              height={480}
              data-testid="ar-overlay-canvas"
              data-sikatri-slug={sikatriAktif.slug}
              data-tahap={tahapAktif}
              data-nomor-tahap={infoTahapAktif.nomor}
              data-jangkar={jangkar}
              data-wajah-terdeteksi={wajahTerdeteksi ? "true" : "false"}
              data-fps={rataFpsSesi ?? undefined}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />

            {/* Info kecil penurunan resolusi otomatis bila HP lambat (FR-42) */}
            {resolusiRendah && (
              <div className="absolute top-3 left-0 right-0 z-20 flex justify-center px-4">
                <div className="flex items-center gap-1.5 rounded-lg bg-[#18151E]/90 border border-amber-400/30 px-3 py-1 text-[11px] text-amber-200">
                  <span>Resolusi hemat aktif agar AR tetap lancar</span>
                </div>
              </div>
            )}

            {/* Petunjuk saat wajah tidak terdeteksi lebih dari 1 detik (FR-39 & Uji #12) */}
            {tampilkanPetunjukWajah && (
              <div
                role="alert"
                data-testid="petunjuk-wajah-hilang"
                className="absolute bottom-14 left-0 right-0 z-20 mx-auto flex max-w-sm justify-center px-4"
              >
                <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/60 bg-amber-950 px-4 py-2.5 text-sm font-semibold text-amber-100 shadow-lg">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Arahkan wajah ke kamera dan cari cahaya terang</span>
                </div>
              </div>
            )}

            {/* Toast notifikasi */}
            {pesanNotifikasi && (
              <div
                role="status"
                aria-live="polite"
                className="absolute top-3 left-0 right-0 z-30 mx-auto flex max-w-sm justify-center px-4"
              >
                <div className="rounded-full bg-[#18151E]/95 border border-white/15 px-4 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur-md">
                  {pesanNotifikasi}
                </div>
              </div>
            )}

            {/* Kartu pintasan foto terakhir yang baru diambil (FR-38 & Uji #13) */}
            {fotoTerakhir && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-3 right-3 z-20 flex items-center gap-2.5 rounded-[14px] bg-[#18151E]/95 p-2 shadow-xl backdrop-blur-md border border-white/15"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fotoTerakhir.dataUrl}
                  alt={fotoTerakhir.sikatriNama}
                  className="h-11 w-11 rounded-[8px] object-cover border border-white/15"
                />
                <div className="flex flex-col gap-1 pr-1">
                  <button
                    type="button"
                    onClick={() => unduhFotoGaleri(fotoTerakhir)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:underline cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh</span>
                  </button>
                  <Link
                    href="/galeri"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-white/70 hover:text-white"
                  >
                    <Images className="h-3 w-3" />
                    <span>Buka Galeri</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
          <div
            className="flex max-h-28 shrink-0 flex-wrap items-center gap-1.5 overflow-y-auto border-t border-white/10 bg-[#15121B] px-3 py-1.5 md:max-h-none"
          >
            <button
              type="button"
              onPointerDown={() => setTahanWajahAsli(true)}
              onPointerUp={() => setTahanWajahAsli(false)}
              onPointerLeave={() => setTahanWajahAsli(false)}
              onPointerCancel={() => setTahanWajahAsli(false)}
                onKeyDown={(event) => {
                  if (event.key === " " || event.key === "Enter") {
                    event.preventDefault();
                    setTahanWajahAsli(true);
                  }
                }}
                onKeyUp={() => setTahanWajahAsli(false)}
                onBlur={() => setTahanWajahAsli(false)}
              className={[
                "inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                tahanWajahAsli
                  ? "bg-rose-600 text-white"
                  : "bg-[#18151E]/90 border border-white/15 text-white/90 hover:bg-[#18151E]",
              ].join(" ")}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {tahanWajahAsli ? "Menampilkan Wajah Asli" : "Tahan: Asli"}
              </span>
            </button>

            <button
              type="button"
              data-testid="btn-auto-scan-kulit"
              onClick={handleToggleAutoScanKulit}
              aria-pressed={autoScanKulit}
              className={[
                "inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                autoScanKulit
                  ? "bg-sky-500/25 border border-sky-400/50 text-sky-200"
                  : "bg-[#18151E]/90 border border-white/15 text-white/75 hover:bg-[#18151E]",
              ].join(" ")}
            >
              <ScanFace className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {autoScanKulit ? "Auto-Scan Kulit: ON" : "Auto-Scan Kulit"}
              </span>
            </button>

            {autoScanKulit && (
              <button
                type="button"
                data-testid="btn-scan-ulang-kulit"
                onClick={() => {
                  tambahEventLog("SCAN_ULANG");
                  handleScanUlangKulit(true);
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#18151E]/90 border border-sky-400/40 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-950/60 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Scan Ulang</span>
              </button>
            )}

            {(tahapAktif === 0 || tahapAktif === 2) && (
              <button
                type="button"
                onClick={() => setModeTapJerawat((p) => !p)}
                aria-pressed={modeTapJerawat}
                className={[
                  "inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  modeTapJerawat
                    ? "bg-emerald-500 text-[#062E22]"
                    : "bg-[#18151E]/90 border border-white/15 text-white/90 hover:bg-[#18151E]",
                ].join(" ")}
              >
                <Hand className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {modeTapJerawat ? "Tap Jerawat: ON" : "Tap Jerawat"}
                </span>
              </button>
            )}

            {modeTapJerawat && (tahapAktif === 0 || tahapAktif === 2) && (
              <button
                type="button"
                onClick={() =>
                  setTipeTapManual((t) =>
                    t === "kemerahan" ? "gelap" : "kemerahan"
                  )
                }
                className={[
                  "inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold border cursor-pointer",
                  tipeTapManual === "gelap"
                    ? "bg-orange-500/25 border-orange-400/60 text-orange-200"
                    : "bg-emerald-500/25 border-emerald-400/60 text-emerald-200",
                ].join(" ")}
              >
                <span>
                  {tipeTapManual === "gelap"
                    ? "Area gelap / oranye"
                    : "Tipe Tap: Merah/Jerawat (Hijau)"}
                </span>
              </button>
            )}

            {titikJerawatKustom.length > 0 && (
              <select aria-label="Geser titik" value={geserId} className="min-h-11 max-w-40 rounded-lg bg-black text-xs text-white"
                onChange={(e) => {
                  setGeserId(e.target.value);
                  if (e.target.value) tampilkanNotifikasi("Ketuk posisi baru pada wajah.");
                }}>
                <option value="">Geser titik</option>
                {titikJerawatKustom.map((t, i) => <option key={t.id} value={t.id}>{i + 1}. {t.label}</option>)}
              </select>
            )}
            {titikJerawatKustom.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  for (const t of titikJerawatKustom) {
                    tambahEventLog("HAPUS_TITIK", { data: { sumber: t.sumber ?? "manual" } });
                  }
                  setGeserId("");
                  setTitikJerawatKustom([]);
                  setHasilAutoScan(null);
                  tampilkanNotifikasi("Titik kelainan kulit dihapus");
                }}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#18151E]/90 border border-rose-400/40 px-2.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-950/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hapus Titik ({titikJerawatKustom.length})</span>
              </button>
            )}
          </div>

        </div>

        {/* ====================================================================
            PANEL KONTROL TERPADU (Mobile: Bottom Sheet | Desktop: Col 1 & Col 3 via md:contents)
           ==================================================================== */}
        <section
          aria-label="Kontrol AR Studio"
          onTouchStart={handleTouchStartSheet}
          onTouchEnd={handleTouchEndSheet}
          className={[
            "relative z-30 w-full rounded-t-[22px] border-t border-white/15 bg-[#18151E] shadow-[0_-8px_28px_rgba(0,0,0,0.45)] transition-all duration-200",
            panelKecil ? "max-h-[168px]" : "max-h-[38dvh]",
            "overflow-y-auto px-4 pt-2 pb-4 md:contents",
          ].join(" ")}
        >
          {/* Handle tarik naik/turun khusus Mobile */}
          <div className="mb-1.5 flex flex-col items-center md:hidden">
            <button
              type="button"
              onClick={() => setPanelKecil((prev) => !prev)}
              aria-label={
                panelKecil
                  ? "Tampilkan semua kontrol"
                  : "Kecilkan panel kontrol"
              }
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold text-white/85 hover:bg-white/10"
            >
              <span>{panelKecil ? "Tampilkan kontrol" : "Kecilkan kontrol"}</span>
            </button>
          </div>

          {/* ------------------------------------------------------------------
              KIRI (Desktop Col 1): 8 TAHAP FILTER AR & PRESET JENIS SIKATRI
             ------------------------------------------------------------------ */}
          <div className="md:col-start-1 md:row-start-1 md:flex md:h-full md:flex-col md:justify-between md:border-r md:border-white/10 md:bg-[#15121A] md:p-3.5 md:overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-white/75">
                  <Layers className="h-3.5 w-3.5 text-rose-400" />
                  <span>TAHAPAN FILTER (1/8 - 8/8)</span>
                </div>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                  {infoTahapAktif.nomor}
                </span>
              </div>

              {/* Strip 8 Tahap (Horizontal di Mobile, Vertikal List di Desktop) */}
              <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1.5 md:flex-col md:overflow-visible">
                {DAFTAR_TAHAP_SIKATRI.map((t) => {
                  const aktif = tahapAktif === t.indeks;
                  return (
                    <button
                      key={t.indeks}
                      type="button"
                      onClick={() => handlePilihTahap(t.indeks)}
                      aria-pressed={aktif}
                      className={[
                        "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-all cursor-pointer",
                        aktif
                          ? "border border-rose-500 bg-rose-500/20 text-white font-bold shadow-xs"
                          : "border border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.08]",
                      ].join(" ")}
                    >
                      <span
                        className="inline-flex h-5 w-8 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold text-[#121016]"
                        style={{ backgroundColor: t.warnaAksen }}
                      >
                        {t.nomor}
                      </span>
                      <span className="whitespace-nowrap md:whitespace-normal leading-tight">
                        {t.labelTombol}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panel Preset JENIS SIKATRI (FR-34 & Uji #9) */}
            <div className="mt-3 md:mt-4 md:border-t md:border-white/10 md:pt-3">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-white/70 uppercase">
                  <FolderOpen className="h-3.5 w-3.5 text-rose-400 hidden md:inline" />
                  <span>JENIS SIKATRI</span>
                </p>
                <span className="text-[11px] text-rose-300 font-medium">
                  {sikatriAktif.nama}
                </span>
              </div>

              <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1 md:grid md:grid-cols-2 md:overflow-visible">
                {daftarSikatri.map((item, idx) => {
                  const aktif = item.id === sikatriAktif.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePilihSikatri(item, idx)}
                      aria-pressed={aktif}
                      className={[
                        "flex min-w-[92px] shrink-0 flex-col items-center justify-between rounded-[11px] px-2.5 py-1.5 text-center transition-all cursor-pointer",
                        aktif
                          ? "border-2 border-rose-500 bg-rose-500/20 text-white shadow-xs"
                          : "border border-white/10 bg-white/[0.04] text-white/80 hover:border-white/25 hover:bg-white/[0.08]",
                      ].join(" ")}
                    >
                      <span className="line-clamp-2 text-[11px] font-semibold leading-tight">
                        {item.nama}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ------------------------------------------------------------------
              KANAN (Desktop Col 3): INSPECTOR (WARNA FOUNDATION, ZONA WAJAH, SLIDER, AMBIL FOTO)
             ------------------------------------------------------------------ */}
          <div className="md:col-start-3 md:row-start-1 md:flex md:h-full md:flex-col md:justify-between md:border-l md:border-white/10 md:bg-[#15121A] md:p-4 md:overflow-y-auto">
            <div>
              <div className="hidden md:flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
                <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-white/75">
                  <Sliders className="h-3.5 w-3.5 text-rose-400" />
                  <span>Inspector Korektif</span>
                </div>
                <span className="rounded bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-[10px] font-semibold text-rose-200">
                  {infoTahapAktif.nomor}
                </span>
              </div>

              {!panelKecil && (
                <>
                  {/* Penjelasan singkat tahap aktif */}
                  <div className="mt-2 md:mt-0 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs text-white/80 leading-relaxed">
                    <p className="font-bold text-white">
                      {infoTahapAktif.judul}
                    </p>
                    <p className="mt-0.5 text-[11px] text-white/65">
                      {infoTahapAktif.deskripsiTeknis}
                    </p>
                    {hasilAutoScan && autoScanKulit && (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-sky-500/15 border border-sky-400/30 px-2.5 py-1.5 text-[11px] text-sky-200">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <ScanFace
                            className="h-3.5 w-3.5 text-sky-300"
                            aria-hidden="true"
                          />
                          <span>
                            Deteksi: {hasilAutoScan.jumlahKemerahan} merah,{" "}
                            {hasilAutoScan.jumlahGelap} area gelap
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-sky-300/80">
                          {hasilAutoScan.waktuScanMs}ms
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Pilihan Warna Kulit Foundation (Tahap 3 ke atas) */}
                  <div className="mt-3">
                    <p className="text-[11px] font-bold tracking-wider text-white/70 uppercase">
                      WARNA FOUNDATION
                    </p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      {DAFTAR_WARNA_FOUNDATION.map((w) => {
                        const aktif = warnaFoundation === w.kode;
                        return (
                          <button
                            key={w.kode}
                            type="button"
                            onClick={() => setWarnaFoundation(w.kode)}
                            aria-pressed={aktif}
                            className={[
                              "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all cursor-pointer",
                              aktif
                                ? "border-2 border-rose-400 bg-rose-500/20 text-white"
                                : "border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08]",
                            ].join(" ")}
                          >
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                              style={{ backgroundColor: w.hex }}
                            />
                            <span className="truncate">
                              {w.nama.split(" ")[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Slider Garis Belah Sebelum vs Sesudah (Khusus Tahap 7) */}
                  {tahapAktif === 7 && (
                    <div className="mt-3 rounded-xl border border-violet-400/40 bg-violet-500/10 p-2.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-violet-200">
                        <span className="flex items-center gap-1.5">
                          <SplitSquareHorizontal className="h-3.5 w-3.5" />
                          <span>Garis Belah Sebelum / Sesudah</span>
                        </span>
                        <span className="font-mono">{posisiSplitPersen}%</span>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={85}
                        step={1}
                        value={posisiSplitPersen}
                        onChange={(e) =>
                          setPosisiSplitPersen(Number(e.target.value))
                        }
                        aria-label="Posisi Belah Sebelum Sesudah"
                        className="sikatri-slider mt-2 w-full"
                      />
                    </div>
                  )}

                  {/* 2. POSISI DI WAJAH (7 Titik Jangkar - FR-35 & Uji #10) */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold tracking-wider text-white/70 uppercase">
                        POSISI DI WAJAH
                      </p>
                      <span className="text-[11px] text-amber-300 font-medium">
                        {infoJangkarAktif.zonaStudio}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {DAFTAR_JANGKAR.map((item) => {
                        const aktif = jangkar === item.kode;
                        return (
                          <button
                            key={item.kode}
                            type="button"
                            onClick={() => handlePilihJangkar(item.kode)}
                            aria-pressed={aktif}
                            className={[
                              "min-h-[44px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                              aktif
                                ? "bg-rose-600 text-white"
                                : "border border-white/15 bg-white/[0.04] text-white/85 hover:border-rose-400/50 hover:bg-white/[0.08]",
                            ].join(" ")}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. SLIDER PENGATURAN (Ukuran, Rotasi, Transparan, Geser halus - FR-36 & Uji #11) */}
                  <div className="mt-3.5 space-y-2 md:mt-4 md:border-t md:border-white/10 md:pt-3.5">
                    {/* Ukuran Zona: 10% - 60% */}
                    <div className="grid grid-cols-[84px_1fr_44px] items-center gap-2">
                      <label
                        htmlFor="slider-ukuran"
                        className="text-xs font-semibold text-white/90"
                      >
                        Ukuran
                      </label>
                      <input
                        id="slider-ukuran"
                        type="range"
                        min={10}
                        max={60}
                        step={1}
                        value={ukuranPersen}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setUkuranPersen(val);
                          jadwalkanLogSlider({ ukuranPersen: val });
                        }}
                        aria-label="Ukuran"
                        className="sikatri-slider w-full"
                      />
                      <span className="text-right font-mono text-xs font-semibold text-white/75">
                        {ukuranPersen}%
                      </span>
                    </div>

                    {/* Rotasi: -90 sampai 90 derajat */}
                    <div className="grid grid-cols-[84px_1fr_44px] items-center gap-2">
                      <label
                        htmlFor="slider-rotasi"
                        className="text-xs font-semibold text-white/90"
                      >
                        Rotasi
                      </label>
                      <input
                        id="slider-rotasi"
                        type="range"
                        min={-90}
                        max={90}
                        step={1}
                        value={rotasiDerajat}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setRotasiDerajat(val);
                          jadwalkanLogSlider({ rotasiDerajat: val });
                        }}
                        aria-label="Rotasi"
                        className="sikatri-slider w-full"
                      />
                      <span className="text-right font-mono text-xs font-semibold text-white/75">
                        {rotasiDerajat}°
                      </span>
                    </div>

                    {/* Transparan / Intensitas Efek: 30% sampai 100% */}
                    <div className="grid grid-cols-[84px_1fr_44px] items-center gap-2">
                      <label
                        htmlFor="slider-transparan"
                        className="text-xs font-semibold text-white/90"
                      >
                        Transparan
                      </label>
                      <input
                        id="slider-transparan"
                        type="range"
                        min={30}
                        max={100}
                        step={1}
                        value={transparansiPersen}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setTransparansiPersen(val);
                          jadwalkanLogSlider({ transparansiPersen: val });
                        }}
                        aria-label="Transparan"
                        className="sikatri-slider w-full"
                      />
                      <span className="text-right font-mono text-xs font-semibold text-white/75">
                        {transparansiPersen}%
                      </span>
                    </div>

                    {/* Kehalusan WebGL GPU: 30% sampai 100% */}
                    <div className="grid grid-cols-[84px_1fr_44px] items-center gap-2">
                      <label
                        htmlFor="slider-kehalusan-webgl"
                        className="text-xs font-semibold text-rose-200"
                      >
                        Kehalusan WebGL
                      </label>
                      <input
                        id="slider-kehalusan-webgl"
                        type="range"
                        min={30}
                        max={100}
                        step={1}
                        value={kehalusanWebglPersen}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setKehalusanWebglPersen(val);
                          jadwalkanLogSlider({ kehalusanWebglPersen: val });
                        }}
                        aria-label="Kehalusan WebGL"
                        className="sikatri-slider w-full"
                      />
                      <span className="text-right font-mono text-xs font-semibold text-rose-200">
                        {kehalusanWebglPersen}%
                      </span>
                    </div>

                    {/* Panel lipat Geser halus X dan Y (-20% sampai 20%) */}
                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={() => setBukaGeserHalus((prev) => !prev)}
                        aria-expanded={bukaGeserHalus}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-300 hover:underline cursor-pointer"
                      >
                        <span>Geser halus</span>
                        {bukaGeserHalus ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>

                      {bukaGeserHalus && (
                        <div className="mt-2 space-y-2 rounded-[12px] bg-white/[0.04] p-2.5 border border-white/10">
                          <div className="grid grid-cols-[84px_1fr_44px] items-center gap-2">
                            <label
                              htmlFor="slider-geser-x"
                              className="text-xs font-medium text-white/85"
                            >
                              Geser X
                            </label>
                            <input
                              id="slider-geser-x"
                              type="range"
                              min={-20}
                              max={20}
                              step={1}
                              value={geserXPersen}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setGeserXPersen(val);
                                jadwalkanLogSlider({ geserXPersen: val });
                              }}
                              aria-label="Geser X"
                              className="sikatri-slider w-full"
                            />
                            <span className="text-right font-mono text-xs font-semibold text-white/75">
                              {geserXPersen}%
                            </span>
                          </div>

                          <div className="grid grid-cols-[84px_1fr_44px] items-center gap-2">
                            <label
                              htmlFor="slider-geser-y"
                              className="text-xs font-medium text-white/85"
                            >
                              Geser Y
                            </label>
                            <input
                              id="slider-geser-y"
                              type="range"
                              min={-20}
                              max={20}
                              step={1}
                              value={geserYPersen}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setGeserYPersen(val);
                                jadwalkanLogSlider({ geserYPersen: val });
                              }}
                              aria-label="Geser Y"
                              className="sikatri-slider w-full"
                            />
                            <span className="text-right font-mono text-xs font-semibold text-white/75">
                              {geserYPersen}%
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 4. TOMBOL AMBIL FOTO (FR-38 & Uji #13) */}
            <div className="mt-3.5 md:mt-5">
              <button
                type="button"
                disabled={sedangAmbilFoto}
                onClick={handleAmbilFoto}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-utama px-5 py-3 text-base font-bold text-white hover:bg-utama-gelap active:scale-[0.99] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
                <span>Ambil Foto</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function ArStudio(props: ArStudioProps) {
  return (
    <Suspense
      fallback={
        <div
          className="ar-studio-dark min-h-dvh bg-[#121016] text-white/75 flex items-center justify-center p-4 text-sm"
          style={{ colorScheme: "dark" }}
        >
          Menyiapkan AR Studio...
        </div>
      }
    >
      <ArStudioInner {...props} />
    </Suspense>
  );
}

export default ArStudio;
