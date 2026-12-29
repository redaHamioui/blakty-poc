/**
 * Local JSON-file & filesystem vault persistence adapter (preserves byte-identical JSON output).
 */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import type { ServerStore } from '../services/storeService.ts';
import type { NetworkStore } from '../partnerNetwork/repository.ts';
import type { CarteGriseDossier } from '../../packages/contracts/types/carteGrise.ts';
import type { ServerOrderRecord } from '../../packages/contracts/types/adminPlatform.ts';
import type {
  AdminRepository,
  CarteGriseRepository,
  OrderRepository,
  PartnerRepository,
  PersistenceRepositories,
  VaultStorageRepository,
} from './types.ts';

export interface JsonFileAdapterOptions {
  dataDir: string;
  vaultDir: string;
  allowDisk: boolean;
  initialNetworkStoreFactory: () => NetworkStore;
}

export function createJsonFileAdapter(options: JsonFileAdapterOptions): PersistenceRepositories {
  const { dataDir, vaultDir, allowDisk, initialNetworkStoreFactory } = options;
  const storePath = path.resolve(dataDir, 'store.json');
  const networkStorePath = path.resolve(dataDir, 'network-store.json');

  let activeAdminStore: ServerStore | null = null;
  const activeCgDossiers: CarteGriseDossier[] = [];

  const admin: AdminRepository = {
    load(initialFactory) {
      let store = initialFactory();
      if (allowDisk && fs.existsSync(storePath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8')) as Partial<ServerStore>;
          if (parsed && parsed.pricing && parsed.settings && Array.isArray(parsed.orders)) {
            store = {
              ...store,
              ...parsed,
              accounts: Array.isArray(parsed.accounts) ? parsed.accounts : store.accounts,
              credentials: Array.isArray(parsed.credentials) ? parsed.credentials : [],
              auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : store.auditLogs,
            };
          }
        } catch {
          // Keep clean initial store if corrupt
        }
      }
      activeAdminStore = store;
      return store;
    },
    persist(store) {
      activeAdminStore = store;
      if (!allowDisk) return;
      // TODO(Phase-4): convert callers of persistStore() to async and use fsp.writeFile
      fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
    },
  };

  const orders: OrderRepository = {
    list() {
      return activeAdminStore?.orders ?? [];
    },
    findById(id) {
      return activeAdminStore?.orders.find((o) => o.id === id);
    },
    prepend(order: ServerOrderRecord) {
      if (!activeAdminStore) return;
      activeAdminStore.orders.unshift(order);
    },
  };

  const partners: PartnerRepository = {
    load() {
      let netStore = initialNetworkStoreFactory();
      if (allowDisk && fs.existsSync(networkStorePath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(networkStorePath, 'utf8')) as Partial<NetworkStore>;
          if (parsed && Array.isArray(parsed.partners) && Array.isArray(parsed.orders)) {
            netStore = {
              ...netStore,
              ...parsed,
              offers: Array.isArray(parsed.offers) ? parsed.offers : [],
              ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
              reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
              credentials: Array.isArray(parsed.credentials) ? parsed.credentials : [],
            };
          }
        } catch {
          // Keep clean initial mock pilot store
        }
      }
      return netStore;
    },
    persist(netStore) {
      if (!allowDisk) return;
      // TODO(Phase-4): convert callers of persistNetworkStore() to async and use fsp.writeFile
      fs.writeFileSync(networkStorePath, JSON.stringify(netStore, null, 2), 'utf8');
    },
  };

  const carteGrise: CarteGriseRepository = {
    list() {
      return activeCgDossiers;
    },
    findById(id) {
      return activeCgDossiers.find((d) => d.id === id);
    },
    prepend(dossier) {
      activeCgDossiers.unshift(dossier);
    },
  };

  const vault: VaultStorageRepository = {
    ensureDir() {
      if (!allowDisk) return;
      fs.mkdirSync(vaultDir, { recursive: true });
    },
    async writeFile(filePath, bytes) {
      if (!allowDisk) return;
      await fsp.writeFile(filePath, bytes);
    },
    async exists(filePath) {
      if (!allowDisk) return false;
      try {
        await fsp.access(filePath);
        return true;
      } catch {
        return false;
      }
    },
    async deleteFile(filePath) {
      if (!allowDisk) return;
      try {
        await fsp.unlink(filePath);
      } catch {
        // Ignore missing file
      }
    },
  };

  return { admin, orders, partners, carteGrise, vault };
}
