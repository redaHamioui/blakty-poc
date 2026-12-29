export interface ApiErrorResponse {
  error: string;
  requestId?: string;
  regionCheck?: Record<string, unknown>;
}
