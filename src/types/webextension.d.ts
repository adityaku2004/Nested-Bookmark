export interface WebExtTab {
  id?: number;
  url?: string;
  title?: string;
  favIconUrl?: string;
  windowId?: number;
  incognito?: boolean;
  active?: boolean;
}

export interface WebExtWindow {
  id?: number;
  incognito?: boolean;
}

export {};

declare global {
  interface Window {
    chrome?: {
      storage?: {
        local?: {
          get(keys: string | string[] | null, callback: (result: Record<string, any>) => void): void;
          set(items: Record<string, any>, callback?: () => void): void;
          remove(keys: string | string[], callback?: () => void): void;
          clear(callback?: () => void): void;
          getBytesInUse?(keys: string | string[] | null, callback: (bytesInUse: number) => void): void;
        };
      };
      tabs?: {
        query(queryInfo: { active?: boolean; currentWindow?: boolean }, callback?: (tabs: WebExtTab[]) => void): Promise<WebExtTab[]>;
        create(createProperties: { url: string; windowId?: number; active?: boolean }, callback?: (tab: WebExtTab) => void): Promise<WebExtTab>;
      };
      windows?: {
        getCurrent(callback?: (win: WebExtWindow) => void): Promise<WebExtWindow>;
        create(createData: { url?: string | string[]; incognito?: boolean; focused?: boolean }, callback?: (win: WebExtWindow) => void): Promise<WebExtWindow>;
      };
      runtime?: {
        getURL(path: string): string;
        lastError?: { message?: string };
      };
      extension?: {
        inIncognitoContext?: boolean;
      };
      contextMenus?: {
        create(createProperties: Record<string, any>, callback?: () => void): void;
        removeAll(callback?: () => void): void;
      };
    };
    browser?: {
      storage?: {
        local?: {
          get(keys?: string | string[] | null): Promise<Record<string, any>>;
          set(items: Record<string, any>): Promise<void>;
          remove(keys: string | string[]): Promise<void>;
          clear(): Promise<void>;
        };
      };
      tabs?: {
        query(queryInfo: { active?: boolean; currentWindow?: boolean }): Promise<WebExtTab[]>;
        create(createProperties: { url: string; windowId?: number; active?: boolean }): Promise<WebExtTab>;
      };
      windows?: {
        getCurrent(): Promise<WebExtWindow>;
        create(createData: { url?: string | string[]; incognito?: boolean; focused?: boolean }): Promise<WebExtWindow>;
      };
      runtime?: {
        getURL(path: string): string;
      };
      extension?: {
        inIncognitoContext?: boolean;
      };
      contextMenus?: {
        create(createProperties: Record<string, any>): void;
        removeAll(): Promise<void>;
      };
    };
  }
}
