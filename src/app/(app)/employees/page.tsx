import type { Metadata } from "next";
import { AdminOnly } from "@/components/AdminOnly";
import { Employees } from "@/components/users/Employees";

export const metadata: Metadata = { title: "Employees" };

export default function EmployeesPage() {
  return (
    <AdminOnly>
      <Employees />
    </AdminOnly>
  );
}
