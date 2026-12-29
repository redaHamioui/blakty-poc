/**
 * Typed HTTP client wrapper with timeout, base URL resolution, and normalized API errors.
 */
import type { ApiErrorResponse } from '../../../packages/contracts/http.ts';

export class ApiClientError extends Error {
  readonly status: number;
  readonly requestId?: string;

  constructor(message: string, status: number, requestId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.requestId = requestId;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  baseUrl?: string;
}

function resolveBaseUrl(override?: string): string {
  if (override !== undefined) return override;
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return metaEnv?.VITE_API_BASE_URL?.trim() ?? '';
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, timeoutMs = 10_000, baseUrl, headers: customHeaders, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string> | undefined),
  };

  try {
    const url = `${resolveBaseUrl(baseUrl)}${path}`;
    const res = await fetch(url, {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as T & Partial<ApiErrorResponse>;
    if (!res.ok) {
      throw new ApiClientError(
        data.error || `Erreur serveur (${res.status})`,
        res.status,
        data.requestId
      );
    }
    return data;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError('Délai de requête dépassé.', 408);
    }
    throw new ApiClientError(
      err instanceof Error ? err.message : 'Erreur réseau.',
      0
    );
  } finally {
    clearTimeout(timer);
  }
}
