import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, Phone } from 'lucide-react';
import { CountryCode } from 'libphonenumber-js';
import {
  formatPhoneAsYouType,
  getSupportedCountries,
  validatePhoneNumber,
} from '../utils/phoneValidation';

interface InternationalPhoneInputProps {
  value: string;
  country: CountryCode;
  onChange: (nextValue: string, nextCountry: CountryCode, e164: string | null, isValid: boolean) => void;
  required?: boolean;
}

export const InternationalPhoneInput: React.FC<InternationalPhoneInputProps> = ({
  value,
  country,
  onChange,
  required = true,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [touched, setTouched] = useState(false);

  const countries = useMemo(() => getSupportedCountries(), []);
  const selectedCountry = useMemo(
    () => countries.find((c) => c.code === country) ?? countries[0],
    [countries, country]
  );

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [countries, search]);

  const validation = useMemo(() => validatePhoneNumber(value, country), [value, country]);

  const handleNumberChange = (raw: string) => {
    if (!touched) setTouched(true);
    const formatted = formatPhoneAsYouType(raw, country);
    const res = validatePhoneNumber(formatted, country);
    onChange(formatted, country, res.e164, res.valid);
  };

  const handleCountrySelect = (nextCountry: CountryCode) => {
    setDropdownOpen(false);
    setSearch('');
    const res = validatePhoneNumber(value, nextCountry);
    onChange(value, nextCountry, res.e164, res.valid);
  };

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', width: '100%' }}>
        <button
          type="button"
          onClick={() => setDropdownOpen((o) => !o)}
          aria-label="Select country code"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '10px 10px',
            borderRadius: 12,
            border: '1px solid #e2e8f0',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: 13,
            fontWeight: 600,
            lineHeight: 1,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', lineHeight: 1 }}>{selectedCountry.flag}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', lineHeight: 1 }}>{selectedCountry.dialCode}</span>
          <ChevronDown size={14} style={{ display: 'block' }} />
        </button>

        <div className="bms-glass-input-wrap" style={{ flex: 1, margin: 0 }}>
          <Phone size={15} className="bms-glass-input-icon" />
          <input
            type="tel"
            value={value}
            onChange={(e) => handleNumberChange(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={`Phone Number (${selectedCountry.dialCode})`}
            className="bms-glass-input"
            style={{
              paddingRight: validation.valid ? 32 : 12,
              borderColor:
                touched && validation.error
                  ? '#ef4444'
                  : validation.valid
                    ? '#16a34a'
                    : undefined,
            }}
            required={required}
          />
          {validation.valid && (
            <CheckCircle2
              size={16}
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#16a34a',
                pointerEvents: 'none',
              }}
            />
          )}
        </div>
      </div>

      {dropdownOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            zIndex: 50,
            width: '100%',
            maxWidth: 320,
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: 12,
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.16)',
            padding: 8,
          }}
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country or +code..."
            autoFocus
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              marginBottom: 6,
              outline: 'none',
            }}
          />
          <div style={{ maxHeight: 180, overflowY: 'auto' }}>
            {filteredCountries.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => handleCountrySelect(c.code)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '6px 8px',
                  borderRadius: 6,
                  border: 'none',
                  background: c.code === country ? '#eff6ff' : 'transparent',
                  color: '#0f172a',
                  fontSize: 12.5,
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>
                  {c.flag} {c.name}
                </span>
                <span style={{ color: '#64748b', fontWeight: 600 }}>{c.dialCode}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {touched && validation.error && (
        <div style={{ marginTop: 4, fontSize: 11.5, color: '#ef4444', fontWeight: 500 }}>
          {validation.error}
        </div>
      )}
    </div>
  );
};
