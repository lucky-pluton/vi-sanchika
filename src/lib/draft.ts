import type { JournalDraft, LetterDraft } from '../types/memory';

const DRAFT_KEY = 'vi-sanchika-draft-v1';
const LETTER_DRAFT_KEY = 'vi-sanchika-letter-draft-v1';
const OPENED_LETTERS_KEY = 'vi-sanchika-opened-letters-v1';

export function createSubmissionToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vs-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function loadDraft(): JournalDraft {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<JournalDraft>;
      return {
        name: typeof parsed.name === 'string' ? parsed.name : '',
        memory2026: typeof parsed.memory2026 === 'string' ? parsed.memory2026 : '',
        resolution2027: typeof parsed.resolution2027 === 'string' ? parsed.resolution2027 : '',
        submissionToken:
          typeof parsed.submissionToken === 'string' && parsed.submissionToken.length >= 8
            ? parsed.submissionToken
            : createSubmissionToken(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    name: '',
    memory2026: '',
    resolution2027: '',
    submissionToken: createSubmissionToken(),
  };
}

export function saveDraft(draft: JournalDraft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore quota/private-mode errors
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

// Separate draft storage for anonymous letters (completely independent of diary drafts)
export function loadLetterDraft(): LetterDraft {
  try {
    const raw = window.localStorage.getItem(LETTER_DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LetterDraft>;
      const validType =
        parsed.recipientType === 'team' || parsed.recipientType === 'community'
          ? parsed.recipientType
          : 'person';
      return {
        recipientType: validType,
        recipientName: typeof parsed.recipientName === 'string' ? parsed.recipientName : '',
        content: typeof parsed.content === 'string' ? parsed.content : '',
        submissionToken:
          typeof parsed.submissionToken === 'string' && parsed.submissionToken.length >= 8
            ? parsed.submissionToken
            : createSubmissionToken(),
      };
    }
  } catch {
    // ignore
  }
  return {
    recipientType: 'person',
    recipientName: '',
    content: '',
    submissionToken: createSubmissionToken(),
  };
}

export function saveLetterDraft(draft: LetterDraft): void {
  try {
    window.localStorage.setItem(LETTER_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function clearLetterDraft(): void {
  try {
    window.localStorage.removeItem(LETTER_DRAFT_KEY);
  } catch {
    // ignore
  }
}

// Track which letters a visitor has already opened so first-time opens get a gentle surprise burst
export function hasOpenedLetter(letterId: string): boolean {
  try {
    const raw = window.localStorage.getItem(OPENED_LETTERS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(letterId);
  } catch {
    return false;
  }
}

export function markLetterOpened(letterId: string): void {
  try {
    const raw = window.localStorage.getItem(OPENED_LETTERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    if (!safeList.includes(letterId)) {
      safeList.push(letterId);
      window.localStorage.setItem(OPENED_LETTERS_KEY, JSON.stringify(safeList.slice(-200)));
    }
  } catch {
    // ignore
  }
}
