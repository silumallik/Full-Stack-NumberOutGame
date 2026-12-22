"use client";

import Link from "next/link";
import { SignInButton, SignUpButton, UserButton, useAuth, useUser } from "@clerk/nextjs";
import { useAuthEnabled } from "@/components/AuthProvider";
import { ArrowRight } from "lucide-react";

function UserIdentity() {
  const { user } = useUser();
  return <div className="flex items-center gap-3">
    <Link href="/dashboard" className="hidden text-sm font-bold sm:inline">{user?.firstName || "Player"}</Link>
    <UserButton />
  </div>;
}

function SignedOutActions() {
  return <>
    <SignInButton mode="modal"><button className="btn btn-quiet">Sign in</button></SignInButton>
    <SignUpButton mode="modal"><button className="btn btn-blue !py-2 !text-sm">Create account <ArrowRight size={15} /></button></SignUpButton>
  </>;
}

function ConfiguredAuthControls() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <>
    <Link href="/sign-in" className="btn btn-quiet">Sign in</Link>
    <Link href="/sign-up" className="btn btn-blue !py-2 !text-sm">Create account <ArrowRight size={15} /></Link>
  </>;
  return isSignedIn ? <UserIdentity /> : <SignedOutActions />;
}

export default function AuthControls() {
  const configured = useAuthEnabled();
  if (!configured) return <>
    <Link href="/sign-in" className="btn btn-quiet">Sign in</Link>
    <Link href="/sign-up" className="btn btn-blue !py-2 !text-sm">Create account <ArrowRight size={15} /></Link>
  </>;
  return <ConfiguredAuthControls />;
}
