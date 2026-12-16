"use client";

import type { FormEvent } from "react";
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
  const label = submitLabel || placeholder || "Rechercher";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (value !== undefined && !value.trim()) event.preventDefault();
  }

  return (
    <form className={`emh-search ${className}`.trim()} action="/explore" method="get" role="search" onSubmit={handleSubmit}>
      {hasCategories ? (
        <div className="emh-search__select">
          <select aria-label={categoryLabel} defaultValue="">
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
        value={value}
        onChange={onQueryChange ? (event) => onQueryChange(event.target.value) : undefined}
      />
      <button type="submit" className="emh-search__submit" aria-label={label}>
        <Magnifier />
      </button>
    </form>
  );
}
