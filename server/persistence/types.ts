/**
 * Persistence repository interfaces (prepares future database adapter swap).
 */
import type { ServerStore } from '../services/storeService.ts';
import type { NetworkStore } from '../partnerNetwork/repository.ts';
import type { CarteGriseDossier } from '../../packages/contracts/types/carteGrise.ts';
import type { ServerOrderRecord } from '../../packages/contracts/types/adminPlatform.ts';

export interface OrderRepository {
  list(): ServerOrderRecord[];
  findById(id: string): ServerOrderRecord | undefined;
  prepend(order: ServerOrderRecord): void;
}

export interface PartnerRepository {
  load(): NetworkStore;
  persist(store: NetworkStore): void;
}

export interface CarteGriseRepository {
  list(): CarteGriseDossier[];
  findById(id: string): CarteGriseDossier | undefined;
  prepend(dossier: CarteGriseDossier): void;
}

export interface AdminRepository {
  load(initialFactory: () => ServerStore): ServerStore;
  persist(store: ServerStore): void;
}

export interface VaultStorageRepository {
  ensureDir(): void;
  writeFile(filePath: string, bytes: Buffer): Promise<void>;
  exists(filePath: string): Promise<boolean>;
  deleteFile(filePath: string): Promise<void>;
}

export interface PersistenceRepositories {
  admin: AdminRepository;
  orders: OrderRepository;
  partners: PartnerRepository;
  carteGrise: CarteGriseRepository;
  vault: VaultStorageRepository;
}
