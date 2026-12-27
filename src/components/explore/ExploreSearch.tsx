"use client";

import React, { useEffect, useRef, useState } from "react";
import "./ExploreSearch.css";

type Props = {
  action: string;
  name: string;
  placeholder: string;
  buttonLabel: string;
};

export default function ExploreSearch({ action, name, placeholder, buttonLabel }: Props) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOutside = (e: PointerEvent) => {
      if (!formRef.current?.contains(e.target as Node) && !inputRef.current?.value) setOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, []);

  const onButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (open) return; // barre ouverte : la recherche part normalement
    e.preventDefault();
    setOpen(true);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Escape") return;
    if (inputRef.current) inputRef.current.value = "";
    inputRef.current?.blur();
    setOpen(false);
  };

  return (
    <form
      ref={formRef}
      className={`emp-loupe${open ? " is-open" : ""}`}
      action={action}
      method="get"
      role="search"
      onKeyDown={onKeyDown}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <input
        ref={inputRef}
        type="search"
        name={name}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        tabIndex={open ? 0 : -1}
        onFocus={() => setOpen(true)}
      />
      <button type="submit" aria-label={buttonLabel} aria-expanded={open} onClick={onButtonClick}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
      </button>
    </form>
  );
}
