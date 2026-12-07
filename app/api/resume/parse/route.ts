import { NextResponse } from "next/server";
import { requireAuthInLiveMode } from "@/lib/auth/session";
import {
  extractRawTextFromBuffer,
  parseResumeTextToProfile,
  validateResumeFileMeta,
} from "@/lib/parsing/resume-parser";

export async function POST(req: Request) {
  const unauth = await requireAuthInLiveMode();
  if (unauth) return unauth;
  try {
    const formData = await req.formData();
    const entry = formData.get("file");

    if (
      !entry ||
      typeof entry !== "object" ||
      !("arrayBuffer" in entry) ||
      typeof entry.arrayBuffer !== "function"
    ) {
      return NextResponse.json(
        { error: "No resume file found. Upload a PDF, DOCX, or TXT file." },
        { status: 400 }
      );
    }

    const file = entry as File;

    // Validate extension and declared file size BEFORE buffering binary contents into RAM
    const metaCheck = validateResumeFileMeta(file.name, file.type, file.size);
    if (!metaCheck.valid) {
      return NextResponse.json({ error: metaCheck.error }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const validation = validateResumeFileMeta(file.name, file.type, bytes.byteLength, bytes);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const buffer = Buffer.from(arrayBuffer);
    let rawText = "";
    try {
      rawText = await extractRawTextFromBuffer(buffer, validation.fileType);
    } catch (parseErr) {
      return NextResponse.json(
        {
          error: `Could not extract text from ${validation.fileType.toUpperCase()} file: ${
            parseErr instanceof Error ? parseErr.message : "Corrupted or unsupported structure"
          }`,
        },
        { status: 422 }
      );
    }

    if (!rawText.trim()) {
      return NextResponse.json(
        {
          error:
            "The uploaded file contained no readable text. If it is a scanned image PDF, please upload a text-based PDF/DOCX or fill out your profile manually.",
        },
        { status: 422 }
      );
    }

    const parsed = parseResumeTextToProfile(rawText, {
      fileName: file.name,
      fileType: validation.fileType,
      fileSizeBytes: file.size,
    });

    return NextResponse.json({ parsed });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Unexpected error while parsing resume",
      },
      { status: 500 }
    );
  }
}
