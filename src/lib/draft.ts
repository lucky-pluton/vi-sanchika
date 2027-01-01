import type { JournalDraft } from '../types/memory';

const DRAFT_KEY = 'vi-sanchika-draft-v1';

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
