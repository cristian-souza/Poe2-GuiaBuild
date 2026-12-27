"use server";

import { cookies } from "next/headers";
import { signOut } from "@/auth";

export async function signOutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("poe_access_token");
  cookieStore.delete("poe_oauth_state");
  cookieStore.delete("poe_oauth_verifier");
  await signOut({ redirectTo: "/" });
}
