import type { Metadata } from "next";
import { AdminOnly } from "@/components/AdminOnly";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return (
    <AdminOnly>
      <ComingSoon title="Payments" />
    </AdminOnly>
  );
}
