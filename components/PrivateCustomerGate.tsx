"use client";
import { usePathname } from "next/navigation";
import { isPrivateCustomerPath } from "@/lib/private-customer-path";
import { isBoutiquePrototypePath } from "@/lib/boutique-prototype-route";
export default function PrivateCustomerGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return isPrivateCustomerPath(pathname) || isBoutiquePrototypePath(pathname) ? null : children;
}
