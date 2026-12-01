/* 큰 이미지를 작은 칸에 또렷하게 그리기
   브라우저가 큰 화면 캡처를 한 번에 1/4~1/7로 줄이면 글자 · 선이 자글자글해요.
   절반씩 여러 번 줄인 뒤 칸 크기(화면 배율 포함)에 맞춰 canvas에 그리면 깔끔하게 보여요.
   - SharpImg  : <img> 자리에 (결과 이미지). 원본 <img>는 화면 낭독기용으로 투명하게 남겨요
   - SharpLayer: 배경 이미지(background-image)로 그리던 칸 위에 덮는 층 (카드 썸네일 · 프로필).
                 다 그리기 전이나 실패하면 아래의 배경 이미지가 그대로 보여요 */
import * as React from 'react';

/** cover: 꽉 채움 · 가운데 / cover-top: 꽉 채움 · 위쪽 / cover-lt: 꽉 채움 · 왼쪽 위 / contain: 다 보이게 */
export type SharpFit = 'cover-top' | 'cover' | 'cover-lt' | 'contain';

/** img 를 canvas 에 칸(box) 크기로 그립니다. 그리면 true */
function drawSharp(img: HTMLImageElement, c: HTMLCanvasElement, box: Element, fit: SharpFit, bg?: string): boolean {
  if (!img.complete || !img.naturalWidth) { return false; }
  const r = box.getBoundingClientRect();
  if (!r.width || !r.height) { return false; }
  const dpr = window.devicePixelRatio || 1;
  const tw = Math.round(r.width * dpr), th = Math.round(r.height * dpr);
  const nw = img.naturalWidth, nh = img.naturalHeight;
  // 칸에 놓일 크기: cover 는 꽉 채우고, contain 은 다 보이게
  const k = fit === 'contain' ? Math.min(tw / nw, th / nh) : Math.max(tw / nw, th / nh);
  let src: HTMLImageElement | HTMLCanvasElement = img, w = nw, h = nh;
  // 놓일 크기의 2배보다 크면 절반씩 줄여요
  while (w / 2 >= nw * k) {
    w = Math.round(w / 2); h = Math.round(h / 2);
    const step = document.createElement('canvas');
    step.width = w; step.height = h;
    const sctx = step.getContext('2d');
    if (!sctx) { break; }
    sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(src, 0, 0, w, h);
    src = step;
  }
  c.width = tw; c.height = th;
  const ctx = c.getContext('2d');
  if (!ctx) { return false; }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, tw, th);
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, tw, th); }
  const sc = fit === 'contain' ? Math.min(tw / w, th / h) : Math.max(tw / w, th / h);
  const dw = w * sc, dh = h * sc;
  // 가로는 가운데(cover-lt 는 왼쪽), 세로는 cover-top · cover-lt 면 위쪽 · 나머지는 가운데
  ctx.drawImage(src, fit === 'cover-lt' ? 0 : (tw - dw) / 2, fit === 'cover-top' || fit === 'cover-lt' ? 0 : (th - dh) / 2, dw, dh);
  return true;
}

/** 칸 크기가 바뀌면 다시 그리도록 지켜봅니다 */
function watch(box: Element, fn: () => void): () => void {
  const RO = (window as unknown as { ResizeObserver?: new (cb: () => void) => { observe: (t: Element) => void; disconnect: () => void } }).ResizeObserver;
  if (RO) { const ro = new RO(fn); ro.observe(box); return () => ro.disconnect(); }
  window.addEventListener('resize', fn);
  return () => window.removeEventListener('resize', fn);
}

/** <img> 자리에 또렷하게 (부모 칸을 채움) */
export function SharpImg(props: { src: string; alt: string; fit?: SharpFit }): JSX.Element {
  const img = React.useRef<HTMLImageElement>(null);
  const cv = React.useRef<HTMLCanvasElement>(null);
  const [ok, setOk] = React.useState(false);
  React.useEffect(() => {
    const el = img.current, c = cv.current, box = el && el.parentElement;
    if (!el || !c || !box) { return undefined; }
    let live = true;
    const draw = (): void => { if (!live) { return; } try { if (drawSharp(el, c, box, props.fit || 'cover-top')) { setOk(true); } } catch (e) { setOk(false); } };
    el.addEventListener('load', draw);
    draw();
    const stop = watch(box, draw);
    return () => { live = false; el.removeEventListener('load', draw); stop(); };
  }, [props.src, props.fit]);
  return <>
    <img ref={img} src={props.src} alt={props.alt} className={'sharp-src' + (ok ? ' on' : '')} />
    <canvas ref={cv} className="sharp-cv" aria-hidden="true" hidden={!ok} />
  </>;
}

/** 배경 이미지 칸 위에 덮는 또렷한 층. 부모는 position:relative 여야 해요 (CSS .sharp-layer) */
export function SharpLayer(props: { src: string; fit?: SharpFit; bg?: string }): JSX.Element {
  const cv = React.useRef<HTMLCanvasElement>(null);
  const [ok, setOk] = React.useState(false);
  React.useEffect(() => {
    const c = cv.current, box = c && c.parentElement;
    if (!c || !box) { return undefined; }
    let live = true;
    const img = new Image();
    const draw = (): void => { if (!live) { return; } try { if (drawSharp(img, c, box, props.fit || 'cover', props.bg)) { setOk(true); } } catch (e) { setOk(false); } };
    img.onload = draw;
    img.src = props.src;
    const stop = watch(box, draw);
    return () => { live = false; img.onload = null; stop(); };
  }, [props.src, props.fit, props.bg]);
  return <canvas ref={cv} className={'sharp-layer' + (ok ? ' on' : '')} aria-hidden="true" />;
}
