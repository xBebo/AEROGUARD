import type { Metadata } from "next";
import { Lab } from "@/components/Lab";
import "./lab.css";

export const metadata: Metadata = {
  title: "AEROGUARD | 3D lab",
  description: "Compare procedural and downloaded 3D engine models, driven by the R exports.",
};

export default function LabPage() {
  return <Lab />;
}
