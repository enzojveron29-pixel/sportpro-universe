import { GoogleGenAI } from '@google/genai';
import type {
  AIProvider,
  AIProviderRequest,
  AIProviderResponse,
  AIProviderUsageSnapshot,
  AIResponseStatus,
  AIStreamEvent,
  AIToolExecutionResult,
} from '../types.ts';
import {
  isExternalGeminiAllowedForSportPro,
  isGeminiAllowedForCaller,
  sanitizePayloadDeep,
} from '../privacyGuard.ts';
import { AI_TOOL_DESCRIPTORS } from '../queryLayer.ts';

/* ============================================================================
 * SPORTPRO AI CENTRAL — Adaptador Oficial Gemini API (Intercambiable)
 * - Utiliza @google/genai con ai.interactions.create() (store: false).
 * - Clave GEMINI_API_KEY y modelo GEMINI_MODEL exclusivamente en backend.
 * - Verifica compatibilidad de política para menores antes de activarse
 *   (GEMINI_MINORS_POLICY_APPROVED=true). Nunca cambia a modelos pagos por sí solo.
 * ============================================================================ */

export class GeminiProviderAdapter implements AIProvider {
  public readonly id = 'gemini_api' as const;
  public readonly displayName = 'Gemini API Oficial (Backend)';
  private totalCalls = 0;
  private totalErrors = 0;
  private totalTokens = 0;
  private lastError?: string;

