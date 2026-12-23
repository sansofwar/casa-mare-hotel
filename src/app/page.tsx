import HomeBookingClient from "@/components/HomeBookingClient";
import { serializeRoom } from "@/lib/hotel";
import type { RoomWithAvailability } from "@/lib/hotel-types";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rooms = await prisma.room.findMany({
    orderBy: [{ featured: "desc" }, { pricePerNightCents: "asc" }],
  });

  const initialRooms: RoomWithAvailability[] = rooms.map((room) => ({
    ...serializeRoom(room),
    available: room.status !== "MAINTENANCE",
    unavailableReason:
      room.status === "MAINTENANCE" ? "Em manutenção programada" : null,
    quote: null,
  }));

  const initialCategories = Array.from(new Set(rooms.map((r) => r.category)));

  return (
    <HomeBookingClient
      initialRooms={initialRooms}
      initialCategories={initialCategories}
    />
  );
}
