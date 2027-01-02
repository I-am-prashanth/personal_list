
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, IndianRupee, Loader2 } from "lucide-react";
import { Suspense } from "react";

interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
}


function DailyExpensesContent() {
// export default function DailyExpensesPage() {


  const params = useParams<{ date: string }>();
  const router = useRouter();

  const date = params.date;

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!date) return;

    let cancelled = false;

    async function loadExpenses() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/expenses?date=${encodeURIComponent(date)}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch expenses");
        }

        const result = await response.json();

        if (!cancelled) {
          setExpenses(Array.isArray(result) ? result : result.data ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadExpenses();

    return () => {
      cancelled = true;
    };
  }, [date]);

  const total = expenses.reduce(
    (sum, expense) => sum + Number(expense.amount),
    0
  );

  const formattedDate = date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6">
      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <button
          onClick={() => router.back()}
          className="mb-6 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="mb-6">
          <div className="mb-2 flex items-center gap-2 text-blue-400">
            <CalendarDays size={20} />
            <span className="text-sm font-medium">Daily Expenses</span>
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">
            {formattedDate}
          </h1>
        </div>

        {/* Total */}
        <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Total Expenses</p>

          <div className="mt-2 flex items-center gap-2">
            <IndianRupee size={25} className="text-emerald-400" />
            <span className="text-3xl font-bold text-emerald-400">
              {total.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            {expenses.length} expense{expenses.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Expense List */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">Transactions</h2>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
              <Loader2 className="animate-spin" size={20} />
              Loading expenses...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-900 bg-red-950/30 p-4 text-red-400">
              {error}
            </div>
          ) : expenses.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
              <p className="text-slate-400">No expenses found for this date.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {expense.description || expense.category}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {expense.category}
                    </p>
                  </div>

                  <p className="shrink-0 font-semibold text-white">
                    ₹{Number(expense.amount).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}



export default function DailyExpensesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 p-6 text-white">
          Loading daily expenses...
        </div>
      }
    >
      <DailyExpensesContent />
    </Suspense>
  );
}
