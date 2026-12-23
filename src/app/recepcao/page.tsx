import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ReceptionDashboardClient from "@/components/ReceptionDashboardClient";
import { ACCESS_MODE_KEY } from "@/lib/access-mode";

export default async function RecepcaoPage() {
  const cookieStore = await cookies();
  const mode = cookieStore.get(ACCESS_MODE_KEY)?.value;

  if (mode !== "manager") {
    redirect("/entrar?modo=gestor");
  }

  return <ReceptionDashboardClient />;
}
