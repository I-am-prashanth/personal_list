"use client";

import { useRouter } from "next/navigation";

// Inside your existing component:




import { useEffect, useState, type FormEvent } from "react";

type Category = "food" | "rent" | "petrol" | "shopping" | "others";

type Expense = {
  id: string;
  date: string;
  category: Category;
  description: string | null;
  amount: number | string;
};


type month_exp = {
  
  month: string;
  amount: number;
  m:string;
  
};

type Draft = { category: Category; description: string; amount: string };
type Sheet = { mode: "add" } | { mode: "edit"; id: string } | null;

const API = "/api/expenses";

const CATEGORIES: { value: Category; label: string; icon: string }[] = [
  { value: "food", label: "Food", icon: "🍽️" },
  { value: "rent", label: "Rent", icon: "🏠" },
  { value: "petrol", label: "Petrol", icon: "⛽" },
  { value: "shopping", label: "Shopping", icon: "🛍️" },
  { value: "others", label: "Others", icon: "📦" },
];

const EMPTY_DRAFT: Draft = { category: "food", description: "", amount: "" };

const labelOf = (c: Category) => CATEGORIES.find((x) => x.value === c);

const money = (n: number) =>
  `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/* ---------- API ---------- */

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...init,
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} ${url} failed (${res.status})`);
  return res.json() as Promise<T>;
}

async function loadAll(): Promise<{ today: Expense[]; month: number }> {
  const [list, monthRes] = await Promise.all([
    request<Expense[]>(API),
    request<{ total: number | string }>(`${API}/month`),
  ]);
  return { today: list, month: Number(monthRes.total) || 0 };
}


async function load_month_wise(): Promise<month_exp[]> {
  const list = await request<month_exp[]>(`${API}/all`);

  return list.map((item) => ({
    month: new Date(`${item.month}-01`).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    }),
    amount: Number(item.amount),
    m:item.month,
  }));
}


/* ---------- page ---------- */

