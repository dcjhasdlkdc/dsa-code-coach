import { useEffect, useRef } from 'react';

/**
 * "Send to Coach" bookmarklet.
 * Runs on a Codeforces submission page inside the user's own browser (so no
 * anti-bot block), reads the code + problem + verdict from the page, and opens
 * the coach with everything in the URL hash (#import=...). The hash never
 * leaves the browser, so nothing is sent to any third party.
 */
function buildBookmarklet(appUrl) {
  const src = `(()=>{
var pre=document.querySelector('#program-source-text');
if(!pre){alert('DSA Coach: open a Codeforces submission page (codeforces.com/contest/.../submission/...) first.');return;}
var code=pre.innerText;
var link=document.querySelector('.datatable a[href*="/problem/"]')||document.querySelector('a[href*="/problem/"]');
var cells=[].slice.call(document.querySelectorAll('.datatable table tr:nth-child(2) td')).map(function(td){return td.innerText.trim();});
var verdictEl=document.querySelector('.datatable .verdict-rejected, .datatable .verdict-accepted, .datatable .verdict-failed');
var d={source:'codeforces',code:code,title:link?link.innerText.trim():document.title,url:link?link.href:location.href,
language:cells[3]||'',verdict:verdictEl?verdictEl.innerText.trim():(cells[4]||''),submissionUrl:location.href};
window.open('${appUrl}/#import='+encodeURIComponent(JSON.stringify(d)),'_blank');
})();`;
  return 'javascript:' + src.replace(/\n/g, '');
}

export default function Bookmarklet() {
  const ref = useRef(null);
  useEffect(() => {
    // React warns on javascript: hrefs in JSX, so set it directly on the DOM node
    if (ref.current) ref.current.setAttribute('href', buildBookmarklet(window.location.origin));
  }, []);

  return (
    <div className="card bookmarklet">
      <h3>Import code from Codeforces in one click</h3>
      <ol className="small">
        <li>
          Show your bookmarks bar (<b>Ctrl+Shift+B</b>), then <b>drag this button onto it</b>:{' '}
          <a ref={ref} className="btn small" onClick={(e) => e.preventDefault()} title="Drag me to your bookmarks bar">
            ⚡ Send to Coach
          </a>
        </li>
        <li>Open any of your submissions on Codeforces (the page that shows your code).</li>
        <li>Click <b>⚡ Send to Coach</b> in the bookmarks bar. The coach opens with your code, problem and verdict filled in.</li>
      </ol>
    </div>
  );
}

/** Parse "#import=..." written by the bookmarklet. Returns null if absent or invalid. */
export function readImportFromHash() {
  const m = window.location.hash.match(/^#import=(.+)$/);
  if (!m) return null;
  try {
    const d = JSON.parse(decodeURIComponent(m[1]));
    return typeof d?.code === 'string' ? d : null;
  } catch {
    return null;
  }
}

export function mapVerdict(text = '') {
  const t = text.toLowerCase();
  if (t.includes('accepted')) return 'OK';
  if (t.includes('wrong')) return 'WRONG_ANSWER';
  if (t.includes('time limit')) return 'TIME_LIMIT_EXCEEDED';
  if (t.includes('memory limit')) return 'MEMORY_LIMIT_EXCEEDED';
  if (t.includes('runtime')) return 'RUNTIME_ERROR';
  return '';
}
