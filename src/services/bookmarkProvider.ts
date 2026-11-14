import { BookmarkNode } from '../types/bookmark';

export interface BookmarkProvider {
  name: string;
  isAvailable(): boolean;
  getTree(): Promise<BookmarkNode[]>;
  createFolder(parentId: string | null, title: string, index?: number): Promise<BookmarkNode>;
  createBookmark(
    parentId: string | null,
    title: string,
    url: string,
    favicon?: string,
    index?: number,
    note?: string
  ): Promise<BookmarkNode>;
  update(id: string, changes: Partial<BookmarkNode>): Promise<BookmarkNode>;
  remove(id: string): Promise<void>;
  move(id: string, destinationParentId: string | null, index?: number): Promise<void>;
  search(query: string): Promise<BookmarkNode[]>;
}
