import { notFound } from "next/navigation";
import CategoryPage from "@/components/CategoryPage";
import { getCategoryData } from "@/lib/category-data";

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCategoryData(slug);
  if (!data) notFound();
  return <CategoryPage data={data} />;
}
