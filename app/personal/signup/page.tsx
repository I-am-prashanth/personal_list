
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import SignupForm from "./SignupForm";
import {
  COOKIE_NAME,
  verifyPersonalToken,
} from "@/lib/personal-auth";

async function SignupContent() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (verifyPersonalToken(token)) {
    redirect("/personal");
  }

  return <SignupForm />;
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div>Loading signup page...</div>}>
      <SignupContent />
    </Suspense>
  );
}
