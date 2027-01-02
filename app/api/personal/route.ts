import { NextRequest, NextResponse } from "next/server";

import {
  checkPassword,
  createPersonalToken,
  COOKIE_NAME,
  SESSION_DURATION,
} from "@/lib/personal-auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const password = body.password;

    if (typeof password !== "string" || !password) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 }
      );
    }

    if (!checkPassword(password)) {
      return NextResponse.json(
        { error: "Incorrect password" },
        { status: 401 }
      );
    }

    const token = createPersonalToken();

    const response = NextResponse.json({
      success: true,
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION,
    });

    return response;
  } catch (error) {
    console.error("Personal login error:", error);

    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}