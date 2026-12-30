/* Agent 등록 가이드 (Marketplace > Agent > Agent 등록 가이드)
   화면 · 문구 출처: 아티팩트 'Agent 등록 가이드'.
   본문 HTML은 guideHtml.ts, 예시 화면 그림은 guideShots.ts (assets/guide/shots), 모양은 design/agent-guide.css (.gd5 안, 클래스 g5- · id mv-).
   여기서는 아티팩트의 동작(도구 고르기, 진행 단계 그림, 목차 · 지금 위치, 자주 묻는 질문 탭, 화면 보기 창)을 붙이고
   빵부스러기 · MUNI-ON 버튼을 Hub 동작으로 이어요. 밝은/어두운 화면은 Hub 머리글의 LIGHT/DARK 를 따라가요 */
import * as React from 'react';
import { IHubApi } from '../api';
import { HubView } from '../../models/types';
import { reducedMotion, scrollHostOf, scrollTopOf, useWheelPages } from '../mv';
import GUIDE_HTML from './guideHtml';
import GUIDE_SHOTS from './guideShots';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const require: any;
/** MUNI-ON 캐릭터 (assets/guide/munion-mascot.png) */
const MASCOT = ((): string => {
  try {
    const m = require('../../assets/guide/munion-mascot.png') as string | { default: string };
    return typeof m === 'string' ? m : (m && m.default) || '';
  } catch (e) { return ''; }
})();

type Tool = 'ab' | 'cs';
const TOOL_KEY = 'muni-guide-tool5';
/** 목차에서 '지금 여기'로 볼 기준선: 스크롤 상자 위쪽에서 이만큼 (머리글 61px + 여유) */
const SPY_LINE = 190;
/** 목차 링크로 옮길 때 제목이 머리글 밑에 가려지지 않게 둘 여백 */
const JUMP_GAP = 116;

/** 진행 단계 그림: 아이콘 · 색 · 이름 · 도구별 설명 [굵은 줄, 작은 줄] */
const STEPS: { i: string; c: number; n: string; cs: [string, string]; ab?: [string, string] }[] = [
  { i: 'box', c: 1, n: '솔루션 생성', cs: ['MUNI LABS-Dev', 'Agent 하나를 담을 전용 솔루션을 먼저 만들어요.'] },
  { i: 'wrench', c: 2, n: '제작', cs: ['MUNI LABS-Dev', '그 솔루션 안에 만들고, 시험이 끝나면 게시해요.'], ab: ['Microsoft 365 Copilot에서 Agent를 만들어요', '평소처럼 만들고 채팅 링크를 복사해 둬요.'] },
  { i: 'send', c: 3, n: '등록 신청', cs: ['MUNI-ON을 통해 MUNIVERSE에 등록해요', '카드 6단계를 채우면 위험 등급이 정해져요.'], ab: ['MUNI-ON을 통해 MUNIVERSE에 등록해요', '카드 5단계를 채우면 위험 등급이 정해져요.'] },
  { i: 'shield', c: 1, n: '등록 승인', cs: ['관리자가 검토 후에 등록을 승인해요', '자동 평가를 거친 뒤 담당자가 검토해요.'], ab: ['관리자가 검토 후에 등록을 승인해요', '담당자가 Agent를 직접 열어 확인해요.'] },
  { i: 'flag', c: 2, n: 'MUNIVERSE 등록', cs: ['', '담당자가 Prod로 옮기면 동료가 찾아 써요.'], ab: ['', '공유 링크로 올라가고 동료가 찾아 써요.'] }
];

function readTool(): Tool {
  try { return window.localStorage.getItem(TOOL_KEY) === 'cs' ? 'cs' : 'ab'; } catch (e) { return 'ab'; }
}
function saveTool(t: Tool): void {
  try { window.localStorage.setItem(TOOL_KEY, t); } catch (e) { /* 저장 못 해도 화면은 바뀌어요 */ }
}

