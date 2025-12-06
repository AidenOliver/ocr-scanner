"use client";

import { useState, ChangeEvent } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [ocrText, setOcrText] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [status, setStatus] = useState<string>("");

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    setOcrText("");
    setStatus("");
  };

  const handleUpload = async () => {
    if (!file) {
      alert("Please choose an image or PDF first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setIsLoading(true);
    setStatus("Uploading and processing…");

    try {
      const res = await fetch("http://localhost:8000/ocr", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        let message = "Failed OCR request";
        try {
          const errorData = (await res.json()) as { detail?: string };
          if (errorData.detail) message = errorData.detail;
        } catch {
          // ignore JSON parse errors
        }
        throw new Error(message);
      }

      const data = (await res.json()) as { text?: string };
      setOcrText(data.text ?? "");
      setStatus("Done!");
    } catch (err: unknown) {
      console.error(err);
      const message =
        err instanceof Error ? err.message : "Unknown error occurred";
      setStatus(`Error: ${message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!ocrText.trim()) {
      alert("No text to download. Run OCR first.");
      return;
    }

    const element = document.createElement("a");
    const file = new Blob([ocrText], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `ocr_${Date.now()}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "2rem",
        boxSizing: "border-box",
        color: "#e5e7eb",
        fontFamily:
          "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "800px",
          borderRadius: "1.25rem",
          padding: "2rem",
          background: "#020617",
          border: "1px solid rgba(148,163,184,0.3)",
          boxShadow: "0 25px 50px -12px rgba(15,23,42,0.8)",
        }}
      >
        <h1
          style={{
            fontSize: "1.75rem",
            fontWeight: 700,
            marginBottom: "0.5rem",
          }}
        >
          OCR Document Scanner
        </h1>
        <p
          style={{
            fontSize: "0.9rem",
            color: "#9ca3af",
            marginBottom: "1.5rem",
          }}
        >
          Upload an image or PDF. The file is sent to a Python backend which
          converts it into machine-readable text.
        </p>

        <div style={{ marginBottom: "1rem" }}>
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileChange}
            style={{
              display: "block",
              width: "100%",
              cursor: "pointer",
              padding: "0.5rem",
              borderRadius: "0.75rem",
              border: "1px solid rgba(148,163,184,0.5)",
              background: "#020617",
            }}
          />
        </div>

        <button
          onClick={handleUpload}
          disabled={!file || isLoading}
          style={{
            padding: "0.75rem 1.5rem",
            borderRadius: "999px",
            border: "none",
            cursor: isLoading || !file ? "not-allowed" : "pointer",
            opacity: isLoading || !file ? 0.6 : 1,
            background: "linear-gradient(to right, #6366f1, #ec4899)",
            color: "#fff",
            fontWeight: 600,
            marginBottom: "1rem",
          }}
        >
          {isLoading ? "Running OCR…" : "Upload & Run OCR"}
        </button>

        {status && (
          <div
            style={{
              marginBottom: "1rem",
              fontSize: "0.85rem",
              color: "#9ca3af",
            }}
          >
            {status}
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "0.5rem",
          }}
        >
          <h2
            style={{
              fontSize: "1rem",
              fontWeight: 600,
              margin: 0,
            }}
          >
            Recognized Text
          </h2>
          {ocrText && (
            <button
              onClick={handleDownload}
              style={{
                padding: "0.5rem 1rem",
                borderRadius: "0.75rem",
                border: "none",
                cursor: "pointer",
                background: "rgba(99, 102, 241, 0.6)",
                color: "#fff",
                fontWeight: 500,
                fontSize: "0.85rem",
                transition: "background 0.2s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "rgba(99, 102, 241, 0.8)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "rgba(99, 102, 241, 0.6)";
              }}
            >
              ⬇ Download as TXT
            </button>
          )}
        </div>
        <textarea
          value={ocrText}
          onChange={(e) => setOcrText(e.target.value)}
          placeholder="OCR result will appear here…"
          style={{
            width: "100%",
            minHeight: "220px",
            borderRadius: "0.75rem",
            padding: "0.75rem",
            border: "1px solid rgba(148,163,184,0.5)",
            background: "#020617",
            color: "#e5e7eb",
            fontFamily:
              "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
            fontSize: "0.9rem",
            resize: "vertical",
          }}
        />
      </div>
    </div>
  );
}
