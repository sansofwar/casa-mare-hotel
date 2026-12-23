import { PrismaClient, ReservationStatus, RoomStatus } from "@prisma/client";

const prisma = new PrismaClient();

function offsetDateNoonUtc(daysFromToday: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + daysFromToday,
      12,
      0,
      0
    )
  );
}

const SEED_ROOMS = [
  {
    slug: "quarto-jardim-standard",
    name: "Quarto Jardim Standard",
    category: "Standard",
    description:
      "Acomodação acolhedora voltada para o jardim interno de palmeiras, com iluminação natural suave, enxoval de algodão egípcio e estação de café.",
    pricePerNightCents: 39000,
    maxGuests: 2,
    areaSqm: 28,
    bedType: "1 Cama Queen Size",
    viewType: "Jardim Tropical",
    amenities: [
      "Café da manhã incluso",
      "Wi-Fi fibra 500 Mbps",
      "Ar-condicionado Inverter",
      "Smart TV 50\" 4K",
      "Cafeteira Nespresso",
      "Cofre digital",
    ],
    status: RoomStatus.AVAILABLE,
    featured: false,
    accentColor: "#0f766e",
  },
  {
    slug: "superior-varanda-brisa",
    name: "Superior Varanda Brisa",
    category: "Superior",
    description:
      "Varanda privativa com rede e poltronas voltadas para a brisa costeira, mesa de trabalho ergonômica e banho de ducha dupla.",
    pricePerNightCents: 52000,
    maxGuests: 2,
    areaSqm: 34,
    bedType: "1 Cama King Size",
    viewType: "Varanda & Piscina",
    amenities: [
      "Café da manhã incluso",
      "Varanda privativa com rede",
      "Wi-Fi fibra 500 Mbps",
      "Ducha dupla aquecida",
      "Frigobar abastecido",
      "Mesa para home office",
    ],
    status: RoomStatus.OCCUPIED,
    featured: true,
    accentColor: "#0369a1",
  },
  {
    slug: "suite-mar-panoramica",
    name: "Suíte Mar Panorâmica",
    category: "Suíte",
    description:
      "Janelas do piso ao teto com vista aberta para o mar, sala de estar integrada, banheira de imersão e amenidades artesanais.",
    pricePerNightCents: 78000,
    maxGuests: 3,
    areaSqm: 48,
    bedType: "1 Cama King + Sofá-cama",
    viewType: "Vista Mar Panorâmica",
    amenities: [
      "Café da manhã incluso",
      "Vista mar 180°",
      "Banheira de imersão",
      "Sala de estar integrada",
      "Menu de travesseiros",
      "Check-out estendido sob consulta",
    ],
    status: RoomStatus.AVAILABLE,
    featured: true,
    accentColor: "#1d4ed8",
  },
  {
    slug: "suite-familia-dunas",
    name: "Suíte Família Dunas",
    category: "Suíte",
    description:
      "Dois ambientes integrados pensados para famílias ou grupos de até 4 pessoas, com copa de apoio, varanda ampla e acústica reforçada.",
    pricePerNightCents: 89000,
    maxGuests: 4,
    areaSqm: 56,
    bedType: "1 Cama King + 2 Solteiro",
    viewType: "Dunas & Coqueiral",
    amenities: [
      "Café da manhã incluso",
      "Dois ambientes integrados",
      "Copa de apoio com micro-ondas",
      "Varanda ampla",
      "Smart TV 55\" nos dois ambientes",
      "Berço disponível sob pedido",
    ],
    status: RoomStatus.CLEANING,
    featured: false,
    accentColor: "#b45309",
  },
  {
    slug: "master-piscina-privativa",
    name: "Master Piscina Privativa",
    category: "Master",
    description:
      "Deck reservado com piscina aquecida exclusiva, espreguiçadeiras, som ambiente Bluetooth e serviço de café da manhã servido na suíte.",
    pricePerNightCents: 124000,
    maxGuests: 2,
    areaSqm: 68,
    bedType: "1 Cama Super King",
    viewType: "Deck & Piscina Privativa",
    amenities: [
      "Piscina privativa aquecida",
      "Café da manhã na suíte",
      "Adega climatizada",
      "Banheira freestanding",
      "Som ambiente Bluetooth",
      "Transfer privativo opcional",
    ],
    status: RoomStatus.OCCUPIED,
    featured: true,
    accentColor: "#4338ca",
  },
  {
    slug: "cobertura-mirante-sul",
    name: "Cobertura Mirante Sul",
    category: "Cobertura",
    description:
      "Nossa acomodação assinatura no último pavimento, com terraço panorâmico, hidromassagem ao ar livre, sala de jantar e concierge dedicado.",
    pricePerNightCents: 168000,
    maxGuests: 4,
    areaSqm: 92,
    bedType: "1 Super King + 1 Queen",
    viewType: "Terraço Panorâmico 360°",
    amenities: [
      "Terraço panorâmico exclusivo",
      "Hidromassagem externa",
      "Concierge dedicado",
      "Café da manhã e chá da tarde",
      "Espumante de boas-vindas",
      "2 banheiros completos",
    ],
    status: RoomStatus.AVAILABLE,
    featured: true,
    accentColor: "#0f172a",
  },
];

