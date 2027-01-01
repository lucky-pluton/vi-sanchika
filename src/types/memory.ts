export interface MemoryPhoto {
  key: string;
  url: string;
  mimeType: string;
}

export interface MemoryEntry {
  id: string;
  name: string;
  memory2026: string;
  resolution2027: string;
  photos: MemoryPhoto[];
  createdAt: string;
}

export interface AdminMemoryEntry extends MemoryEntry {
  isHidden: boolean;
}

export interface LocalPhoto {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  size: number;
}

export interface JournalDraft {
  name: string;
  memory2026: string;
  resolution2027: string;
  submissionToken: string;
}
