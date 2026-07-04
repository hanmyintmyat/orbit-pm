export default function HomePage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <section
        style={{
          width: "min(960px, 100%)",
          display: "grid",
          gap: 18,
          background: "rgba(255, 250, 244, 0.9)",
          border: "1px solid #ddd5c7",
          borderRadius: 10,
          padding: 32,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 52 }}>Project Management System</h1>
          <p style={{ color: "#68736f", maxWidth: 720 }}>
            Mid-level monorepo starter with `Next.js`, `NestJS`, `Prisma`, `PostgreSQL`, modular backend boundaries, and a delivery-focused UI shell.
          </p>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a
            href="/login"
            style={{
              background: "#d85c38",
              color: "#fff",
              padding: "12px 16px",
              borderRadius: 8,
            }}
          >
            Login
          </a>
          <a
            href="/signup"
            style={{
              background: "#fff",
              color: "#1f2321",
              padding: "12px 16px",
              borderRadius: 8,
              border: "1px solid #ddd5c7",
            }}
          >
            Create account
          </a>
          <a
            href="/dashboard"
            style={{
              background: "transparent",
              color: "#1f2321",
              padding: "12px 16px",
              borderRadius: 8,
              border: "1px solid #ddd5c7",
            }}
          >
            Open dashboard shell
          </a>
        </div>
      </section>
    </main>
  );
}
