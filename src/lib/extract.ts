// Lazy-loaded, browser-only document parsing.
// pdf.js, mammoth, tesseract are injected as <script> tags on first use.

type StatusFn = (msg: string) => void;

const CDN = {
  tesseract: "https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.0.5/tesseract.min.js",
  mammoth: "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js",
  pdfjs: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  pdfWorker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
};

const loaded: Record<string, Promise<void>> = {};

function loadScript(src: string): Promise<void> {
  const existingPromise = loaded[src];
  if (existingPromise) return existingPromise;
  loaded[src] = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-cp-src="${src}"]`) as HTMLScriptElement | null;
    if (existing) {
      if ((existing as any).__cpLoaded) return resolve();
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("load fail: " + src)));
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.setAttribute("data-cp-src", src);
    s.onload = () => {
      (s as any).__cpLoaded = true;
      resolve();
    };
    s.onerror = () => reject(new Error("load fail: " + src));
    document.head.appendChild(s);
  });
  return loaded[src];
}

function ext(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("read fail"));
    r.readAsText(file);
  });
}

function readAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as ArrayBuffer);
    r.onerror = () => reject(new Error("read fail"));
    r.readAsArrayBuffer(file);
  });
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("read fail"));
    r.readAsDataURL(file);
  });
}

export async function extractText(file: File, onStatus?: StatusFn): Promise<string> {
  const e = ext(file.name);
  if (e === "txt") return readAsText(file);

  if (["jpg", "jpeg", "png", "webp"].includes(e)) {
    if (onStatus) onStatus(`READING THE PHOTO / THIS TAKES ~15 SECONDS THE FIRST TIME...`);
    await loadScript(CDN.tesseract);
    const T = (window as any).Tesseract;
    if (!T) throw new Error("tesseract missing");
    const dataUrl = await readAsDataURL(file);
    const res = await T.recognize(dataUrl, "eng");
    return (res?.data?.text as string) || "";
  }

  if (e === "docx") {
    await loadScript(CDN.mammoth);
    const M = (window as any).mammoth;
    if (!M) throw new Error("mammoth missing");
    const buf = await readAsArrayBuffer(file);
    const out = await M.extractRawText({ arrayBuffer: buf });
    return (out?.value as string) || "";
  }

  if (e === "pdf") {
    await loadScript(CDN.pdfjs);
    const pdfjs = (window as any).pdfjsLib;
    if (!pdfjs) throw new Error("pdfjs missing");
    pdfjs.GlobalWorkerOptions.workerSrc = CDN.pdfWorker;
    const buf = await readAsArrayBuffer(file);
    const doc = await pdfjs.getDocument({ data: buf }).promise;
    let text = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const strs = content.items.map((it: any) => it.str);
      text += strs.join(" ") + "\n";
    }
    return text;
  }

  throw new Error("unsupported: " + e);
}

/* ---------- bill analysis ---------- */

const FEE_PHRASES = [
  "late fee", "service fee", "convenience fee", "processing fee",
  "auto-renew", "autorenew", "auto renew",
  "regulatory", "surcharge", "paper statement fee", "annual fee", "amenity fee",
];

export type BillAnalysis = {
  amounts: number[];
  amount: number | null;
  dueDate: string | null;
  flags: string[];
};

export function analyzeBill(text: string): BillAnalysis {
  const amounts: number[] = [];
  const re = /\$\s?\d[\d,]*\.?\d{0,2}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const n = parseFloat(m[0].replace(/[\$,\s]/g, ""));
    if (!isNaN(n) && n > 0 && n < 100000) amounts.push(n);
  }
  const amount = amounts.length ? Math.max(...amounts) : null;

  let dueDate: string | null = null;
  const dm = text.match(
    /due\s*(?:date|by|on)?\s*[:\-]?\s*([A-Za-z]{3,9}\.?\s\d{1,2}(?:,?\s?\d{4})?|\d{1,2}\/\d{1,2}\/?\d{0,4})/i,
  );
  if (dm) dueDate = dm[1].trim();

  const lower = text.toLowerCase();
  const flags = FEE_PHRASES.filter((p) => lower.includes(p));

  return { amounts, amount, dueDate, flags };
}

/* ---------- resume analysis ---------- */

const RESUME_SECTIONS = [
  "experience", "education", "skills", "summary", "projects", "certifications",
];
const BUZZWORDS = [
  "results-driven", "results driven", "team player", "detail-oriented", "detail oriented",
  "synergy", "hardworking", "hard-working", "passionate", "motivated", "dynamic",
  "responsible for", "go-getter", "self-starter", "proven track record",
  "think outside", "fast-paced", "fast paced",
];

export type ResumeAnalysis = {
  wordCount: number;
  bullets: string[];
  sections: string[];
  years: number[];
  buzzwords: string[];
};

export function analyzeResume(text: string): ResumeAnalysis {
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const bullets = text.match(/^\s*[•\-•●\*].*/gm) || [];

  const lower = text.toLowerCase();
  const sections = RESUME_SECTIONS.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(text));

  const yearsSet = new Set<number>();
  const ym = text.match(/20[0-2]\d/g);
  if (ym) for (const y of ym) yearsSet.add(parseInt(y, 10));
  const years = Array.from(yearsSet).sort((a, b) => a - b);

  const buzzwords = BUZZWORDS.filter((b) => lower.includes(b));

  return { wordCount, bullets, sections, years, buzzwords };
}