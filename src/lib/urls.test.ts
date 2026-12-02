import { describe, expect, it } from 'vitest';
import { extractUrls } from './urls';

describe('extractUrls', () => {
  it('一行一個、空白分隔、夾在文字中都抓得到', () => {
    expect(extractUrls('https://a.com/x\nhttps://b.com/y z https://c.com')).toEqual(['https://a.com/x', 'https://b.com/y', 'https://c.com']);
    expect(extractUrls('看這篇：https://www.cna.com.tw/news/1.aspx，還有這篇')).toEqual(['https://www.cna.com.tw/news/1.aspx']);
  });

  it('去掉結尾標點、括號，去除重複', () => {
    expect(extractUrls('(https://a.com/x). https://a.com/x')).toEqual(['https://a.com/x']);
    expect(extractUrls('（https://a.com/中文路徑）')).toEqual(['https://a.com/中文路徑']);
  });

  it('保留查詢參數；忽略非 http 網址與空字串', () => {
    expect(extractUrls('https://a.com/p?id=1&x=2')).toEqual(['https://a.com/p?id=1&x=2']);
    expect(extractUrls('ftp://a.com javascript:alert(1)')).toEqual([]);
    expect(extractUrls('')).toEqual([]);
  });
});
