import { getServerSession, type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

export type User = { name: string; email: string };

/** Parsed from ALLOWED_USERS="Name:email,Name:email" */
function allowed(): User[] {
  return (process.env.ALLOWED_USERS ?? "")
    .split(",")
    .map((pair) => {
      const [name, email] = pair.split(":").map((s) => s?.trim());
      return { name, email: email?.toLowerCase() };
    })
    .filter((u): u is User => Boolean(u.name && u.email));
}

const find = (email?: string | null) =>
  allowed().find((u) => u.email === email?.toLowerCase());

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  callbacks: {
    signIn: ({ profile }) =>
      Boolean((profile as { email_verified?: boolean })?.email_verified && find(profile?.email)),
  },
  pages: { signIn: "/login", error: "/login" },
};

/** Re-checks the list on every request, so removing someone takes effect at once. */
export async function currentUser(): Promise<User | null> {
  const session = await getServerSession(authOptions);
  return find(session?.user?.email) ?? null;
}
