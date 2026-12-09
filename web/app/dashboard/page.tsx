import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "AEROGUARD | Fleet dashboard",
  description: "Fleet replay, maintenance simulator and model accuracy for 100 FD001 test engines, from the R exports.",
};

export default function DashboardPage() {
  return <Dashboard />;
}
