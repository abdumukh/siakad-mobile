import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import { requirePageRole } from "@/lib/session";
import { AdminDashboard } from "./admin-dashboard";

export const metadata = {
  title: "Dashboard Admin | SIAKAD Mobile",
};

export default function AdminPage() {
  return (
    <Suspense fallback={<PageLoader label="Memuat dashboard admin..." />}>
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  const user = await requirePageRole(["ADMIN_AKADEMIK"]);

  return <AdminDashboard user={user} />;
}
