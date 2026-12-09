/* HTML 자동 썸네일
   올린 .html 의 첫 화면을 이미지로 찍어 카드 썸네일(가로 2:1)로 써요.
   - 올린 HTML 을 화면에 보이지 않는 격리된 칸(sandbox: 스크립트 허용, 사이트 접근 없음)에서 JavaScript 까지 실행해요.
     그래서 계산기 · 차트 · 대시보드처럼 JS 로 그리는 화면도 찍혀요. 격리돼 있어 SharePoint 권한에는 닿지 못해요.
   - 찍는 일은 그 칸 안에서 html2canvas 가 해요(코드는 Hub 패키지에 담아 와요, 외부 CDN 없음). 실제 브라우저 캡처가 아니라
     다시 그리는 방식이라 일부 CSS · 외부 글꼴 · 외부 이미지는 다르게 보일 수 있어요.
   - 찍힌 이미지가 거의 한 색(빈 화면)이거나 12초 안에 못 찍으면 이름 카드로 대신해요. 사용자가 썸네일을 직접 고르면 그걸 써요. */
import { H2C_SOURCE } from './h2cSource';

export interface IAutoThumb { ext: string; data: ArrayBuffer; url: string; name: string; size: number; how: 'capture' | 'card' }

const W = 1280, H = 640;

function toPng(c: HTMLCanvasElement): Promise<{ data: ArrayBuffer; url: string; size: number }> {
  return new Promise((resolve, reject) => {
    c.toBlob(b => {
      if (!b) { reject(new Error('이미지를 만들지 못했어요')); return; }
      b.arrayBuffer().then(data => resolve({ data, url: URL.createObjectURL(b), size: b.size }), reject);
    }, 'image/png');
  });
}

/** 찍힌 화면이 거의 한 색(빈 화면)인지: 격자로 점을 뽑아 맨 위 왼쪽 색과 비교해요 */
function looksBlank(c: HTMLCanvasElement): boolean {
  const ctx = c.getContext('2d');
  if (!ctx) { return true; }
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const at = (x: number, y: number): number[] => { const k = (y * c.width + x) * 4; return [d[k], d[k + 1], d[k + 2]]; };
  const base = at(2, 2);
  let same = 0, all = 0;
  for (let y = 8; y < c.height; y += Math.floor(c.height / 24)) {
    for (let x = 8; x < c.width; x += Math.floor(c.width / 48)) {
      const p = at(x, y);
      all++;
      if (Math.abs(p[0] - base[0]) + Math.abs(p[1] - base[1]) + Math.abs(p[2] - base[2]) < 24) { same++; }
    }
  }
  return !all || same / all > 0.97;
}

/** 격리된 칸에서 HTML 을 '스크립트까지' 실행하고, 그 칸이 스스로 첫 화면을 찍어 이미지만 보내요 (최대 12초).
    sandbox="allow-scripts" 이고 allow-same-origin 은 주지 않아서, 올린 HTML 은 SharePoint · Hub 에 접근할 수 없어요
    (Hub 의 HTML '열기'와 같은 격리). 받은 메시지는 그 칸에서 온 것만 받아요 */
async function capture(html: string): Promise<HTMLCanvasElement | undefined> {
  const tag = 'hubThumb' + Math.random().toString(36).slice(2);
  // 화면이 다 그려진 뒤(로드 + 1.2초) 찍어요. 캡처 코드는 Hub 패키지에 담아 온 html2canvas 원본
  const shot = '<script>' + H2C_SOURCE + '</scr' + 'ipt><script>(function(){'
    + 'function send(m){try{parent.postMessage(m,"*")}catch(e){}}'
    + 'function go(){try{window.html2canvas(document.documentElement,{width:' + W + ',height:' + H + ',windowWidth:' + W + ',windowHeight:' + H
    + ',x:0,y:0,scrollX:0,scrollY:0,scale:1,useCORS:true,logging:false,backgroundColor:"#ffffff"}).then(function(c){send({' + tag + ':1,url:c.toDataURL("image/png")})},function(){send({' + tag + ':1,err:1})})}catch(e){send({' + tag + ':1,err:1})}}'
    + 'function later(){setTimeout(go,1200)}'
    + 'if(document.readyState==="complete"){later()}else{window.addEventListener("load",later)}'
    + '})();</scr' + 'ipt>';
  const doc = /<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>(?![\s\S]*<\/body\s*>)/i, shot + '</body>') : html + shot;
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText = `position:fixed;left:-${W * 2}px;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none`;
  try {
    const url = await new Promise<string>(resolve => {
      const st: { t: number; onMsg?: (e: MessageEvent) => void } = { t: 0 };
      const done = (v: string): void => { window.clearTimeout(st.t); if (st.onMsg) { window.removeEventListener('message', st.onMsg); } resolve(v); };
      st.onMsg = (e: MessageEvent): void => {
        if (e.source !== frame.contentWindow || !e.data || !e.data[tag]) { return; }
        done(typeof e.data.url === 'string' && /^data:image\/png;base64,/.test(e.data.url) ? e.data.url : '');
      };
      st.t = window.setTimeout(() => done(''), 12000);
      window.addEventListener('message', st.onMsg);
      document.body.appendChild(frame);
      frame.srcdoc = doc;
    });
    if (!url) { return undefined; }
    // 받은 이미지를 우리 쪽 canvas 에 옮겨 담아요 (빈 화면 검사 · PNG 저장용)
    const img = await new Promise<HTMLImageElement>((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => reject(new Error('img')); im.src = url; });
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    if (!g) { return undefined; }
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.drawImage(img, 0, 0, W, H);
    return c;
  } catch (e) {
    return undefined;
  } finally {
    if (frame.parentNode) { frame.parentNode.removeChild(frame); }
  }
}

