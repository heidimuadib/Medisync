import React, { ChangeEvent } from 'react';

type Props = {
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
};

export default function DesktopSearch({ value, onChange, placeholder = 'Search doctors...' }: Props) {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value);
  return (
    <div className="desktop-search">
      <div className="desktop-search-icon">🔍</div>
      <input className="desktop-search-input" placeholder={placeholder} value={value} onChange={handleChange} />
    </div>
  );
}
