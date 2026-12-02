import { useState } from 'react';
import { extractUrls, MAX_URLS } from '../lib/urls';
import { Sheet } from './Sheet';

interface Props {
  busy: boolean;
  /** 送出；成功（已開始處理）回傳 true */
  onSubmit: (urls: string[]) => Promise<boolean>;
  onClose: () => void;
}

/** 貼網址：一次一個或多個，送出後由 Claude 整理成待審核事件 */
export function UrlSheet({ busy, onSubmit, onClose }: Props) {
  const [text, setText] = useState('');
  const urls = extractUrls(text);
  const tooMany = urls.length > MAX_URLS;

  const submit = async () => {
    if (urls.length === 0 || tooMany) return;
    if (await onSubmit(urls)) onClose();
  };

  return (
    <Sheet
      label="貼網址"
      head={<h2>貼網址</h2>}
      onClose={onClose}
      height="70%"
      zIndex={11}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            取消
          </button>
          <button className="btn btn-primary" disabled={busy || urls.length === 0 || tooMany} onClick={() => void submit()}>
            {busy ? '送出中…' : '送出'}
          </button>
        </>
      }
    >
      <div className="search-body">
        <textarea
          className="url-input"
          value={text}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          aria-label="網址，一行一個"
        />
        <p className="search-count" style={tooMany ? { color: 'var(--red)' } : undefined}>
          {urls.length === 0
            ? `一行一個網址，一次最多 ${MAX_URLS} 個`
            : tooMany
              ? `偵測到 ${urls.length} 個網址，一次最多 ${MAX_URLS} 個`
              : `偵測到 ${urls.length} 個網址`}
        </p>
      </div>
    </Sheet>
  );
}
