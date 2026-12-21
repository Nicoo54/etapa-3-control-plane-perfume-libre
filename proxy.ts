import { clerkClient, clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

interface MetadataClaims {
  rol?: string;
}

export default clerkMiddleware(async (auth, req) => {
  const { userId, sessionClaims, redirectToSignIn } = await auth();

  if (!userId) {
    return redirectToSignIn();
  }

  let rol =
    (sessionClaims?.metadata as MetadataClaims | undefined)?.rol ??
    (sessionClaims as MetadataClaims | undefined)?.rol;

  if (!rol) {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    rol = (user.publicMetadata as MetadataClaims | undefined)?.rol;
  }

  if (rol !== "ADMIN" && req.nextUrl.pathname !== "/unauthorized") {
    const unauthorizedUrl = new URL("/unauthorized", req.url);
    return NextResponse.redirect(unauthorizedUrl);
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
