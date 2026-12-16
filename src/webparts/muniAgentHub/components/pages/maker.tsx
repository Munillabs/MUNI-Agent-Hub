/* Agent 등록 가이드: 배포 신청 안내 + 좌우로 넘기는 가이드 카드 7장 (시안 'Agent 등록 가이드 프로토타입') */
import * as React from 'react';
import { IHubApi } from '../api';
import { Crumb } from '../ui';
import { reducedMotion } from '../mv';

/* ---------- 아이콘 ---------- */
const ICONS: { [k: string]: JSX.Element } = {
  spark: <><path fill="currentColor" strokeWidth="1.2" d="M11 2.8c.7 4.5 2.4 7 6.3 7.9.6.1.6.8 0 .9-3.9.9-5.6 3.4-6.3 7.9-.7-4.5-2.4-7-6.3-7.9-.6-.1-.6-.8 0-.9C8.6 9.8 10.3 7.3 11 2.8z" /><path fill="currentColor" strokeWidth="1" d="M18.5 15c.3 2 1 3 2.8 3.4.3.1.3.4 0 .5-1.8.4-2.5 1.4-2.8 3.4-.3-2-1-3-2.8-3.4-.3-.1-.3-.4 0-.5 1.8-.4 2.5-1.4 2.8-3.4z" /></>,
  bot: <><path d="M12 8V4H8" /><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M2 14h2M20 14h2M15 13v2M9 13v2" /></>,
  route: <><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></>,
  shield: <><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="M9 12l2 2 4-4" /></>,
  hammer: <><path d="M15 12l-8.5 8.5a2.12 2.12 0 0 1-3-3L12 9" /><path d="M17.64 15L22 10.64" /><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91" /></>,
  globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>,
  plug: <><path d="M12 22v-5" /><path d="M9 8V2M15 8V2" /><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z" /></>,
  card: <><rect x="2" y="5" width="20" height="14" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M5 16c.5-1.6 1.7-2.5 3-2.5s2.5.9 3 2.5M14 10h5M14 14h3" /></>,
  list: <><path d="M3 5l2 2 3-3M3 12l2 2 3-3M3 19l2 2 3-3" /><path d="M12 6h9M12 13h9M12 20h9" /></>,
  rocket: <><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" /><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" /><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" /></>,
  arrow: <path d="M5 12h14M12 5l7 7-7 7" />,
  restart: <><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>,
  left: <path d="M15 18l-6-6 6-6" />,
  right: <path d="M9 18l6-6-6-6" />,
  tick: <><circle cx="12" cy="12" r="10" /><path d="M8.5 12.5l2.5 2.5 4.5-5" /></>
};
const Ic = (p: { n: string; s: number }): JSX.Element => <svg aria-hidden="true" width={p.s} height={p.s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[p.n]}</svg>;

