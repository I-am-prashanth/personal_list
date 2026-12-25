import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

// GET /api/expenses/month -> { month: "YYYY-MM", total: number } for the current month (IST)
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const [year, month] = getTodayIndia().split("-").map(Number);
    const pad = (n: number) => String(n).padStart(2, "0");

    const start = `${year}-${pad(month)}-01`;
    const next = month === 12 ? `${year + 1}-01-01` : `${year}-${pad(month + 1)}-01`;

    const { data, error } = await supabase
      .from("expenses")
      .select("amount")
      .gte("date", start)
      .lt("date", next);

    if (error) throw error;

    const total = (data ?? []).reduce((sum, row) => sum + Number(row.amount), 0);

    return NextResponse.json({
      month: `${year}-${pad(month)}`,
      total: Math.round(total * 100) / 100,
    });
  } catch (error) {
    console.error("Expenses month GET error:", error);
    return NextResponse.json({ error: "Failed to fetch month total" }, { status: 500 });
  }
}