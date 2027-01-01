export const LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 80,
  MEMORY_MIN: 10,
  MEMORY_MAX: 2500,
  RESOLUTION_MIN: 10,
  RESOLUTION_MAX: 1500,
  MAX_PHOTOS: 3,
  MAX_PHOTO_BYTES: 5 * 1024 * 1024, // 5 MB
  RECIPIENT_MIN: 2,
  RECIPIENT_MAX: 80,
  LETTER_MIN: 15,
  LETTER_MAX: 3000,
};

/**
 * Removes ASCII control characters while preserving normal newlines/tabs where allowed.
 */
export function sanitizeText(value, { allowNewlines = true } = {}) {
  if (typeof value !== 'string') return '';
  let cleaned = value.normalize('NFC');
  if (allowNewlines) {
    cleaned = cleaned.replaceAll('\r\n', '\n').replaceAll('\r', '\n');
    // Remove control chars except \n (0x0A) and \t (0x09)
    cleaned = cleaned.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    // Collapse 4+ consecutive newlines to at most 2 blank lines
    cleaned = cleaned.replace(/\n{4,}/g, '\n\n\n');
  } else {
    cleaned = cleaned.replace(/[\u0000-\u001F\u007F]/g, ' ');
    cleaned = cleaned.replace(/\s+/g, ' ');
  }
  return cleaned.trim();
}

export function validateEntryPayload(body) {
  const errors = {};

  const name = sanitizeText(body?.name, { allowNewlines: false });
  const memory2026 = sanitizeText(body?.memory2026, { allowNewlines: true });
  const resolution2027 = sanitizeText(body?.resolution2027, { allowNewlines: true });
  const rawToken = typeof body?.submissionToken === 'string' ? body.submissionToken.trim() : '';
  const submissionToken = /^[a-zA-Z0-9_-]{8,100}$/.test(rawToken) ? rawToken : null;

  if (name.length < LIMITS.NAME_MIN) {
    errors.name = `Please share your name (at least ${LIMITS.NAME_MIN} characters).`;
  } else if (name.length > LIMITS.NAME_MAX) {
    errors.name = `Please keep your name under ${LIMITS.NAME_MAX} characters.`;
  }

  if (memory2026.length < LIMITS.MEMORY_MIN) {
    errors.memory2026 = `Tell us a little more about your 2026 memory (at least ${LIMITS.MEMORY_MIN} characters).`;
  } else if (memory2026.length > LIMITS.MEMORY_MAX) {
    errors.memory2026 = `Please keep your 2026 memory within ${LIMITS.MEMORY_MAX} characters.`;
  }

  if (resolution2027.length < LIMITS.RESOLUTION_MIN) {
    errors.resolution2027 = `Share a bit more about your 2027 intention (at least ${LIMITS.RESOLUTION_MIN} characters).`;
  } else if (resolution2027.length > LIMITS.RESOLUTION_MAX) {
    errors.resolution2027 = `Please keep your 2027 resolution within ${LIMITS.RESOLUTION_MAX} characters.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { name, memory2026, resolution2027, submissionToken },
  };
}

/**
 * Verifies actual image file signature (magic bytes) rather than trusting file extension or MIME header.
 */
export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: '.jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: 'image/png', ext: '.png' };
  }

  // WEBP: "RIFF".... "WEBP"
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { mimeType: 'image/webp', ext: '.webp' };
  }

  return null;
}

export function isValidUuid(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function isSafePhotoFilename(filename) {
  return typeof filename === 'string' && /^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(filename);
}

export function validateLetterPayload(body) {
  const errors = {};

  const allowedTypes = new Set(['person', 'team', 'community']);
  const rawType = typeof body?.recipientType === 'string' ? body.recipientType.trim() : 'person';
  const recipientType = allowedTypes.has(rawType) ? rawType : 'person';

  const recipientName =
    recipientType === 'community'
      ? 'Vicharanashala'
      : sanitizeText(body?.recipientName, { allowNewlines: false });
  const content = sanitizeText(body?.content, { allowNewlines: true });
  const rawToken = typeof body?.submissionToken === 'string' ? body.submissionToken.trim() : '';
  const submissionToken = /^[a-zA-Z0-9_-]{8,100}$/.test(rawToken) ? rawToken : null;

  if (recipientType !== 'community') {
    if (recipientName.length < LIMITS.RECIPIENT_MIN) {
      errors.recipientName =
        recipientType === 'team'
          ? `Please enter the team or group name (at least ${LIMITS.RECIPIENT_MIN} characters).`
          : `Please tell us who this letter is for (at least ${LIMITS.RECIPIENT_MIN} characters).`;
    } else if (recipientName.length > LIMITS.RECIPIENT_MAX) {
      errors.recipientName = `Please keep the recipient name under ${LIMITS.RECIPIENT_MAX} characters.`;
    }
  }

  if (content.length < LIMITS.LETTER_MIN) {
    errors.content = `Write a little more in your letter (at least ${LIMITS.LETTER_MIN} characters).`;
  } else if (content.length > LIMITS.LETTER_MAX) {
    errors.content = `Please keep your letter within ${LIMITS.LETTER_MAX} characters.`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      recipientType,
      recipientName,
      recipientNormalized: recipientName.toLowerCase(),
      content,
      submissionToken,
    },
  };
}
