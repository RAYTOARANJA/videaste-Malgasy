import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { db } from "@/lib/server";
import { DEFAULT_CATEGORIES, type Category } from "@/lib/categories";
import { getCategoryData } from "@/lib/category-data";
import { plainRichText } from "@/components/RichText";
import CategoryPage from "@/components/CategoryPage";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; subcategory?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { data: row } = await db().from("emp_explorer_settings").select("settings").eq("id", 1).maybeSingle();
    const saved = Array.isArray(row?.settings?.categories) ? row.settings.categories : [];
    const categories = (saved.length ? saved : DEFAULT_CATEGORIES) as Category[];
    const category = categories.find((item) => item.slug === slug && item.visible !== false);
    if (!category) return { title: "Catégorie introuvable | Edit Market Pro", robots: { index: false, follow: false } };
    const title = plainRichText(category.title) + " | Edit Market Pro";
    const description = plainRichText(category.description || "Découvrez cette collection de ressources créatives sur Edit Market Pro.").slice(0, 160);
    return {
      title, description,
      alternates: { canonical: "/category/" + encodeURIComponent(slug) },
      openGraph: { title, description, type: "website" },
    };
  } catch {
    return { title: "Collection créative | Edit Market Pro", description: "Découvrez nos ressources créatives premium." };
  }
}

export default async function CategoryRoute({ params, searchParams }: Props) {
  const [{ slug }, query, requestHeaders] = await Promise.all([params, searchParams, headers()]);
  const country = (requestHeaders.get("x-vercel-ip-country") || requestHeaders.get("cf-ipcountry") || "").toUpperCase();
  const data = await getCategoryData(slug, country === "MG");
  if (!data) notFound();
  const requestedSub = String(query.subcategory || "");
  const initialSubcategory = data.subs.find((item) => item.name === requestedSub)?.id;
  return <CategoryPage data={data} initialSubcategory={initialSubcategory} initialSearch={String(query.q || "").slice(0, 100)} />;
}
