"use client";

import { MODE_UJI } from "@/lib/mode-uji";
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
  Sliders,
  Hand,
  Trash2,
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

  // State 8 Tahap Filter AR Merias Wajah Sikatri (Tahap 0 s.d. Tahap 7)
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
  // Di HP panel pengaturan tertutup agar kamera mendapat ruang terbesar.
  const [panelKecil, setPanelKecil] = useState<boolean>(true);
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

  const simulasiWajah =
    MODE_UJI && (isFakeCamera || modeSintetis || searchParams.get("testFace") === "1");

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
    simulasiKelainan: !autoScanKulit,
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
      simulasiKelainan: !autoScanKulit,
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
    autoScanKulit,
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
      // 400/404 bersifat permanen (data tidak valid atau sesi sudah dihapus): buang batch agar antrean tidak macet.
      const selesai = res.ok || res.status === 400 || res.status === 404;
      if (selesai && sesiIdRef.current === sesiId) {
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
        action: "mulai", idLokal, mulaiAt: new Date(mulaiMs).toISOString(), perangkat: ringkasUserAgent(),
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
        if (respons.ok || respons.status === 400 || respons.status === 404) {
          perbaruiAntrianSesiLokal(catatan, true);
        }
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
    const [modelBerhasil, kameraBerhasil] = await Promise.all([muatModel(), bukaKamera()]);
    if (kameraBerhasil && !modelBerhasil) {
      // Tanpa deteksi wajah nyata, sesi tidak dicatat agar durasi pemakaian tetap valid.
      tutupKamera();
      tampilkanNotifikasi("Mesin deteksi wajah gagal dimuat. Periksa koneksi internet lalu coba lagi.");
      return;
    }
    if (kameraBerhasil) {
      waktuTerakhirWajahAdaRef.current = performance.now();
      resetStateSmoothing(smoothingRef.current);
      await mulaiSesiLogServer();
    }
  };

  const handleScanUlangKulit = useCallback(
    (tampilkanToast = true): boolean => {
      const lm = landmarksTerakhirRef.current;
      if (!lm) {
        if (tampilkanToast) tampilkanNotifikasi("Posisikan wajah di kamera sebelum memindai.");
        return false;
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
      return true;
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
  // TAMPILAN 1: LAYAR IZIN KAMERA / MEMUAT MODEL / GALAT (Filter AR Merias Wajah Sikatri Korektif)
  // ============================================================================
  if (statusKamera !== "aktif") {
    const sedangMemuat =
      statusKamera === "meminta" || statusModel === "memuat";
    const kameraGagal =
      statusKamera === "ditolak" ||
      statusKamera === "tidak_didukung" ||
      statusKamera === "galat";
    const modelGagal = statusModel === "galat";

    return (
      <div className="ar-studio min-h-dvh w-full bg-latar text-teks flex flex-col">
        <header className="sticky top-0 z-30 h-14 w-full border-b border-garis bg-latar">
          <div className="mx-auto flex h-full max-w-3xl items-center gap-2 px-3">
            <button
              type="button"
              onClick={() => router.push(tujuanKembali)}
              aria-label="Kembali"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-teks hover:bg-utama-muda active:bg-garis transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="font-judul text-lg font-bold text-teks">Studio AR</h1>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 md:flex-row md:items-center md:gap-10">
          {/* Ilustrasi zona: menunjukkan apa yang akan dilatih (korektor hijau, oranye, highlight, shading). */}
          <figure className="mx-auto w-full max-w-[264px] shrink-0">
            <div className="rounded-2xl border border-garis bg-permukaan p-4">
              <svg viewBox="46 36 128 150" className="mx-auto h-auto w-3/4" aria-hidden="true">
                <ellipse cx="110" cy="112" rx="54" ry="66" fill="#3A2A30" />
                <ellipse cx="110" cy="112" rx="44" ry="55" fill="#E8BFA7" />
                <path d="M82 94 Q92 89 101 93" fill="none" stroke="#3B2520" strokeWidth="3" strokeLinecap="round" />
                <path d="M119 93 Q128 89 138 94" fill="none" stroke="#3B2520" strokeWidth="3" strokeLinecap="round" />
                <circle cx="92" cy="103" r="4" fill="#231815" />
                <circle cx="128" cy="103" r="4" fill="#231815" />
                <path d="M100 140 Q110 146 120 140" fill="none" stroke="#9F415A" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="110" y1="66" x2="110" y2="92" stroke="#F6E7A8" strokeWidth="3" strokeLinecap="round" />
                <path d="M72 112 Q86 110 96 123 Q88 135 74 127 Z" fill="rgba(74, 160, 110, 0.35)" stroke="#2F7A52" strokeWidth="1.5" strokeDasharray="3 2" />
                <path d="M148 110 Q134 108 124 121 Q132 133 146 125 Z" fill="rgba(232, 140, 70, 0.35)" stroke="#B4652A" strokeWidth="1.5" strokeDasharray="3 2" />
                <path d="M70 124 Q82 158 110 163 Q138 158 150 124" fill="none" stroke="#8A6248" strokeWidth="2" strokeDasharray="4 3" />
              </svg>
            </div>
            <figcaption className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-teks-redup">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2F7A52]" aria-hidden="true" />Korektor hijau</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#B4652A]" aria-hidden="true" />Korektor oranye</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#E3C75A]" aria-hidden="true" />Highlight</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#8A6248]" aria-hidden="true" />Shading</span>
            </figcaption>
          </figure>

          <div className="flex flex-1 flex-col gap-5">
            <div>
              <h2 className="font-judul text-2xl font-bold leading-tight text-teks sm:text-3xl">
                Latih riasan sikatri di wajahmu
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-teks-redup">
                Delapan tahap, dari mengenali kelainan kulit sampai bedak. Kamera hanya
                bekerja di HP ini: wajahmu tidak direkam dan tidak dikirim. Foto yang kamu
                ambil tersimpan di Galeri HP ini saja.
              </p>
            </div>

            {sedangMemuat && (
              <div role="status" className="rounded-xl border border-garis bg-permukaan p-4">
                <div className="flex items-center justify-between gap-3 text-sm font-semibold text-teks">
                  <span>{teksStatusMemuat}</span>
                  <span className="tabular-nums text-teks-redup">{persenMemuat}%</span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-utama-muda">
                  <div
                    className="h-full rounded-full bg-utama transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${Math.max(10, persenMemuat)}%` }}
                  />
                </div>
              </div>
            )}

            {(kameraGagal || modelGagal) && (
              <div role="alert" className="rounded-xl border border-peringatan/30 bg-peringatan-muda p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-peringatan" aria-hidden="true" />
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-teks">
                      {modelGagal && !kameraGagal
                        ? "Deteksi wajah belum bisa dimuat"
                        : statusKamera === "tidak_didukung"
                          ? "Buka aplikasi ini di Google Chrome terbaru"
                          : "Izin kamera ditolak"}
                    </p>
                    <p className="leading-relaxed text-teks-redup">
                      {modelGagal && !kameraGagal
                        ? teksStatusMemuat
                        : pesanGalat ??
                          "Ketuk ikon gembok di bilah alamat Google Chrome, izinkan kamera, lalu ketuk Coba Lagi."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <ul className="space-y-2 text-sm text-teks">
              <li className="flex items-center gap-3">
                <Sun className="h-4 w-4 shrink-0 text-utama" aria-hidden="true" />
                Cari tempat terang, cahaya dari depan wajah
              </li>
              <li className="flex items-center gap-3">
                <Glasses className="h-4 w-4 shrink-0 text-utama" aria-hidden="true" />
                Lepas kacamata sebentar
              </li>
              <li className="flex items-center gap-3">
                <Smartphone className="h-4 w-4 shrink-0 text-utama" aria-hidden="true" />
                Pegang HP sejajar wajah, sekitar satu lengan
              </li>
            </ul>

            <div className="space-y-2">
              <button
                type="button"
                disabled={sedangMemuat}
                onClick={handleBukaKamera}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-utama px-6 py-3.5 text-base font-bold text-white hover:bg-utama-gelap active:bg-utama-gelap disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
              >
                {kameraGagal || modelGagal ? (
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Camera className="h-5 w-5" aria-hidden="true" />
                )}
                <span>{kameraGagal || modelGagal ? "Coba Lagi Buka Kamera" : "Buka Kamera"}</span>
              </button>
              <p className="text-center text-xs text-teks-redup">
                Pembukaan pertama butuh internet untuk mengunduh deteksi wajah.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ============================================================================
  // TAMPILAN 2: STUDIO AR AKTIF
  // Kamera menjadi fokus. Kontrol harian (rana, tahap, alat titik) selalu terlihat;
  // pengaturan halus ada di panel "Atur" agar tidak menutupi wajah.
  // ============================================================================
  const tombolAlat =
    "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer";
  const alatNormal = "border-garis bg-permukaan text-teks hover:border-batas-kontrol";
  const alatAktif = "border-utama bg-utama text-white";
  const labelBagian = "text-xs font-semibold text-teks-redup";

  return (
    <div className="ar-studio relative flex h-dvh w-full select-none flex-col overflow-hidden bg-latar text-teks">
      <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-garis bg-latar px-2 sm:px-3">
        <button
          type="button"
          onClick={handleKeluarAR}
          aria-label="Kembali"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-teks hover:bg-utama-muda active:bg-garis transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <h1 className="min-w-0 flex-1 truncate font-judul text-lg font-bold text-teks">Studio AR</h1>
        <button
          type="button"
          onClick={handleToggleCermin}
          aria-label="Cermin"
          aria-pressed={cermin}
          title={cermin ? "Cermin aktif" : "Cermin mati"}
          className={[
            "flex h-11 w-11 items-center justify-center rounded-lg border transition-colors cursor-pointer",
            cermin ? "border-transparent text-teks hover:bg-utama-muda" : "border-utama bg-utama-muda text-utama",
          ].join(" ")}
        >
          <FlipHorizontal2 className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleResetPengaturan}
          aria-label="Reset"
          title="Kembalikan pengaturan awal"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-teks hover:bg-utama-muda active:bg-garis transition-colors cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(0,1fr)_360px]">
        <main className="relative flex min-h-0 flex-1 flex-col">
          {/* Banner tahap: satu instruksi yang bisa dibaca sambil melihat wajah. */}
          <div
            data-testid="banner-tahap-sikatri"
            className="z-20 flex items-center gap-2 border-b border-garis bg-permukaan px-2 py-2"
          >
            <button
              type="button"
              onClick={() => handlePilihTahap(((tahapAktif + 7) % 8) as IndeksTahapSikatri)}
              aria-label="Tahap sebelumnya"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-teks hover:bg-utama-muda cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {/* Nomor besar sama dengan nomor pada pilihan tahap (0 sampai 7). */}
              <span aria-hidden="true" className="w-6 shrink-0 text-center font-judul text-3xl font-bold italic leading-none text-utama">
                {tahapAktif}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug text-teks">
                  <span className="sr-only">Tahap {tahapAktif}: </span>
                  {infoTahapAktif.instruksi.replace(/^Tahap \d+:\s*/, "")}
                </p>
                <p className="text-xs leading-snug text-teks-redup">
                  <span data-testid="nomor-tahap-sikatri" className="tabular-nums">{infoTahapAktif.nomor}</span>
                  {" · "}
                  {tahapAktif === 7
                    ? "Kiri: kelainan kulit. Kanan: hasil akhir."
                    : modeTapJerawat && (tahapAktif === 0 || tahapAktif === 2)
                      ? "Ketuk wajah untuk menandai titik."
                      : "Ketuk wajah untuk lanjut."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePilihTahap(((tahapAktif + 1) % 8) as IndeksTahapSikatri)}
              aria-label="Tahap berikutnya"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-teks hover:bg-utama-muda cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {simulasiWajah && (
            <p className="shrink-0 bg-peringatan-muda px-3 py-1 text-center text-xs font-semibold text-peringatan">
              Mode simulasi wajah
            </p>
          )}

          {autoScanKulit && hasilAutoScan?.titik.length === 0 && (
            <p role="status" className="shrink-0 border-b border-garis bg-permukaan px-3 py-1.5 text-center text-xs text-teks-redup">
              {hasilAutoScan.alasan === "VIDEO_BELUM_SIAP"
                ? "Kamera belum siap. Tunggu sebentar lalu coba lagi."
                : "Deteksi otomatis belum menemukan titik yang jelas. Coba cahaya lebih merata atau tandai titik sendiri."}
            </p>
          )}

          <div
            onClick={handleTapViewportKamera}
            data-testid="ar-camera-viewport"
            className="relative min-h-0 flex-1 w-full overflow-hidden bg-teks cursor-pointer"
          >
            <video
              ref={videoRef}
              width={640}
              height={480}
              playsInline
              muted
              autoPlay
              className={["absolute inset-0 h-full w-full object-cover", cermin ? "-scale-x-100" : ""].join(" ")}
            />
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

            {/* Status wajah hanya ditampilkan saat perlu tindakan; saat terdeteksi cukup diumumkan ke pembaca layar. */}
            <p role="status" aria-live="polite" className="sr-only">
              {wajahTerdeteksi ? "Wajah terdeteksi" : "Mencari wajah"}
            </p>

            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-4">
              {pesanNotifikasi && !tampilkanPetunjukWajah && (
                <p role="status" aria-live="polite" className="max-w-sm rounded-lg bg-teks/90 px-3 py-1.5 text-center text-xs font-medium text-white">
                  {pesanNotifikasi}
                </p>
              )}
              {resolusiRendah && (
                <p className="rounded-lg bg-permukaan/95 px-3 py-1 text-xs text-teks-redup">
                  Resolusi hemat aktif agar kamera tetap lancar
                </p>
              )}
            </div>

            {tampilkanPetunjukWajah && (
              <div role="alert" data-testid="petunjuk-wajah-hilang" className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
                <p className="flex max-w-sm items-center gap-2 rounded-xl border border-peringatan/30 bg-peringatan-muda px-4 py-2.5 text-sm font-semibold text-peringatan">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Arahkan wajah ke kamera dan cari cahaya terang
                </p>
              </div>
            )}
          </div>

          {/* Alat titik kelainan kulit (SIK-21, SIK-27): setiap tindakan tetap dicatat sebagai event. */}
          <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-t border-garis bg-permukaan px-3 py-2 [&>*]:shrink-0">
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
              className={[tombolAlat, tahanWajahAsli ? alatAktif : alatNormal].join(" ")}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              {tahanWajahAsli ? "Wajah asli" : "Tahan: lihat asli"}
            </button>

            <button
              type="button"
              data-testid="btn-auto-scan-kulit"
              onClick={handleToggleAutoScanKulit}
              aria-pressed={autoScanKulit}
              className={[tombolAlat, autoScanKulit ? alatAktif : alatNormal].join(" ")}
            >
              <ScanFace className="h-4 w-4" aria-hidden="true" />
              Deteksi otomatis
            </button>

            {autoScanKulit && (
              <button
                type="button"
                data-testid="btn-scan-ulang-kulit"
                onClick={() => {
                  if (handleScanUlangKulit(true)) tambahEventLog("SCAN_ULANG");
                }}
                className={[tombolAlat, alatNormal].join(" ")}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Pindai ulang
              </button>
            )}

            {(tahapAktif === 0 || tahapAktif === 2) && (
              <button
                type="button"
                onClick={() => setModeTapJerawat((p) => !p)}
                aria-pressed={modeTapJerawat}
                className={[tombolAlat, modeTapJerawat ? alatAktif : alatNormal].join(" ")}
              >
                <Hand className="h-4 w-4" aria-hidden="true" />
                Tandai titik
              </button>
            )}

            {modeTapJerawat && (tahapAktif === 0 || tahapAktif === 2) && (
              <button
                type="button"
                onClick={() => setTipeTapManual((t) => (t === "kemerahan" ? "gelap" : "kemerahan"))}
                aria-label={`Jenis titik: ${tipeTapManual === "gelap" ? "area gelap" : "kemerahan"}. Ketuk untuk mengganti.`}
                className={[tombolAlat, alatNormal].join(" ")}
              >
                <span
                  className={["h-3 w-3 rounded-full", tipeTapManual === "gelap" ? "bg-[#B4652A]" : "bg-[#2F7A52]"].join(" ")}
                  aria-hidden="true"
                />
                {tipeTapManual === "gelap" ? "Area gelap" : "Kemerahan"}
              </button>
            )}

            {titikJerawatKustom.length > 0 && (
              <select
                aria-label="Geser titik"
                value={geserId}
                className="min-h-11 max-w-40 rounded-lg border border-garis bg-permukaan px-2 text-xs font-semibold text-teks cursor-pointer"
                onChange={(e) => {
                  setGeserId(e.target.value);
                  if (e.target.value) tampilkanNotifikasi("Ketuk posisi baru pada wajah.");
                }}
              >
                <option value="">Geser titik</option>
                {titikJerawatKustom.map((t, i) => (
                  <option key={t.id} value={t.id}>{i + 1}. {t.label}</option>
                ))}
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
                className={[tombolAlat, "border-garis bg-permukaan text-bahaya hover:border-bahaya"].join(" ")}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Hapus titik ({titikJerawatKustom.length})
              </button>
            )}
          </div>
        </main>

        <section
          aria-label="Kontrol AR Studio"
          onTouchStart={handleTouchStartSheet}
          onTouchEnd={handleTouchEndSheet}
          className="z-30 max-h-[52dvh] shrink-0 overflow-y-auto overscroll-contain border-t border-garis bg-latar px-4 pb-4 pt-3 md:max-h-none md:border-l md:border-t-0"
        >
          {/* Baris rana: galeri di kiri, rana di tengah, Atur di kanan, seperti aplikasi kamera. */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="flex items-center gap-2">
              {fotoTerakhir ? (
                <>
                  <Link
                    href="/galeri"
                    aria-label="Buka Galeri"
                    className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-garis"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fotoTerakhir.dataUrl} alt={fotoTerakhir.sikatriNama} width={48} height={48} className="h-full w-full object-cover" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => unduhFotoGaleri(fotoTerakhir)}
                    aria-label="Unduh foto terakhir"
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-utama hover:bg-utama-muda cursor-pointer"
                  >
                    <Download className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <Link
                  href="/galeri"
                  aria-label="Buka Galeri"
                  className="flex h-12 w-12 items-center justify-center rounded-lg border border-garis text-teks-redup hover:border-batas-kontrol"
                >
                  <Images className="h-5 w-5" aria-hidden="true" />
                </Link>
              )}
            </div>

            <button
              type="button"
              disabled={sedangAmbilFoto}
              onClick={handleAmbilFoto}
              aria-label="Ambil Foto"
              className="group flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-utama bg-permukaan transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none cursor-pointer"
            >
              <span className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-utama text-white group-hover:bg-utama-gelap">
                <Camera className="h-6 w-6" aria-hidden="true" />
              </span>
            </button>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPanelKecil((prev) => !prev)}
                aria-expanded={!panelKecil}
                aria-controls="pengaturan-ar"
                className={[
                  "inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold transition-colors cursor-pointer md:hidden",
                  panelKecil ? alatNormal : alatAktif,
                ].join(" ")}
              >
                <Sliders className="h-4 w-4" aria-hidden="true" />
                Atur
              </button>
            </div>
          </div>

          {/* Delapan tahap. Nomor bergaya Playfair adalah penanda tahap yang sama dengan banner. */}
          <div className="mt-3 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
            {DAFTAR_TAHAP_SIKATRI.map((t) => {
              const aktif = tahapAktif === t.indeks;
              return (
                <button
                  key={t.indeks}
                  type="button"
                  onClick={() => handlePilihTahap(t.indeks)}
                  aria-pressed={aktif}
                  aria-label={t.labelTombol}
                  className={[
                    "flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs transition-colors cursor-pointer",
                    aktif ? "border-utama bg-utama-muda font-semibold text-teks" : "border-garis bg-permukaan text-teks hover:border-batas-kontrol",
                  ].join(" ")}
                >
                  <span className={["font-judul text-base font-bold italic tabular-nums", aktif ? "text-utama" : "text-teks-redup"].join(" ")}>
                    {t.indeks}
                  </span>
                  <span className="whitespace-nowrap md:whitespace-normal">{t.labelTombol.replace(/^Tahap \d+: /, "")}</span>
                </button>
              );
            })}
          </div>

          <p data-testid="fps-rata-sesi" className="mt-2 text-xs tabular-nums text-teks-redup">
            {rataFpsSesi === null
              ? "Mengukur kelancaran kamera"
              : `Kelancaran kamera: ${rataFpsSesi.toLocaleString("id-ID")} FPS`}
          </p>

          <div id="pengaturan-ar" className={[panelKecil ? "hidden" : "block", "md:block"].join(" ")}>
            <div className="mt-4 border-t border-garis pt-4">
              <p className="font-judul text-base font-bold text-teks">{infoTahapAktif.judul}</p>
              <p className="mt-1 text-sm leading-relaxed text-teks-redup">{infoTahapAktif.deskripsiTeknis}</p>
              {hasilAutoScan && autoScanKulit && hasilAutoScan.titik.length > 0 && (
                <p className="mt-2 text-xs text-teks">
                  Deteksi otomatis: {hasilAutoScan.jumlahKemerahan} titik kemerahan, {hasilAutoScan.jumlahGelap} area gelap.
                </p>
              )}
            </div>

            <fieldset className="mt-4">
              <legend className={labelBagian}>Jenis sikatri</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {daftarSikatri.map((item, idx) => {
                  const aktif = item.id === sikatriAktif.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePilihSikatri(item, idx)}
                      aria-pressed={aktif}
                      className={[tombolAlat, aktif ? "border-utama bg-utama-muda text-teks" : alatNormal].join(" ")}
                    >
                      {item.nama}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="mt-4">
              <legend className={labelBagian}>Warna foundation</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {DAFTAR_WARNA_FOUNDATION.map((w) => {
                  const aktif = warnaFoundation === w.kode;
                  return (
                    <button
                      key={w.kode}
                      type="button"
                      onClick={() => setWarnaFoundation(w.kode)}
                      aria-pressed={aktif}
                      className={[tombolAlat, "justify-center", aktif ? "border-utama bg-utama-muda text-teks" : alatNormal].join(" ")}
                    >
                      <span className="h-4 w-4 shrink-0 rounded-full border border-garis" style={{ backgroundColor: w.hex }} aria-hidden="true" />
                      <span className="truncate">{w.nama.split(" ")[0]}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {tahapAktif === 7 && (
              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <label htmlFor="slider-belah" className={labelBagian}>Garis sebelum dan sesudah</label>
                  <span className="text-xs tabular-nums text-teks-redup">{posisiSplitPersen}%</span>
                </div>
                <input
                  id="slider-belah"
                  type="range"
                  min={15}
                  max={85}
                  step={1}
                  value={posisiSplitPersen}
                  onChange={(e) => setPosisiSplitPersen(Number(e.target.value))}
                  aria-label="Posisi Belah Sebelum Sesudah"
                  className="sikatri-slider w-full"
                />
              </div>
            )}

            <fieldset className="mt-4">
              <legend className="flex w-full items-center justify-between">
                <span className={labelBagian}>Posisi di wajah</span>
              </legend>
              <p className="sr-only">Posisi aktif: {infoJangkarAktif.zonaStudio}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {DAFTAR_JANGKAR.map((item) => {
                  const aktif = jangkar === item.kode;
                  return (
                    <button
                      key={item.kode}
                      type="button"
                      onClick={() => handlePilihJangkar(item.kode)}
                      aria-pressed={aktif}
                      className={[tombolAlat, aktif ? alatAktif : alatNormal].join(" ")}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-4 space-y-1">
              {([
                { id: "slider-ukuran", label: "Ukuran", min: 10, max: 60, nilai: ukuranPersen, satuan: "%", ubah: (v: number) => { setUkuranPersen(v); jadwalkanLogSlider({ ukuranPersen: v }); } },
                { id: "slider-rotasi", label: "Rotasi", min: -90, max: 90, nilai: rotasiDerajat, satuan: "°", ubah: (v: number) => { setRotasiDerajat(v); jadwalkanLogSlider({ rotasiDerajat: v }); } },
                { id: "slider-transparan", label: "Transparan", min: 30, max: 100, nilai: transparansiPersen, satuan: "%", ubah: (v: number) => { setTransparansiPersen(v); jadwalkanLogSlider({ transparansiPersen: v }); } },
                { id: "slider-kehalusan-webgl", label: "Kehalusan kulit", min: 30, max: 100, nilai: kehalusanWebglPersen, satuan: "%", ubah: (v: number) => { setKehalusanWebglPersen(v); jadwalkanLogSlider({ kehalusanWebglPersen: v }); } },
              ] as const).map((s) => (
                <div key={s.id} className="grid grid-cols-[112px_1fr_44px] items-center gap-2">
                  <label htmlFor={s.id} className="text-sm text-teks">{s.label}</label>
                  <input
                    id={s.id}
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={1}
                    value={s.nilai}
                    onChange={(e) => s.ubah(Number(e.target.value))}
                    className="sikatri-slider w-full"
                  />
                  <span className="text-right text-xs tabular-nums text-teks-redup">{s.nilai}{s.satuan}</span>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setBukaGeserHalus((prev) => !prev)}
                aria-expanded={bukaGeserHalus}
                aria-controls="geser-halus"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-utama hover:underline cursor-pointer"
              >
                Geser halus
                {bukaGeserHalus ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
              </button>
              {bukaGeserHalus && (
                <div id="geser-halus" className="space-y-1">
                  {([
                    { id: "slider-geser-x", label: "Geser X", nilai: geserXPersen, ubah: (v: number) => { setGeserXPersen(v); jadwalkanLogSlider({ geserXPersen: v }); } },
                    { id: "slider-geser-y", label: "Geser Y", nilai: geserYPersen, ubah: (v: number) => { setGeserYPersen(v); jadwalkanLogSlider({ geserYPersen: v }); } },
                  ] as const).map((s) => (
                    <div key={s.id} className="grid grid-cols-[112px_1fr_44px] items-center gap-2">
                      <label htmlFor={s.id} className="text-sm text-teks">{s.label}</label>
                      <input
                        id={s.id}
                        type="range"
                        min={-20}
                        max={20}
                        step={1}
                        value={s.nilai}
                        onChange={(e) => s.ubah(Number(e.target.value))}
                        className="sikatri-slider w-full"
                      />
                      <span className="text-right text-xs tabular-nums text-teks-redup">{s.nilai}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <fieldset className="mt-4 border-t border-garis pt-4">
              <legend className="sr-only">Bantuan tampilan</legend>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTampilkanPanduanWajah((prev) => !prev)}
                  aria-pressed={tampilkanPanduanWajah}
                  className={[tombolAlat, tampilkanPanduanWajah ? alatAktif : alatNormal].join(" ")}
                >
                  {tampilkanPanduanWajah ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
                  Garis bantu zona
                </button>
                <button
                  type="button"
                  onClick={() => setTampilkanMeshWajah((prev) => !prev)}
                  aria-pressed={tampilkanMeshWajah}
                  className={[tombolAlat, tampilkanMeshWajah ? alatAktif : alatNormal].join(" ")}
                >
                  <Grid className="h-4 w-4" aria-hidden="true" />
                  Titik wajah
                </button>
              </div>
            </fieldset>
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
        <div role="status" className="ar-studio flex min-h-dvh items-center justify-center bg-latar p-4 text-sm text-teks-redup">
          Menyiapkan Studio AR...
        </div>
      }
    >
      <ArStudioInner {...props} />
    </Suspense>
  );
}

export default ArStudio;
