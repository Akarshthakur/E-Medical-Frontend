// Stores uploaded files for demo mode in IndexedDB,
// a small database inside the browser that can hold big files.
function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("emedical-files", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function run(mode, work) {
  const database = await open();
  return new Promise((resolve, reject) => {
    const request = work(database.transaction("files", mode).objectStore("files"));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export const putFile = (key, file) => run("readwrite", (store) => store.put(file, key));
export const getFile = (key) => run("readonly", (store) => store.get(key));
export const clearFiles = () => run("readwrite", (store) => store.clear());

// Builds a tiny one-page PDF, used for the sample lab report
export function samplePdf(lines) {
  const text = lines
    .map((line, i) => `BT /F1 ${i === 0 ? 18 : 12} Tf 60 ${770 - i * 26} Td (${line.replace(/[()\\]/g, "")}) Tj ET`)
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const start = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return start;
  });
  const table = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("")}`;
  pdf += `trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}
