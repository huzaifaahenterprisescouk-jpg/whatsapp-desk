// Bulk "PDFs by PO": for the selected conversations, find each PDF attachment, read the PO number written INSIDE the PDF,
// and give back the list of files named after that PO (411147.pdf ...). If the PDF has no readable PO, the PO in the mail subject
// is used, then the original file name. Duplicate POs get " (2)", " (3)" so nothing is overwritten.
const fs = require('fs');
const inbox = require('./inbox');
const pdftext = require('./pdftext');
const xlsx = require('./xlsx');   // its small zip reader also opens .zip attachments
const isZipFile = f => /\.zip$/i.test(f.name || '') || /zip/i.test(f.type || '');
const zipPdfs = buf => { const z = xlsx.readZip(buf), out = []; for (const n of Object.keys(z)) { if (/\/$/.test(n) || /(^|\/)(__MACOSX|\.)/.test(n) || !/\.pdf$/i.test(n)) continue; out.push({ entry: n, read: z[n] }); } return out; };

const isPdf = f => /\.pdf$/i.test(f.name || '') || /pdf/i.test(f.type || '');
const clean = s => String(s || '').replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

// Patterns, most specific first. A PO number is 5+ digits (optionally with letters/dashes such as 4500-123456).
const NUM = '([A-Z]{0,4}(?:[-/][A-Z]{1,6})*[-/]?\\d[\\dA-Z\\-/]{3,20})';
const PATTERNS = [
  new RegExp('purchase\\s*order\\s*(?:no\\.?|number|num\\.?|#)?\\s*[:.\\-#]*\\s*' + NUM, 'i'),
  new RegExp('\\bP\\.?\\s?O\\.?\\s*(?:no\\.?|number|num\\.?|#)\\s*[:.\\-#]*\\s*' + NUM, 'i'),
  new RegExp('\\bPO\\s*[:#-]\\s*' + NUM, 'i'),
  new RegExp('order\\s*(?:no\\.?|number|#)\\s*[:.\\-#]*\\s*' + NUM, 'i'),
];
const goodPo = v => /\d{5,}/.test(String(v).replace(/\D/g, '')) || /^\d{4,}$/.test(v);

function poFromText(text) {
  const t = String(text || '').slice(0, 20000);
  { const c = /\b(P\.?O\.?[-/][A-Z]{1,6}(?:[-/][A-Z]{1,6})*[-/]\d{3,}[\dA-Z\-/]*)/i.exec(t); if (c && goodPo(c[1])) return c[1].replace(/[-/]+$/, ''); }
  for (const re of PATTERNS) { const m = re.exec(t); if (m && goodPo(m[1])) return m[1].replace(/[-/]+$/, ''); }
  { const l = /(?:order|po|purchase\s*order)\s*(?:no\.?|number|num\.?|#)\s*[:.\-#]?[\s\S]{0,500}?\b([A-Z]{1,6}(?:-[A-Z]{1,6})*-\d{4,}[\dA-Z\-/]*)/i.exec(t); if (l && goodPo(l[1]) && !/^(?:PR|REQ|INV|DC|GRN)\b/i.test(l[1])) return l[1].replace(/[-/]+$/, ''); }
  // table layout: a "PO No" heading with the number on the next line / column
  const h = /(?:purchase\s*order|po)\s*(?:no\.?|number)?[^\n]*\n[^\n\d]*(\d{5,})/i.exec(t); if (h) return h[1];
  return '';
}
const poFromSubject = s => { const m = /(?:purchase\s*order|\bP\.?O\.?)[\s\-#:.]*([A-Z]{0,4}(?:[-/][A-Z]{1,6})*[-/]?\d[\dA-Z\-/]{3,20})/i.exec(String(s || '')); return m ? m[1] : ''; };

async function build(ids, me) {
  const files = [], skipped = [], used = new Map(); let total = 0;
  for (const id of [...new Set(ids)].slice(0, 400)) {
    const t = inbox.get(id, me); if (!t) { skipped.push({ id, why: 'not found' }); continue; }
    let found = 0;
    for (const m of inbox.messages(t, true)) {
      for (const f0 of m.files || []) {
        const pdfFile = isPdf(f0), zipFile = !pdfFile && isZipFile(f0);
        if (!pdfFile && !zipFile) continue;
        let f = inbox.file(m.id, f0.i, me);
        try { if (f && !inbox.fileOk(f)) f = await inbox.recoverFile(m.id, f0.i, me); } catch { f = null; }
        if (!f || !fs.existsSync(f.path)) { skipped.push({ id, subject: t.subject, why: (zipFile ? 'ZIP' : 'PDF') + ' could not be opened' }); continue; }
        if ((total += fs.statSync(f.path).size) > 400e6) { skipped.push({ id, subject: t.subject, why: 'too many files at once (400 MB limit)' }); continue; }
        let parts;   // a PDF attachment is one file; a ZIP attachment gives every PDF inside it
        if (pdfFile) parts = [{ entry: '', baseName: String(f.name || 'file'), read: () => fs.readFileSync(f.path) }];
        else { try { parts = zipPdfs(fs.readFileSync(f.path)).map(e => ({ entry: e.entry, baseName: e.entry.split('/').pop(), read: () => e.read() })); } catch { skipped.push({ id, subject: t.subject, why: 'ZIP could not be read' }); continue; } }
        for (const part of parts) {
          let po = '', from = 'pdf';
          try { po = poFromText(await pdftext.pdfText(part.read())); } catch { po = ''; }
          if (!po) { po = poFromSubject(t.subject); from = 'subject'; }
          if (!po) { po = clean(String(part.baseName).replace(/\.pdf$/i, '').replace(/\.zip$/i, '')); from = 'file name'; }
          po = clean(po); const n = (used.get(po.toLowerCase()) || 0) + 1; used.set(po.toLowerCase(), n);
          files.push({ name: po + (n > 1 ? ` (${n})` : '') + '.pdf', mailId: m.id, i: f0.i, entry: part.entry, po, from, subject: t.subject || '' });
          found++;
        }
      }
    }
    if (!found && !skipped.some(x => x.id === id)) skipped.push({ id, subject: t.subject, why: 'no PDF attached (also none inside a ZIP)' });
  }
  return { files, skipped };
}
// the bytes of one result of build(): a PDF attachment, or the PDF inside a ZIP attachment
function readFile(f, me) { const x = inbox.file(f.mailId, f.i, me); if (!x) return null; const buf = fs.readFileSync(x.path); if (!f.entry) return buf; const z = xlsx.readZip(buf); return z[f.entry] ? z[f.entry]() : null; }
module.exports = { build, readFile, poFromText, poFromSubject };
