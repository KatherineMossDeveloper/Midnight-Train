// api/weaviate/status/route.ts
// used by the WeaviateStatus component.
//

import { NextResponse } from "next/server";

const WEAVIATE_URL = process.env.WEAVIATE_URL ?? "http://localhost:8080";

// ************************************************
export async function GET() {
  try {

    // 1. fetch Weaviate info.
    //  'fetch' sends an HTTP request.
    //  '/v1/meta' is provided by Weaviate.
    //  'no-store' means do not send cached data.
    const metaRes = await fetch(`${WEAVIATE_URL}/v1/meta`, {
      cache: "no-store",
    });
    // if there is an HTTP problem, return details.
    if (!metaRes.ok) {
        return NextResponse.json({ ok: false });
    }

    // 2. return status payload
    return NextResponse.json({ ok: true });

  } catch (error) {
      console.error("Weaviate status check failed:", error);
      return NextResponse.json({ ok: false });
  }
}
