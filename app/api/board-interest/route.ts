import { NextResponse } from "next/server";

const ALLOWED_RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
]);

const MAX_RESUME_BYTES = 4 * 1024 * 1024;

type BoardPayload = {
  name: string;
  email: string;
  universityEmail: string;
  major: string;
  year: string;
  graduatingYear: string;
  linkedin?: string;
  hoursPerWeek: string;
  positionInterest: string;
  whyBoard: string;
  experience: string;
  ideas?: string;
  additionalNotes?: string;
  resumeFileName?: string;
  resumeMimeType?: string;
  resumeBase64?: string;
};

function isValidResumeExtension(fileName: string) {
  const ext = fileName.split(".").pop()?.toLowerCase();
  return ext === "pdf" || ext === "doc" || ext === "docx";
}

function isBoardPayload(body: Record<string, unknown>): body is BoardPayload {
  if (
    typeof body.name !== "string" ||
    body.name.trim().length === 0 ||
    typeof body.email !== "string" ||
    body.email.trim().length === 0 ||
    typeof body.universityEmail !== "string" ||
    body.universityEmail.trim().length === 0 ||
    typeof body.major !== "string" ||
    body.major.trim().length === 0 ||
    typeof body.year !== "string" ||
    body.year.trim().length === 0 ||
    typeof body.graduatingYear !== "string" ||
    body.graduatingYear.trim().length === 0 ||
    typeof body.hoursPerWeek !== "string" ||
    body.hoursPerWeek.trim().length === 0 ||
    typeof body.positionInterest !== "string" ||
    body.positionInterest.trim().length === 0 ||
    typeof body.whyBoard !== "string" ||
    body.whyBoard.trim().length === 0 ||
    typeof body.experience !== "string" ||
    body.experience.trim().length === 0
  ) {
    return false;
  }

  if (body.resumeFileName && typeof body.resumeFileName === "string" && body.resumeFileName.trim().length > 0) {
    if (!isValidResumeExtension(body.resumeFileName)) {
      return false;
    }

    const mime = typeof body.resumeMimeType === "string" ? body.resumeMimeType.trim() : "";
    if (mime && !ALLOWED_RESUME_MIME_TYPES.has(mime)) {
      return false;
    }

    if (typeof body.resumeBase64 === "string" && body.resumeBase64.length > 0) {
      const estimatedBytes = Math.floor((body.resumeBase64.length * 3) / 4);
      if (estimatedBytes > MAX_RESUME_BYTES) {
        return false;
      }
    }
  }

  return true;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;

  if (!isBoardPayload(data)) {
    return NextResponse.json(
      { error: "Please fill in all required fields." },
      { status: 400 }
    );
  }

  const scriptUrl = process.env.GOOGLE_BOARD_FORM_SCRIPT_URL || process.env.GOOGLE_FORM_SCRIPT_URL;

  if (!scriptUrl) {
    return NextResponse.json(
      {
        error:
          "Form backend is not configured yet. Add GOOGLE_BOARD_FORM_SCRIPT_URL to your environment.",
      },
      { status: 503 }
    );
  }

  const submittedAt = new Date().toISOString();
  const source = "mtc-osu-board";

  const payload = {
    applicantType: "board" as const,
    submittedAt,
    source,
    name: data.name.trim(),
    email: data.email.trim(),
    universityEmail: data.universityEmail.trim(),
    major: data.major.trim(),
    year: data.year.trim(),
    graduatingYear: data.graduatingYear.trim(),
    linkedin: data.linkedin?.trim() ?? "",
    hoursPerWeek: data.hoursPerWeek.trim(),
    positionInterest: data.positionInterest.trim(),
    whyBoard: data.whyBoard.trim(),
    experience: data.experience.trim(),
    ideas: data.ideas?.trim() ?? "",
    additionalNotes: data.additionalNotes?.trim() ?? "",
    resumeFileName: data.resumeFileName?.trim() ?? "",
    resumeMimeType: data.resumeMimeType?.trim() ?? "",
    resumeBase64: data.resumeBase64?.trim() ?? "",
  };

  try {
    const response = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const result = await response.json().catch(() => null);

    if (!response.ok || !result?.success) {
      throw new Error(result?.error ?? "Submission failed.");
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Board application form error:", error);
    return NextResponse.json(
      {
        error:
          "Something went wrong. Please try again or email ohiostatemtc@gmail.com.",
      },
      { status: 502 }
    );
  }
}