/** 둥근 사각형 경로 */
function pill(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, 0); g.lineTo(x + w, y + h - r);
  g.arc(x + w - r, y + h - r, r, 0, Math.PI / 2); g.lineTo(x + r, y + h); g.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5); g.closePath();
}
/** 이름 카드: 남색 바탕에 이름 · 소개 (자동 캡처가 비었을 때) */
function nameCard(title: string, sub: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#003f6d'); bg.addColorStop(1, '#1f74a8');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // 은은한 점 무늬
  g.fillStyle = 'rgba(255,255,255,.06)';
  for (let y = 40; y < H; y += 48) { for (let x = 40; x < W; x += 48) { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill(); } }
  const font = "'Pretendard Variable', Pretendard, 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
  // HTML 표시
  g.fillStyle = 'rgba(255,255,255,.18)';
  pill(g, 80, 80, 128, 48, 24); g.fill();
  g.fillStyle = '#ffffff'; g.font = `800 26px ${font}`; g.textBaseline = 'middle'; g.fillText('HTML', 108, 105);
  // 이름 (두 줄까지)
  g.font = `800 72px ${font}`; g.textBaseline = 'alphabetic';
  const lines: string[] = [];
  let line = '';
  for (const ch of Array.from(title || '새 HTML 도구')) {
    if (g.measureText(line + ch).width > W - 160) { lines.push(line); line = ch; if (lines.length === 2) { break; } } else { line += ch; }
  }
  if (lines.length < 2 && line) { lines.push(line); }
  lines.forEach((l, k) => g.fillText(l, 80, 300 + k * 92));
  if (sub) {
    g.font = `500 32px ${font}`; g.fillStyle = 'rgba(255,255,255,.82)';
    let s = sub;
    while (g.measureText(s).width > W - 160 && s.length > 1) { s = s.slice(0, -2) + '…'; }
    g.fillText(s, 80, 300 + lines.length * 92 + 20);
  }
  return c;
}

/** 자동 썸네일 만들기: 먼저 화면 캡처, 비었으면 이름 카드 */
export async function makeHtmlThumb(html: string, title: string, sub: string): Promise<IAutoThumb> {
  const shot = await capture(html);
  const useShot = !!shot && !looksBlank(shot);
  const c = useShot ? shot! : nameCard(title, sub);
  const png = await toPng(c);
  return { ext: 'png', data: png.data, url: png.url, size: png.size, name: useShot ? '자동 썸네일(첫 화면).png' : '자동 썸네일(이름 카드).png', how: useShot ? 'capture' : 'card' };
}

/* ---------- 결과 이미지 1번 → 썸네일 · 프로필 자동 편집 ---------- */
export interface ICropped { ext: string; data: ArrayBuffer; url: string; name: string; size: number }

/** 이미지를 칸에 꽉 차게 잘라 그려요. 가로는 가운데, 세로는 위쪽 기준 (화면 캡처는 위쪽이 중요해서) */
function coverTop(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  g.drawImage(img, (w - dw) / 2, 0, dw, dh);
  return c;
}

/** 결과 이미지(주소)로 카드 썸네일(1280×640)과 프로필(600×600)을 만들어요 */
export async function thumbFromImage(src: string): Promise<{ thumb: ICropped; icon: ICropped }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => reject(new Error('img')); im.src = src; });
  const t = await toPng(coverTop(img, W, H));
  const i = await toPng(coverTop(img, 600, 600));
  return {
    thumb: { ext: 'png', data: t.data, url: t.url, size: t.size, name: '자동 썸네일(결과 이미지).png' },
    icon: { ext: 'png', data: i.data, url: i.url, size: i.size, name: '자동 프로필(결과 이미지).png' }
  };
}
