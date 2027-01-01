import type { AdminMemoryEntry, MemoryEntry } from '../types/memory';

export interface EntriesResponse {
  entries: MemoryEntry[];
  total: number;
}

export interface CreateEntryResult {
  entry: MemoryEntry;
  duplicate: boolean;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function fetchEntries(query = '', signal?: AbortSignal): Promise<EntriesResponse> {
  const params = new URLSearchParams();
  if (query.trim()) {
    params.set('q', query.trim());
  }
  const url = params.toString() ? `/api/entries?${params.toString()}` : '/api/entries';
  const res = await fetch(url, { signal });
  if (!res.ok) {
    let message = 'Unable to open the memory book right now.';
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore JSON parse error
    }
    throw new ApiError(message, res.status);
  }
  return res.json();
}

export function createEntry(
  payload: {
    name: string;
    memory2026: string;
    resolution2027: string;
    submissionToken: string;
    website: string;
    photos: File[];
  },
  onProgress?: (percent: number) => void
): Promise<CreateEntryResult> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('name', payload.name);
    formData.append('memory2026', payload.memory2026);
    formData.append('resolution2027', payload.resolution2027);
    formData.append('submissionToken', payload.submissionToken);
    formData.append('website', payload.website);
    for (const file of payload.photos) {
      formData.append('photos', file);
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/entries');

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
      }
    });

    xhr.addEventListener('load', () => {
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        // ignore parse failure
      }

      if (xhr.status >= 200 && xhr.status < 300 && data.entry) {
        if (onProgress) onProgress(100);
        resolve({
          entry: data.entry as MemoryEntry,
          duplicate: Boolean(data.duplicate),
        });
        return;
      }

      const errorMessage =
        typeof data.error === 'string'
          ? data.error
          : 'We could not preserve your memory right now. Please try again.';
      const fieldErrors =
        data.fieldErrors && typeof data.fieldErrors === 'object'
          ? (data.fieldErrors as Record<string, string>)
          : undefined;

      reject(new ApiError(errorMessage, xhr.status, fieldErrors));
    });

    xhr.addEventListener('error', () => {
      reject(new ApiError('Connection interrupted. Please check your internet and try again.', 0));
    });

    xhr.addEventListener('abort', () => {
      reject(new ApiError('Upload was cancelled.', 0));
    });

    xhr.send(formData);
  });
}

export async function fetchAdminEntries(token: string): Promise<AdminMemoryEntry[]> {
  const res = await fetch('/api/admin/entries', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || 'Could not sign in as curator.', res.status);
  }
  return data.entries || [];
}

export async function toggleEntryVisibility(
  token: string,
  id: string,
  isHidden: boolean
): Promise<AdminMemoryEntry> {
  const res = await fetch(`/api/admin/entries/${encodeURIComponent(id)}/visibility`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ isHidden }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || 'Could not update visibility.', res.status);
  }
  return data.entry;
}

export async function deleteAdminEntry(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/entries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data?.error || 'Could not delete this entry.', res.status);
  }
}
