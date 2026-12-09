import { StorageBackendId } from '../../types/bookmark';

export interface StorageProvider {
  readonly id: StorageBackendId;
  readonly name: string;
  isAvailable(): boolean;
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  clear(): Promise<void>;
  estimateSizeBytes?(key?: string): Promise<number>;
}
