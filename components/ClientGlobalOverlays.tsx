"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const EarlyBirdPopup = dynamic(() => import("@/components/EarlyBirdPopup"), {
  ssr: false,
});
const WelcomeBackRewardBanner = dynamic(
  () => import("@/components/WelcomeBackRewardBanner"),
  { ssr: false },
);
const PaymentRecoveryPrompt = dynamic(
  () => import("@/components/PaymentRecoveryPrompt"),
  { ssr: false },
);
const LiveChatWidget = dynamic(() => import("@/components/LiveChatWidget"), {
  ssr: false,
});

export default function ClientGlobalOverlays() {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isInvoice = pathname === "/invoice" || pathname === "/bill";

  if (isInvoice || isAdmin) return null;

  return (
    <>
      {pathname !== "/scent-quiz" && <EarlyBirdPopup />}
      {pathname !== "/scent-quiz" && <WelcomeBackRewardBanner />}
      <PaymentRecoveryPrompt />
      {pathname !== "/scent-quiz" && <LiveChatWidget />}
    </>
  );
}
