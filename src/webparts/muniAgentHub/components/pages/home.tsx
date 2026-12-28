/* Home (MUNIVERSE 시안): 점 지구본 배너 + 검색, 지금 우리 MUNIVERSE를 빛내는 사람들, 처음이라면 이렇게 시작해요(01~04 지그재그) */
import * as React from 'react';
import { IAward, IRankRow, awards } from '../../models/activity';
import { daysSince, monthDay, newestFirst } from '../../models/rules';
import { HubView, IPerson } from '../../models/types';
import { IHubApi } from '../api';
import { Go, KindIco, KindTag } from '../ui';
import { BadgeMedal } from '../badge';
import { catLabel, catVars, ideaCats } from './ideas';
import { ArrowMore, CountUp, Globe, IGlobePin, reducedMotion, scrollHostOf, scrollTopOf, useScrollTick, useTypingPlaceholder } from '../mv';
import { InlineSearch } from '../searchov';

/** 배너 문구: 열 때마다 5개 중 하나를 무작위로. 색은 첫째 줄·둘째 줄로 나뉩니다(design/hub-overrides.css).
    특정 말만 강조하려면 [ ] 로 감싸세요 */
/** 홈 메인 문구: HERO_RANDOM 이 true 면 들어올 때마다 5개 중 하나를 무작위로, false 면 첫 문구로 고정해요.
    나머지 문구는 지우지 않고 남겨 둬요 */
const HERO_RANDOM = false;
/** 배너 제목 밑 작은 설명 (빈 문자열이면 안 보여요). \n 자리에서 줄을 바꿔요 */
const HERO_SUB = 'AX 도구부터 새로운 아이디어, 프로젝트 적용 사례까지 한곳에서 만나보세요';
const HERO_LINES: [string, string][] = [
  ['우리의 AX 경험이 모여', '함께 빛나는 곳, MUNIVERSE'],
  ['매번 반복하는 업무,', '동료의 Agent가 도와줄지도 몰라요'],
  ['혼자 떠올린 아이디어도,', '나누면 함께 만들 수 있어요'],
  ['고객의 고민을 해결한 솔루션,', '어떤 사례가 있는지 살펴볼까요?'],
  ['내가 만든 Agent,', '누군가가 찾던 도구일지도 몰라요']
];
/** '[강조]' → <span class="c45-k"> */
function Hl(props: { t: string }): JSX.Element {
  const parts = props.t.split(/(\[[^\]]+\])/);
  return <>{parts.map((p, i) => /^\[.*\]$/.test(p) ? <span key={i} className="c45-k">{p.slice(1, -1)}</span> : p)}</>;
}
const SEARCH_EX = ['회의록 정리', '용어집', '제조 사례', '견적 계산기', '주간 보고 작성기'];

/** 부문별 1위 카드 순서와 문구 (시안 c15) */
const HOF: { k: string; u: string; sx: string }[] = [
  { k: 'idea', u: '게시한 아이디어', sx: '개' },
  { k: 'share', u: '공유한 도구', sx: '개' },
  { k: 'pop', u: '별점', sx: '' },
  { k: 'review', u: '등록한 리뷰', sx: '개' },
  { k: 'visit', u: '방문한 횟수', sx: '회' }
];