/** 아티팩트 스크립트를 이 상자(box) 안에서만 동작하게 옮긴 것. 정리 함수를 돌려줘요 */
function wireGuide(box: HTMLElement, apiRef: React.MutableRefObject<IHubApi>): () => void {
  const $ = <T extends Element = HTMLElement>(s: string, c?: Element): T | null => (c || box).querySelector(s) as T | null;
  const $$ = <T extends Element = HTMLElement>(s: string, c?: Element): T[] => [].slice.call((c || box).querySelectorAll(s)) as T[];
  const still = reducedMotion();
  const off: (() => void)[] = [];
  const on = (el: EventTarget | null, ev: string, fn: EventListener, opt?: AddEventListenerOptions): void => {
    if (!el) { return; }
    el.addEventListener(ev, fn, opt);
    off.push(() => el.removeEventListener(ev, fn, opt));
  };

  /* ---------- 진행 단계 그림 ---------- */
  const path = $('#mv-path');
  let skip = 0;
  const stepEls: HTMLElement[] = [];
  if (path) {
    path.innerHTML = '';
    STEPS.forEach(s => {
      const b = document.createElement('div');
      b.className = 'g5-st';
      b.style.setProperty('--c', 'var(--c' + s.c + ')');
      b.innerHTML = '<i><svg class="g5-i"><use href="#mv-' + s.i + '"/></svg></i><small></small><b>' + s.n + '</b><u></u>';
      path.appendChild(b);
      stepEls.push(b);
    });
    if (still) { path.classList.add('g5-still'); }
  }
  const glow = (): void => {
    if (!path) { return; }
    path.classList.remove('g5-run');
    path.style.setProperty('--n', String(STEPS.length - skip));
    stepEls.forEach((b, i) => { b.style.setProperty('--k', String(i - skip)); b.classList.toggle('g5-first', i === skip); });
    void path.offsetWidth;
    path.classList.add('g5-run');
  };

  /* ---------- 목차 · 번호 · 지금 위치 ---------- */
  const toc = $('#mv-toc');
  let host = scrollHostOf(box);
  const hostTop = (): number => host === window ? 0 : (host as HTMLElement).getBoundingClientRect().top;
  const hostH = (): number => host === window ? window.innerHeight : (host as HTMLElement).clientHeight;
  const hostSH = (): number => host === window ? document.documentElement.scrollHeight : (host as HTMLElement).scrollHeight;
  const T = $$('.g5-ch,.g5-sub').map(c => {
    const sub = c.classList.contains('g5-sub');
    const li = document.createElement('li');
    const h = ($(sub ? 'h3' : 'h2', c) as HTMLElement).cloneNode(true) as HTMLElement;
    $$('.g5-sn,.g5-tg', h).forEach(x => x.parentNode && x.parentNode.removeChild(x));
    li.className = sub ? 'g5-s' : '';
    li.innerHTML = '<a href="#' + c.id + '"><em></em></a>';
    (li.firstChild as HTMLElement).appendChild(document.createTextNode(h.getAttribute('data-toc') || h.textContent || ''));
    if (toc) { toc.appendChild(li); }
    return { el: c, sub, a: li.firstChild as HTMLAnchorElement };
  });
  const spy = (): void => {
    const line = hostTop() + SPY_LINE;
    const end = scrollTopOf(host) + hostH() >= hostSH() - 4;
    let cur = T[0];
    T.forEach(t => { if (!t.el.classList.contains('g5-hide') && (end || t.el.getBoundingClientRect().top <= line)) { cur = t; } });
    T.forEach(t => t.a.classList.toggle('g5-on', t === cur));
  };
  const num = (): void => {
    let n = 0, k = 0;
    T.forEach(t => {
      const hide = t.el.classList.contains('g5-hide');
      (t.a.parentNode as HTMLElement).classList.toggle('g5-gone', hide);
      t.a.tabIndex = hide ? -1 : 0;
      if (hide) { return; }
      if (t.el.classList.contains('g5-nonum')) { t.a.classList.add('g5-nn'); return; }
      let s: string;
      if (t.sub) { s = n + '-' + (++k); const sn = $('.g5-sn', t.el); if (sn) { sn.textContent = s; } }
      else { k = 0; s = '0' + (++n); const gn = $('.g5-gn', t.el); if (gn) { gn.textContent = s; } }
      const em = $('em', t.a); if (em) { em.textContent = s; }
    });
    spy();
  };

  /* ---------- 오른쪽 목차 고정: SharePoint 안쪽 상자에서는 sticky 가 풀릴 수 있어 직접 위치를 맞춰요 ---------- */
  const side = $('.g5-side');
  const wrap = $('.g5-wrap');
  const pin = (): void => {
    if (!side || !wrap) { return; }
    if (host === window || !window.matchMedia('(min-width:1081px)').matches) { side.style.transform = ''; return; }
    // sticky 가 동작하면 위치가 이미 맞아요. 안 맞을 때만 (상자 위쪽 기준 80px) 직접 내려요
    side.style.transform = '';
    const want = hostTop() + 80, r = side.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    if (r.top < want - 1) {
      const y = Math.min(want - r.top, w.bottom - r.bottom);
      if (y > 0) { side.style.transform = 'translateY(' + Math.round(y) + 'px)'; }
    }
  };

  let raf = 0;
  const onScroll = (): void => { if (!raf) { raf = window.requestAnimationFrame(() => { raf = 0; spy(); pin(); }); } };
  const bindHost = (): void => {
    const h = scrollHostOf(box);
    if (h !== host) { host.removeEventListener('scroll', onScroll); host = h; }
    host.addEventListener('scroll', onScroll, { passive: true } as AddEventListenerOptions);
    onScroll();
  };
  host.addEventListener('scroll', onScroll, { passive: true } as AddEventListenerOptions);
  off.push(() => host.removeEventListener('scroll', onScroll));
  on(window, 'resize', bindHost);
  const rehostT = window.setTimeout(bindHost, 500);
  off.push(() => { window.clearTimeout(rehostT); if (raf) { window.cancelAnimationFrame(raf); } });

  /** 상자 안의 #mv-… 위치로 부드럽게 옮겨요 (주소의 # 은 Hub 화면 이동에 쓰여서 바꾸지 않아요) */
  const jump = (id: string): void => {
    const t = box.querySelector('#' + id) as HTMLElement | null;
    if (!t) { return; }
    const y = scrollTopOf(host) + t.getBoundingClientRect().top - hostTop() - JUMP_GAP;
    const behavior: ScrollBehavior = still ? 'auto' : 'smooth';
    if (host === window) { window.scrollTo({ top: y, behavior }); } else { (host as HTMLElement).scrollTo({ top: y, behavior }); }
  };

  /* ---------- 자주 묻는 질문 탭 ---------- */
  const ft = $$<HTMLButtonElement>('#mv-ftabs button');
  let fk = ft[0];
  const faq = (b?: HTMLButtonElement): void => {
    if (!fk) { return; }
    if (b) { fk = b; }
    if (fk.classList.contains('g5-hide')) { fk = ft[0]; }
    ft.forEach(x => {
      const sel = x === fk;
      x.setAttribute('aria-selected', String(sel));
      x.tabIndex = sel ? 0 : -1;
      const p = box.querySelector('#' + x.getAttribute('aria-controls')) as HTMLElement | null;
      if (p) { p.hidden = !sel; }
    });
  };
  on($('#mv-ftabs'), 'click', (e: Event) => { const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (b) { faq(b); } });
  on($('#mv-ftabs'), 'keydown', (e: Event) => {
    const k = (e as KeyboardEvent).key, d = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0;
    if (!d) { return; }
    e.preventDefault();
    const v = ft.filter(x => !x.classList.contains('g5-hide'));
    const n = v[(v.indexOf(fk) + d + v.length) % v.length];
    faq(n); n.focus();
  });

  /* ---------- 도구 고르기 (Agent Builder / Copilot Studio) ---------- */
  const setTool = (f: Tool): void => {
    skip = f === 'ab' ? 1 : 0;
    box.setAttribute('data-tool-on', f);
    saveTool(f);
    $$('#mv-sw button,#mv-seg button').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === f)));
    $$('#mv-track [data-tool]').forEach(x => x.classList.toggle('g5-hide', x.getAttribute('data-tool') !== f));
    stepEls.forEach((b, i) => {
      const k = i < skip, s = STEPS[i], v = (f === 'ab' ? s.ab : s.cs) || ['', ''];
      b.classList.toggle('g5-skip', k);
      const sm = $('small', b), u = $('u', b);
      if (sm) { sm.textContent = k ? '' : 'STEP ' + (i + 1 - skip); }
      if (u) { u.textContent = v[0]; }
    });
    faq(); num(); glow(); pin();
  };
  const pick = (e: Event): void => { const b = (e.target as HTMLElement).closest('button'); if (b && b.getAttribute('data-f')) { setTool(b.getAttribute('data-f') === 'cs' ? 'cs' : 'ab'); } };
  on($('#mv-seg'), 'click', pick);
  on($('#mv-sw'), 'click', pick);

  /* ---------- 화면 보기 창 ---------- */
  const vd = $<HTMLDialogElement>('#mv-vd');
  const vf = $$<HTMLElement>('#mv-vb figure');
  let vg: HTMLElement[] = [], vi = 0;
  const show = (i: number): void => {
    vi = i;
    vf.forEach(f => { f.hidden = f !== vg[i]; });
    const vt = $('#mv-vt'), vn = $('#mv-vn'), vs = $('#mv-vst'), fo = $('#mv-vf'), vp = $<HTMLButtonElement>('#mv-vp'), vq = $<HTMLButtonElement>('#mv-vq'), vb = $('#mv-vb');
    if (vt) { vt.textContent = vg[i].getAttribute('data-t') || ''; }
    if (vn) { vn.textContent = ''; }
    // 그림이 여러 장이면 위쪽에 단계(지난 단계 ✓ · 지금 단계 강조)를 보여 주고, 눌러서 바로 옮길 수 있어요
    if (vs) {
      vs.hidden = vg.length < 2;
      vs.innerHTML = '';
      vg.forEach((f, n) => {
        const li = document.createElement('li');
        li.className = n < i ? 'g5-dn' : n === i ? 'g5-nw' : '';
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-n', String(n));
        if (n === i) { b.setAttribute('aria-current', 'step'); }
        const ic = document.createElement('i');
        ic.textContent = n < i ? '✓' : String(n + 1);
        b.appendChild(ic);
        b.appendChild(document.createTextNode(f.getAttribute('data-s') || ''));
        li.appendChild(b);
        vs.appendChild(li);
      });
    }
    if (fo) { fo.hidden = vg.length < 2; }
    if (vp) { vp.disabled = i === 0; }
    // 마지막 장에서는 '다음' 대신 '완료' (누르면 창이 닫혀요)
    if (vq) { vq.disabled = false; vq.textContent = i === vg.length - 1 ? '완료' : '다음'; vq.classList.add('g5-go'); }
    if (vb) { vb.scrollTop = 0; }
  };
  const step = (d: number): void => { const n = vi + d; if (n >= 0 && n < vg.length) { show(n); } };
  const close = (): void => { if (vd && vd.open) { vd.close(); } };
  on($('#mv-vp'), 'click', () => step(-1));
  on($('#mv-vq'), 'click', () => { if (vi === vg.length - 1) { close(); } else { step(1); } });
  on($('#mv-vst'), 'click', (e: Event) => { const b = (e.target as HTMLElement).closest('button'); if (b) { show(+(b.getAttribute('data-n') || 0)); } });
  on($('#mv-vx'), 'click', close);
  on(vd, 'click', (e: Event) => { if (e.target === vd) { close(); } });
  on(vd, 'keydown', (e: Event) => { const k = (e as KeyboardEvent).key; if (k === 'ArrowLeft') { step(-1); } if (k === 'ArrowRight') { step(1); } });

  /* ---------- 상자 안 클릭: 화면 보기 · 빵부스러기 · MUNI-ON · 목차 링크 ---------- */
  on(box, 'click', (e: Event) => {
    const t = e.target as HTMLElement;
    const vw = t.closest('.g5-vw') as HTMLElement | null;
    if (vw && vd) {
      const f = vf.filter(x => x.getAttribute('data-k') === vw.getAttribute('data-k'))[0];
      if (!f) { return; }
      vg = vf.filter(x => x.getAttribute('data-g') === f.getAttribute('data-g'));
      show(vg.indexOf(f));
      if (typeof vd.showModal === 'function') { vd.showModal(); } else { vd.setAttribute('open', ''); }
      return;
    }
    const a = t.closest('a') as HTMLAnchorElement | null;
    if (!a || !box.contains(a)) { return; }
    const go = a.getAttribute('data-go');
    if (go) { e.preventDefault(); apiRef.current.go(go as HubView); return; }
    if (a.getAttribute('data-act') === 'desk') { e.preventDefault(); apiRef.current.launchDesk(); return; }
    const href = a.getAttribute('href') || '';
    if (/^#mv-/.test(href)) { e.preventDefault(); jump(href.slice(1)); }
  });

  setTool(readTool());
  return () => { close(); off.forEach(f => f()); };
}

