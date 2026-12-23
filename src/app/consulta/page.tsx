import BookingLookupClient from "@/components/BookingLookupClient";

type ConsultaPageProps = {
  searchParams: Promise<{ code?: string }>;
};

export default async function ConsultaPage({ searchParams }: ConsultaPageProps) {
  const params = await searchParams;
  const initialCode = typeof params.code === "string" ? params.code : "";
  return <BookingLookupClient initialCode={initialCode} />;
}
