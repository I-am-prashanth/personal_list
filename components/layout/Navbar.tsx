
"use client";

import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="tabs" aria-label="Sections">
      <Link href="/" className="tab active" aria-current="page">
        Daily goals
      </Link>

      <Link href="/expenses" className="tab">
        expenses
      </Link>

      <Link href="/targets" className="tab">
        Targets
      </Link>
    </nav>
  );
}
