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

export type LetterRecipientType = 'person' | 'team' | 'community';
export type LetterModerationStatus = 'pending' | 'approved' | 'hidden';

export interface UnsaidLetter {
  id: string;
  recipientType: LetterRecipientType;
  recipientName: string;
  content: string;
  createdAt: string;
}

export interface AdminUnsaidLetter extends UnsaidLetter {
  moderationStatus: LetterModerationStatus;
}

export interface LetterCounts {
  pending: number;
  approved: number;
  hidden: number;
  total: number;
}

export interface LetterReceipt {
  id: string;
  recipientType: LetterRecipientType;
  recipientName: string;
  createdAt: string;
}

export interface LetterDraft {
  recipientType: LetterRecipientType;
  recipientName: string;
  content: string;
  submissionToken: string;
}
