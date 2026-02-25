import { useState, useEffect } from "react";

const DEFAULT_CATEGORIES = [
  { id: "huur", name: "Huur", icon: "🏠", budgeted: 1200 },
  { id: "boodschappen", name: "Boodschappen", icon: "🛒", budgeted: 400 },
  { id: "verzekeringen", name: "Verzekeringen", icon: "🛡️", budgeted: 200 },
  { id: "auto", name: "Auto", icon: "🚗", budgeted: 300 },
  { id: "abonnementen", name: "Abonnementen", icon: "📱", budgeted: 80 },
  { id: "schoonmaker", name: "Schoonmaker", icon: "🧹", budgeted: 150 },
  { id: "beleggingen", name: "Beleggingen", icon: "📈", budgeted: 500 },
  { id: "uit-eten", name: "Uit eten", icon: "🍽️", budgeted: 200 },
  { id: "overig", name: "Overig", icon: "💡", budgeted: 150 },
];

const MONTHS = ["Jan","Feb","Mrt","Apr","Mei","Jun","Jul","Aug","Sep","Okt","Nov","Dec"];

function formatEuro(amount) {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(amount);
}

function getCurrentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function App() {
  const [view, setView] = useState("budget");
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [transactions, setTransactions] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [loaded, setLoaded] = useState(false);

  const [txForm, setTxForm] = useState({ description: "", amount: "", category: "", type: "expense", date: new Date().toISOString().slice(0, 10) });
  const [txMsg, setTxMsg] = useState("");

  const [newCatName, setNewCatName] = useState("");
  const [newCatBudget, setNewCatBudget] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const cats = await window.storage.get("budget_categories");
        if (cats) setCategories(JSON.parse(cats.value));
      } catch {}
      try {
        const txs = await window.storage.get("budget_transactions");
        if (txs) setTransactions(JSON.parse(txs.value));
      } catch {}
      setLoaded(true);
    }
    load();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    window.storage.set("budget_categories", JSON.stringify(categories)).catch(() => {});
  }, [categories, loaded]);

  useEffect(() => {
    if (!loaded) return;
    window.storage.set("budget_transactions", JSON.stringify(transactions)).catch(() => {});
  }, [transactions, loaded]);

  const monthTxs = transactions.filter(t => t.date.startsWith(selectedMonth));

  function getSpent(catId) {
    return monthTxs.filter(t => t.category === catId && t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  }

  function getIncome() {
    return monthTxs.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  }

  function getTotalBudgeted() { return categories.reduce((s, c) => s + c.budgeted, 0); }
  function getTotalSpent() { return categories.reduce((s, c) => s + getSpent(c.id), 0); }

  function addTransaction(e) {
    e.preventDefault();
    if (!txForm.description || !txForm.amount || (!txForm.category && txForm.type === "expense")) return;
    const tx = { ...txForm, id: Date.now(), amount: parseFloat(txForm.amount) };
    setTransactions(prev => [tx, ...prev]);
    setTxForm({ description: "", amount: "", category: "", type: "expense", date: new Date().toISOString().slice(0, 10) });
    setTxMsg("✓ Toegevoegd");
    setTimeout(() => setTxMsg(""), 2000);
  }

  function deleteTransaction(id) {
    setTransactions(prev => prev.filter(t => t.id !== id));
  }

  function addCategory(e) {
    e.preventDefault();
    if (!newCatName || !newCatBudget) return;
    const id = newCatName.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now();
    setCategories(prev => [...prev, { id, name: newCatName, icon: "💰", budgeted: parseFloat(newCatBudget) }]);
    setNewCatName("");
    setNewCatBudget("");
  }

  function updateBudget(catId, val) {
    setCategories(prev => prev.map(c => c.id === catId ? { ...c, budgeted: parseFloat(val) || 0 } : c));
  }

  function deleteCategory(catId) {
    setCategories(prev => prev.filter(c => c.id !== catId));
  }

  function changeMonth(dir) {
    const [y, m] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  function monthLabel() {
    const [y, m] = selectedMonth.split("-").map(Number);
    return `${MONTHS[m - 1]} ${y}`;
  }

  const totalBudgeted = getTotalBudgeted();
  const totalSpent = getTotalSpent();
  const income = getIncome();
  const available = income - totalSpent;

  return (
    <div style={styles.app}>
      <aside style={styles.sidebar}>
        <div style={styles.sidebarLogo}>
          <span style={styles.logoIcon}>💰</span>
          <span style={styles.logoText}>MijnBudget</span>
        </div>

        <div style={styles.monthNav}>
          <button onClick={() => changeMonth(-1)} style={styles.monthBtn}>‹</button>
          <span style={styles.monthLabel}>{monthLabel()}</span>
          <button onClick={() => changeMonth(1)} style={styles.monthBtn}>›</button>
        </div>

        <div style={styles.summaryCard}>
          <div style={styles.summaryRow}>
            <span style={styles.summaryLabel}>Inkomen</span>
            <span style={{ ...styles.summaryValue, color: "#27ae60" }}>{formatEuro(income)}</span>
          </div>
          <div style={styles.summaryRow}>
            <span style={styles.summaryLabel}>Uitgegeven</span>
            <span style={{ ...styles.summaryValue, color: "#e74c3c" }}>{formatEuro(totalSpent)}</span>
          </div>
          <div style={{ ...styles.summaryRow, borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 8, marginTop: 4 }}>
            <span style={{ ...styles.summaryLabel, fontWeight: 700, color: "#e2e8f0" }}>Beschikbaar</span>
            <span style={{ ...styles.summaryValue, fontWeight: 700, color: available >= 0 ? "#27ae60" : "#e74c3c" }}>{formatEuro(available)}</span>
          </div>
        </div>

        <nav style={styles.nav}>
          {[["budget", "📊", "Budget"], ["transactions", "📝", "Transacties"], ["settings", "⚙️", "Instellingen"]].map(([key, icon, label]) => (
            <button key={key} onClick={() => setView(key)} style={{ ...styles.navItem, ...(view === key ? styles.navItemActive : {}) }}>
              <span>{icon}</span> {label}
            </button>
          ))}
        </nav>
      </aside>

      <main style={styles.main}>

        {view === "budget" && (
          <div>
            <h2 style={styles.pageTitle}>Budget overzicht</h2>
            <div style={styles.categoryList}>
              {categories.map(cat => {
                const spent = getSpent(cat.id);
                const remaining = cat.budgeted - spent;
                const pct = cat.budgeted > 0 ? Math.min((spent / cat.budgeted) * 100, 100) : 0;
                const overBudget = spent > cat.budgeted;
                return (
                  <div key={cat.id} style={styles.catCard}>
                    <div style={styles.catHeader}>
                      <span style={styles.catIcon}>{cat.icon}</span>
                      <span style={styles.catName}>{cat.name}</span>
                      <span style={{ ...styles.catRemaining, color: overBudget ? "#e74c3c" : "#27ae60" }}>
                        {overBudget ? "-" : "+"}{formatEuro(Math.abs(remaining))}
                      </span>
                    </div>
                    <div style={styles.progressTrack}>
                      <div style={{ ...styles.progressFill, width: `${pct}%`, background: overBudget ? "#e74c3c" : pct > 80 ? "#f39c12" : "#27ae60" }} />
                    </div>
                    <div style={styles.catFooter}>
                      <span style={styles.catMeta}>{formatEuro(spent)} van {formatEuro(cat.budgeted)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={styles.totalRow}>
              <span>Totaal gebudgetteerd: <strong>{formatEuro(totalBudgeted)}</strong></span>
              <span>Totaal uitgegeven: <strong style={{ color: "#e74c3c" }}>{formatEuro(totalSpent)}</strong></span>
            </div>
          </div>
        )}

        {view === "transactions" && (
          <div>
            <h2 style={styles.pageTitle}>Transacties</h2>
            <form onSubmit={addTransaction} style={styles.txForm}>
              <div style={styles.txFormRow}>
                <select value={txForm.type} onChange={e => setTxForm(f => ({ ...f, type: e.target.value, category: "" }))} style={styles.input}>
                  <option value="expense">Uitgave</option>
                  <option value="income">Inkomen</option>
                </select>
                <input type="date" value={txForm.date} onChange={e => setTxForm(f => ({ ...f, date: e.target.value }))} style={styles.input} />
              </div>
              <div style={styles.txFormRow}>
                <input placeholder="Omschrijving" value={txForm.description} onChange={e => setTxForm(f => ({ ...f, description: e.target.value }))} style={{ ...styles.input, flex: 2 }} required />
                <input type="number" placeholder="Bedrag (€)" value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} style={styles.input} min="0" step="0.01" required />
              </div>
              {txForm.type === "expense" && (
                <select value={txForm.category} onChange={e => setTxForm(f => ({ ...f, category: e.target.value }))} style={styles.input} required>
                  <option value="">Kies categorie</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button type="submit" style={styles.btn}>+ Toevoegen</button>
                {txMsg && <span style={{ color: "#27ae60", fontSize: 14 }}>{txMsg}</span>}
              </div>
            </form>

            <div style={styles.txList}>
              {monthTxs.length === 0 && <p style={{ color: "#94a3b8", textAlign: "center", padding: "40px 0" }}>Geen transacties deze maand</p>}
              {monthTxs.map(tx => {
                const cat = categories.find(c => c.id === tx.category);
                return (
                  <div key={tx.id} style={styles.txRow}>
                    <span style={styles.txIcon}>{tx.type === "income" ? "💵" : cat?.icon || "💸"}</span>
                    <div style={styles.txInfo}>
                      <span style={styles.txDesc}>{tx.description}</span>
                      <span style={styles.txMeta}>{tx.date}{cat ? ` · ${cat.name}` : " · Inkomen"}</span>
                    </div>
                    <span style={{ ...styles.txAmount, color: tx.type === "income" ? "#27ae60" : "#1a202c" }}>
                      {tx.type === "income" ? "+" : "-"}{formatEuro(tx.amount)}
                    </span>
                    <button onClick={() => deleteTransaction(tx.id)} style={styles.deleteBtn} title="Verwijderen">×</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === "settings" && (
          <div>
            <h2 style={styles.pageTitle}>Instellingen</h2>
            <h3 style={styles.sectionTitle}>Categorieën & budgetten</h3>
            <div style={styles.settingsList}>
              {categories.map(cat => (
                <div key={cat.id} style={styles.settingsRow}>
                  <span style={{ minWidth: 28 }}>{cat.icon}</span>
                  <span style={{ flex: 1, fontWeight: 500 }}>{cat.name}</span>
                  <span style={{ marginRight: 4, color: "#94a3b8", fontSize: 13 }}>€</span>
                  <input
                    type="number"
                    value={cat.budgeted}
                    onChange={e => updateBudget(cat.id, e.target.value)}
                    style={{ ...styles.input, width: 100, textAlign: "right", flex: "none" }}
                    min="0"
                  />
                  <button onClick={() => deleteCategory(cat.id)} style={styles.deleteBtn}>×</button>
                </div>
              ))}
            </div>

            <h3 style={{ ...styles.sectionTitle, marginTop: 32 }}>Nieuwe categorie</h3>
            <form onSubmit={addCategory} style={styles.txFormRow}>
              <input placeholder="Naam" value={newCatName} onChange={e => setNewCatName(e.target.value)} style={styles.input} />
              <input type="number" placeholder="Budget (€)" value={newCatBudget} onChange={e => setNewCatBudget(e.target.value)} style={{ ...styles.input, maxWidth: 140 }} min="0" />
              <button type="submit" style={styles.btn}>Toevoegen</button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  app: { display: "flex", minHeight: "100vh", background: "#f8fafc", fontFamily: "'Georgia', serif" },
  sidebar: { width: 260, background: "#0f172a", color: "#fff", display: "flex", flexDirection: "column", padding: "24px 0", minHeight: "100vh", position: "sticky", top: 0, height: "100vh" },
  sidebarLogo: { display: "flex", alignItems: "center", gap: 10, padding: "0 24px 24px", borderBottom: "1px solid rgba(255,255,255,0.08)" },
  logoIcon: { fontSize: 24 },
  logoText: { fontSize: 18, fontWeight: 700, letterSpacing: "-0.3px" },
  monthNav: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px" },
  monthBtn: { background: "none", border: "none", color: "#94a3b8", fontSize: 20, cursor: "pointer", padding: "0 4px" },
  monthLabel: { fontSize: 14, fontWeight: 600, color: "#e2e8f0" },
  summaryCard: { margin: "0 16px 16px", background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "14px 16px" },
  summaryRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" },
  summaryLabel: { fontSize: 13, color: "#94a3b8" },
  summaryValue: { fontSize: 14, fontWeight: 600 },
  nav: { display: "flex", flexDirection: "column", gap: 2, padding: "8px 12px", flex: 1 },
  navItem: { display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "none", border: "none", color: "#94a3b8", fontSize: 14, cursor: "pointer", borderRadius: 8, textAlign: "left", transition: "all 0.15s" },
  navItemActive: { background: "rgba(255,255,255,0.1)", color: "#fff" },
  main: { flex: 1, padding: "40px 48px", maxWidth: 900 },
  pageTitle: { fontSize: 26, fontWeight: 700, color: "#0f172a", marginBottom: 28, marginTop: 0 },
  sectionTitle: { fontSize: 16, fontWeight: 700, color: "#0f172a", marginBottom: 14 },
  categoryList: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 },
  catCard: { background: "#fff", borderRadius: 12, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #f1f5f9" },
  catHeader: { display: "flex", alignItems: "center", gap: 10, marginBottom: 12 },
  catIcon: { fontSize: 20 },
  catName: { flex: 1, fontWeight: 600, fontSize: 15, color: "#1e293b" },
  catRemaining: { fontSize: 14, fontWeight: 700 },
  progressTrack: { background: "#f1f5f9", borderRadius: 99, height: 6, overflow: "hidden", marginBottom: 8 },
  progressFill: { height: "100%", borderRadius: 99, transition: "width 0.4s ease" },
  catFooter: {},
  catMeta: { fontSize: 12, color: "#94a3b8" },
  totalRow: { display: "flex", gap: 32, marginTop: 24, color: "#475569", fontSize: 14 },
  txForm: { background: "#fff", borderRadius: 12, padding: 24, marginBottom: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #f1f5f9", display: "flex", flexDirection: "column", gap: 12 },
  txFormRow: { display: "flex", gap: 12, flexWrap: "wrap" },
  input: { padding: "10px 14px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: 14, outline: "none", flex: 1, fontFamily: "inherit" },
  btn: { padding: "10px 20px", background: "#0f172a", color: "#fff", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  txList: { background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.06)", border: "1px solid #f1f5f9", overflow: "hidden" },
  txRow: { display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: "1px solid #f8fafc" },
  txIcon: { fontSize: 20, minWidth: 28, textAlign: "center" },
  txInfo: { flex: 1, display: "flex", flexDirection: "column" },
  txDesc: { fontWeight: 500, fontSize: 14, color: "#1e293b" },
  txMeta: { fontSize: 12, color: "#94a3b8", marginTop: 2 },
  txAmount: { fontWeight: 700, fontSize: 15, minWidth: 90, textAlign: "right" },
  deleteBtn: { background: "none", border: "none", color: "#cbd5e1", cursor: "pointer", fontSize: 18, padding: "0 4px", lineHeight: 1 },
  settingsList: { display: "flex", flexDirection: "column", gap: 8 },
  settingsRow: { display: "flex", alignItems: "center", gap: 12, background: "#fff", padding: "12px 16px", borderRadius: 10, border: "1px solid #f1f5f9" },
};
