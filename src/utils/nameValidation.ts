export interface NameValidationResult {
  valid: boolean;
  error: string | null;
  normalized: string;
}

export function validateFullName(rawName: string): NameValidationResult {
  const trimmed = rawName.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return {
      valid: false,
      error: 'Full name is required.',
      normalized: '',
    };
  }

  if (/\p{N}/u.test(trimmed)) {
    return {
      valid: false,
      error: 'Numbers are not allowed in the name.',
      normalized: trimmed,
    };
  }

  if (!/^[\p{L}\s'\u2019-]+$/u.test(trimmed)) {
    return {
      valid: false,
      error: 'Please enter a valid name using letters.',
      normalized: trimmed,
    };
  }

  const letterCount = (trimmed.match(/\p{L}/gu) || []).length;
  if (letterCount < 2) {
    return {
      valid: false,
      error: 'Please enter your complete name.',
      normalized: trimmed,
    };
  }

  return {
    valid: true,
    error: null,
    normalized: trimmed,
  };
}