export default function ExpensesPage() {
  const [today, setToday] = useState<Expense[]>([]);
  const [monthTotal, setMonthTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sheet, setSheet] = useState<Sheet>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [monthlyExpenses, setMonthlyExpenses] = useState<month_exp[]>([]);

  // Initial load on open
  useEffect(() => {
  let cancelled = false;

  Promise.all([
    loadAll(),
    load_month_wise(),
  ])
    .then(([r, monthly]) => {
      if (cancelled) return;

      setToday(r.today);
      setMonthTotal(r.month);
      // console.log(monthly)
      setMonthlyExpenses(monthly);
    })
    .catch((err) => {
      console.error(err);

      if (!cancelled) {
        setError("Couldn't load expenses. Check your connection.");
      }
    })
    .finally(() => {
      if (!cancelled) setLoading(false);
    });

  return () => {
    cancelled = true;
  };
}, []);

  async function refresh() {
    try {
      const r = await loadAll();
      setToday(r.today);
      setMonthTotal(r.month);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Couldn't refresh expenses.");
    }
  }

  function openAdd() {
    setDraft(EMPTY_DRAFT);
    setFormError(null);
    setSheet({ mode: "add" });
  }

  function openEdit(e: Expense) {
    setDraft({
      category: e.category,
      description: e.description ?? "",
      amount: String(Number(e.amount)),
    });
    setFormError(null);
    setSheet({ mode: "edit", id: e.id });
  }

  function closeSheet() {
    if (!saving) setSheet(null);
  }

  async function handleSave(ev: FormEvent) {
    ev.preventDefault();
    const amount = Number(draft.amount);

    if (!draft.amount || !Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter an amount greater than 0.");
      return;
    }

    const payload = {
      for: draft.category,
      description: draft.description.trim(),
      amount,
    };

    setSaving(true);
    setFormError(null);
    try {
      if (sheet?.mode === "edit") {
        await request(API, {
          method: "PUT",
          body: JSON.stringify({ id: sheet.id, ...payload }),
        });
      } else {
        await request(API, { method: "POST", body: JSON.stringify(payload) });
      }
      setSheet(null);
      await refresh();
    } catch (err) {
      console.error(err);
      setFormError("Couldn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(e: Expense) {
    if (!window.confirm("Delete this expense?")) return;
    setBusyId(e.id);
    try {
      await request(API, { method: "DELETE", body: JSON.stringify({ id: e.id }) });
      await refresh();
    } catch (err) {
      console.error(err);
      setError("Couldn't delete. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  const todayTotal = today.reduce((sum, e) => sum + Number(e.amount), 0);

  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#0a1020] pb-10 text-slate-100">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pt-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">Expenses</h1>
            <p className="text-xs text-slate-400">Track where your money goes</p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="h-10 rounded-full bg-pink-500 px-4 text-sm font-semibold text-white shadow-md shadow-pink-500/30 active:scale-95"
          >
            + Add
          </button>
        </header>

        {error && (
          <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</p>
        )}

        {/* Today's expenses */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-300">Today&apos;s expenses</h2>

          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">Loading…</p>
          ) : today.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
              No expenses added today
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {today.map((e) => {
                const info = labelOf(e.category);
                const busy = busyId === e.id;
                return (
                  <li key={e.id} className="rounded-2xl border border-slate-800 bg-[#0d1830] p-3">
                    <div className="flex items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-800 text-lg">
                        {info?.icon ?? "•"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{info?.label ?? e.category}</span>
                          <span className="text-sm font-bold tabular-nums">{money(Number(e.amount))}</span>
                        </div>
                        {e.description && (
                          <p className="mt-0.5 truncate text-xs text-slate-400">{e.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(e)}
                        disabled={busy}
                        className="h-9 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 active:scale-95 disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(e)}
                        disabled={busy}
                        className="h-9 rounded-xl bg-red-500/15 text-xs font-semibold text-red-400 active:scale-95 disabled:opacity-50"
                      >
                        {busy ? "Working…" : "Delete"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Total at the bottom of today's list */}
          <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-4">
            <span className="text-sm text-slate-400">Total today</span>
            <span className="text-2xl font-bold tabular-nums text-pink-400">{money(todayTotal)}</span>
          </div>
        </section>

        {/* Month total: sum only */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-4">
          <p className="text-sm text-slate-400">Total this month</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{money(monthTotal)}</p>
        </section>
        {/* Monthly expenses */}
<section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-4">
  <h2 className="mb-3 text-sm font-semibold text-slate-300">
    Monthly expenses
  </h2>


  <>
    {monthlyExpenses.length === 0 ? (
      <p className="py-5 text-center text-sm text-slate-400">
        No monthly expenses found
      </p>
    ) : (
      <ul className="flex flex-col gap-3">
        {monthlyExpenses.map((item) => (
          
          <li key={item.month}>
            {/* {console.log(item)} */}
            <button
              type="button"
              onClick={() => {
                router.push(
                  `/expenses/monthYear=${encodeURIComponent(item.m)}`
                );
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-800 bg-[#0d1830] p-3 text-left"
            >
              <span className="text-sm font-medium text-slate-300">
                {item.month}
              </span>

              <span className="text-base font-bold tabular-nums text-pink-400">
                {money(item.amount)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    )}
  </>

</section>
      </div>


      {/* Add / edit bottom sheet */}
      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={closeSheet}>
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-t-3xl border-t border-slate-700 bg-[#0d1830] p-5 pb-8"
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-slate-700" />
            <h3 className="text-lg font-bold">{sheet.mode === "edit" ? "Edit expense" : "Add expense"}</h3>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-slate-400">Category</span>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORIES.map((c) => {
                  const active = draft.category === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setDraft({ ...draft, category: c.value })}
                      className={`h-12 rounded-xl text-xs font-semibold transition active:scale-95 ${
                        active
                          ? "bg-pink-500 text-white shadow-md shadow-pink-500/30"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {c.icon} {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Amount (₹)
              <input
                inputMode="decimal"
                value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value.replace(/[^0-9.]/g, "") })}
                placeholder="0"
                className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-slate-400">
              Description
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="e.g. Lunch with friends"
                className="resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-slate-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </label>

            {formError && <p className="text-xs text-red-400">{formError}</p>}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={closeSheet}
                disabled={saving}
                className="h-12 flex-1 rounded-xl bg-slate-800 text-sm font-semibold text-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-pink-500 text-sm font-semibold text-white shadow-md shadow-pink-500/30 disabled:opacity-70"
              >
                {saving && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}