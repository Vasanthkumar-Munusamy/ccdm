import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/config/api";

export const maxDuration = 60;

const ALLOWED_ROOTS = new Set(["qa", "common-qa", "christian-qa", "articles", "pictures"]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  if (!path || path.length === 0 || !ALLOWED_ROOTS.has(path[0])) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const upstreamUrl = `${API_BASE_URL}/api/${path.join("/")}${req.nextUrl.search}`;

  try {
    const res = await fetch(upstreamUrl, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(55000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Upstream error" },
        {
          status: res.status,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const bodyText = await res.text();
    return new NextResponse(bodyText, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=20, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Backend waking up or unreachable" },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
