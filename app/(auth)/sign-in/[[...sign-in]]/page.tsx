import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { Film } from "lucide-react";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[#FAFAFA] dark:bg-[#09090B]">
      <Link href="/" className="flex items-center gap-2.5 mb-8">
        <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
          <Film className="w-4 h-4" />
        </span>
        <span className="font-semibold tracking-tight text-lg">Nebula Vault</span>
      </Link>
      <SignIn />
    </div>
  );
}
