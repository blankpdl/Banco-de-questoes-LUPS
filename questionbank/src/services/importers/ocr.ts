/**
 * Arquitetura preparada para OCR (ainda sem implementação).
 *
 * Para ativar: implemente um `OcrProvider` (ex.: Tesseract.js no navegador ou uma Edge Function
 * do Supabase) e registre-o com `registerOcrProvider`. O texto extraído deve ser convertido em
 * `ImportDraft[]` (ver `types.ts`) e seguir o mesmo fluxo de revisão da importação JSON/CSV.
 */
export interface OcrResult {
  text: string
  confidence?: number
  pages?: number
}

export interface OcrProvider {
  id: string
  label: string
  supports(mimeType: string): boolean
  extract(file: File): Promise<OcrResult>
}

const providers = new Map<string, OcrProvider>()

export function registerOcrProvider(provider: OcrProvider): void {
  providers.set(provider.id, provider)
}

export function listOcrProviders(): OcrProvider[] {
  return [...providers.values()]
}

export async function extractText(file: File): Promise<OcrResult> {
  const provider = listOcrProviders().find((p) => p.supports(file.type))
  if (!provider) throw new Error('Nenhum provedor de OCR está configurado.')
  return provider.extract(file)
}
