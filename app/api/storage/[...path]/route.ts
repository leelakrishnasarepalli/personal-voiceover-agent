import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { storageDir } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const params = await context.params;
  const relativePath = params.path.join("/");
  const safePath = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const filePath = path.join(storageDir, safePath);

  if (!filePath.startsWith(storageDir)) {
    return NextResponse.json({ error: "Invalid storage path." }, { status: 400 });
  }

  const bytes = await fs.readFile(filePath);
  const contentType = filePath.endsWith(".mp3")
    ? "audio/mpeg"
    : filePath.endsWith(".m4a")
      ? "audio/mp4"
      : filePath.endsWith(".mp4")
        ? "video/mp4"
        : filePath.endsWith(".zip")
          ? "application/zip"
          : "text/plain; charset=utf-8";
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${path.basename(filePath)}"`
    }
  });
}