  private getClient(): GoogleGenAI | null {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) return null;
    return new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }

  private getModelName(): string {
    return process.env.GEMINI_MODEL?.trim() || 'gemini-helium';
  }

  public getUsage(): AIProviderUsageSnapshot {
    const check = isExternalGeminiAllowedForSportPro(process.env);
    return {
      providerId: this.id,
      available: Boolean(process.env.GEMINI_API_KEY?.trim()),
      policyApproved: check.allowed,
      policyNote: check.reason,
      configuredModel: this.getModelName(),
      totalCalls: this.totalCalls,
      totalErrors: this.totalErrors,
      lastError: this.lastError,
      totalTokensReported: this.totalTokens,
    };
  }

  public handleError(error: unknown): { code: AIResponseStatus; message: string; nextStep: string } {
    const msg = error instanceof Error ? error.message : String(error);
    this.lastError = msg.slice(0, 240);
    if (/429|RESOURCE_EXHAUSTED/i.test(msg)) {
      return {
        code: 'rate_limited',
        message: 'Se alcanzó la cuota disponible del proveedor Gemini API.',
        nextStep: 'Revisá tu cuota en Settings > Secrets o utilizá el proveedor local compatible.',
      };
    }
    if (/403|401|API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      return {
        code: 'connection_error',
        message: 'La clave configurada para Gemini API fue rechazada o no tiene permisos.',
        nextStep: 'Verificá GEMINI_API_KEY en Settings > Secrets.',
      };
    }
    return {
      code: 'connection_error',
      message: `No se pudo completar la consulta con Gemini API: ${msg.slice(0, 260)}`,
      nextStep: 'Reintentá en unos instantes o activá el proveedor local de SportPro.',
    };
  }

  public async callTools(
    toolNames: string[],
    executor: (name: string, args: Record<string, unknown>) => Promise<AIToolExecutionResult>
  ): Promise<AIToolExecutionResult[]> {
    return Promise.all(toolNames.map((name) => executor(name, {})));
  }

  public async generateResponse(req: AIProviderRequest): Promise<AIProviderResponse> {
    const check = isGeminiAllowedForCaller(req.caller, process.env);
    if (!check.allowed) {
      throw new Error(check.reason);
    }
    const ai = this.getClient();
    if (!ai) {
      throw new Error('GEMINI_API_KEY no configurada en el servidor.');
    }

    this.totalCalls += 1;
    const sanitizedToolContext = sanitizePayloadDeep(
      req.toolResults.map((t) => ({
        tool: t.toolName,
        status: t.status,
        recordCount: t.recordCount,
        scope: t.institutionScope,
        sources: t.originSources,
        summary: t.summaryText,
        data: t.data,
      }))
    );

    const safeHistory = req.conversation.messages
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Usuario' : 'SPORTPRO AI'}: ${sanitizePayloadDeep(m.content).slice(0, 600)}`)
      .join('\n');

    const promptInput = [
      safeHistory ? `HISTORIAL RECIENTE (sin PII):\n${safeHistory}` : '',
      `RESULTADOS REALES DE HERRAMIENTAS DE SPORTPRO (única fuente de verdad):\n${JSON.stringify(sanitizedToolContext)}`,
      `PREGUNTA DEL USUARIO:\n${sanitizePayloadDeep(req.prompt)}`,
      'Responde exclusivamente en español natural y profesional. No inventes cifras ni datos ausentes en las herramientas. Si un dato es 0 o no existe, dilo claramente.',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: this.getModelName(),
        system_instruction: req.systemInstruction,
        input: promptInput,
        store: false,
      });

      const text = (interaction.output_text || '').trim() || 'No se obtuvo respuesta textual del modelo.';
      const usageMeta = (interaction as { usage?: { input_tokens?: number; output_tokens?: number; total_tokens?: number } }).usage;
      const totalTokens = usageMeta?.total_tokens || 0;
      this.totalTokens += totalTokens;

      return {
        text,
        blocks: [],
        providerId: this.id,
        modelName: this.getModelName(),
        classification: 'institutional',
        followUpSuggestions: [],
        contextPatch: {},
        tokensUsed: usageMeta
          ? {
              promptTokens: usageMeta.input_tokens,
              completionTokens: usageMeta.output_tokens,
              totalTokens: usageMeta.total_tokens,
            }
          : undefined,
      };
    } catch (err) {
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
    const check = isGeminiAllowedForCaller(req.caller, process.env);
    if (!check.allowed) {
      throw new Error(check.reason);
    }
    const ai = this.getClient();
    if (!ai) {
      throw new Error('GEMINI_API_KEY no configurada en el servidor.');
    }

    this.totalCalls += 1;
    const sanitizedToolContext = sanitizePayloadDeep(
      req.toolResults.map((t) => ({
        tool: t.toolName,
        status: t.status,
        recordCount: t.recordCount,
        scope: t.institutionScope,
        sources: t.originSources,
        summary: t.summaryText,
        data: t.data,
      }))
    );

    const promptInput = [
      `RESULTADOS REALES DE HERRAMIENTAS DE SPORTPRO:\n${JSON.stringify(sanitizedToolContext)}`,
      `PREGUNTA DEL USUARIO:\n${sanitizePayloadDeep(req.prompt)}`,
    ].join('\n\n');

    try {
      const stream = await ai.interactions.create({
        model: this.getModelName(),
        system_instruction: req.systemInstruction,
        input: promptInput,
        stream: true,
        store: false,
      });

      let fullText = '';
      for await (const event of stream) {
        if (signal?.aborted) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          fullText += event.delta.text;
          onEvent({ type: 'delta', data: event.delta.text });
        }
      }

      return {
        text: fullText.trim() || 'Respuesta interrumpida o vacía.',
        blocks: [],
        providerId: this.id,
        modelName: this.getModelName(),
        classification: 'institutional',
        followUpSuggestions: [],
        contextPatch: {},
        truncated: Boolean(signal?.aborted),
      };
    } catch (err) {
      this.totalErrors += 1;
      throw err;
    }
  }

  /** Declaraciones de herramientas en formato oficial JSON Schema para Function Calling */
  public static getGeminiToolDeclarations() {
    return AI_TOOL_DESCRIPTORS.map((d) => ({
      type: 'function' as const,
      name: d.name,
      description: d.description,
      parameters: d.parameters,
    }));
  }
}
