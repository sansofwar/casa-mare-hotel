import AccessPortalClient from "@/components/AccessPortalClient";
import type { AccessMode } from "@/lib/access-mode";

type EntrarPageProps = {
  searchParams: Promise<{ modo?: string }>;
};

export default async function EntrarPage({ searchParams }: EntrarPageProps) {
  const params = await searchParams;
  const initialMode: AccessMode =
    params.modo === "gestor" ? "manager" : "guest";

  return <AccessPortalClient initialMode={initialMode} />;
}
