import { readImage } from "@/server/uploads";
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const buf = await readImage((await params).path);
  if (!buf) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
}
