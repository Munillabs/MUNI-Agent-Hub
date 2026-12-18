/* Agent 등록 가이드: 배포 신청 안내 + 스크롤로 읽는 안내 문서와 오른쪽 목차 (시안 'Agent 등록 가이드 프로토타입 (스크롤형)') */
import * as React from 'react';
import { IHubApi } from '../api';
import { Crumb } from '../ui';
import { reducedMotion, scrollHostOf, scrollTopOf } from '../mv';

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

/* ---------- 안내 문서 (문구는 초안: 실제 규칙이 정해지면 여기만 고치면 돼요) ---------- */
const CHECKS = ['테스트 대화로 동작을 확인했어요', '쓰는 커넥터·MCP가 허용 또는 승인된 목록에 있어요', 'Profile Card 소개를 적어 뒀어요'];
/** 신청 전 체크리스트 (저장하지 않는 확인용) */
function CheckList(): JSX.Element {
  const [on, setOn] = React.useState<boolean[]>(CHECKS.map(() => false));
  return <>
    <div className="agd2-chk">{CHECKS.map((t, k) => (
      <label key={k}><input type="checkbox" checked={on[k]} onChange={e => { const v = e.target.checked; setOn(on.map((x, i) => i === k ? v : x)); }} />{t}</label>))}</div>
    <p className="agd2-cnt" aria-live="polite">{on.filter(Boolean).length} / {CHECKS.length} 확인했어요</p>
  </>;
}
/** 목차 순서 (구간 id 끝 글자). 주소의 #은 화면 이동에 쓰이므로, 목차는 단추로 그 구간까지 스크롤만 해요 */
const TOC: { k: string; label: string; sub?: boolean }[] = [
  { k: 'top', label: '전체 흐름' }, { k: 's1', label: '1단계 시작 가이드' },
  { k: 'c1', label: 'Agent 만들기', sub: true }, { k: 'c2', label: '환경과 배포 규칙', sub: true }, { k: 'c3', label: '커넥터와 MCP', sub: true },
  { k: 'c4', label: 'Profile Card 작성법', sub: true }, { k: 'c5', label: '신청 전 점검', sub: true }, { k: 's2', label: '2단계 배포 신청하기' }
];
const idOf = (k: string): string => 'hub-agd2-' + k;

