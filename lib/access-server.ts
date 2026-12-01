import { cookies } from "next/headers";

import { ACCESS_COOKIE, checkAccess } from "@/lib/access";

/** Has this visitor entered the code? (Server components and route handlers.) */
export async function hasAccess() {
  const jar = await cookies();
  return checkAccess({ cookie: jar.get(ACCESS_COOKIE)?.value });
}
