import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OCCASION_EDITS } from "@/data/occasion-edits";
import { OCCASIONS_LIST } from "@/data/occasions";
import { SITE_URL } from "@/lib/site";
import OccasionView, { findOccasion, type OccasionQuery } from "../OccasionView";

export const revalidate = 3600;
export const dynamicParams = false;

interface OccasionPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<OccasionQuery>;
}

export function generateStaticParams() {
  return OCCASIONS_LIST.map((occasion) => ({ id: occasion.slug }));
}

export async function generateMetadata({ params }: OccasionPageProps): Promise<Metadata> {
  const occasion = findOccasion((await params).id);
  if (!occasion) notFound();
  return {
    title: `Perfumes for ${occasion.occasionTitle}`,
    description: OCCASION_EDITS[occasion.slug].description,
    alternates: { canonical: `${SITE_URL}/occasions/${occasion.slug}` },
  };
}

export default async function OccasionPage({ params, searchParams }: OccasionPageProps) {
  const occasion = findOccasion((await params).id);
  if (!occasion) notFound();
  const { gender } = await searchParams;
  return <OccasionView occasion={occasion} path={`/occasions/${occasion.slug}`} gender={gender} />;
}
