import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAuthed = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  const isLogin = pathname === "/login";
  const isMobile = /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile/i.test(
    req.headers.get("user-agent") ?? "",
  );

  // Chưa đăng nhập -> ép về /login (trừ chính trang login)
  if (!isAuthed && !isLogin) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Đã đăng nhập mà còn vào /login -> về trang chủ
  if (isAuthed && isLogin) {
    const url = req.nextUrl.clone();
    url.pathname = isMobile ? "/notes" : "/";
    return NextResponse.redirect(url);
  }

  // The landing page is desktop-only. Mobile devices enter notes directly.
  if (isAuthed && pathname === "/" && isMobile) {
    const url = req.nextUrl.clone();
    url.pathname = "/notes";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Bảo vệ mọi route trừ tài nguyên tĩnh và file đã upload
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon|uploads).*)"],
};
