import type { Metadata } from "next";
import { AdminOnly } from "@/components/AdminOnly";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Employees" };

export default function EmployeesPage() {
  return (
    <AdminOnly>
      <ComingSoon title="Employees" />
    </AdminOnly>
  );
}
