import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    providers: {
      ai: Boolean(process.env.GEMINI_API_KEY),
      map: {
        webService: Boolean(process.env.AMAP_WEB_KEY || process.env.AMAP_SERVER_KEY),
        placeSearch: Boolean(process.env.AMAP_WEB_KEY || process.env.AMAP_SERVER_KEY),
        jsSdk: Boolean(
          process.env.NEXT_PUBLIC_AMAP_JS_KEY && process.env.NEXT_PUBLIC_AMAP_SECURITY_CODE,
        ),
      },
      database: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
      ),
    },
  });
}
