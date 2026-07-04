type AppShellProps = {
  sidebar: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ sidebar, children }: AppShellProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", minHeight: "100vh" }}>
      <aside
        style={{
          padding: 24,
          background: "#1f3a35",
          color: "#f7f0e6",
          borderRight: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {sidebar}
      </aside>
      <main style={{ padding: 24 }}>{children}</main>
    </div>
  );
}
