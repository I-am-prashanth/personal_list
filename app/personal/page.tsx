
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  COOKIE_NAME,
  verifyPersonalToken,
} from "@/lib/personal-auth";

async function PersonalContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!verifyPersonalToken(token)) {
    redirect("/personal/signup");
  }

  return (
    // Keep your existing personal page UI here
    <main>
      <h1>Personal Dashboard</h1>
    </main>
  );
}

export default function PersonalPage() {
  return (
    <Suspense fallback={<div>Loading personal dashboard...</div>}>
      <PersonalContent />
    </Suspense>
  );
}
