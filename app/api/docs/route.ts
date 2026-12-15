import { NextRequest, NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const spec = {
    openapi: "3.1.0",
    info: { title: "INU ID API", version: "1.0.0", description: "Injibara University Student ID Management API" },
    servers: [{ url: getAppUrl() }],
    paths: {
      "/api/auth/login": { post: { summary: "Authenticate staff or student", security: ["csrf"] } },
      "/api/students": { post: { summary: "Register student" }, get: { summary: "List students" } },
      "/api/photos/upload": { post: { summary: "Upload and submit student photo" } },
      "/api/verify/{token}": { get: { summary: "Verify a signed ID token", parameters: [{ name: "token", in: "path", required: true, schema: { type: "string" } }] } },
      "/api/verify/manual": { post: { summary: "Authenticated manual verification" } },
      "/api/cards/export": { post: { summary: "Export card PNG/PDF or batch PDF" } },
      "/api/replacements/{id}/review": { post: { summary: "Approve or reject replacement" } },
      "/api/admin/overview": { get: { summary: "Admin dashboard metrics" } },
    },
  };
  if ((request.headers.get("accept") ?? "").includes("text/html")) {
    const endpoints = Object.entries(spec.paths).map(([path, methods]) =>
      `<li><code>${path}</code><span>${Object.entries(methods).map(([method, detail]) => `${method.toUpperCase()} ${(detail as { summary?: string }).summary ?? ""}`).join(" · ")}</span></li>`
    ).join("");
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>INU ID API Docs</title><style>body{font-family:system-ui;background:#f7faf8;color:#18372a;margin:0;padding:32px}main{max-width:900px;margin:auto}li{border:1px solid #dbe8df;border-radius:12px;padding:14px;margin:10px 0;list-style:none}code{display:block;font-weight:800}span{display:block;margin-top:6px;color:#557064;font-size:14px}</style></head><body><main><h1>INU ID OpenAPI 3.1</h1><p>Machine-readable specification: <a href="/api/docs">/api/docs</a></p><ul>${endpoints}</ul></main></body></html>`;
    return new NextResponse(html, { headers: { "Content-Type": "text/html", "Cache-Control": "no-store" } });
  }
  return NextResponse.json(spec, { headers: { "Cache-Control": "no-store" } });
}
