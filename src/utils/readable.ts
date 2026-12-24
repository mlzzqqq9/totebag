// Memecah paragraf panjang menjadi potongan pendek (1-2 kalimat).
// Tiap potongan turun ke baris baru di semua ukuran layar (lihat .para-chunk di global.css).
const ABBR = /(?:^|[\s(>])(?:CV|PT|UD|Jl|No|Kec|Kab|Kel|Bpk|Dr|Drs|Prof|dll|dsb|dst|dkk|vs|mis|hlm|a\.n|u\.p)\.$/i;
const MAX_WORDS = 20;

const words = (html: string) => html.replace(/<[^>]+>/g, '').split(/\s+/).filter(Boolean).length;

function sentences(html: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (const token of html.split(/(<[^>]+>)/)) {
    if (token.startsWith('<') && token.endsWith('>')) {
      if (token.startsWith('</')) depth = Math.max(0, depth - 1);
      else if (!/^<(?:br|img|hr)\b|\/>$/i.test(token)) depth += 1;
      current += token;
      continue;
    }
    if (depth > 0) {
      current += token;
      continue;
    }
    for (const part of token.split(/(\s+)/)) {
      if (/^\s+$/.test(part) && /[.!?][”"’)]*(?:<\/[^>]+>)*$/.test(current) && !ABBR.test(current)) {
        out.push(current.trim());
        current = '';
      } else {
        current += part;
      }
    }
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

export function mobileChunks(html: string): string {
  const chunks: string[][] = [];
  for (const sentence of sentences(html)) {
    const last = chunks[chunks.length - 1];
    if (last && last.length < 2 && words(last.join(' ')) + words(sentence) <= MAX_WORDS) last.push(sentence);
    else chunks.push([sentence]);
  }
  if (chunks.length < 2) return html;
  return chunks.map((c) => `<span class="para-chunk">${c.join(' ')}</span>`).join(' ');
}

export const escapeText = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Terapkan mobileChunks ke semua <p> di dalam HTML artikel yang sudah jadi.
export function chunkParagraphs(html: string): string {
  return html.replace(/<p(\s[^>]*)?>([\s\S]*?)<\/p>/g, (_, attrs = '', inner) => `<p${attrs}>${mobileChunks(inner)}</p>`);
}
