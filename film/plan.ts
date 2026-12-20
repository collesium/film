export const SCRIPT = [
  "Neolitik bir köyde insanlar yemek yedikleri odanın tabanını kazıp altından kafatası çıkarıyor.",
  "Bakın, Konya ovasındaki Çatalhöyük'te evler mezarlıkla iç içe kuruluyor.",
  "Kapı yok, çatıdan iniliyor; ocak başında oturan komşu, altındaki geçmişle aynı tavanı paylaşıyor.",
  "\"Burada evi bekleyen nöbetçi değil,\" diyor anlatıcı, \"evin hafızası.\"",
  "Çünkü bu yerleşimde tapu değil, evin altındaki atalar kimin o odaya ait olduğunu belirliyor."
].join(" ");

export const WORDS = SCRIPT.split(/\s+/).filter(Boolean);

function trLower(s: string): string {
  return s
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .replace(/Ğ/g, "ğ")
    .replace(/Ü/g, "ü")
    .replace(/Ş/g, "ş")
    .replace(/Ö/g, "ö")
    .replace(/Ç/g, "ç")
    .toLowerCase();
}

export function wi(word: string, occurrence = 1): number {
  const target = trLower(word.replace(/[",.!?]/g, ""));
  let count = 0;
  for (let i = 0; i < WORDS.length; i++) {
    const clean = trLower(WORDS[i].replace(/[",.!?]/g, ""));
    if (clean === target) {
      count += 1;
      if (count === occurrence) return i;
    }
  }
  throw new Error(`Kelime bulunamadi: ${word} (#${occurrence})`);
}

export interface WordTime {
  word: string;
  start: number;
  end: number;
}

// İlk kelime 0.0 sn'de baslayacak sekilde yer tutucu zamanlar (Whisper gelince degisecek).
export const TIMES: WordTime[] = WORDS.map((word, i) => {
  const start = Number((i * 0.92).toFixed(2));
  return { word, start, end: Number((start + 0.72).toFixed(2)) };
});

export type StationId = "S1_TAVAN" | "S2_ODAK" | "S3_OCAK";

export interface Station {
  id: StationId;
  pos: [number, number, number];
  lookAt: [number, number, number];
  fovDeg: number;
  visibleFaces: string[];
  props: string[];
}

export const STATIONS: Record<StationId, Station> = {
  S1_TAVAN: {
    id: "S1_TAVAN",
    pos: [0, 3.4, 5.8],
    lookAt: [0, 0.8, 0],
    fovDeg: 73,
    visibleFaces: ["anlatici"],
    props: ["merdiven", "ocak", "taban_kapagi"],
  },
  S2_ODAK: {
    id: "S2_ODAK",
    pos: [1.1, 1.5, 2.9],
    lookAt: [0, 1.2, 0],
    fovDeg: 72,
    visibleFaces: ["anlatici", "komsu"],
    props: ["taban_kapagi", "kafatasi_maketi"],
  },
  S3_OCAK: {
    id: "S3_OCAK",
    pos: [-1.2, 1.8, 4.4],
    lookAt: [0, 1.1, -0.5],
    fovDeg: 74,
    visibleFaces: ["komsu"],
    props: ["ocak", "kandil", "duvar_rolyefi"],
  },
};

export interface CameraEvent {
  atWord: number;
  to: StationId;
  move: "alcal" | "yaklas" | "dur";
  arriveBeforeWord: boolean;
}

export const CAMERA: CameraEvent[] = [
  { atWord: wi("tabanını"), to: "S2_ODAK", move: "yaklas", arriveBeforeWord: true },
  { atWord: wi("Bakın,"), to: "S1_TAVAN", move: "alcal", arriveBeforeWord: true },
  { atWord: wi("komşu,"), to: "S3_OCAK", move: "dur", arriveBeforeWord: true },
];

export type LightId = "GUN_BASLANGIC" | "OGLEN_ACIK" | "DONUS_AKSAM" | "SON_KARAR";

export const LIGHTS: Array<{ id: LightId; fromWord: number; mood: string }> = [
  { id: "GUN_BASLANGIC", fromWord: 0, mood: "aydinlik_kerpic_gunduz" },
  { id: "OGLEN_ACIK", fromWord: wi("Bakın,"), mood: "sicak_yan_isik" },
  { id: "DONUS_AKSAM", fromWord: wi("diyor"), mood: "mor_mavi_golge_gecisi" },
  { id: "SON_KARAR", fromWord: wi("Çünkü"), mood: "net_kontrast_kapanis" },
];

export interface FaceCue {
  sentenceIndex: number;
  character: string;
  emotion: "sakin" | "merakli" | "vurgu_zirve";
  peakOnce?: boolean;
}

export const FACES: FaceCue[] = [
  { sentenceIndex: 0, character: "anlatici", emotion: "merakli" },
  { sentenceIndex: 1, character: "anlatici", emotion: "sakin" },
  { sentenceIndex: 2, character: "komsu", emotion: "sakin" },
  { sentenceIndex: 3, character: "anlatici", emotion: "vurgu_zirve", peakOnce: true },
  { sentenceIndex: 4, character: "anlatici", emotion: "sakin" },
];

export const NAMED: Record<string, { station: StationId; wordIndex: number; verified: boolean }> = {
  taban: { station: "S2_ODAK", wordIndex: wi("tabanını"), verified: false },
  ocak: { station: "S3_OCAK", wordIndex: wi("ocak"), verified: false },
  komsu: { station: "S3_OCAK", wordIndex: wi("komşu,"), verified: false },
};

export const WORDS = [
  "Bugün", "mutfakta", "işler", "hiç", "göründüğü", "gibi", "değil.", "Sabah", "erken", "kalktım,", "ocağın", "altını", "yaktım", "ama", "kazan", "başka", "telden", "çaldı.", "Tavan", "açısından", "bakınca", "her", "şey", "yerli", "yerinde", "sanıyorsun.", "Sonra", "tezgâha", "iniyorsun,", "raflardaki", "kavanozlar", "yer", "değiştirmiş,", "kokular", "karışmış.", "Öğlen", "ışığı", "girince", "asıl", "detay", "ortaya", "çıktı:", "tarif", "eksik,", "süre", "dar.", "Akşam", "dönüşünde", "gölgeler", "uzadı,", "ocak", "kendi", "kendine", "harlandı.", "Şimdi", "son", "karar", "anı:", "ya", "ateşi", "kısacağız", "ya", "da", "bu", "kazanı", "baştan", "kuracağız."
];
