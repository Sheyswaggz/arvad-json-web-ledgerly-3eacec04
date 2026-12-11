import type { Db } from "../../../server/runtime";

/** Without invitations no email is invited. */
export async function invitedEmail(_db: Db, _email: string, _now: Date): Promise<boolean> {
  return false;
}
