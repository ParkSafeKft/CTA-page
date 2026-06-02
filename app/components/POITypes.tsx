import { Ic, type IconKey } from "./Icons";

type POI = {
  n: string;
  d: string;
  c: string;
  fg: string;
  ic: IconKey;
  count: string;
  code: string;
};

const TYPES: POI[] = [
  {
    n: "Bike racks",
    d: "Covered, monitored, 24/7. Filter for what you want.",
    c: "var(--green)",
    fg: "var(--ink)",
    ic: "Bike",
    count: "674K",
    code: "PRK",
  },
  {
    n: "Drinking fountains",
    d: "So you never go thirsty on the road. Detailed city coverage.",
    c: "var(--blue)",
    fg: "var(--paper)",
    ic: "Droplet",
    count: "229K",
    code: "WTR",
  },
  {
    n: "Repair shops + stores",
    d: "Flat tire fixes, brake adjustments, parts, new bikes.",
    c: "var(--green-100)",
    fg: "var(--ink)",
    ic: "Wrench",
    count: "32K",
    code: "SRV",
  },
  {
    n: "Repair stations",
    d: "Self-service workstations, pumps, tools — free.",
    c: "var(--pink)",
    fg: "var(--ink)",
    ic: "Zap",
    count: "14K",
    code: "RPR",
  },
  {
    n: "EU coverage",
    d: "In nearly every EU country — not just locally.",
    c: "var(--cream)",
    fg: "var(--ink)",
    ic: "Map",
    count: "EU",
    code: "GEO",
  },
  {
    n: "Plus growing",
    d: "Bike-friendly cafés, rest stops — added by the community.",
    c: "var(--ink)",
    fg: "var(--green-100)",
    ic: "Sparkle",
    count: "+",
    code: "+++",
  },
];

export default function POITypes() {
  return (
    <section
      className="poi-section"
      style={{ padding: "100px 28px", maxWidth: 1400, margin: "0 auto" }}
    >
      <div style={{ marginBottom: 56, maxWidth: 820 }}>
        <span className="sec-num">§ 03 / POI INDEX</span>
        <h2
          className="hx"
          style={{
            fontSize: "clamp(48px, 7vw, 104px)",
            marginBottom: 16,
            letterSpacing: "-0.05em",
          }}
        >
          NOT JUST
          <br />
          <span style={{ color: "var(--green)" }}>ONE</span> THING.
        </h2>
        <p
          style={{
            fontSize: 18,
            maxWidth: 620,
            lineHeight: 1.5,
            fontWeight: 500,
            borderLeft: "4px solid var(--ink)",
            paddingLeft: 16,
          }}
        >
          ParkSafe is a <strong>complete</strong> cycling map — not just racks.
          Everything you need for urban cycling, in <strong>one</strong> app.
        </p>
      </div>

      <div
        className="poi-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 0,
          border: "3px solid var(--ink)",
        }}
      >
        {TYPES.map((t, i) => {
          const Icon = Ic[t.ic];
          return (
            <div
              key={i}
              className="poi-cell"
              style={{
                padding: 28,
                background: t.c,
                color: t.fg,
                minHeight: 240,
                borderRight: i % 3 !== 2 ? "3px solid var(--ink)" : "none",
                borderBottom: i < 3 ? "3px solid var(--ink)" : "none",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                className="mono"
                style={{
                  position: "absolute",
                  top: 10,
                  right: 14,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.15em",
                  opacity: 0.6,
                }}
              >
                {String(i + 1).padStart(2, "0")} / 06
              </div>
              <div
                style={{
                  width: 64,
                  height: 64,
                  background: t.fg,
                  color: t.c,
                  border: `3px solid ${t.fg}`,
                  display: "grid",
                  placeItems: "center",
                  marginBottom: 20,
                }}
              >
                <Icon s={32} />
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 12,
                  marginBottom: 10,
                }}
              >
                <span
                  className="mono"
                  style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em" }}
                >
                  [{t.code}]
                </span>
                <span
                  className="hx"
                  style={{ fontSize: 22, letterSpacing: "-0.03em" }}
                >
                  {t.n.toUpperCase()}
                </span>
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 18, opacity: 0.9 }}>
                {t.d}
              </div>
              <div
                className="hx"
                style={{
                  fontSize: 36,
                  letterSpacing: "-0.04em",
                  position: "absolute",
                  bottom: 16,
                  right: 20,
                  opacity: 0.9,
                }}
              >
                {t.count}
                <span style={{ fontSize: 16 }}>+</span>
              </div>
            </div>
          );
        })}
      </div>

      <style>{`
        @media (max-width: 900px) {
          .poi-section { padding: 64px 20px !important; }
          .poi-grid { grid-template-columns: 1fr 1fr !important; }
          .poi-cell { border-right: none !important; border-bottom: 3px solid var(--ink) !important; }
          .poi-cell:nth-last-child(-n+2) { border-bottom: none !important; }
          .poi-cell:nth-child(odd) { border-right: 3px solid var(--ink) !important; }
        }
        @media (max-width: 600px) {
          .poi-section { padding: 56px 16px !important; }
          .poi-grid { grid-template-columns: 1fr !important; }
          .poi-cell { padding: 22px 22px 60px !important; min-height: auto !important; border-right: none !important; border-bottom: 3px solid var(--ink) !important; }
          .poi-cell:last-child { border-bottom: none !important; }
        }
      `}</style>
    </section>
  );
}
