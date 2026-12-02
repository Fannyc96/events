// 從貼上的文字抓出網址（純函式）：一行一個、空白或逗號分隔、夾在文字中都可以。
export const MAX_URLS = 10;

// 網址結尾常黏著的標點（中英文）不算網址的一部分
const TRAILING = /[)\]}>.,;:!?'"）】」』，。；：！？、]+$/u;

export function extractUrls(text: string): string[] {
  const found = text.match(/https?:\/\/[^\s<>"'，。、；）】」』]+/giu) ?? [];
  const out: string[] = [];
  for (const raw of found) {
    const u = raw.replace(TRAILING, '');
    try {
      const parsed = new URL(u);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
    } catch {
      continue;
    }
    if (!out.includes(u)) out.push(u);
  }
  return out;
}