function HallOfFame(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const aw = awards(api.data, api.me, api.now);
  const sec = React.useRef<HTMLElement>(null);
  const [on, setOn] = React.useState(reducedMotion());
  React.useEffect(() => {
    const el = sec.current;
    if (!el || reducedMotion() || !('IntersectionObserver' in window)) { setOn(true); return undefined; }
    const io = new IntersectionObserver(es => {
      const v = es[0].isIntersecting;
      if (v) { setOn(true); } else if (es[0].boundingClientRect.top > 0) { setOn(false); }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // 스크롤에 따라 카드가 살짝 떠오름. 예전에는 칸마다 속도가 달라 카드 높이가 들쭉날쭉해 보였어요
  const [par, setPar] = React.useState(0);
  useScrollTick(sec, () => {
    const el = sec.current;
    if (!el || reducedMotion()) { return; }
    const r = el.getBoundingClientRect(), vh = window.innerHeight;
    if (r.bottom < 0 || r.top > vh) { return; }
    setPar(Math.max(-1, Math.min(1, ((r.top + r.height / 2) - vh / 2) / (vh / 2))));
  }, []);
  const K = [1, 1, 1, 1, 1]; // 카드 높이가 어긋나 보이지 않게 모두 같은 속도로 (예전: 1, -0.6, 1.2, -0.6, 1)
  return (
    <section className={'sec c15-hof' + (on ? ' c15-in' : '')} aria-labelledby="hub-awH" ref={sec}>
      <div className="c15-h"><h2 id="hub-awH">MUNIVERSE를 빛내는 사람들</h2><p className="bsub"><span className="live" aria-hidden="true" />실시간 · 현재까지의 활동 기준</p></div>
      <ul>
        {HOF.map((h, i) => {
          const a = aw.filter(x => x.k === h.k)[0] as IAward | undefined;
          if (!a) { return null; }
          const top: IRankRow | undefined = a.rows[0];
          const isAgent = h.k === 'pop';
          const dg = isAgent ? 1 : 0;
          // Agent 챔피언은 1위 Agent를 만든 사람을 다른 카드처럼 보여 주고, Agent 이름은 아래 버튼으로
          const ag = isAgent && top ? api.data.agents.filter(x => x.id === top.id)[0] : undefined;
          const person: IPerson | undefined = !top ? undefined : isAgent ? (ag && ag.owner ? ag.owner : undefined) : { id: Number(top.key), name: top.name, email: '' };
          const badge = person ? api.avatarOf(person) : undefined;
          const mine = a.mine;
          const pct = top && mine ? Math.max(6, Math.min(100, Math.round(mine.value / (top.value || 1) * 100))) : 0;
          const left = top && mine ? Math.max(0, Math.round((top.value - mine.value) * 10) / 10) : 0;
          const card = (
            <>
              <div className="c15-icon"><span className="hex" aria-hidden="true"><span>{a.icon}</span><small>{a.title}</small></span></div>
              <p className="c15-who">{!top ? <b>아직 없어요</b>
                : <><span className="c15-pb" aria-hidden="true">{badge && badge !== 'photo' ? <BadgeMedal k={badge} size={28} /> : null}</span><b>{person ? person.name : top.name}</b></>}</p>
              <p className="c15-num"><span>{h.u}</span><b><CountUp to={top ? top.value : 0} digits={dg} start={on} delay={i * 160} /></b><span className="c15-sx">{h.sx}</span></p>
              {!isAgent && top && mine ? (
                <div className="c15-me"><p className="c15-gl"><span className="c15-mr">나 <b>{mine.value ? `${mine.rank}위` : '-'}</b></span><span className="c15-left">{mine.rank === 1 && mine.value ? '지금 1위' : <>1위까지 <b>{left}</b></>}</span></p>
                  <span className="c15-bar" role="img" aria-label={`1위의 ${pct}%, 1위까지 ${left} 남음`}><i style={{ '--w': pct + '%' } as React.CSSProperties} /></span></div>
              ) : null}
              {isAgent && top && top.view && top.id ? (
                <div className="c15-me c15-agbtn"><Go go={api.go} view={top.view} id={top.id} className="c15-agb" label={`${top.name} Agent 보기`}>
                  <span>{top.name}</span><ArrowMore /></Go></div>
              ) : null}
              <span className="sr">{a.title} 1위 {top ? (person ? `${person.name}의 ${top.name}` : top.name) : '없음'}, {h.u} {top ? top.value : 0}</span>
            </>
          );
          const style = { '--i': i, '--c15p': (par * 10 * (K[i] || 1)).toFixed(1) + 'px' } as React.CSSProperties;
          return <li key={h.k} style={style}>{card}</li>;
        })}
      </ul>
    </section>
  );
}

export function HomeView(props: { api: IHubApi; dark?: boolean; rootRef?: React.RefObject<HTMLElement> }): JSX.Element {
  const { api } = props;
  const d = api.data;
  // 지금은 첫 문구로 고정. 다시 무작위로 돌리려면 HERO_RANDOM 을 true 로 바꾸세요
  const line = React.useMemo(() => HERO_RANDOM ? HERO_LINES[Math.floor(Math.random() * HERO_LINES.length)] : HERO_LINES[0], []);
  const market = d.agents.length + d.skills.length + d.htmls.length;
  const gathering = d.ideas.filter(i => api.stageOf(i) === 'live').length;
  const cases = d.cases.filter(c => !c.pending);
  // Client Solutions는 솔루션 단위: 최근 사례의 솔루션 3개
  const recentSols: { c: typeof cases[0]; k: number }[] = [];
  cases.slice().sort((a, b) => newestFirst(a.created, b.created)).forEach(c => c.solutions.forEach((_, k) => { if (recentSols.length < 3) { recentSols.push({ c, k }); } }));
  const SOL_LABEL: { [k: string]: string } = { agent: 'Agent', skill: 'Skill', html: 'HTML' };
  const fresh = ([] as { k: 'a' | 's' | 'h'; view: HubView; id: number; title: string; created: string }[])
    .concat(d.agents.map(a => ({ k: 'a' as const, view: 'agent' as HubView, id: a.id, title: a.title, created: a.created })))
    .concat(d.skills.map(s => ({ k: 's' as const, view: 'skill' as HubView, id: s.id, title: s.title, created: s.created })))
    .concat(d.htmls.map(h => ({ k: 'h' as const, view: 'htool' as HubView, id: h.id, title: h.title, created: h.created })))
    .sort((a, b) => newestFirst(a.created, b.created)).slice(0, 3);
  const recentIdeas = d.ideas.filter(i => api.stageOf(i) !== 'archived').sort((a, b) => newestFirst(a.created, b.created)).slice(0, 4);
  const pins: IGlobePin[] = React.useMemo(() => {
    const A = d.agents.map(a => ({ k: 'a' as const, name: a.title, maker: a.owner ? a.owner.name : '', view: 'agent' as HubView, id: a.id }));
    const S = d.skills.map(s => ({ k: 's' as const, name: s.title, maker: s.author ? s.author.name : '', view: 'skill' as HubView, id: s.id }));
    const H = d.htmls.map(h => ({ k: 'h' as const, name: h.title, maker: h.author ? h.author.name : '', view: 'htool' as HubView, id: h.id }));
    // 종류가 고루 섞이게 번갈아 12개
    const out: IGlobePin[] = [];
    for (let i = 0; out.length < 12 && (i < A.length || i < S.length || i < H.length); i++) { [A[i], S[i], H[i]].forEach(x => { if (x && out.length < 12) { out.push(x); } }); }
    return out;
  }, [d.agents.length, d.skills.length, d.htmls.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /* 배너 */
  const hero = React.useRef<HTMLElement>(null);
  const cue = React.useRef<HTMLAnchorElement>(null);
  const qIn = React.useRef<HTMLInputElement>(null);
  useTypingPlaceholder(qIn, '통합 검색', SEARCH_EX);
  // 검색창 펼침 모션: 보일 때마다 다시
  const sf = React.useRef<HTMLLabelElement>(null);
  const [sIn, setSIn] = React.useState(reducedMotion() ? 'b6-in b6-done' : '');
  React.useEffect(() => {
    const f = sf.current;
    if (!f || reducedMotion() || !('IntersectionObserver' in window)) { return undefined; }
    let t = 0;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { window.requestAnimationFrame(() => window.requestAnimationFrame(() => setSIn('b6-in'))); window.clearTimeout(t); t = window.setTimeout(() => setSIn('b6-in b6-done'), 1700); }
      else if (!f.contains(document.activeElement)) { window.clearTimeout(t); setSIn(''); }
    }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    io.observe(f);
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, []);
  // 아래로 스크롤 안내: 스크롤하면 사라짐
  const [cueGone, setCueGone] = React.useState(false);
  useScrollTick(hero, y => { const g = y > 40; setCueGone(p => p === g ? p : g); }, []);
  // 홈을 한 화면씩 넘겨요: 배너 → 빛내는 사람들 → 처음이라면(01) → 02 → 03 → 04. 휠 한 번에 다음(이전) 화면이 머리글 바로 밑에 맞춰져요.
  // 화면보다 긴 칸은 끝까지 보통처럼 스크롤한 뒤 넘어가고, 마지막 칸 뒤(바닥글)는 보통 스크롤이에요. 폭 900px 이하는 배너 → 빛내는 사람들만
  React.useEffect(() => {
    let lock = 0;
    const canScrollInside = (t: Element | null, host: HTMLElement | Window, dy: number): boolean => {
      for (let p = t; p && p !== host && p !== document.body; p = p.parentElement) {
        const s = window.getComputedStyle(p);
        if (/(auto|scroll|overlay)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1 &&
          (dy > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 1 : p.scrollTop > 0)) { return true; }
      }
      return false;
    };
    const pages = (h: HTMLElement): Element[] => {
      const root = h.parentElement;
      const out: Element[] = [h];
      if (!root) { return out; }
      const hof = root.querySelector('.c15-hof');
      if (hof) { out.push(hof); }
      if (window.innerWidth > 900) {
        const z = root.querySelector('.zig');
        if (z) {
          out.push(z);
          const rows = z.querySelectorAll(':scope>.zrow');
          for (let i = 1; i < rows.length; i++) { out.push(rows[i]); }
        }
      }
      return out;
    };
    const onWheel = (e: WheelEvent): void => {
      const h = hero.current;
      if (!h || !h.offsetParent || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) { return; }
      const host = scrollHostOf(h);
      if (Date.now() < lock) { e.preventDefault(); return; }
      if (canScrollInside(e.target as Element, host, e.deltaY)) { return; }
      const hd = document.querySelector('header.hd');
      const top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
      const avail = window.innerHeight - top; // 머리글 밑으로 보이는 높이
      const P = pages(h);
      const t = P.map(p => p.getBoundingClientRect().top - top); // 칸 윗변이 머리글 밑까지 남은 거리
      const ht = P.map((p, i) => i < P.length - 1 ? t[i + 1] - t[i] : p.getBoundingClientRect().height);
      const y = scrollTopOf(host);
      let to = -1;
      if (e.deltaY > 0) {
        let n = -1;
        for (let i = 0; i < t.length; i++) { if (t[i] > 2) { n = i; break; } }
        // 다음 칸이 화면 안에 들어와 있으면(지금 칸을 끝까지 봤으면, 60px 안쪽 차이는 무시) 다음 칸으로
        if (n >= 0 && t[n] <= avail + 60) { to = y + t[n]; }
      } else if (y > 0) {
        let k = -1, c = -1;
        for (let i = 0; i < t.length; i++) { if (Math.abs(t[i]) <= 2) { k = i; } if (t[i] < -2) { c = i; } }
        if (k > 0) {
          // 칸 맨 위에 맞춰져 있으면 이전 칸으로 (긴 칸이면 그 칸의 끝이 보이게)
          to = ht[k - 1] <= avail + 60 ? y + t[k - 1] : y + t[k] - avail;
        } else if (k < 0 && c >= 0 && (ht[c] <= avail + 60 ? t[c] + ht[c] > 0 : t[c] > -160)) {
          // 지금 칸 안이면 그 칸 맨 위로
          to = y + t[c];
        }
      }
      if (to < 0) { return; }
      e.preventDefault();
      lock = Date.now() + (reducedMotion() ? 200 : 900); // 트랙패드 관성으로 두 번 넘어가지 않게
      const opt: ScrollToOptions = { top: Math.round(to), behavior: reducedMotion() ? 'auto' : 'smooth' };
      if (host === window) { window.scrollTo(opt); } else { (host as HTMLElement).scrollTo(opt); }
    };
    document.addEventListener('wheel', onWheel, { passive: false } as AddEventListenerOptions);
    return () => document.removeEventListener('wheel', onWheel, { passive: false } as EventListenerOptions);
  }, []);

  /* 지그재그: 가운데 선이 스크롤만큼 차오르고, 지나간 단계 점이 켜짐 */
  const zig = React.useRef<HTMLElement>(null);
  const [zp, setZp] = React.useState(0);
  const [zon, setZon] = React.useState<boolean[]>([false, false, false, false]);
  useScrollTick(zig, () => {
    const z = zig.current;
    if (!z || !z.offsetParent) { return; }
    const r = z.getBoundingClientRect(), vh = window.innerHeight;
    const rows = z.querySelectorAll('.zrow');
    // 점 켜짐: 점이 화면 55% 지점보다 위로 올라왔거나, 지금 보고 있는 칸(윗변이 화면 위쪽 절반)의 점이 화면 안에 있으면 켜져요.
    // 선 끝: 켜진 점 중 마지막 점의 가운데까지만. 점과 점 사이에서 멈추거나 점 밑으로 삐져나오지 않아요
    let lim = vh * 0.55;
    rows.forEach(w => { const b = w.getBoundingClientRect(), c = b.top + b.height / 2; if (b.top < vh * 0.5 && c < vh) { lim = Math.max(lim, c); } });
    const next: boolean[] = [];
    let end = -1;
    rows.forEach(w => { const b = w.getBoundingClientRect(), c = b.top + b.height / 2, on = c <= lim + 1; next.push(on); if (on) { end = c; } });
    setZp(end < 0 ? 0 : Math.round(Math.max(0, Math.min(r.height, end - r.top - 146)))); // 146: 가운데 선 시작 위치 (design/hub-overrides.css 의 .zig::before top 과 같게)
    setZon(p => p.join() === next.join() ? p : next);
  }, []);
  const zr = (i: number, rev: boolean): string => 'zrow' + (rev ? ' rev' : '') + (zon[i] ? ' on' : '');
  const KIND = { a: ['t-a', 'Agent'], s: ['t-s', 'Skill'], h: ['t-h', 'HTML'] };

  return (
    <>
      <section className="hero" ref={hero}>
        <Globe pins={pins} dark={!!props.dark} boxRef={hero} cueRef={cue} rootRef={props.rootRef || hero} onPin={p => api.go(p.view, p.id)} />
        <span className="blob" style={{ width: 110, height: 110, left: '8%', top: '22%', transform: 'rotate(-10deg)' }} />
        <span className="blob" style={{ width: 80, height: 80, right: '10%', top: '20%', borderRadius: '50%' }} />
        <span className="blob" style={{ width: 120, height: 120, right: '14%', bottom: -30, transform: 'rotate(12deg)' }} />
        <div className="wrap" style={{ position: 'relative' }}>
          <h1 className={HERO_SUB ? 'hero-h-sub' : undefined}><Hl t={line[0]} /><br /><span className="hl"><Hl t={line[1]} /></span></h1>
          {HERO_SUB ? <p className="hero-sub">{HERO_SUB.split('\n').map((t, i) => <React.Fragment key={i}>{i ? <br /> : null}{t}</React.Fragment>)}</p> : null}
          <InlineSearch api={api} scope="all" formId="mv-homeSearch" className="search" label="통합 검색" placeholder="통합 검색"
            labelClass={'b6-sx ' + sIn} labelRef={sf} inputRef={qIn} noClose={true} />
          <nav className="hero-links" aria-label="주요 메뉴">
            <Go go={api.go} view="market"><b>Marketplace</b><span>{market}개</span></Go>
            <Go go={api.go} view="ideas"><b>Idea Board</b><span>공감 모으는 중 {gathering}개</span></Go>
            <Go go={api.go} view="cases"><b>Client Solutions</b><span>솔루션 {cases.reduce((n, c) => n + c.solutions.length, 0)}개</span></Go>
            <Go go={api.go} view="maker"><b>Agent 등록 가이드</b><span>만들러 가기</span></Go>
          </nav>
        </div>
        <a className={'b5-cue' + (cueGone ? ' b10-gone' : '')} href="#home" aria-label="아래로 스크롤" ref={cue}
          onClick={e => {
            e.preventDefault();
            const h = hero.current, nx = h && h.nextElementSibling, n = nx && (nx.firstElementChild || nx);
            if (!h || !n) { return; }
            // 휠로 넘어갈 때와 같은 자리(머리글 바로 밑)에 맞춰요
            const host = scrollHostOf(h), hd = document.querySelector('header.hd');
            const top = Math.round(scrollTopOf(host) + n.getBoundingClientRect().top - (hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0));
            const opt: ScrollToOptions = { top, behavior: reducedMotion() ? 'auto' : 'smooth' };
            if (host === window) { window.scrollTo(opt); } else { (host as HTMLElement).scrollTo(opt); }
          }}>
          <span className="c14-t" aria-hidden="true">SCROLL</span><i aria-hidden="true" /></a>
      </section>
      <div className="wrap">
        <HallOfFame api={api} />
        <section className="zig" aria-labelledby="hub-stH" ref={zig} style={{ '--zp': zp + 'px' } as React.CSSProperties}>
          <h2 id="hub-stH" className="rv">이렇게 시작해 볼까요?</h2>
          <div className={zr(0, false)}>
            <div className="zbox rv"><span className="zn">01</span><h3>AX 도구 활용하기</h3><p>동료들의 노하우가 담긴 도구를 내 업무에도 활용해 보세요</p>
              <Go go={api.go} view="market" className="btn pri b6-more b6-home">Marketplace 가기<ArrowMore /></Go></div>
            <div className="zside rv" style={{ '--d': '140ms' } as React.CSSProperties}>
              <ul className="zfacts">
                <li className="rv"><span className="kchip t-a has-kico"><KindIco k="a" />Agent</span><span>반복되는 업무를<br />쉽고 빠르게 진행해 보세요</span></li>
                <li className="rv" style={{ '--d': '140ms' } as React.CSSProperties}><span className="kchip t-s has-kico"><KindIco k="s" />Skill</span><span>맞춤형 결과를<br />간편하게 받아 보세요</span></li>
                <li className="rv" style={{ '--d': '280ms' } as React.CSSProperties}><span className="kchip t-h has-kico"><KindIco k="h" />HTML</span><span>다양한 정보를<br />유용하게 활용해 보세요</span></li>
              </ul>
              {fresh.length ? <div className="znew"><p className="znew-h rv">NEW</p>
                {fresh.map((x, k) => (
                  <Go key={x.k + x.id} go={api.go} view={x.view} id={x.id} className="znew-r rv" style={{ '--d': (k + 1) * 140 + 'ms' } as React.CSSProperties}>
                    <span className={'zk has-kico ' + KIND[x.k][0]}><KindIco k={x.k} />{KIND[x.k][1]}</span><b>{x.title}</b><em>{monthDay(x.created)}</em></Go>
                ))}</div> : null}
            </div>
          </div>
          <div className={zr(1, true)}>
            <div className="zbox rv"><span className="zn">02</span><h3>아이디어 나누기</h3><p>업무 아이디어를 공유하고, 함께 만들어갈 동료를 모아 보세요</p>
              <Go go={api.go} view="ideas" className="btn pri b6-more b6-home">Idea Board 가기<ArrowMore /></Go></div>
            <div className="zside rv" style={{ '--d': '140ms' } as React.CSSProperties}><p className="zlead rv">최근 올라온 아이디어</p>
              {recentIdeas.length ? <div className="c14-notes">{recentIdeas.map(i => {
                const days = daysSince(i.created, api.now);
                const mk = api.makers(i.id).length;
                // 시안 11/25 ib3: SharePoint 카테고리 열 색 종이 (참고한 원문이 있어도 Idea Board처럼 같은 종이)
                return (
                  <Go key={i.id} go={api.go} view="idea" id={i.id} className="c14-pn t-etc ib3c" style={catVars(i.category, ideaCats(api))}>
                    <span className="c14-top"><span className="c14-kd ib3-k">{catLabel(i)}</span><span>{days > 0 ? days + '일 전' : '오늘'}</span></span>
                    <b>{i.title}</b><span className="c14-meta"><span>♡ {api.likeCount('Idea', i.id)}</span>{mk ? <span>{mk}명이 함께 만들고 있어요</span> : null}</span></Go>
                );
              })}</div> : <p className="note">아직 올라온 아이디어가 없어요. 첫 아이디어를 올려 보세요</p>}
            </div>
          </div>
          <div className={zr(2, false)}>
            <div className="zbox rv"><span className="zn">03</span><h3>프로젝트 사례 살펴보기</h3><p>과거 프로젝트에서 새로운 업무 인사이트를 발견해 보세요</p>
              <Go go={api.go} view="cases" className="btn pri b6-more b6-home">Client Solutions 가기<ArrowMore /></Go></div>
            <div className="zside rv" style={{ '--d': '140ms' } as React.CSSProperties}><p className="zlead rv">최근 고객사 솔루션 사례</p>
              {recentSols.length ? (
                <div className="zcases c18-cases" role="table" aria-label="최근 고객사 솔루션 사례">
                  <div className="cb-row cb-head" role="row"><span role="columnheader">업종</span><span role="columnheader">종류</span><span role="columnheader">솔루션</span></div>
                  {recentSols.map(({ c, k }) => { const s = c.solutions[k]; return (
                    <Go key={c.id + ':' + k} go={api.go} view="case" id={c.id} sub={k || undefined} className="cb-row">
                      <span className="cb-c1" role="cell"><span className="cc-dept ct-ind">{c.industry || '기타'}</span></span>
                      {/* 순서: 업종 · 종류 · 솔루션 */}
                      <span className="cb-c4" role="cell"><KindTag icon className="sc-kd" k={SOL_LABEL[s.kind]} /></span>
                      <span className="cb-c2" role="cell"><b className="cb-ttl">{s.name}</b>{s.does ? <small className="cb-chg">{s.does}</small> : null}</span>
                    </Go>
                  ); })}
                </div>
              ) : <p className="note">아직 올라온 사례가 없어요</p>}
            </div>
          </div>
          <div className={zr(3, true)}>
            <div className="zbox rv"><span className="zn">04</span><h3>직접 만들고 공유하기</h3><p>Agent를 올바르고 안전하게 만들어 동료들과 공유하세요</p>
              <span className="zbtns"><Go go={api.go} view="maker" className="btn b6-more">Agent 등록 가이드 보기<ArrowMore /></Go>
                <button type="button" className="btn pri b6-home" onClick={() => api.launchDesk()}>공유하러 가기 ↗</button></span></div>
            <div className="zside rv" style={{ '--d': '140ms' } as React.CSSProperties}>
              <ol className="zflow">
                <li className="rv"><b>제작</b><span>Copilot Studio 또는<br />Agent Builder에서 제작</span></li>
                <li className="rv" style={{ '--d': '140ms' } as React.CSSProperties}><b>소개</b><span>Agent의 활용 목적과<br />주요 기능 소개</span></li>
                <li className="rv" style={{ '--d': '280ms' } as React.CSSProperties}><b>등록 신청</b><span>Agent를 통해<br />정식 등록 신청</span></li>
              </ol></div>
          </div>
        </section>
      </div>
    </>
  );
}
