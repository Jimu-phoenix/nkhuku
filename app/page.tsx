import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { batchAge, formatDate, formatStamp, hourNow, kwacha } from "@/lib/time";
import { RecordPanel, RemoveButton, Settings, SignOutButton } from "@/components/Forms";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) redirect("/login");

  const client = await db();
  const [totalsRes, settingsRes, byMemberRes, recentRes] = await client.batch(
    [
      `SELECT type, COALESCE(SUM(amount),0) AS total, COALESCE(SUM(quantity),0) AS qty
       FROM entries WHERE deleted_at IS NULL GROUP BY type`,
      "SELECT key, value FROM settings",
      `SELECT user_name AS name, SUM(amount) AS total FROM entries
       WHERE type = 'cost' AND deleted_at IS NULL GROUP BY user_email ORDER BY total DESC`,
      "SELECT * FROM entries WHERE deleted_at IS NULL ORDER BY id DESC LIMIT 50",
    ],
    "read"
  );

  const totals = (type: string) => totalsRes.rows.find((r) => r.type === type);
  const revenue = Number(totals("sale")?.total ?? 0);
  const costs = Number(totals("cost")?.total ?? 0);
  const sold = Number(totals("sale")?.qty ?? 0);
  const setting = (key: string) => {
    const row = settingsRes.rows.find((r) => r.key === key);
    return row ? Number(row.value) : null;
  };
  const price = setting("price");
  const batchSize = setting("batch_size");
  const age = batchAge();
  const hour = hourNow();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const stats = [
    { value: kwacha(revenue), label: "Revenue", sub: `${sold} chickens sold`, icon: "↗" },
    { value: kwacha(costs), label: "Costs", sub: "All recorded spending", icon: "↘" },
    { value: kwacha(revenue - costs), label: revenue >= costs ? "Profit" : "Still to recover", sub: "Revenue minus costs", icon: "=" },
    batchSize
      ? { value: String(batchSize - sold), label: "Chickens left", sub: `of ${batchSize} bought`, icon: "#" }
      : { value: String(sold), label: "Chickens sold", sub: "Add batch size to see what's left", icon: "#" },
  ];

  return (
    <main className="app">
      <header>
        <strong className="brand"><i />Nkhuku Books</strong>
        <nav><a className="on" href="#top">Dashboard</a><a href="#record">Record</a><a href="#activity">Activity</a></nav>
        <div className="me"><SignOutButton /><span className="avatar">{user.name.slice(0, 2).toUpperCase()}</span></div>
      </header>

      <section className="hello" id="top">
        <div>
          <h1>{greeting}, {user.name}</h1>
          <p>{age.day > 0 ? `Week ${age.week}, day ${age.dayOfWeek} of this batch. ${age.day} days since we bought the chickens.` : "The batch has not started yet."}</p>
        </div>
        <span className="chip">{formatDate(new Date())}</span>
      </section>

      <section className="stats">
        {stats.map((s) => (
          <article key={s.label}>
            <b>{s.value}</b><span className="icon" aria-hidden>{s.icon}</span>
            <p>{s.label}</p><small>{s.sub}</small>
          </article>
        ))}
      </section>

      <section className="split">
        <h3>Costs by member</h3>
        {byMemberRes.rows.length === 0 ? <small>No costs yet</small> : (
          <div className="bar">
            {byMemberRes.rows.map((m) => (
              <span key={String(m.name)} style={{ flexGrow: Number(m.total) }} title={kwacha(Number(m.total))}>
                {String(m.name)} · {kwacha(Number(m.total))}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="dark">
        <div id="record">
          <RecordPanel price={price} />
          <Settings price={price} batchSize={batchSize} />
        </div>
        <div className="activity" id="activity">
          <h2>Recent activity</h2>
          {recentRes.rows.length === 0 && <p>Nothing recorded yet.</p>}
          <ul>
            {recentRes.rows.map((r) => (
              <li key={Number(r.id)}>
                <time>{formatStamp(String(r.created_at))}</time>
                <span>
                  {String(r.description)}
                  <small>{String(r.user_name)}{r.type === "sale" ? ` · ${kwacha(Number(r.unit_price))} each` : ""}</small>
                </span>
                <b>{r.type === "sale" ? "+" : "−"}{kwacha(Number(r.amount))}</b>
                <RemoveButton id={Number(r.id)} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
