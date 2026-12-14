/* 나의 작업공간 (시안 그대로): 확인할 일, 나의 콘텐츠(종류별 수 · 탭 · 검색 · 정렬 · 10개씩 쪽 넘김 · 수정 · 삭제)
   받은 배지는 머리글의 프로필 패널에 있습니다. */
import * as React from 'react';
import { notices } from '../../models/activity';
import { HubView } from '../../models/types';
import { contains, mmdd } from '../../models/rules';
import { IHubApi } from '../api';
import { Crumb, Go, KindIco } from '../ui';
import { Mag } from '../mv';

function relDay(iso: string, now: Date): string {
  const d = new Date(iso);
  const days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  return days <= 0 ? '오늘' : days === 1 ? '어제' : mmdd(iso);
}
const I = (d: React.ReactNode): JSX.Element => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const ICON: { [k: string]: JSX.Element } = {
  n: I(<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4" />),
  a: I(<><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 4v4M9 13v1M15 13v1M10 17h4" /><circle cx="12" cy="3.5" r="1" /></>),
  s: I(<path d="M10 4a2 2 0 1 1 4 0v2h4a1 1 0 0 1 1 1v4h-2a2 2 0 1 0 0 4h2v4a1 1 0 0 1-1 1h-4v-2a2 2 0 1 0-4 0v2H6a1 1 0 0 1-1-1v-4h2a2 2 0 1 0 0-4H5V7a1 1 0 0 1 1-1h4z" />),
  h: I(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 13l-2 2 2 2M15 13l2 2-2 2" /></>),
  c: I(<><path d="M12 6.5C10.3 5.2 7.8 4.5 4 4.5v13c3.8 0 6.3.7 8 2 1.7-1.3 4.2-2 8-2v-13c-3.8 0-6.3.7-8 2z" /><path d="M12 6.5v13" /></>),
  i: I(<><path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1z" /><path d="M14 20v-5a1 1 0 0 1 1-1h5M8 9h8M8 12h4" /></>)
};
type K = 'a' | 's' | 'h' | 'c' | 'i';
const KL: { [k: string]: string } = { a: 'Agent', s: 'Skill', h: 'HTML', c: '고객 사례', i: '아이디어' };
/** draft: 임시저장본 (상세 화면이 없어서 '이어서 작성'으로 폼을 열어요) */
interface IRow { k: K; id: number; title: string; date: string; view: HubView; draft?: boolean }
/* ⋯ 메뉴 아이콘 */
const MI = (d: React.ReactNode): JSX.Element => <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const MI_OPEN = MI(<><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>);
const MI_EDIT = MI(<><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></>);
const MI_DEL = MI(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />);
const PER = 10;

export function MyWorkspace(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const d = api.data;
  const me = api.me;
  const todo = notices(d, me, api.now).filter(n => !!n.btn).slice(0, 5);
  const [tab, setTab] = React.useState<'all' | K | 'd'>('all');
  const [q, setQ] = React.useState('');
  const [sort, setSort] = React.useState('new');
  const [pg, setPg] = React.useState(1);
  const [add, setAdd] = React.useState(false);
  // 줄마다 '⋯' 메뉴 (수정 · 삭제 · 자세히). 열려 있는 줄의 키
  const [more, setMore] = React.useState('');
  React.useEffect(() => {
    if (!more) { return undefined; }
    const onDown = (e: MouseEvent): void => { const t = e.target as HTMLElement | null; if (!t || !t.closest || !t.closest('.mc-more')) { setMore(''); } };
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { setMore(''); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [more]);
  const isMe = (p?: { id: number }): boolean => !!p && p.id === me.id;
  const all: IRow[] = ([] as IRow[]).concat(
    d.agents.filter(a => isMe(a.owner)).map(a => ({ k: 'a' as K, id: a.id, title: a.title, date: a.created, view: 'agent' as HubView })),
    d.skills.filter(s => isMe(s.author)).map(s => ({ k: 's' as K, id: s.id, title: s.title, date: s.created, view: 'skill' as HubView })),
    d.htmls.filter(h => isMe(h.author)).map(h => ({ k: 'h' as K, id: h.id, title: h.title, date: h.created, view: 'htool' as HubView })),
    // 임시저장본은 내 것만, 마지막으로 저장한 날짜로
    (d.skillDrafts || []).filter(s => isMe(s.author)).map(s => ({ k: 's' as K, id: s.id, title: s.title, date: s.modified, view: 'skill' as HubView, draft: true })),
    (d.htmlDrafts || []).filter(h => isMe(h.author)).map(h => ({ k: 'h' as K, id: h.id, title: h.title, date: h.modified, view: 'htool' as HubView, draft: true })),
    d.cases.filter(c => isMe(c.author)).map(c => ({ k: 'c' as K, id: c.id, title: c.title, date: c.created, view: 'case' as HubView })),
    d.ideas.filter(i => isMe(i.author)).map(i => ({ k: 'i' as K, id: i.id, title: i.title, date: i.created, view: 'idea' as HubView })));
  const cnt = (k: 'all' | K | 'd'): number => all.filter(r => k === 'all' || (k === 'd' ? !!r.draft : r.k === k)).length;
  const nDraft = cnt('d');
  const list = all.filter(r => (tab === 'all' || (tab === 'd' ? !!r.draft : r.k === tab)) && (!q.trim() || contains(r.title, q.trim())))
    .sort((x, y) => sort === 'name' ? x.title.localeCompare(y.title, 'ko') : sort === 'old' ? x.date.localeCompare(y.date) : y.date.localeCompare(x.date));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const page = Math.min(pg, pages);
  const shown = list.slice((page - 1) * PER, page * PER);
  const choose = (k: 'all' | K | 'd'): void => { setTab(k); setPg(1); };
  const edit = (r: IRow): void => {
    if (r.k === 'a') { api.openAgentForm(r.id); } else if (r.k === 's') { api.openSkillForm(r.id); } else if (r.k === 'h') { api.openHtmlForm(r.id); } else if (r.k === 'c') { api.openCaseForm(r.id); } else if (r.k === 'i') { api.openIdeaForm(r.id); }
  };
  const remove = async (r: IRow): Promise<void> => {
    const ok = r.k === 'a' ? await api.deleteAgent(r.id) : r.k === 's' ? await api.deleteSkill(r.id) : r.k === 'h' ? await api.deleteHtml(r.id) : r.k === 'c' ? await api.deleteCase(r.id) : await api.deleteIdea(r.id);
    // 삭제 후 목록 화면으로 넘어가는 동작이 있어 작업공간으로 돌아옵니다
    if (ok && (r.k === 'a' || r.k === 's' || r.k === 'h')) { api.go('me'); }
  };
  /** 삭제 확인 창 (다른 서비스에서 흔한 문구: '○○을 삭제할까요? / 삭제한 내용은 복구할 수 없어요.') */
  const DEL_WHAT: { [k: string]: string } = { s: 'Skill을', h: 'HTML을', c: '고객 사례를', i: '아이디어를' };
  const askDelete = (r: IRow): void => {
    api.confirm({
      title: `이 ${r.draft ? '임시저장본을' : DEL_WHAT[r.k] || '항목을'} 삭제할까요?`,
      body: '삭제한 내용은 복구할 수 없어요.',
      ok: '삭제', cancel: '취소',
      onOk: () => { remove(r).catch(() => undefined); }
    });
  };
  const emptyMsg = (): JSX.Element => {
    if (tab === 'd' && !q.trim()) { return <><b>임시저장한 콘텐츠가 없어요</b><span>Skill · HTML 등록 화면에서 &lsquo;임시저장&rsquo;을 누르면 여기에 모여요.</span></>; }
    if (q.trim()) { return <><b>&lsquo;{q.trim()}&rsquo;에 맞는 콘텐츠가 없어요</b><span>이름의 다른 단어로 찾아 보세요.</span></>; }
    if (!all.length) {
      return <><b>아직 올린 콘텐츠가 없어요</b><span>만든 Agent는 Prod에 배포되면 여기에 모여요. Skill과 HTML은 지금 바로 올릴 수 있어요.</span>
        <span className="mcb"><Go go={api.go} view="maker" className="btn sm pri">Maker Lab 가기</Go><button type="button" className="btn sm" onClick={() => api.openSkillForm()}>＋ Skill 등록</button></span></>;
    }
    const act = tab === 's' ? <button type="button" className="btn sm pri" onClick={() => api.openSkillForm()}>＋ Skill 등록</button>
      : tab === 'h' ? <button type="button" className="btn sm pri" onClick={() => api.openHtmlForm()}>＋ HTML 등록</button>
        : tab === 'c' ? <Go go={api.go} view="cases" className="btn sm pri">Case Library 가기</Go>
          : tab === 'i' ? <Go go={api.go} view="ideas" className="btn sm pri">Idea Board 가기</Go> : <Go go={api.go} view="maker" className="btn sm pri">Maker Lab 가기</Go>;
    return <><b>아직 올린 {tab === 'all' ? '콘텐츠가' : KL[tab] + (tab === 'c' || tab === 'i' ? '가' : tab === 'a' ? '가' : '이')} 없어요</b><span>올리면 여기에서 수정하고 지울 수 있어요.</span><span className="mcb">{act}</span></>;
  };
  return (
    <div className="wrap">
      <Crumb go={api.go} items={[{ label: 'Home', view: 'home' }, { label: '나의 작업공간' }]} />
      <div className="dh2"><div><h1>나의 작업공간</h1><p style={{ margin: 0, color: 'var(--ink2)' }}>내가 만든 것과 제안한 것을 한곳에서 봐요.</p></div></div>
      <div className="dgrid"><section className="dcard dtodo" aria-labelledby="hub-todo-h"><header><span className="dic t-n">{ICON.n}</span><h2 id="hub-todo-h">확인할 일 <span className="pill">{todo.length}</span></h2></header>
        {todo.length ? <ul className="mclist">{todo.map(n => (
          <li key={n.id}><span className="dn"><b>{n.title}</b><small>{n.sub} · {relDay(n.date, api.now)}</small></span>
            <span className="mcb"><Go go={api.go} view={n.view} id={n.target || undefined} className="btn sm">자세히</Go></span></li>
        ))}</ul> : <p className="note" style={{ margin: '4px 0 0' }}>지금 확인할 일이 없어요.</p>}
      </section></div>
      <section className="dsec mycon" id="mv-myCon" aria-labelledby="hub-mc-h">
        {/* 시안 c55: '콘텐츠 올리기'는 제목 줄 오른쪽, 검색·정렬은 탭 줄 오른쪽 */}
        <div className="mc-head"><h2 id="hub-mc-h">나의 콘텐츠</h2>
          <div className="mc-add menu-host"><button type="button" className="btn sm pri" aria-expanded={add} aria-controls="hub-my-add" onClick={() => setAdd(!add)}>＋ 콘텐츠 등록</button>
            <div className="avmenu" id="hub-my-add" hidden={!add}>
              <a href="#skills" onClick={e => { e.preventDefault(); setAdd(false); api.openSkillForm(); }}>Skill</a>
              <a href="#htools" onClick={e => { e.preventDefault(); setAdd(false); api.openHtmlForm(); }}>HTML</a>
              <Go go={api.go} view="ideas">아이디어</Go>
            </div></div></div>
        <div className="dstats" aria-label="나의 콘텐츠 수">
          {(['a', 's', 'h', 'c', 'i'] as K[]).map(k => <button key={k} type="button" className="dstat" aria-pressed={tab === k} onClick={() => choose(k)}><span className={'dic t-' + k}>{ICON[k]}</span><span className="dl">{KL[k]}</span><b>{cnt(k)}</b></button>)}
        </div>
        <div className="c55-row">
          <div className="mc-tabs" role="tablist" aria-label="콘텐츠 종류" id="mv-myTabs">
            {(['all', 'a', 's', 'h', 'c', 'i'] as ('all' | K)[]).map(k => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => choose(k)}>{k === 'all' ? '전체' : KL[k]} <small>{cnt(k)}</small></button>)}
            {/* 임시저장 탭은 임시저장본이 있을 때만 */}
            {nDraft || tab === 'd' ? <button type="button" role="tab" aria-selected={tab === 'd'} onClick={() => choose('d')}>임시저장 <small>{nDraft}</small></button> : null}
          </div>
          <div className="mc-tools">
            <label className="mc-q"><span className="sr">나의 콘텐츠 검색</span><span className="b4-f" style={{ height: 40 }}>
              <input type="search" id="hub-myQ" placeholder="이름으로 찾기" value={q} onChange={e => { setQ(e.target.value); setPg(1); }} />
              <button type="button" className="b4-btn b6-sbtn" aria-label="검색" onClick={() => { const el = document.getElementById('hub-myQ'); if (el) { el.focus(); } }}><Mag /></button></span></label>
            <label className="sortsel">정렬<select value={sort} onChange={e => setSort(e.target.value)}><option value="new">최근 올린 순</option><option value="old">오래된 순</option><option value="name">이름순</option></select></label>
          </div>
        </div>
        <table className="mctable"><thead><tr><th scope="col" className="c-k">종류</th><th scope="col">이름</th><th scope="col" className="c-d">올린 날짜</th><th scope="col" className="c-b"><span className="sr">동작</span></th></tr></thead>
          <tbody>{shown.map(r => {
            const key = r.k + r.id;
            return (
              <tr key={key} className={r.draft ? 'mc-draft' : undefined}><td className="c-k"><span className={'kchip t-' + r.k + ' c14-k has-kico'} data-c14k={r.k}><KindIco k={r.k} />{KL[r.k]}</span></td>
                <td className="c-n">{r.draft
                  ? <><a href={'#' + r.view} onClick={e => { e.preventDefault(); edit(r); }}>{r.title}</a><span className="dtag after">임시저장 중</span></>
                  : <Go go={api.go} view={r.view} id={r.id}>{r.title}</Go>}</td>
                <td className="c-d">{mmdd(r.date)}</td>
                <td className="c-b"><span className="mcb">
                  {/* 임시저장본: '이어서 작성' 알약 버튼을 ⋯ 왼쪽에 */}
                  {r.draft ? <button type="button" className="mc-cont-pill" onClick={() => edit(r)}>이어서 작성</button> : null}
                  {/* ⋯ 메뉴: 수정 · 삭제 · 자세히 (Agent는 AgentList 배포 기록이라 삭제 없음, 임시저장본은 상세 화면이 없어 자세히 없음) */}
                  <span className="mc-more">
                    <button type="button" className="mc-more-b" aria-haspopup="menu" aria-expanded={more === key} aria-label={`${r.title} 더 보기`} onClick={() => setMore(more === key ? '' : key)}>
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
                    </button>
                    {more === key ? (
                      <span className="mc-menu" role="menu">
                        {/* 상세 보기 · 수정 / 구분선 / 삭제 (빨간색). 임시저장본은 삭제만, Agent 는 삭제 없음 */}
                        {r.draft ? null : <button type="button" role="menuitem" onClick={() => { setMore(''); api.go(r.view, r.id); }}>{MI_OPEN}상세 보기</button>}
                        {r.draft ? null : <button type="button" role="menuitem" onClick={() => { setMore(''); edit(r); }}>{MI_EDIT}수정</button>}
                        {r.k !== 'a' && !r.draft ? <span className="mc-sep" role="separator" /> : null}
                        {r.k !== 'a' ? <button type="button" role="menuitem" className="del" onClick={() => { setMore(''); askDelete(r); }}>{MI_DEL}삭제</button> : null}
                      </span>
                    ) : null}
                  </span></span></td></tr>
            );
          })}</tbody></table>
        {!list.length ? <p className="mc-empty">{emptyMsg()}</p> : null}
        {pages > 1 ? <nav className="mc-pg" aria-label="페이지">
          <button type="button" disabled={page < 2} aria-label="이전 페이지" onClick={() => setPg(page - 1)}>‹</button>
          {Array.from({ length: pages }, (_, i) => <button key={i} type="button" aria-current={i + 1 === page ? 'page' : undefined} onClick={() => setPg(i + 1)}>{i + 1}</button>)}
          <button type="button" disabled={page >= pages} aria-label="다음 페이지" onClick={() => setPg(page + 1)}>›</button>
          <span className="pgn">{list.length}개 중 {(page - 1) * PER + 1}–{(page - 1) * PER + shown.length}</span></nav> : null}
      </section>
    </div>
  );
}
