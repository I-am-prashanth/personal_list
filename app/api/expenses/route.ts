import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const CATEGORIES = ["food", "rent", "petrol", "shopping", "others"] as const;
type Category = (typeof CATEGORIES)[number];

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function isCategory(v: unknown): v is Category {
  return typeof v === "string" && (CATEGORIES as readonly string[]).includes(v);
}

function parseAmount(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

// GET /api/expenses?date=YYYY-MM-DD (defaults to today) -> array of expenses
export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || getTodayIndia();

    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .eq("date", date)
      .order("created_at", { ascending: true });

    if (error) throw error;

    return NextResponse.json(data ?? []);
  } catch (error) {
    console.error("Expenses GET error:", error);
    return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 });
  }
}

// POST /api/expenses  body: { for, description?, amount, date? }
export async function POST(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const body = await request.json();
    const category = body.for ?? body.category;
    const amount = parseAmount(body.amount);
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const date = body.date || getTodayIndia();

    if (!isCategory(category)) {
      return NextResponse.json(
        { error: `for must be one of: ${CATEGORIES.join(", ")}` },
        { status: 400 }
      );
    }

    if (amount === null) {
      return NextResponse.json({ error: "amount must be a number greater than 0" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("expenses")
      .insert({ date, category, description, amount })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Expenses POST error:", error);
    return NextResponse.json({ error: "Failed to add expense" }, { status: 500 });
  }
}

// PUT /api/expenses  body: { id, for?, description?, amount? }
export async function PUT(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const body = await request.json();
    const { searchParams } = new URL(request.url);
    const id = body.id ?? searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Expense ID is required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};

    const category = body.for ?? body.category;
    if (category !== undefined) {
      if (!isCategory(category)) {
        return NextResponse.json(
          { error: `for must be one of: ${CATEGORIES.join(", ")}` },
          { status: 400 }
        );
      }
      updates.category = category;
    }

    if (body.description !== undefined) {
      updates.description = String(body.description).trim();
    }

    if (body.amount !== undefined) {
      const amount = parseAmount(body.amount);
      if (amount === null) {
        return NextResponse.json({ error: "amount must be a number greater than 0" }, { status: 400 });
      }
      updates.amount = amount;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "At least one field is required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("expenses")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Expenses PUT error:", error);
    return NextResponse.json({ error: "Failed to update expense" }, { status: 500 });
  }
}

// DELETE /api/expenses  body: { id }   (or ?id=... as a fallback)
export async function DELETE(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const body = await request.json().catch(() => ({}));
    const { searchParams } = new URL(request.url);
    const id = body.id ?? searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Expense ID is required" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Expense deleted", data });
  } catch (error) {
    console.error("Expenses DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete expense" }, { status: 500 });
  }
}




