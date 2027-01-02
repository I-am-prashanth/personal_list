import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { connection } from "next/server";
// export const dynamic = "force-dynamic";

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

// GET /api/expenses/month -> { month: "YYYY-MM", total: number } for the current month (IST)
export async function GET(request: NextRequest) {
  await connection(); 
  try {
    // await connection();
    const supabase = getSupabaseAdmin();

    // const { searchParams } = new URL(request.url);
     const searchParams = request.nextUrl.searchParams;

const today = getTodayIndia();
const [currentYear, currentMonth] = today.split("-").map(Number);

const year = Number(searchParams.get("year") ?? currentYear);
const month = Number(searchParams.get("month") ?? currentMonth);

// console.log("Requested year:", year);
// console.log("Requested month:", month);
// console.log("Request URL:", request.url);

    // const [year, month] = getTodayIndia().split("-").map(Number);
    const pad = (n: number) => String(n).padStart(2, "0");

    const start = `${year}-${pad(month)}-01`;
    const next = month === 12 ? `${year + 1}-01-01` : `${year}-${pad(month + 1)}-01`;

    const { data, error } = await supabase
  .from("expenses")
  .select("id, date, amount")
  .gte("date", start)
  .lt("date", next)
  .order("date", { ascending: true });

if (error) throw error;

const grouped = Object.values(
  (data ?? []).reduce((acc, item) => {
    if (!acc[item.date]) {
      acc[item.date] = {
        date: item.date,
        total_amount: 0,
      };
    }

    acc[item.date].total_amount += Number(item.amount);

    return acc;
  }, {} as Record<string, { date: string; total_amount: number }>)
).map((item) => ({
  ...item,
  total_amount: Math.round(item.total_amount * 100) / 100,
}));

return NextResponse.json({
  month: `${year}-${pad(month)}`,
  data: grouped,
});

    
  } catch (error) {
    console.error("Expenses month GET error:", error);
    return NextResponse.json({ error: "Failed to fetch month total" }, { status: 500 });
  }
}