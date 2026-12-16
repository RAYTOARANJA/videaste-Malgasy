"use client";

import { useState, type FormEvent } from "react";
import "./SearchBar.css";

export type SearchCategory = { value: string; label: string };

type SearchBarProps = {
  placeholder: string;
  submitLabel?: string;
  categoryLabel?: string;
  categories?: SearchCategory[];
  value?: string;
  onQueryChange?: (value: string) => void;
  className?: string;
};

function Magnifier({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

export default function SearchBar({
  placeholder,
  submitLabel,
  categoryLabel = "Catégorie",
  categories = [],
  value,
  onQueryChange,
  className = "",
}: SearchBarProps) {
  const hasCategories = categories.length > 0;
  const [internalValue, setInternalValue] = useState("");
  const currentValue = value ?? internalValue;
  const label = submitLabel || placeholder || "Rechercher";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!currentValue.trim()) event.preventDefault();
  }

  return (
    <form className={`emh-search ${className}`.trim()} action="/explore" method="get" role="search" onSubmit={handleSubmit}>
      {hasCategories ? (
        <div className="emh-search__select">
          <select aria-label={categoryLabel} defaultValue="" onChange={(event) => { const selected = categories.find((category) => category.value === event.target.value); const next = selected?.label || ""; if (onQueryChange) onQueryChange(next); else setInternalValue(next); }}>
            <option value="">{categoryLabel}</option>
            {categories.map((category) => (
              <option key={category.value} value={category.value}>{category.label}</option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      ) : null}
      <Magnifier className="emh-search__icon" />
      <input
        className="emh-search__input"
        type="search"
        name="q"
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        value={currentValue}
        onChange={(event) => { if (onQueryChange) onQueryChange(event.target.value); else setInternalValue(event.target.value); }}
      />
      <button type="submit" className="emh-search__submit" aria-label={label}>
        <Magnifier />
      </button>
    </form>
  );
}
