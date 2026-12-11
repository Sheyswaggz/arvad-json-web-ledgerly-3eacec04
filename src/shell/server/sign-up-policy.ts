import { AUTH } from "../../generated/config";
import { invitedEmail } from "../facets/invites/server/sign-up";
import type { Db } from "./runtime";

/** Whether the sign-up policy lets this email create an account: public anyone, invite a pending invitation's email, off no one. */
export async function mayCreateUser(
  db: Db,
  email: string,
  now: Date,
  policy: (typeof AUTH)["signUp"] = AUTH.signUp,
): Promise<boolean> {
  return policy === "public" || (policy === "invite" && (await invitedEmail(db, email, now)));
}
