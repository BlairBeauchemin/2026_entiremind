import { type NextRequest } from "next/server";
import { rememberAdSource } from "@/lib/ad-source";
import { updateSession } from "@/lib/supabase/proxy";

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);
  rememberAdSource(request, response);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
