"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  Shield,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ParsedResumeResult } from "@/types";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = [".pdf", ".docx", ".txt"];

export function ResumeUploader({
  onParsed,
}: {
  onParsed: (result: ParsedResumeResult) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedResumeResult | null>(null);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);

    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXTS.some((ext) => lower.endsWith(ext))) {
      setError("Unsupported file type. Upload a .pdf, .docx, or .txt resume.");
      return;
    }
    if (file.size === 0) {
      setError("Selected file is empty (0 bytes).");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(
        `File exceeds 5 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`
      );
      return;
    }

    setParsing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/resume/parse", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not extract data from resume.");
        return;
      }
      setParsedResult(data.parsed);
      onParsed(data.parsed);
    } catch {
      setError("Network error while parsing resume.");
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-6 text-center transition-colors hover:border-blue-400">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {parsing ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Upload className="h-6 w-6" />
          )}
        </div>

        <h3 className="mt-3 text-sm font-semibold text-slate-900">
          {parsing ? "Extracting text & structured facts..." : "Upload your resume (PDF, DOCX, or TXT)"}
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          Max size 5 MB. Text is parsed locally on the server without sending your CV to external LLM APIs.
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={parsing}
            onClick={() => inputRef.current?.click()}
          >
            <FileText className="h-4 w-4" />
            Choose resume file
          </Button>
        </div>

        <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
          <Shield className="h-3.5 w-3.5 text-emerald-700" />
          Uncertain extractions are flagged for manual review before saving.
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Resume parsing failed</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {parsedResult && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              <span className="text-sm font-semibold text-slate-900">
                Extracted from {parsedResult.fileName}
              </span>
            </div>
            <Badge variant="outline">
              {parsedResult.charCount.toLocaleString()} characters ({parsedResult.fileType.toUpperCase()})
            </Badge>
          </div>

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-500">Candidate Name</span>
                <Badge variant={parsedResult.fullName.uncertain ? "warning" : "success"}>
                  {parsedResult.fullName.uncertain ? "Review needed" : "Detected"}
                </Badge>
              </div>
              <p className="mt-1 font-semibold text-slate-900">
                {parsedResult.fullName.value || "Not reliably detected"}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-500">University</span>
                <Badge variant={parsedResult.university.uncertain ? "warning" : "success"}>
                  {parsedResult.university.uncertain ? "Review needed" : "Detected"}
                </Badge>
              </div>
              <p className="mt-1 font-semibold text-slate-900">
                {parsedResult.university.value || "Not reliably detected"}
              </p>
            </div>
          </div>

          {parsedResult.warnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold">Parser verification notes:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {parsedResult.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-slate-600">
            Extracted fields have been pre-filled below. Inspect and correct any uncertain values before saving.
          </p>
        </div>
      )}
    </div>
  );
}
