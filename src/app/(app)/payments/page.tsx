import type { Metadata } from "next";
import { AdminOnly } from "@/components/AdminOnly";
import { Payments } from "@/components/billing/Payments";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return (
    <AdminOnly>
      <Payments />
    </AdminOnly>
  );
}
