import type { Metadata } from "next";
import { OCCASIONS_LIST } from "@/data/occasions";
import { SITE_URL } from "@/lib/site";
import OccasionView, { findOccasion, type OccasionQuery } from "./OccasionView";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Shop Perfume by Occasion",
  description: "Explore HUME perfumes for date nights, college, the gym, the office, nights out and first impressions.",
  alternates: { canonical: `${SITE_URL}/occasions` },
};

export default async function OccasionsPage({ searchParams }: {
  searchParams: Promise<OccasionQuery>;
}) {
  const { selected, id, gender } = await searchParams;
  const occasion = findOccasion(selected) ?? findOccasion(id);
  return (
    <OccasionView
      occasion={occasion ?? OCCASIONS_LIST[0]}
      path={occasion ? `/occasions/${occasion.slug}` : "/occasions"}
      gender={gender}
    />
  );
}
