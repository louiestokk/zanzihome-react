import React from "react";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Admin Dashboard | ZanziHome",
  robots: "noindex, nofollow",
};

export default async function AdminDashboardPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const { default: AdminDashBoard } = await import("../../views/AdminDashBoard");
  return <AdminDashBoard />;
}
