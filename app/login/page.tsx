import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { SignInButton } from "@/components/Forms";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/");
  const { error } = await searchParams;
  return (
    <main className="login">
      <div className="card">
        <h1>Nkhuku Books</h1>
        <p>Sign in with the Google account on the team list.</p>
        {error && <p className="note bad">That account could not sign in. Check you picked the right email.</p>}
        <SignInButton />
      </div>
    </main>
  );
}
