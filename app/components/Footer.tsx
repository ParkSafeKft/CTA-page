const SITE = "https://parksafe.hu";

const COLS: { t: string; l: { label: string; href: string }[] }[] = [
  {
    t: "COMPANY",
    l: [
      { label: "About", href: `${SITE}/about` },
      { label: "Contact", href: `${SITE}/contact` },
      { label: "Privacy", href: `${SITE}/privacy` },
      { label: "Terms", href: `${SITE}/terms` },
    ],
  },
];

export default function Footer() {
  return (
    <footer
      className="foot-root"
      style={{
        background: "var(--ink)",
        color: "var(--paper)",
        borderTop: "3px solid var(--ink)",
        padding: "60px 28px 30px",
      }}
    >
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>
        <div
          className="foot-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr",
            gap: 40,
            paddingBottom: 40,
            borderBottom: "2px solid rgba(255,255,255,0.15)",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/logo.png"
                alt=""
                aria-hidden
                style={{ width: 44, height: 44, border: "2.5px solid var(--paper)" }}
              />
              <span className="hx" style={{ fontSize: 26, letterSpacing: "-0.04em" }}>
                PARKSAFE<span style={{ color: "var(--green)" }}>/</span>
              </span>
            </div>
            <p
              className="mono"
              style={{
                opacity: 0.7,
                fontSize: 14,
                lineHeight: 1.55,
                maxWidth: 360,
                fontWeight: 500,
              }}
            >
              The operating system for urban cyclists.
              <br />
              Built by cyclists — for cyclists — across Europe.
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.t}>
              <div
                className="hx"
                style={{
                  fontSize: 13,
                  marginBottom: 16,
                  color: "var(--green-100)",
                  letterSpacing: "0.02em",
                }}
              >
                → {c.t}
              </div>
              {c.l.map((l) => (
                <div key={l.label} style={{ marginBottom: 8 }}>
                  <a
                    href={l.href}
                    className="mono"
                    style={{
                      fontSize: 12,
                      opacity: 0.8,
                      fontWeight: 700,
                      letterSpacing: "0.05em",
                    }}
                  >
                    {l.label}
                  </a>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            paddingTop: 28,
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div
            className="mono"
            style={{
              fontSize: 11,
              opacity: 0.5,
              fontWeight: 700,
              letterSpacing: "0.1em",
            }}
          >
            © 2026 PARKSAFE — MADE IN EU
          </div>
          <div
            className="mono"
            style={{
              fontSize: 11,
              opacity: 0.5,
              fontWeight: 700,
              letterSpacing: "0.1em",
            }}
          >
            v4.2 / 950K+ POI ● ONLINE
          </div>
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .foot-grid { grid-template-columns: 1fr 1fr !important; gap: 28px !important; }
          .foot-grid > div:first-child { grid-column: 1 / -1 !important; }
        }
        @media (max-width: 560px) {
          .foot-root { padding: 48px 16px 24px !important; }
          .foot-grid { grid-template-columns: 1fr 1fr !important; gap: 24px !important; }
        }
      `}</style>
    </footer>
  );
}
