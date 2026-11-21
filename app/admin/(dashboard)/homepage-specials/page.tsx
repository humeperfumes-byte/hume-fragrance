import type { Metadata } from "next";
import HomepageSpecialsManager from "./HomepageSpecialsManager";

export const metadata: Metadata = { title: "Homepage Specials | HUME Admin" };

export default function HomepageSpecialsPage() {
  return <HomepageSpecialsManager />;
}
