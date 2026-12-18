import {
  AsYouType,
  CountryCode,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from 'libphonenumber-js';

export interface CountryOption {
  code: CountryCode;
  name: string;
  dialCode: string;
  flag: string;
}

function countryCodeToFlag(code: string): string {
  return code
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

let cachedCountries: CountryOption[] | null = null;

export function getSupportedCountries(): CountryOption[] {
  if (cachedCountries) return cachedCountries;
  const displayNames =
    typeof Intl !== 'undefined' && Intl.DisplayNames
      ? new Intl.DisplayNames(['en'], { type: 'region' })
      : null;

  const list = getCountries()
    .map((code) => ({
      code,
      name: displayNames?.of(code) || code,
      dialCode: `+${getCountryCallingCode(code)}`,
      flag: countryCodeToFlag(code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // Put India first as default convenience, keep all countries searchable
  const indiaIdx = list.findIndex((c) => c.code === 'IN');
  if (indiaIdx > 0) {
    const [india] = list.splice(indiaIdx, 1);
    list.unshift(india);
  }
  cachedCountries = list;
  return list;
}

export interface PhoneValidationResult {
  valid: boolean;
  error: string | null;
  e164: string | null;
  formatted: string;
}

export function formatPhoneAsYouType(rawInput: string, country: CountryCode): string {
  return new AsYouType(country).input(rawInput);
}

export function validatePhoneNumber(
  rawInput: string,
  country: CountryCode
): PhoneValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Phone number is required.',
      e164: null,
      formatted: '',
    };
  }

  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      error:
        country === 'IN'
          ? 'Please enter a valid 10-digit Indian mobile number.'
          : 'Please enter a valid phone number for the selected country.',
      e164: null,
      formatted: trimmed,
    };
  }

  const parsed = parsePhoneNumberFromString(trimmed, country);
  if (!parsed || !parsed.isValid()) {
    return {
      valid: false,
      error:
        country === 'IN'
          ? 'Please enter a valid 10-digit Indian mobile number.'
          : 'Please enter a valid phone number for the selected country.',
      e164: null,
      formatted: trimmed,
    };
  }

  return {
    valid: true,
    error: null,
    e164: parsed.number,
    formatted: parsed.formatNational(),
  };
}
