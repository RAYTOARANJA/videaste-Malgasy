import { Unbounded } from "next/font/google";
import DownloadFX from "@/components/download/DownloadFX";

const unbounded = Unbounded({ subsets: ["latin"], weight: ["800"], display: "swap" });

export const metadata = { title: "Télécharger" };

/**
 * PAGE /download — animation plein écran.
 * ChatGPT / admin : remplacez les 3 valeurs ci-dessous par les paramètres Supabase.
 */
export default function DownloadPage() {
  return (
    <DownloadFX
      downloadUrl="https://exemple.com/votre-fichier.zip" // ← lien de redirection
      label="Télécharger"                                  // ← mot final
      mode="click"                                         // "click" ou "auto"
      fontFamily={unbounded.style.fontFamily}
    />
  );
}
