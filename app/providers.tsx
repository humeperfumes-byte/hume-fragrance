"use client";

import { ThemeProvider } from "next-themes";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { isBoutiquePrototypePath } from "@/lib/boutique-prototype-route";
import { CartProvider } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";
import NavigationLoadingToast from "@/components/NavigationLoadingToast";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The standalone prototype never mounts the live cart/rewards infrastructure.
  if (isBoutiquePrototypePath(pathname)) return <>{children}</>;

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <TooltipProvider>
        <CartProvider>
          {children}
          <Suspense fallback={null}><NavigationLoadingToast /></Suspense>
          <Toaster />
          <Sonner />
          <CartDrawer />
        </CartProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
