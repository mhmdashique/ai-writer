import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: import("next/server").NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/app/:path*", "/login"],
};
