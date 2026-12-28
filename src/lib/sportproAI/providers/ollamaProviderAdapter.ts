import type {
  AIProvider,
  AIProviderRequest,
  AIProviderResponse,
  AIProviderUsageSnapshot,
  AIResponseStatus,
  AIStreamEvent,
  AIToolExecutionResult,
} from '../types.ts';
import { sanitizePayloadDeep } from '../privacyGuard.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Adaptador Local Opcional (Ollama / Modelo Abierto)
 * Compatible con privacidad local y audiencia que incluye menores de 18 años.
 * ============================================================================ */

function isValidLocalOrConfiguredOllamaUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    // Block cloud metadata SSRF targets explicitly
    if (parsed.hostname === '169.254.169.254' || parsed.hostname.endsWith('.internal')) return null;
    return parsed;
  } catch {
    return null;
  }
}

export class OllamaProviderAdapter implements AIProvider {
  public readonly id = 'ollama_local' as const;
  public readonly displayName = 'Modelo Abierto Local (Ollama)';
  private totalCalls = 0;
  private totalErrors = 0;
  private lastError?: string;

  public getUsage(): AIProviderUsageSnapshot {
    const rawUrl = process.env.OLLAMA_BASE_URL?.trim() || '';
    const available = Boolean(rawUrl && isValidLocalOrConfiguredOllamaUrl(rawUrl));
    return {
      providerId: this.id,
      available,
      policyApproved: true,
      policyNote: available
        ? 'Servidor local propio configurado (datos permanecen bajo tu infraestructura).'
        : 'OLLAMA_BASE_URL no configurado.',
      configuredModel: process.env.OLLAMA_MODEL?.trim() || 'llama3.2',
      totalCalls: this.totalCalls,
      totalErrors: this.totalErrors,
      lastError: this.lastError,
      totalTokensReported: 0,
    };
  }

  public handleError(error: unknown): { code: AIResponseStatus; message: string; nextStep: string } {
    const msg = error instanceof Error ? error.message : String(error);
    this.lastError = msg.slice(0, 200);
    return {
      code: 'connection_error',
      message: `No se pudo contactar el servidor local Ollama: ${msg.slice(0, 120)}`,
      nextStep: 'Verificá OLLAMA_BASE_URL o usá el motor local determinístico.',
    };
  }

  public async callTools(
    toolNames: string[],
    executor: (name: string, args: Record<string, unknown>) => Promise<AIToolExecutionResult>
  ): Promise<AIToolExecutionResult[]> {
    return Promise.all(toolNames.map((name) => executor(name, {})));
  }

  public async generateResponse(req: AIProviderRequest): Promise<AIProviderResponse> {
    const rawUrl = process.env.OLLAMA_BASE_URL?.trim() || '';
    const parsed = isValidLocalOrConfiguredOllamaUrl(rawUrl);
    if (!parsed) throw new Error('OLLAMA_BASE_URL no configurado o inválido.');

    this.totalCalls += 1;
    const model = process.env.OLLAMA_MODEL?.trim() || 'llama3.2';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const sanitizedTools = sanitizePayloadDeep(
        req.toolResults.map((t) => ({
          tool: t.toolName,
          status: t.status,
          recordCount: t.recordCount,
          summary: t.summaryText,
          data: t.data,
        }))
      );
      const resp = await fetch(new URL('/api/generate', parsed).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          system: req.systemInstruction,
          prompt: `DATOS REALES VERIFICADOS:\n${JSON.stringify(sanitizedTools)}\n\nCONSULTA:\n${sanitizePayloadDeep(req.prompt)}`,
          stream: false,
        }),
      });
      clearTimeout(timer);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = (await resp.json()) as { response?: string };
      const text = (data.response || '').trim();
      if (!text) throw new Error('Respuesta vacía del modelo local.');
      return {
        text,
        blocks: [],
        providerId: this.id,
        modelName: model,
        classification: 'institutional',
        followUpSuggestions: [],
        contextPatch: {},
      };
    } catch (err) {
      clearTimeout(timer);
      this.totalErrors += 1;
      throw err;
    }
  }

  public async sendMessage(req: AIProviderRequest): Promise<AIProviderResponse> {
    return this.generateResponse(req);
  }

  public async streamMessage(
    req: AIProviderRequest,
    onEvent: (event: AIStreamEvent) => void,
    signal?: AbortSignal
  ): Promise<AIProviderResponse> {
    const res = await this.generateResponse(req);
    const chunks = res.text.match(/.{1,48}(\s|$)/g) || [res.text];
    for (const ch of chunks) {
      if (signal?.aborted) {
        return { ...res, truncated: true };
      }
      onEvent({ type: 'delta', data: ch });
    }
    return res;
  }
}
