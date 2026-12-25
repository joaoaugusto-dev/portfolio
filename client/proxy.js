import { NextResponse } from "next/server";

// Nome interno da rota (app/estudio). A URL pública vem de NEXT_PUBLIC_ADMIN_PATH.
const INTERNAL = "estudio";

export function proxy(req) {
  const adminPath = (process.env.NEXT_PUBLIC_ADMIN_PATH || INTERNAL).replace(/^\/+|\/+$/g, "");
  const { pathname } = req.nextUrl;

  // Com caminho próprio configurado, o nome interno deixa de responder.
  if (adminPath !== INTERNAL && (pathname === `/${INTERNAL}` || pathname.startsWith(`/${INTERNAL}/`))) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (pathname === `/${adminPath}` || pathname.startsWith(`/${adminPath}/`)) {
    const rest = pathname.slice(`/${adminPath}`.length);
    return NextResponse.rewrite(new URL(`/${INTERNAL}${rest}`, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
