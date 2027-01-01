import React from "react";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Admin Dashboard Login | ZanziHome",
  description: "ZanziHome administrator authentication portal.",
  robots: "noindex, nofollow",
};

export default async function AdminLoginPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const { default: AdminLogin } = await import("../../views/AdminLogin");
  return <AdminLogin />;
}
