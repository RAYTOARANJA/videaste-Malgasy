import React from "react";

const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function Icon({ name, size = 22 }: { name?: string; size?: number }) {
  const s = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true as const };
  switch (name) {
    case "star":
      return <svg {...s}><path {...P} d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z" /></svg>;
    case "sofa":
      return <svg {...s}><path {...P} d="M5 11V8a3 3 0 013-3h8a3 3 0 013 3v3M3 13a2 2 0 014 0v1h10v-1a2 2 0 014 0v4H3zM6 17v2M18 17v2" /></svg>;
    case "check":
      return <svg {...s}><circle {...P} cx="12" cy="12" r="9" /><path {...P} d="M8 12.5l2.6 2.6L16 9.5" /></svg>;
    case "home":
      return <svg {...s}><path {...P} d="M4 11l8-6.5 8 6.5M6 10v9h12v-9M10 19v-5h4v5" /></svg>;
    case "factory":
      return <svg {...s}><path {...P} d="M3 20V10l6 3V10l6 3V6h3v14zM7 17h2M12 17h2" /></svg>;
    case "plan":
      return <svg {...s}><rect {...P} x="4" y="4" width="16" height="16" rx="2" /><path {...P} d="M8 10l2 2 4-4M8 16h8" /></svg>;
    case "building":
    default:
      return <svg {...s}><path {...P} d="M5 20V5h9v15M14 9h5v11M8 8h3M8 12h3M8 16h3M3 20h18" /></svg>;
  }
}

export const ArrowRight = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path {...P} d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const ArrowLeft = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path {...P} d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path {...P} d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.400 7 11 7 11z" /><circle {...P} cx="12" cy="10" r="2.4" /></svg>
);
export const PhoneIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path {...P} d="M5 4h4l2 5-2.500 1.500a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A15 15 0 013 6a2 2 0 012-2z" /></svg>
);
export const MailIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><rect {...P} x="3" y="5" width="18" height="14" rx="2" /><path {...P} d="M3 7l9 6 9-6" /></svg>
);
export const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><circle {...P} cx="11" cy="11" r="6.5" /><path {...P} d="M16 16l4.500 4.500" /></svg>
);
