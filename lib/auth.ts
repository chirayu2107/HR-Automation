import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getUserByEmail, createUser, updateUserGoogleToken } from "./db";

const secret = process.env.NEXTAUTH_SECRET || "dev-secret-change-in-production";

export const authConfig: NextAuthOptions = {
  secret,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          scope: [
            "openid",
            "email",
            "profile",
            "https://www.googleapis.com/auth/gmail.readonly",
            "https://www.googleapis.com/auth/gmail.send",
            "https://www.googleapis.com/auth/gmail.modify",
            "https://www.googleapis.com/auth/spreadsheets",
          ].join(" "),
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
    CredentialsProvider({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const user = await getUserByEmail(credentials.email as string);
          if (
            !user ||
            !user.password_hash ||
            !bcrypt.compareSync(credentials.password as string, user.password_hash)
          ) {
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        let dbUser = await getUserByEmail(user.email!);

        if (!dbUser) {
          dbUser = await createUser({
            email: user.email!,
            name: user.name || "",
            googleId: account?.provider === "google" ? (profile as any)?.sub : undefined,
          });
        }
        if (account?.provider === "google" && account.refresh_token) {
          await updateUserGoogleToken(dbUser.id, account.refresh_token);
        }
        return true;
      } catch (error) {
        console.error("Sign in error:", error);
        return true;
      }
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
      }
      if (account?.provider === "google") {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.accessTokenExpires = account.expires_at ? account.expires_at * 1000 : undefined;
      }
      
      // Safety check: If we have an email but no ID, fetch it from DB
      if (token.email && !token.id) {
        const dbUser = await getUserByEmail(token.email);
        if (dbUser) token.id = dbUser.id;
      }
      
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
      }
      (session as any).accessToken = token.accessToken;
      (session as any).refreshToken = token.refreshToken;
      return session;
    },
  },
};
