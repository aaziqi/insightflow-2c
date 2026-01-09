import { NextResponse, type NextRequest } from "next/server";

const protectedPrefixes = ["/dashboard", "/radar", "/intel-entry", "/report-view", "/settings", "/daily-digest"];

export function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const isProtected = protectedPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get("if_session")?.value;
  if (token) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/welcome";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/radar/:path*", "/intel-entry/:path*", "/report-view/:path*", "/settings/:path*", "/daily-digest/:path*"],
};

