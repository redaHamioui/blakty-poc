/**
 * Persistence adapter factory selected via ADAPTER env var (defaults to json-file).
 */
import { createJsonFileAdapter, type JsonFileAdapterOptions } from './jsonFileAdapter.ts';
import type { PersistenceRepositories } from './types.ts';

export type {
  AdminRepository,
  CarteGriseRepository,
  OrderRepository,
  PartnerRepository,
  PersistenceRepositories,
  VaultStorageRepository,
} from './types.ts';

export function createPersistenceAdapter(options: JsonFileAdapterOptions): PersistenceRepositories {
  const adapter = (process.env.ADAPTER ?? 'json-file').trim().toLowerCase();
  if (adapter === 'json-file') {
    return createJsonFileAdapter(options);
  }
  // Future Phase 5+: if (adapter === 'postgres') return createPostgresAdapter(options);
  throw new Error(`Unsupported persistence adapter "${adapter}". Expected "json-file".`);
}
