import type { Metadata } from "next";
import { Team } from "@/components/team/Team";
import "./team.css";

export const metadata: Metadata = {
  title: "AEROGUARD | Team",
  description: "The course staff and the project team behind AEROGUARD.",
};

export default function TeamPage() {
  return <Team />;
}
