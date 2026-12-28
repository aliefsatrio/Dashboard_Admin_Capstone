export type SentimentLabel = 'negatif' | 'netral' | 'positif'

export interface SentimentResult {
  sentiment: SentimentLabel
  confidence: number
  scores: Record<SentimentLabel, number>
  needs_attention: boolean
  model_id: string
}

interface HfScoreItem {
  label: string
  score: number
}

const HF_MODEL_ID =
  (import.meta.env.VITE_HF_MODEL_ID as string | undefined)?.trim() || 'Alief123/Review_Ulasan'
const HF_TOKEN = (import.meta.env.VITE_HF_TOKEN as string | undefined)?.trim() || ''

const SLANG_DICT: Record<string, string> = {
  gak: 'tidak',
  ga: 'tidak',
  nggak: 'tidak',
  enggak: 'tidak',
  tdk: 'tidak',
  bgt: 'banget',
  bgd: 'banget',
  beneran: 'benar',
  apk: 'aplikasi',
  app: 'aplikasi',
  apps: 'aplikasi',
  hp: 'ponsel',
  lemot: 'lambat',
  lelet: 'lambat',
  ngelag: 'lambat',
  lag: 'lambat',
  ngaco: 'salah',
  eror: 'error',
  pas: 'saat',
  udah: 'sudah',
  udh: 'sudah',
  blm: 'belum',
  blom: 'belum',
  yg: 'yang',
  dgn: 'dengan',
  utk: 'untuk',
  klo: 'kalau',
  klu: 'kalau',
  kalo: 'kalau',
  biar: 'agar',
  bikin: 'membuat',
  nyala: 'aktif',
  kebaca: 'terbaca',
  kepencet: 'tertekan',
  kesel: 'kesal',
  mantap: 'bagus',
  ok: 'oke',
  okey: 'oke',
  recs: 'rekomendasi',
  rs: 'rumah sakit',
  damkar: 'pemadam kebakaran',
  p3k: 'pertolongan pertama',
  otp: 'kode otp',
  gps: 'lokasi gps',
}

export function cleanReviewText(text: string): string {
  const lower = text.toLowerCase()
  const noUrls = lower.replace(/https?:\/\/\S+|www\.\S+/g, ' ')
  const alphaNum = noUrls.replace(/[^a-z0-9\s]/g, ' ')
  return alphaNum
    .split(/\s+/)
    .filter(Boolean)
    .map(tok => SLANG_DICT[tok] ?? tok)
    .join(' ')
    .trim()
}

function mapHfLabel(raw: string): SentimentLabel {
  const lower = raw.trim().toLowerCase()
  if (lower === 'label_0' || lower.includes('neg')) return 'negatif'
  if (lower === 'label_2' || lower.includes('pos')) return 'positif'
  return 'netral'
}

async function callHfEndpoint(url: string, text: string): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (HF_TOKEN) {
    headers['Authorization'] = `Bearer ${HF_TOKEN}`
  }
  return fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      inputs: text,
      options: { wait_for_model: true },
    }),
  })
}

export async function analyzeSentiment(rawText: string): Promise<SentimentResult> {
  if (!HF_TOKEN) {
    throw new Error('VITE_HF_TOKEN belum diatur di file .env.')
  }

  const cleaned = cleanReviewText(rawText)
  if (!cleaned) {
    return {
      sentiment: 'netral',
      confidence: 1,
      scores: { negatif: 0, netral: 1, positif: 0 },
      needs_attention: false,
      model_id: HF_MODEL_ID,
    }
  }

  const routerUrl = `https://router.huggingface.co/hf-inference/models/${HF_MODEL_ID}`
  const legacyUrl = `https://api-inference.huggingface.co/models/${HF_MODEL_ID}`

  let res: Response
  try {
    res = await callHfEndpoint(routerUrl, cleaned)
    if (res.status === 404 || res.status === 410) {
      res = await callHfEndpoint(legacyUrl, cleaned)
    }
  } catch {
    throw new Error('Gagal terhubung ke Hugging Face Inference API. Periksa koneksi internet Anda.')
  }

  const data = (await res.json().catch(() => null)) as unknown
  if (!res.ok) {
    const errObj = data as { error?: string } | null
    throw new Error(errObj?.error || `Hugging Face API error (HTTP ${res.status})`)
  }

  let items: HfScoreItem[] = []
  if (Array.isArray(data)) {
    if (Array.isArray(data[0])) {
      items = data[0] as HfScoreItem[]
    } else {
      items = data as HfScoreItem[]
    }
  }

  if (items.length === 0) {
    throw new Error('Format respons dari model Hugging Face tidak dikenali.')
  }

  const scores: Record<SentimentLabel, number> = {
    negatif: 0,
    netral: 0,
    positif: 0,
  }
  for (const item of items) {
    const label = mapHfLabel(item.label)
    scores[label] = Number(item.score.toFixed(4))
  }

  const bestLabel = (Object.keys(scores) as SentimentLabel[]).reduce((a, b) =>
    scores[a] >= scores[b] ? a : b,
  )

  return {
    sentiment: bestLabel,
    confidence: scores[bestLabel],
    scores,
    needs_attention: bestLabel === 'negatif',
    model_id: HF_MODEL_ID,
  }
}
