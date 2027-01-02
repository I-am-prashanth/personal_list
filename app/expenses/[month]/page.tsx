"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Suspense } from "react";

interface ExpenseDay {
  date: string;
  total_amount: number;
}

interface ExpenseResponse {
  month: string;
  data: ExpenseDay[];
}

 function MonthlyExpensesContent() {
  const params = useParams<{ month: string }>();
  const router = useRouter();

  // Example URL: /expenses/month=2026-12
  const monthParam = String(params.month ?? "");

  // Extract year and month safely
  const match = monthParam.match(/(\d{4})-(\d{1,2})/);

  const year = match ? Number(match[1]) : NaN;
  const month = match ? Number(match[2]) : NaN;

  const [expenses, setExpenses] = useState<ExpenseDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchExpenses() {
      try {
        setLoading(true);
        setError("");

        // Validate parameters
        if (
          !Number.isInteger(year) ||
          year < 2000 ||
          !Number.isInteger(month) ||
          month < 1 ||
          month > 12
        ) {
          throw new Error("Invalid month or year in URL");
        }

        // Fetch monthly expenses
        const response = await fetch(
          `/api/expenses/month?year=${year}&month=${month}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch expenses");
        }

        const result: ExpenseResponse = await response.json();

        if (!cancelled) {
          setExpenses(result.data ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchExpenses();

    return () => {
      cancelled = true;
    };
  }, [monthParam, year, month]);

  // Date split in two lines for the small tiles: "15 Dec" big, "Tue" small
  const dateParts = (date: string) => {
    const d = new Date(`${date}T00:00:00`);
    return {
      day: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
    };
  };

  // Full date, used for the screen-reader label
  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  // Format amount (no ".00" on whole rupees, so it fits the small tiles)
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Format heading
  const formatMonth = () => {
    if (!Number.isInteger(year) || !Number.isInteger(month)) {
      return monthParam;
    }

    return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
  };

  return (
    <main className="min-h-screen bg-[#070d1b] px-4 py-6 text-white">
      {/* Phone-width layout on every screen */}
      <div className="mx-auto max-w-md">
        {/* Header */}
        <div className="mb-7">
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-4 text-sm text-slate-400 transition hover:text-white"
          >
            ← Back
          </button>

          <h1 className="text-2xl font-bold">Expenses - {formatMonth()}</h1>

          <p className="mt-1 text-sm text-slate-400">Daily expense summary</p>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="py-16 text-center text-slate-400">
            Loading expenses...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-center text-red-300">
            {error}
          </div>
        ) : expenses.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            No expenses found for this month.
          </div>
        ) : (
          /* Expense grid: 3 buttons in every row */
          <div className="grid grid-cols-3 gap-2.5">
            {expenses.map((item) => {
              const { day, weekday } = dateParts(item.date);

              return (
                <button
                  key={item.date}
                  type="button"
                  aria-label={`${formatDate(item.date)}, ${formatAmount(
                    item.total_amount
                  )}. View expenses`}
                  onClick={() => router.push(`/expenses/date/${item.date}`)}
                  className="flex min-h-[5.5rem] flex-col justify-between rounded-xl border border-slate-800 bg-[#101b30] p-2.5 text-left shadow-lg transition hover:border-[#FF3D9A] hover:bg-[#172641] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3D9A] active:scale-[0.96]"
                >
                  <span>
                    <span className="block text-lg font-extrabold leading-tight text-[#FF3D9A]">
                      {day}
                    </span>
                    <span className="block text-xs font-medium text-[#FF3D9A]/70">
                      {weekday}
                    </span>
                  </span>

                  <span className="mt-2 block break-words text-[15px] font-bold leading-tight text-white">
                    {formatAmount(item.total_amount)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}



export default function MonthlyExpensesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 p-6 text-white">
          Loading monthly expenses...
        </div>
      }
    >
      <MonthlyExpensesContent />
    </Suspense>
  );
}