async function main() {
  const roomIdBySlug = new Map<string, { id: string; pricePerNightCents: number }>();

  for (const room of SEED_ROOMS) {
    const saved = await prisma.room.upsert({
      where: { slug: room.slug },
      update: {},
      create: {
        slug: room.slug,
        name: room.name,
        category: room.category,
        description: room.description,
        pricePerNightCents: room.pricePerNightCents,
        maxGuests: room.maxGuests,
        areaSqm: room.areaSqm,
        bedType: room.bedType,
        viewType: room.viewType,
        amenitiesJson: JSON.stringify(room.amenities),
        status: room.status,
        featured: room.featured,
        accentColor: room.accentColor,
      },
    });
    roomIdBySlug.set(saved.slug, {
      id: saved.id,
      pricePerNightCents: saved.pricePerNightCents,
    });
  }

  const seedReservations = [
    {
      code: "RES-2026-0001",
      roomSlug: "superior-varanda-brisa",
      guestName: "Carolina Mendes Duarte",
      guestEmail: "carolina.duarte@exemplo.com.br",
      guestPhone: "(11) 98422-1109",
      guestsCount: 2,
      checkInOffset: -1,
      checkOutOffset: 2,
      notes: "Preferência por travesseiros macios e chegada antecipada.",
      status: ReservationStatus.CHECKED_IN,
    },
    {
      code: "RES-2026-0002",
      roomSlug: "master-piscina-privativa",
      guestName: "Rafael Augusto Nogueira",
      guestEmail: "rafael.nogueira@exemplo.com.br",
      guestPhone: "(21) 99104-6632",
      guestsCount: 2,
      checkInOffset: -2,
      checkOutOffset: 1,
      notes: "Comemoração de aniversário de casamento.",
      status: ReservationStatus.CHECKED_IN,
    },
    {
      code: "RES-2026-0003",
      roomSlug: "suite-mar-panoramica",
      guestName: "Beatriz Vasconcelos Lima",
      guestEmail: "beatriz.lima@exemplo.com.br",
      guestPhone: "(84) 99811-4420",
      guestsCount: 2,
      checkInOffset: 0,
      checkOutOffset: 3,
      notes: "Chegada prevista às 15h30.",
      status: ReservationStatus.CONFIRMED,
    },
    {
      code: "RES-2026-0004",
      roomSlug: "quarto-jardim-standard",
      guestName: "Thiago Oliveira Santana",
      guestEmail: "thiago.santana@exemplo.com.br",
      guestPhone: "(31) 99740-2091",
      guestsCount: 1,
      checkInOffset: 0,
      checkOutOffset: 2,
      notes: "Viagem corporativa; precisa de nota fiscal no check-out.",
      status: ReservationStatus.CONFIRMED,
    },
    {
      code: "RES-2026-0005",
      roomSlug: "cobertura-mirante-sul",
      guestName: "Fernanda Costa Peixoto",
      guestEmail: "fernanda.peixoto@exemplo.com.br",
      guestPhone: "(81) 99605-8812",
      guestsCount: 4,
      checkInOffset: 4,
      checkOutOffset: 7,
      notes: "Família com 2 adultos e 2 adolescentes.",
      status: ReservationStatus.CONFIRMED,
    },
    {
      code: "RES-2026-0006",
      roomSlug: "suite-familia-dunas",
      guestName: "Marcelo Henrique Barros",
      guestEmail: "marcelo.barros@exemplo.com.br",
      guestPhone: "(11) 97210-3345",
      guestsCount: 3,
      checkInOffset: -3,
      checkOutOffset: 0,
      notes: "Check-out realizado às 10h45.",
      status: ReservationStatus.CHECKED_OUT,
    },
  ];

  let createdReservations = 0;
  for (const item of seedReservations) {
    const existing = await prisma.reservation.findUnique({
      where: { code: item.code },
      select: { id: true },
    });
    if (existing) continue;

    const room = roomIdBySlug.get(item.roomSlug);
    if (!room) continue;

    const nights = item.checkOutOffset - item.checkInOffset;
    const subtotalCents = room.pricePerNightCents * nights;
    const serviceFeeCents = Math.round(subtotalCents * 0.1);

    await prisma.reservation.create({
      data: {
        code: item.code,
        roomId: room.id,
        guestName: item.guestName,
        guestEmail: item.guestEmail,
        guestPhone: item.guestPhone,
        guestsCount: item.guestsCount,
        checkIn: offsetDateNoonUtc(item.checkInOffset),
        checkOut: offsetDateNoonUtc(item.checkOutOffset),
        nights,
        subtotalCents,
        serviceFeeCents,
        totalCents: subtotalCents + serviceFeeCents,
        notes: item.notes,
        status: item.status,
      },
    });
    createdReservations += 1;
  }

  console.log(
    `Seed concluído: ${SEED_ROOMS.length} quartos garantidos, ${createdReservations} reserva(s) criada(s).`
  );
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
