# main.py
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pdf2image import convert_from_bytes
import pytesseract
import io

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",   # Next.js dev
        "http://localhost:3001",   # Next.js dev (alternate)
        "http://localhost:5173",   # Vite dev
        "http://localhost:8000",   # Python/other services
        "http://localhost:8080",   # Common dev port
        # "https://yourdomain.com",  # add prod domains here
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def ocr_image(image: Image.Image, lang: str = "eng") -> str:
    """Run OCR on a single PIL image."""
    return pytesseract.image_to_string(image, lang=lang)


def is_valid_image(file_bytes: bytes) -> bool:
    """
    Detect if bytes represent a valid image using Pillow.
    Returns True if Pillow can open it as an image, False otherwise.
    Replaces deprecated imghdr.what().
    """
    try:
        Image.open(io.BytesIO(file_bytes))
        return True
    except Exception:
        return False


@app.post("/ocr")
async def ocr_file(file: UploadFile = File(...)):
    """
    Accepts:
      - Image files (PNG/JPEG)
      - PDF files (multi-page supported)
    Returns recognized text.
    """
    content_type = file.content_type

    # Read file bytes
    contents = await file.read()

    # Handle PDFs
    if content_type == "application/pdf" or (file.filename and file.filename.lower().endswith(".pdf")):
        try:
            # For Windows, you might need: convert_from_bytes(contents, poppler_path=r"C:\path\to\poppler\bin")
            images = convert_from_bytes(contents)

            if not images:
                raise HTTPException(status_code=400, detail="No pages found in PDF.")

            all_text_parts = []

            for idx, page_image in enumerate(images, start=1):
                page_text = ocr_image(page_image, lang="eng").strip()
                all_text_parts.append(f"--- Page {idx} ---\n{page_text}")

            full_text = "\n\n".join(all_text_parts)
            return {"text": full_text}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"OCR on PDF failed: {e}")

    # Handle image files (PNG/JPEG/etc.)
    # Fallback: detect image type using Pillow if content-type is vague
    is_image = (
        content_type.startswith("image/")
        if content_type
        else is_valid_image(contents)
    )

    if not is_image:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Upload a PDF or image (PNG/JPEG).",
        )

    try:
        image = Image.open(io.BytesIO(contents))
        text = ocr_image(image, lang="eng")

        return {"text": text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR on image failed: {e}")