/* ---------- 카드 내용 (문구는 초안: 실제 규칙이 정해지면 여기만 고치면 돼요) ---------- */
interface ISlide { name: string; icon: string; tone: string; eyebrow: string; title: string; lead: string; body: JSX.Element }
const Rows = (p: { rows: [number, string, string][] }): JSX.Element => (
  <ol className="agd-rows agd-blk">{p.rows.map(([n, b, d]) => <li key={n}><span className="agd-n">{n}</span><div><b>{b}</b><span className="agd-d">{d}</span></div></li>)}</ol>
);
const CHECKS = ['테스트 대화로 동작을 확인했어요', '쓰는 커넥터·MCP가 허용 또는 승인된 목록에 있어요', 'Profile Card 소개를 적어 뒀어요'];
/** 신청 전 체크리스트 (저장하지 않는 확인용) */
function CheckList(): JSX.Element {
  const [on, setOn] = React.useState<boolean[]>(CHECKS.map(() => false));
  return <>
    <div className="agd-chk agd-blk">{CHECKS.map((t, k) => (
      <label key={k} className={on[k] ? 'on' : undefined}><input type="checkbox" checked={on[k]} onChange={e => { const v = e.target.checked; setOn(on.map((x, i) => i === k ? v : x)); }} />{t}</label>))}</div>
    <p className="agd-cnt" aria-live="polite">{on.filter(Boolean).length} / {CHECKS.length} 확인했어요</p>
  </>;
}
const slidesOf = (api: IHubApi): ISlide[] => [
  {
    name: '전체 흐름', icon: 'route', tone: 'navy', eyebrow: '전체 흐름', title: 'Agent를 올리기까지 3단계예요', lead: '지금 보는 카드 7장이 1단계예요. 끝까지 넘기면 배포를 신청할 수 있어요.',
    body: <Rows rows={[
      [1, '시작 가이드', '만들기 전에 알아둘 것을 카드로 읽어요. (지금 보는 화면)'],
      [2, '배포 신청하기', 'Copilot Studio Agent는 배포 관리자에게 신청해요.'],
      [3, 'Marketplace에 공유하기', 'Profile Card를 등록하면 Store에서 동료가 찾아 써요. Agent Builder Agent는 여기부터 시작해요.']]} />
  },
  {
    name: '처음 Agent 만들기', icon: 'bot', tone: 'purple', eyebrow: '처음 만들기 · 10분', title: 'Agent Builder로 첫 Agent를 만들어요', lead: '복잡한 설정 없이 대화하듯 만들 수 있어서, 처음이라면 여기서 시작하는 걸 권해요.',
    body: <Rows rows={[
      [1, '이름과 역할을 한 줄로 정해요', '예: 회의록에서 할 일만 뽑아 주는 도우미'],
      [2, '지시문과 참고 자료를 넣어요', '어떻게 답할지, 어떤 자료를 볼지 적어 줘요.'],
      [3, '테스트 대화로 확인해요', '실제로 쓸 질문 두세 개를 던져 보고 고쳐요.']]} />
  },
  {
    name: '환경과 배포 규칙', icon: 'shield', tone: 'green', eyebrow: '환경과 배포 규칙', title: 'Dev에서 만들고, Prod는 배포 관리자가 올려요', lead: '내가 만든 Agent가 바로 모두에게 열리지는 않아요. 배포 관리자가 확인한 뒤에 올라가요.',
    body: <div className="agd-env agd-blk">
      <div className="agd-box"><h3><Ic n="hammer" s={18} />Dev</h3><p>만들고 테스트하는 곳이에요. 누구나 자유롭게 써 볼 수 있어요.</p></div>
      <div className="agd-to"><span>배포 관리자</span><Ic n="arrow" s={22} /></div>
      <div className="agd-box prod"><h3><Ic n="globe" s={18} />Prod</h3><p>동료들이 실제로 쓰는 곳이에요. 배포 관리자만 올려요.</p></div>
    </div>
  },
  {
    name: '커넥터와 MCP', icon: 'plug', tone: 'amber', eyebrow: '커넥터 · MCP', title: '써도 되는 커넥터와 MCP를 확인해요', lead: '연결하려는 도구가 아래 세 가지 중 어디에 있는지 먼저 봐 주세요.',
    body: <>
      <ul className="agd-tri agd-blk">
        <li className="ok"><span className="agd-tg">허용</span><span className="agd-d">신청 없이 바로 써도 돼요.</span></li>
        <li className="ask"><span className="agd-tg">승인 필요</span><span className="agd-d">승인을 받은 뒤에 쓸 수 있어요.</span></li>
        <li className="no"><span className="agd-tg">차단</span><span className="agd-d">쓸 수 없어요. 다른 방법을 찾아야 해요.</span></li>
      </ul>
      <button type="button" className="agd-link" onClick={() => api.soon('커넥터·MCP 전체 목록')}>전체 목록 보기<Ic n="arrow" s={16} /></button>
    </>
  },
  {
    name: 'Profile Card 작성법', icon: 'card', tone: 'pink', eyebrow: 'Profile Card', title: 'Store 카드에 보이는 소개를 이렇게 써요', lead: '동료는 이 카드 한 장만 보고 써 볼지 정해요. 짧고 구체적으로 적어 주세요.',
    body: <div className="agd-pc agd-blk">
      <div className="agd-pcard" role="group" aria-label="Profile Card 예시"><div className="agd-pt"><span className="agd-pi"><Ic n="bot" s={20} /></span><b>회의록 할 일 도우미</b></div><p>회의록을 붙여 넣으면 할 일과 담당자를 표로 정리해 줘요.</p><div className="agd-tags"><span>회의 후</span><span>업무 정리</span></div></div>
      <ul className="agd-tips">{['이름에 하는 일이 보이게 써요.', '소개는 한두 문장으로 줄여요.', '언제 쓰면 좋은지 태그로 달아 줘요.'].map(t => <li key={t}><Ic n="tick" s={18} /><span>{t}</span></li>)}</ul>
    </div>
  },
  {
    name: '신청 전 체크리스트', icon: 'list', tone: 'navy', eyebrow: '신청 전 점검', title: '신청하기 전에 세 가지만 확인해요', lead: '체크하지 않아도 신청은 할 수 있어요. 빠뜨린 게 없는지 훑어보는 용도예요.',
    body: <CheckList />
  },
  {
    name: '배포 신청', icon: 'rocket', tone: 'purple', eyebrow: '마지막 카드', title: '준비가 끝났다면 배포를 신청해요', lead: '신청하면 배포 관리자가 확인하고, 올라간 뒤에는 Marketplace에 공유할 수 있어요.',
    body: <>
      <Rows rows={[
        [2, '배포 신청하기', 'Copilot Studio Agent는 아래 버튼으로 신청해요.'],
        [3, 'Marketplace에 공유하기', 'Profile Card를 등록하면 Store에 보여요.']]} />
      <button type="button" className="agd-cta agd-final" onClick={() => api.launchDesk()}><Ic n="bot" s={20} />배포 신청하기</button>
      <p className="agd-note">Agent Builder로 만든 Agent는 신청 없이 Profile Card 등록부터 하면 돼요.</p>
    </>
  }
];