export function MakerLab(props: { api: IHubApi }): JSX.Element {
  const box = React.useRef<HTMLDivElement>(null);
  const apiRef = React.useRef(props.api);
  apiRef.current = props.api;
  // 본문은 한 번만 넣어요 (같은 문자열이라 다시 그려도 React가 건드리지 않아요)
  const html = React.useMemo(() => ({ __html: GUIDE_HTML.replace('__MASCOT__', MASCOT).replace(/__SHOT:([\w-]+)__/g, (m: string, k: string) => GUIDE_SHOTS[k] || '') }), []);
  React.useEffect(() => box.current ? wireGuide(box.current, apiRef) : undefined, []);
  // 홈처럼 휠 한 번에 한 파트씩: 맨 위 소개 → 각 장(지금 고른 도구에 맞는 장만). 긴 장은 끝까지 보통 스크롤한 뒤 다음 장으로 넘어가요. 그림 창이 열려 있으면 보통 스크롤
  useWheelPages(box, (root: HTMLElement): Element[] => {
    const vd = root.querySelector('#mv-vd') as HTMLDialogElement | null;
    if (vd && vd.open) { return []; }
    const top = root.querySelector('#mv-top');
    const out: Element[] = top ? [top] : [];
    root.querySelectorAll('section.g5-ch').forEach(s => out.push(s));
    return out;
  }, 56);
  return <div ref={box} className="gd5" data-tool-on="ab" data-acc="blue" data-lay="3" data-review="on" dangerouslySetInnerHTML={html} />;
}
