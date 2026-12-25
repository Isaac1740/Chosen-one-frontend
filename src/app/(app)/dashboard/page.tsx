"use client";

import { AdminDashboard } from "@/components/tasks/AdminDashboard";
import { EmployeeDashboard } from "@/components/tasks/EmployeeDashboard";
import { useAuth } from "@/lib/auth";

export default function DashboardPage() {
  const { isAdmin, isEmployee } = useAuth();
  if (isAdmin) return <AdminDashboard />;
  if (isEmployee) return <EmployeeDashboard />;
  return null;
}
