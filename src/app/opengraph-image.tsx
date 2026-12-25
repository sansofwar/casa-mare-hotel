import { ImageResponse } from "next/og";

export const alt = "Casa Maré | Hotel Boutique & Reservas | Via Costeira, Natal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const suites = [
    { label: "Motor de reservas", tag: "Tempo real", color: "#245B3F" },
    { label: "Painel da recepção", tag: "Mapa de suítes", color: "#163A47" },
    { label: "Voucher da hospedagem", tag: "Imprimível", color: "#9A651A" },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #FBF8F3 0%, #F4EFE6 60%, #EAE0CF 100%)",
          color: "#12262D",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "54px",
                height: "54px",
                borderRadius: "14px",
                background: "#163A47",
                border: "1.5px solid rgba(176, 137, 82, 0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "23px",
                fontWeight: 800,
                color: "#FBF8F3",
              }}
            >
              CM
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 700,
                  color: "#12262D",
                }}
              >
                Casa Maré
              </span>
              <span
                style={{
                  fontSize: "14px",
                  color: "#9A651A",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                }}
              >
                Hotel Boutique • Via Costeira
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "999px",
              border: "1px solid rgba(22, 58, 71, 0.25)",
              background: "rgba(22, 58, 71, 0.08)",
              color: "#163A47",
              fontSize: "17px",
              fontWeight: 700,
            }}
          >
            Hotelaria &amp; Reservas
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "44px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              width: "620px",
            }}
          >
            <div
              style={{
                fontSize: "54px",
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: "#12262D",
              }}
            >
              Reservas autorais e painel completo da recepção.
            </div>
            <div
              style={{
                fontSize: "23px",
                lineHeight: 1.4,
                color: "#435359",
              }}
            >
              Seis suítes litorâneas em Natal, disponibilidade imediata, voucher pronto para impressão e gestão de hospedagem.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              width: "400px",
              padding: "22px",
              borderRadius: "18px",
              background: "rgba(255, 255, 255, 0.86)",
              border: "1px solid #D4C8B6",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingBottom: "10px",
                borderBottom: "1px solid #E5DDD0",
                fontSize: "14px",
                color: "#546166",
              }}
            >
              <span>Experiência boutique</span>
              <span style={{ color: "#163A47", fontWeight: 700 }}>Demo interativa</span>
            </div>
            {suites.map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 14px",
                  borderRadius: "10px",
                  background: "#F2ECE1",
                  fontSize: "16px",
                }}
              >
                <span style={{ color: "#12262D", fontWeight: 600 }}>{item.label}</span>
                <span style={{ color: item.color, fontWeight: 700 }}>{item.tag}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "18px",
            borderTop: "1px solid rgba(18, 38, 45, 0.14)",
            fontSize: "18px",
          }}
        >
          <span style={{ color: "#546166" }}>casa-mare-gs.vercel.app</span>
          <span style={{ color: "#163A47", fontWeight: 700 }}>Desenvolvido por GS Group</span>
        </div>
      </div>
    ),
    { ...size }
  );
}