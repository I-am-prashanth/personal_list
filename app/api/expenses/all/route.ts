
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("expenses")
      .select("created_at, amount")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Group expenses month-wise
    const monthlyExpenses = (data ?? []).reduce(
      (acc, expense) => {
        const month = expense.created_at.slice(0, 7);

        if (!acc[month]) {
          acc[month] = 0;
        }

        acc[month] += Number(expense.amount);

        return acc;
      },
      {} as Record<string, number>
    );

    const result = Object.entries(monthlyExpenses).map(
      ([month, amount]) => ({
        month,
        amount,
      })
    );

    return NextResponse.json(result);

  } catch (error) {
    console.error("Expenses GET error:", error);

    return NextResponse.json(
      { error: "Failed to fetch monthly expenses" },
      { status: 500 }
    );
  }
}
