import { NextRequest, NextResponse } from "next/server";
import { isRoomStatus, serializeRoom } from "@/lib/hotel";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 }
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "JSON inválido no corpo da requisição." },
      { status: 400 }
    );
  }

  if (typeof body.status !== "string" || !isRoomStatus(body.status)) {
    return NextResponse.json(
      {
        error:
          "Status inválido. Use AVAILABLE, OCCUPIED, CLEANING ou MAINTENANCE.",
      },
      { status: 400 }
    );
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Quarto não encontrado." },
        { status: 404 }
      );
    }

    const updated = await prisma.room.update({
      where: { id },
      data: { status: body.status },
    });

    return NextResponse.json({ room: serializeRoom(updated) }, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/admin/rooms/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar status do quarto." },
      { status: 500 }
    );
  }
}
