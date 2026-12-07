import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import { requirePageRole } from "@/lib/session";
import { KaprodiDashboard } from "./kaprodi-dashboard";

export const metadata = {
  title: "Dashboard Kaprodi | SIAKAD Mobile",
};

export default function KaprodiPage() {
  return (
    <Suspense fallback={<PageLoader label="Memuat dashboard Kaprodi..." />}>
      <KaprodiGate />
    </Suspense>
  );
}

async function KaprodiGate() {
  const user = await requirePageRole(["KAPRODI"]);

  return <KaprodiDashboard user={user} />;
}
