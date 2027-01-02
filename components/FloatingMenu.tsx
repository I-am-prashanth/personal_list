
"use client";

import Link from "next/link";
import { UserRound, House } from "lucide-react";
import { usePathname } from "next/navigation";

export default function FloatingMenu() {
  const pathname = usePathname();

  const isPersonalPage = pathname === "/personal";

  return (
    <div className="fixed bottom-10 right-10 z-[99999]">
      <Link
        href={isPersonalPage ? "/" : "/personal"}
        aria-label={isPersonalPage ? "Go to home" : "Open personal profile"}
        className="flex h-16 w-16 items-center justify-center rounded-full border border-slate-900 bg-[#FF3D9A] text-white shadow-xl transition hover:border-blue-500 hover:bg-slate-800"
      >
        {isPersonalPage ? (
          <House size={24} strokeWidth={2} />
        ) : (
          <UserRound size={24} strokeWidth={2} />
        )}
      </Link>
    </div>
  );
}
