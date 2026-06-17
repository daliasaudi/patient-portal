"""OCR pipeline: PaddleOCR (PP-OCR) for images and scanned PDFs; pypdf for text PDFs."""

from __future__ import annotations

import os
import tempfile
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Tuple

# Windows/CPU: avoid Paddle 3.3 + oneDNN PIR crash (must run before paddle import).
os.environ.setdefault("FLAGS_enable_pir_api", "0")
os.environ.setdefault("FLAGS_use_mkldnn", "0")
os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")

from lab_parser import average_confidence, overall_ocr_status, parse_lab_text

try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None  # type: ignore

try:
    import pypdfium2 as pdfium
except ImportError:
    pdfium = None  # type: ignore

try:
    from paddleocr import PaddleOCR
except ImportError:
    PaddleOCR = None  # type: ignore


@lru_cache(maxsize=1)
def _get_paddle_ocr() -> Any:
    if PaddleOCR is None:
        raise RuntimeError(
            "paddleocr is not installed. Run: pip install paddlepaddle paddleocr"
        )
    return PaddleOCR(
        use_doc_orientation_classify=False,
        use_doc_unwarping=False,
        use_textline_orientation=False,
        enable_mkldnn=False,
    )


def _rec_texts_from_result(res: Any) -> List[str]:
    payload = getattr(res, "json", None)
    if isinstance(payload, dict):
        inner = payload.get("res", payload)
        texts = inner.get("rec_texts") if isinstance(inner, dict) else None
        if texts:
            return [str(t).strip() for t in texts if str(t).strip()]

    if isinstance(res, dict):
        inner = res.get("res", res)
        texts = inner.get("rec_texts") if isinstance(inner, dict) else None
        if texts:
            return [str(t).strip() for t in texts if str(t).strip()]

    return []


def _paddle_lines_from_image(file_path: Path) -> Tuple[str, str]:
    ocr = _get_paddle_ocr()
    results = ocr.predict(input=str(file_path))
    lines: List[str] = []
    for res in results or []:
        lines.extend(_rec_texts_from_result(res))
    text = "\n".join(lines)
    if text.strip():
        return text, "paddleocr"
    return "", "paddleocr_empty"


def _paddle_lines_from_pdf(file_path: Path, max_pages: int = 5) -> Tuple[str, str]:
    if pdfium is None:
        return "", "paddleocr_pdfium_unavailable"

    tmp_paths: List[Path] = []
    try:
        doc = pdfium.PdfDocument(str(file_path))
        page_count = min(len(doc), max_pages)
        for index in range(page_count):
            page = doc[index]
            bitmap = page.render(scale=2)
            pil_image = bitmap.to_pil()
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
                pil_image.save(tmp.name, format="PNG")
                tmp_paths.append(Path(tmp.name))

        chunks: List[str] = []
        for page_path in tmp_paths:
            text, _ = _paddle_lines_from_image(page_path)
            if text.strip():
                chunks.append(text)
        combined = "\n".join(chunks)
        if combined.strip():
            return combined, "paddleocr_pdf"
        return "", "paddleocr_pdf_empty"
    finally:
        for page_path in tmp_paths:
            try:
                page_path.unlink(missing_ok=True)
            except OSError:
                pass


def _extract_text_pdf(file_path: Path) -> Tuple[str, str]:
    if PdfReader is None:
        return "", "pypdf_unavailable"
    reader = PdfReader(str(file_path))
    chunks = []
    for page in reader.pages[:5]:
        text = page.extract_text() or ""
        chunks.append(text)
    text = "\n".join(chunks)
    if text.strip():
        return text, "pypdf"
    return _paddle_lines_from_pdf(file_path)


def _extract_text_image(file_path: Path) -> Tuple[str, str]:
    if PaddleOCR is None:
        return "", "paddleocr_unavailable"
    try:
        return _paddle_lines_from_image(file_path)
    except Exception as exc:
        return "", f"paddleocr_error:{type(exc).__name__}"


def extract_text_from_file(file_path: Path, file_type: str) -> Tuple[str, str]:
    """Returns (raw_text, engine_name)."""
    ft = file_type.lower()
    if ft == "pdf":
        return _extract_text_pdf(file_path)
    if ft in ("jpeg", "jpg", "png"):
        return _extract_text_image(file_path)
    return "", "unsupported"


def process_lab_file(file_path: Path, file_type: str) -> Dict[str, Any]:
    raw_text, engine = extract_text_from_file(file_path, file_type)
    extracted = parse_lab_text(raw_text)
    status = overall_ocr_status(extracted)

    if not raw_text.strip() and status == "failed":
        status = "partial"

    return {
        "ocr_status": status,
        "ocr_raw_output": {
            "engine": engine,
            "text_preview": raw_text[:4000] if raw_text else "",
            "char_count": len(raw_text),
        },
        "ocr_extracted_values": extracted,
        "ocr_confidence_score": average_confidence(extracted),
    }
