import { getUserSession } from "@/shared/lib/get-user-session";
import { redirect } from "next/navigation";

export const metadata = { title: "Brasa | Управление", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getUserSession();
  if (session?.role !== "ADMIN") redirect("/not-auth");
  return <main className="container mx-auto py-10">{children}</main>;
}