function GuideDoc(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const [cur, setCur] = React.useState('top');
  const root = React.useRef<HTMLDivElement>(null);
  const toc = React.useRef<HTMLElement>(null);
  const jump = (k: string): void => {
    const el = document.getElementById(idOf(k));
    if (el) { el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
    setCur(k);
  };
  // 스크롤 위치에 따라 목차의 지금 구간을 표시 (SharePoint는 창이 아니라 안쪽 상자가 스크롤돼요)
  React.useEffect(() => {
    let host = scrollHostOf(root.current);
    let raf = 0;
    const spy = (): void => {
      raf = 0;
      const vh = host === window ? window.innerHeight : (host as HTMLElement).clientHeight;
      const top = host === window ? 0 : (host as HTMLElement).getBoundingClientRect().top;
      const line = top + vh * 0.3;
      let k = 'top';
      TOC.forEach(t => { const el = document.getElementById(idOf(t.k)); if (el && el.getBoundingClientRect().top <= line) { k = t.k; } });
      const sh = host === window ? document.documentElement.scrollHeight : (host as HTMLElement).scrollHeight;
      if (scrollTopOf(host) + vh >= sh - 4) { k = 's2'; }
      setCur(p => p === k ? p : k);
      // 목차 고정: SharePoint 안쪽 상자에서는 sticky가 풀릴 수 있어 직접 위치를 맞춰요
      const nav = toc.current, box = root.current;
      if (nav && box) {
        let y = 0;
        if (window.matchMedia('(min-width:761px)').matches) {
          const r = box.getBoundingClientRect();
          y = Math.max(0, Math.min(top + 96 - r.top, r.height - nav.offsetHeight));
        }
        nav.style.transform = y ? 'translateY(' + Math.round(y) + 'px)' : '';
      }
    };
    const on = (): void => { if (!raf) { raf = window.requestAnimationFrame(spy); } };
    const rehost = (): void => { const h = scrollHostOf(root.current); if (h !== host) { host.removeEventListener('scroll', on); host = h; host.addEventListener('scroll', on, { passive: true } as AddEventListenerOptions); } on(); };
    host.addEventListener('scroll', on, { passive: true } as AddEventListenerOptions);
    window.addEventListener('resize', rehost);
    const t = window.setTimeout(rehost, 500);
    spy();
    return () => { host.removeEventListener('scroll', on); window.removeEventListener('resize', rehost); window.clearTimeout(t); if (raf) { window.cancelAnimationFrame(raf); } };
  }, []);
  const Sec = (p: { k: string; n: string; title: string; lead: string; children: React.ReactNode }): JSX.Element => (
    <section className="agd2-sec" id={idOf(p.k)} aria-labelledby={idOf(p.k) + 'h'}>
      <h3 id={idOf(p.k) + 'h'}><span className="agd2-n">{p.n}</span>{p.title}</h3>
      <p className="agd2-t">{p.lead}</p>
      <div className="agd2-body">{p.children}</div>
    </section>
  );
  return (
    <div className="agd2-cols" ref={root}>
      <div className="agd2-doc">
        <section className="agd2-lead" id={idOf('top')} aria-labelledby="hub-agd2-ovh">
          <h2 id="hub-agd2-ovh">Agent를 올리기까지 2단계예요</h2>
          <p className="agd2-sum">단계를 누르면 해당 안내로 바로 이동해요</p>
          <div className="agd2-flow">
            <button type="button" onClick={() => jump('s1')}><span className="agd2-k">1단계</span><b>시작 가이드</b><span className="agd2-d">만들기 전에 알아둘 것을 읽어요</span></button>
            <button type="button" onClick={() => jump('s2')}><span className="agd2-k">2단계</span><b>배포 신청하기</b><span className="agd2-d">Copilot Studio Agent는 배포 관리자에게 신청해요</span></button>
          </div>
        </section>

        <section className="agd2-part" id={idOf('s1')} aria-labelledby="hub-agd2-h1s">
          <div className="agd2-ph"><span className="agd2-num">1단계</span><h2 id="hub-agd2-h1s">시작 가이드</h2></div>
          <p className="agd2-intro">만들기 전에 알아둘 것을 순서대로 읽어요</p>
          <Sec k="c1" n="1-1" title="Agent Builder로 첫 Agent를 만들어요" lead="복잡한 설정 없이 대화하듯 만들 수 있어서, 처음이라면 여기서 시작하는 걸 권해요. 약 10분이 걸려요">
            <ol className="agd2-steps">
              <li><b>이름과 역할을 한 줄로 정해요</b><span>예: 회의록에서 할 일만 뽑아 주는 도우미</span></li>
              <li><b>지시문과 참고 자료를 넣어요</b><span>어떻게 답할지, 어떤 자료를 볼지 적어 줘요</span></li>
              <li><b>테스트 대화로 확인해요</b><span>실제로 쓸 질문 두세 개를 던져 보고 고쳐요</span></li>
            </ol>
          </Sec>
          <Sec k="c2" n="1-2" title="Dev에서 만들고, Prod는 배포 관리자가 올려요" lead="내가 만든 Agent가 바로 모두에게 열리지는 않아요. 배포 관리자가 확인한 뒤에 올라가요">
            <p className="agd2-flowline"><b>Dev</b> → 배포 관리자 확인 → <b>Prod</b></p>
            <table className="agd2-tb"><thead><tr><th>환경</th><th>설명</th></tr></thead><tbody>
              <tr><th scope="row">Dev</th><td>만들고 테스트하는 곳이에요. 누구나 자유롭게 써 볼 수 있어요</td></tr>
              <tr><th scope="row">Prod</th><td>동료들이 실제로 쓰는 곳이에요. 배포 관리자만 올려요</td></tr>
            </tbody></table>
          </Sec>
          <Sec k="c3" n="1-3" title="써도 되는 커넥터와 MCP를 확인해요" lead="연결하려는 도구가 아래 세 가지 중 어디에 있는지 먼저 봐 주세요">
            <table className="agd2-tb"><thead><tr><th>상태</th><th>의미</th></tr></thead><tbody>
              <tr><th scope="row"><span className="agd2-dot ok" />허용</th><td>신청 없이 바로 써도 돼요</td></tr>
              <tr><th scope="row"><span className="agd2-dot ask" />승인 필요</th><td>승인을 받은 뒤에 쓸 수 있어요</td></tr>
              <tr><th scope="row"><span className="agd2-dot no" />차단</th><td>쓸 수 없어요. 다른 방법을 찾아야 해요</td></tr>
            </tbody></table>
            <button type="button" className="agd2-link" onClick={() => api.soon('커넥터·MCP 전체 목록')}>전체 목록 보기<Ic n="arrow" s={16} /></button>
          </Sec>
          <Sec k="c4" n="1-4" title="Store 카드에 보이는 소개를 이렇게 써요" lead="동료는 이 카드 한 장만 보고 써 볼지 정해요. 짧고 구체적으로 적어 주세요">
            <div className="agd2-pcard" role="group" aria-label="Profile Card 예시"><span className="agd2-lb">Profile Card 예시</span><b>회의록 할 일 도우미</b><p>회의록을 붙여 넣으면 할 일과 담당자를 표로 정리해 줘요</p><p className="agd2-tags">#회의 후 &nbsp;#업무 정리</p></div>
            <ul className="agd2-tips">
              <li>이름에 하는 일이 보이게 써요</li>
              <li>소개는 한두 문장으로 줄여요</li>
              <li>언제 쓰면 좋은지 태그로 달아 줘요</li>
              <li>Profile Card를 작성하면 그 내용이 Marketplace Store에 그대로 공유돼요. 따로 공유 절차는 없어요</li>
              <li>Agent Builder로 만든 Agent는 신청 없이 Profile Card 작성부터 시작해요</li>
            </ul>
          </Sec>
          <Sec k="c5" n="1-5" title="신청하기 전에 세 가지만 확인해요" lead="체크하지 않아도 신청은 할 수 있어요. 빠뜨린 게 없는지 훑어보는 용도예요">
            <CheckList />
          </Sec>
        </section>

        <section className="agd2-part" id={idOf('s2')} aria-labelledby="hub-agd2-h2s">
          <div className="agd2-ph"><span className="agd2-num">2단계</span><h2 id="hub-agd2-h2s">배포 신청하기</h2></div>
          <p className="agd2-intro">준비가 끝났다면 배포를 신청해요. 신청하면 배포 관리자가 확인해요</p>
          <div className="agd2-sec agd2-last">
            <p className="agd2-t0">Copilot Studio Agent는 배포 관리자에게 신청해요</p>
            <div style={{ marginTop: 16 }}><button type="button" className="agd-cta" onClick={() => api.launchDesk()}><Ic n="bot" s={20} />배포 Agent 열기</button></div>
            <p className="agd2-note">Agent Builder로 만든 Agent는 신청 없이 Profile Card 등록부터 하면 돼요</p>
          </div>
        </section>
      </div>

      <nav className="agd2-toc" ref={toc} aria-label="이 페이지 내용">
        <p className="agd2-tt">이 페이지 내용</p>
        <ul>{TOC.map(t => (
          <li key={t.k}><button type="button" className={(t.sub ? 'sub' : '') + (cur === t.k ? ' on' : '')} aria-current={cur === t.k ? 'location' : undefined} onClick={() => jump(t.k)}>{t.label}</button></li>))}</ul>
      </nav>
    </div>
  );
}

export function MakerLab(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  return (
    <div className="wrap agd">
      <Crumb go={api.go} items={[{ label: 'Home', view: 'home' }, { label: 'Marketplace', view: 'market' }, { label: 'Agent', view: 'agents' }, { label: 'Agent 등록 가이드' }]} />
      <header className="agd-head"><h1>Agent 등록 가이드</h1><p>Agent를 만들고, 배포를 신청하고, Marketplace에 공유하기까지 필요한 과정을 안내해 드려요</p></header>
      <section className="agd-apply" aria-labelledby="hub-agd-ap">
        <span className="agd-ai" aria-hidden="true"><Ic n="spark" s={26} /></span>
        <div className="agd-at"><h2 id="hub-agd-ap">배포 신청하기</h2><p>Agent 배포 신청은 배포 Agent에게 맡겨 주세요. 배포 완료 시, Marketplace에서 찾을 수 있어요</p></div>
        <button type="button" className="agd-cta" onClick={() => api.launchDesk()}><Ic n="bot" s={22} />배포 Agent 열기</button>
      </section>
      <GuideDoc api={api} />
    </div>
  );
}
