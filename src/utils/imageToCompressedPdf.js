const encoder = new TextEncoder();

function encodeAscii(str) {
  return encoder.encode(str);
}

function concatUint8Arrays(arrays) {
  const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

function uint8ToBase64(bytes) {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk);
  }
  return btoa(binary);
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Envuelve bytes JPEG crudos dentro de un PDF 1.4 mínimo usando /Filter /DCTDecode.
 * Agrega menos de 1 KB de overhead sin recomprimir la imagen.
 */
export function buildPdfFromJpegBytes(jpegBytes, imgWidth, imgHeight) {
  // Ajustar página al aspecto de la imagen dentro de un tamaño estándar (máx. 595x842 pt)
  const maxPageW = 595.28;
  const maxPageH = 841.89;
  const scale = Math.min(maxPageW / imgWidth, maxPageH / imgHeight, 1);
  const pageW = Number((imgWidth * scale).toFixed(2));
  const pageH = Number((imgHeight * scale).toFixed(2));

  const chunks = [];
  const offsets = [0]; // objeto 0 libre
  let currentOffset = 0;

  const pushBytes = (arr) => {
    chunks.push(arr);
    currentOffset += arr.length;
  };

  const pushStr = (str) => {
    pushBytes(encodeAscii(str));
  };

  const beginObj = (num) => {
    offsets[num] = currentOffset;
    pushStr(`${num} 0 obj\n`);
  };

  // Encabezado PDF 1.4 con marca binaria
  pushBytes(
    new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xff, 0xff,
      0xff, 0xff, 0x0a,
    ])
  );

  // 1: Catalog
  beginObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  beginObj(2);
  pushStr("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 3: Page
  beginObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (JPEG directo vía DCTDecode)
  beginObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr("\nendstream\nendobj\n");

  // 5: Content stream
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encodeAscii(contentStream);
  beginObj(5);
  pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr("endstream\nendobj\n");

  // Tabla xref
  const xrefOffset = currentOffset;
  pushStr("xref\n0 6\n");
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i <= 5; i++) {
    const padded = String(offsets[i]).padStart(10, "0");
    pushStr(`${padded} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  return concatUint8Arrays(chunks);
}

async function loadImageSource(file) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close?.(),
      };
    } catch {
      // Fallback a HTMLImageElement
    }
  }

  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

/**
 * Redimensiona y comprime una imagen (PNG/JPG) a JPEG optimizado y la empaqueta
 * en un archivo PDF 1.4 lo más ligero posible, conservando legibilidad del odómetro.
 */
export async function convertImageFileToCompressedPdf(
  file,
  { maxDimension = 1200, initialQuality = 0.62, maxTargetBytes = 180 * 1024 } = {}
) {
  const loaded = await loadImageSource(file);

  try {
    const { source, width: origW, height: origH } = loaded;
    const ratio = Math.min(1, maxDimension / Math.max(origW, origH));
    const targetW = Math.max(1, Math.round(origW * ratio));
    const targetH = Math.max(1, Math.round(origH * ratio));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    // Fondo blanco para evitar fondos negros si el origen es PNG con transparencia
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, targetW, targetH);

    let jpegDataUrl = canvas.toDataURL("image/jpeg", initialQuality);
    let jpegBytes = dataUrlToUint8Array(jpegDataUrl);

    // Compresión adaptativa adicional si sigue pesando más del objetivo
    if (jpegBytes.length > maxTargetBytes) {
      jpegDataUrl = canvas.toDataURL("image/jpeg", 0.48);
      jpegBytes = dataUrlToUint8Array(jpegDataUrl);
    }
    if (jpegBytes.length > 260 * 1024) {
      jpegDataUrl = canvas.toDataURL("image/jpeg", 0.38);
      jpegBytes = dataUrlToUint8Array(jpegDataUrl);
    }

    const pdfBytes = buildPdfFromJpegBytes(jpegBytes, targetW, targetH);
    const pdfBase64 = uint8ToBase64(pdfBytes);

    return {
      pdfDataUrl: `data:application/pdf;base64,${pdfBase64}`,
      previewDataUrl: jpegDataUrl,
      sizeBytes: pdfBytes.length,
      originalSizeBytes: file.size || 0,
      width: targetW,
      height: targetH,
    };
  } finally {
    loaded.cleanup();
  }
}

export function isPdfSource(urlOrData) {
  if (!urlOrData || typeof urlOrData !== "string") return false;
  return (
    /^data:application\/pdf/i.test(urlOrData) ||
    /\.pdf(\?.*)?$/i.test(urlOrData.trim())
  );
}
