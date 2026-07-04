import { AppShell } from "../../../components/app-shell";
import type { DashboardData } from "../../../types/dashboard";

export function DashboardShell({ data }: { data: DashboardData }) {
  return (
    <AppShell
      sidebar={
        <div style={{ display: "grid", gap: 24 }}>
          <div>
            <h1 style={{ margin: 0 }}>Orbit PMS</h1>
            <p style={{ color: "rgba(247,240,230,0.72)" }}>Next.js frontend scaffold</p>
          </div>
          <div
            style={{
              padding: 16,
              borderRadius: 8,
              background: "rgba(255,255,255,0.08)",
            }}
          >
            <strong>{data.workspace.name}</strong>
            <p style={{ marginBottom: 0, color: "rgba(247,240,230,0.72)" }}>
              {data.workspace.memberCount} members • {data.projects.length} projects
            </p>
          </div>
        </div>
      }
    >
      <section style={{ display: "grid", gap: 20 }}>
        <header style={{ display: "grid", gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 40, maxWidth: 460 }}>Mid-level monorepo starter with clear ownership boundaries.</h2>
          <p style={{ margin: 0, color: "#68736f", maxWidth: 760 }}>
            Use this as the real frontend shell. Replace sample data with API queries to the NestJS backend under `apps/api`.
          </p>
        </header>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 16 }}>
          {data.stats.map((stat) => (
            <article
              key={stat.label}
              style={{
                background: "#fffaf4",
                border: "1px solid #ddd5c7",
                borderRadius: 8,
                padding: 18,
              }}
            >
              <div style={{ color: "#68736f" }}>{stat.label}</div>
              <div style={{ fontSize: 32, fontWeight: 700, marginTop: 8 }}>{stat.value}</div>
            </article>
          ))}
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 16 }}>
          <article style={{ background: "#fffaf4", border: "1px solid #ddd5c7", borderRadius: 8, padding: 18 }}>
            <h3 style={{ marginTop: 0 }}>Projects</h3>
            <div style={{ display: "grid", gap: 12 }}>
              {data.projects.map((project) => (
                <div
                  key={project.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: 14,
                    borderRadius: 8,
                    border: "1px solid #ddd5c7",
                    background: "#ffffff",
                  }}
                >
                  <div>
                    <strong>{project.name}</strong>
                    <p style={{ margin: "6px 0 0", color: "#68736f" }}>{project.description}</p>
                  </div>
                  <span>{project.status}</span>
                </div>
              ))}
            </div>
          </article>

          <article style={{ background: "#fffaf4", border: "1px solid #ddd5c7", borderRadius: 8, padding: 18 }}>
            <h3 style={{ marginTop: 0 }}>API mapping</h3>
            <ul style={{ margin: 0, paddingLeft: 18, color: "#68736f" }}>
              <li>`/auth` for login, signup, refresh, logout</li>
              <li>`/workspaces` for tenant setup and invites</li>
              <li>`/projects` and `/tasks` for delivery workflows</li>
              <li>`/attachments` for file uploads to S3 or Cloudinary</li>
            </ul>
          </article>
        </section>
      </section>
    </AppShell>
  );
}
