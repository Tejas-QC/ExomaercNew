import type { Metadata } from "next";
import DashBoardPage from "./DashBoardPage";

export const metadata: Metadata = {
  title: "Dashboard | Exomaerc",
  description: "Dashboard for Exomaerc",
}

export default function page() {
  return <DashBoardPage />
}