/* ---------- 카드 넘기기: 화살표 단추 · 점 · 좌우 화살표 키 · 밀어서 넘기기 ---------- */
function Deck(props: { api: IHubApi }): JSX.Element {
  const slides = slidesOf(props.api);
  const last = slides.length - 1;
  const [idx, setIdx] = React.useState(0);
  const cur = React.useRef(0);
  const track = React.useRef<HTMLDivElement>(null);
  /** 단추로 넘기는 동안에는 스크롤 위치로 카드를 다시 계산하지 않아요 */
  const lock = React.useRef(0);
  const set = (i: number): void => { cur.current = i; setIdx(i); };
  const hold = (ms: number): void => { window.clearTimeout(lock.current); lock.current = window.setTimeout(() => { lock.current = 0; }, ms); };
  const go = (to: number): void => {
    const el = track.current;
    const i = Math.max(0, Math.min(last, to));
    const still = reducedMotion();
    set(i);
    hold(still ? 80 : 1300);
    if (el) { el.scrollTo({ left: i * el.clientWidth, behavior: still ? 'auto' : 'smooth' }); }
  };

  // 손가락 · 트랙패드로 밀어서 넘겼을 때 점과 숫자를 맞춤, 폭이 바뀌면 보던 카드에 그대로
  React.useEffect(() => {
    const el = track.current;
    if (!el) { return undefined; }
    let raf = 0;
    const sync = (): void => {
      const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
      if (i !== cur.current && i >= 0 && i <= last) { set(i); }
    };
    const onScroll = (): void => { window.cancelAnimationFrame(raf); raf = window.requestAnimationFrame(() => { if (!lock.current) { sync(); } }); };
    const onEnd = (): void => { window.clearTimeout(lock.current); lock.current = 0; sync(); };
    let w = el.clientWidth;
    const onSize = (): void => { if (el.clientWidth === w) { return; } w = el.clientWidth; hold(150); el.scrollTo({ left: cur.current * w, behavior: 'auto' }); };
    el.addEventListener('scroll', onScroll);
    el.addEventListener('scrollend', onEnd);
    const ro = 'ResizeObserver' in window ? new ResizeObserver(onSize) : undefined;
    if (ro) { ro.observe(el); } else { window.addEventListener('resize', onSize); }
    return () => {
      window.cancelAnimationFrame(raf); window.clearTimeout(lock.current);
      el.removeEventListener('scroll', onScroll); el.removeEventListener('scrollend', onEnd);
      if (ro) { ro.disconnect(); } else { window.removeEventListener('resize', onSize); }
    };
  }, []);

  // 좌우 화살표 키 (글을 쓰는 칸 · 열린 창 안에서는 넘기지 않아요)
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
      const t = e.target as Element | null;
      if (t && t.closest && t.closest('input:not([type=checkbox]),textarea,select,[contenteditable=true],[role=dialog],[role=menu],[role=listbox],[role=tablist]')) { return; }
      if (document.querySelector('[role=dialog][aria-modal=true]')) { return; }
      e.preventDefault();
      go(cur.current + (e.key === 'ArrowRight' ? 1 : -1));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // 보이지 않는 카드는 Tab · 화면 읽기에서 빼요 (React 17은 inert 속성을 몰라서 직접 넣음)
  React.useEffect(() => {
    if (!track.current) { return; }
    Array.prototype.forEach.call(track.current.children, (s: Element, i: number) => { if (i === idx) { s.removeAttribute('inert'); } else { s.setAttribute('inert', ''); } });
  }, [idx]);

  return (
    <section className="agd-deck" aria-label="시작 가이드" aria-roledescription="카드 캐러셀">
      <div className="agd-stage">
        <div className="agd-track" ref={track} tabIndex={0} role="group" aria-label="가이드 카드. 좌우 화살표 키로 넘겨요">
          {slides.map((s, k) => (
            <section key={s.name} className={'agd-slide t-' + s.tone} aria-roledescription="카드" aria-label={`${k + 1} / ${slides.length} ${s.name}`} aria-hidden={k !== idx}>
              <div className="agd-vis" aria-hidden="true"><span className="agd-no">{`0${k + 1}`}</span><div className="agd-ico"><Ic n={s.icon} s={52} /></div></div>
              <div className="agd-body"><p className="agd-eye">{s.eyebrow}</p><h2>{s.title}</h2><p className="agd-lead">{s.lead}</p>{s.body}</div>
            </section>))}
        </div>
        <button type="button" className="agd-arw l" aria-label="이전 카드" disabled={idx === 0} onClick={() => go(idx - 1)}><Ic n="left" s={28} /></button>
        <button type="button" className={'agd-arw r' + (idx === last ? ' rs' : '')} aria-label={idx === last ? '처음으로 돌아가기' : '다음 카드'} title={idx === last ? '처음으로' : undefined} onClick={() => go(idx === last ? 0 : idx + 1)}><Ic n={idx === last ? 'restart' : 'right'} s={28} /></button>
      </div>
      <div className="agd-bot">
        <div className="agd-dots" role="group" aria-label="카드 선택">{slides.map((s, k) => <button key={s.name} type="button" aria-label={`${k + 1}번째 카드로 이동: ${s.name}`} aria-current={k === idx ? 'true' : undefined} onClick={() => go(k)}><i /></button>)}</div>
        <span className="agd-pg" aria-live="polite"><b>{idx + 1}</b> / {slides.length}</span>
      </div>
    </section>
  );
}

export function MakerLab(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  return (
    <div className="wrap agd">
      <Crumb go={api.go} items={[{ label: 'Home', view: 'home' }, { label: 'Marketplace', view: 'market' }, { label: 'Agent', view: 'agents' }, { label: 'Agent 등록 가이드' }]} />
      <header className="agd-head"><h1>Agent 등록 가이드</h1><p>Agent를 만들고, 배포를 신청하고, Marketplace에 공유하기까지 필요한 과정을 안내해 드려요.</p></header>
      <section className="agd-apply" aria-labelledby="hub-agd-ap">
        <span className="agd-ai" aria-hidden="true"><Ic n="spark" s={26} /></span>
        <div className="agd-at"><h2 id="hub-agd-ap">배포 신청하기</h2><p>Agent 배포 신청은 배포 Agent에게 맡겨 주세요.<br />배포 완료 시, Marketplace에서 찾을 수 있어요.</p></div>
        <button type="button" className="agd-cta" onClick={() => api.launchDesk()}><Ic n="bot" s={22} />배포 Agent 열기</button>
      </section>
      <Deck api={api} />
    </div>
  );
}
