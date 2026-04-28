import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

function getExtensionFromMimeType(mimeType: string) {
  if (mimeType.includes("mp4")) {
    return "mp4";
  }

  if (mimeType.includes("webm")) {
    return "webm";
  }

  return "bin";
}

function createSafeFileName(mimeType: string) {
  const extension = getExtensionFromMimeType(mimeType);
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const random = crypto.randomUUID();

  return `video-${timestamp}-${random}.${extension}`;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const video = formData.get("video");

    if (!(video instanceof File)) {
      return Response.json(
        {
          success: false,
          error: "Video file is required",
        },
        {
          status: 400,
        },
      );
    }

    if (!video.type.startsWith("video/")) {
      return Response.json(
        {
          success: false,
          error: "Only video files are allowed",
        },
        {
          status: 400,
        },
      );
    }

    if (video.size > MAX_FILE_SIZE) {
      return Response.json(
        {
          success: false,
          error: "File is too large",
        },
        {
          status: 400,
        },
      );
    }

    const uploadsDir = path.join(process.cwd(), "uploads");

    await mkdir(uploadsDir, {
      recursive: true,
    });

    const bytes = await video.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const filename = createSafeFileName(video.type);
    const filePath = path.join(uploadsDir, filename);

    await writeFile(filePath, buffer);

    return Response.json({
      success: true,
      filename,
      url: `/uploads/${filename}`,
    });
  } catch {
    return Response.json(
      {
        success: false,
        error: "Upload failed",
      },
      {
        status: 500,
      },
    );
  }
}
