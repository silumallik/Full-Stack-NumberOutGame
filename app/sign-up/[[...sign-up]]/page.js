import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { hasClerkConfig } from "@/lib/clerk-config";

export default function SignUpPage() {
  if (!hasClerkConfig()) return <main className="auth-page"><div className="setup-panel"><h3>Set up Clerk first</h3><p>Add a matching publishable and secret key from the same Clerk instance to <code>.env.local</code>, then restart the app.</p><Link className="text-link" href="/">Back home</Link></div></main>;
  return <main className="auth-page"><SignUp routing="path" path="/sign-up" /></main>;
}
