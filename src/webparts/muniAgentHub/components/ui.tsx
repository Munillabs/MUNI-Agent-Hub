/* 공통 화면 요소 (시안 마크업과 같은 클래스): 아이콘, 위치 표시, 배지, 별점, 리뷰, 탭, 모달, 댓글, 알림 */
import * as React from 'react';
import { HubView, IPerson, IReaction } from '../models/types';
import { mmdd, stars } from '../models/rules';
import { Person } from './persona';
import { BadgeMedal } from './badge';

/** 사람 동그라미: 그 사람의 프로필 배지가 있으면 메달, 없으면 이름 첫 글자 (아이디어 댓글 · 리뷰 공통) */
export function Avatar(props: { p?: IPerson; me: number; badge?: string; size?: number }): JSX.Element {
  const n = props.p ? props.p.name : '?';
  if (props.badge) {
    return <span className="cav" aria-hidden="true" style={{ background: 'transparent', overflow: 'visible' }}><BadgeMedal k={props.badge} size={props.size || 30} ribbon={false} /></span>;
  }
  return <span className={'cav' + (props.p && props.p.id === props.me ? ' me' : '')} aria-hidden="true">{(n || '?').trim().charAt(0)}</span>;
}

/* ---------- 아이콘 (선 아이콘, currentColor) ---------- */
function Svg(props: { d: React.ReactNode; size?: number; w?: number }): JSX.Element {
  const s = props.size || 17;
  return (
    <svg className="ni" viewBox="0 0 24 24" width={s} height={s} aria-hidden="true" focusable="false"
      fill="none" stroke="currentColor" strokeWidth={props.w || 1.7} strokeLinecap="round" strokeLinejoin="round">{props.d}</svg>
  );
}
export const IconHome = (): JSX.Element => <Svg d={<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" />} />;
export const IconMarket = (): JSX.Element => <Svg d={<><path d="M4 9l1.5-5h13L20 9" /><path d="M4 9h16v2a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 11z" /><path d="M5 13v7h14v-7" /></>} />;
export const IconIdeas = (): JSX.Element => <Svg d={<><path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1z" /><path d="M14 20v-5a1 1 0 0 1 1-1h5M8 9h8M8 12h4" /></>} />;
export const IconCases = (): JSX.Element => <Svg d={<><path d="M12 6.5C10.3 5.2 7.8 4.5 4 4.5v13c3.8 0 6.3.7 8 2 1.7-1.3 4.2-2 8-2v-13c-3.8 0-6.3.7-8 2z" /><path d="M12 6.5v13" /></>} />;
export const IconMaker = (): JSX.Element => <Svg d={<><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" /><path d="M7.5 15h9" /></>} />;
export const IconSearch = (): JSX.Element => <Svg d={<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>} />;
export const IconBell = (): JSX.Element => <Svg d={<><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>} />;
export const IconAgent = (props: { size?: number }): JSX.Element => <Svg size={props.size || 22} w={1.6} d={<><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 4v4M9 13v1M15 13v1M10 17h4" /><circle cx="12" cy="3.5" r="1" /></>} />;
export const IconSkill = (props: { size?: number }): JSX.Element => <Svg size={props.size || 22} w={1.6} d={<path d="M10 4a2 2 0 1 1 4 0v2h4a1 1 0 0 1 1 1v4h-2a2 2 0 1 0 0 4h2v4a1 1 0 0 1-1 1h-4v-2a2 2 0 1 0-4 0v2H6a1 1 0 0 1-1-1v-4h2a2 2 0 1 0 0-4H5V7a1 1 0 0 1 1-1h4z" />} />;
export const IconHtml = (props: { size?: number }): JSX.Element => <Svg size={props.size || 22} w={1.6} d={<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 13l-2 2 2 2M15 13l2 2-2 2" /></>} />;
export const IconGrid = (): JSX.Element => <Svg d={<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>} />;
export const IconPlus =(props: { size?: number }): JSX.Element => <Svg size={props.size || 22} w={1.6} d={<path d="M12 5v14M5 12h14" />} />;

export function Pill(props: { children: React.ReactNode; strong?: boolean }): JSX.Element {
  return <span className="pill" style={props.strong ? { borderColor: 'var(--ink)', color: 'var(--ink)', fontWeight: 700 } : undefined}>{props.children}</span>;
}
/** 종류 배지: Agent · Skill · HTML · 아이디어 · 사례 */
export function Kind(props: { k: string }): JSX.Element {
  return <span className="kbadge">{props.k}</span>;
}
export function Soon(props: { children?: React.ReactNode }): JSX.Element {
  return <em className="soon-tag">{props.children || '준비 중'}</em>;
}

/** 종류 글자 → 색 점 키 (시안 c14: Agent 노랑 a · Skill 초록 s · HTML 파랑 h) */
export function kindKey(k: string): string | undefined {
  const t = (k || '').trim().toUpperCase();
  return t === 'AGENT' ? 'a' : t === 'SKILL' ? 's' : t === 'HTML' ? 'h' : undefined;
}
/** 종류 동그라미 아이콘 (나의 콘텐츠·아이디어보드 결과물 카드와 같은 모양·그라데이션). 색은 CSS .kico.ki-a/s/h */
export const KICO_D: { [k: string]: React.ReactNode } = {
  // 로봇: 작게 봐도 보이도록 입은 빼고 눈을 크게
  a: <><rect x="3" y="7.5" width="18" height="13" rx="3.5" /><path d="M12 3v4.5" /><g fill="currentColor" stroke="none"><circle cx="8.6" cy="14" r="1.8" /><circle cx="15.4" cy="14" r="1.8" /></g></>,
  s: <path d="M10 4a2 2 0 1 1 4 0v2h4a1 1 0 0 1 1 1v4h-2a2 2 0 1 0 0 4h2v4a1 1 0 0 1-1 1h-4v-2a2 2 0 1 0-4 0v2H6a1 1 0 0 1-1-1v-4h2a2 2 0 1 0 0-4H5V7a1 1 0 0 1 1-1h4z" />,
  h: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 8.5h18M9.8 11.8l-2.6 2.6 2.6 2.6M14.2 11.8l2.6 2.6-2.6 2.6" /></>,
  c: <><path d="M12 6.5C10.3 5.2 7.8 4.5 4 4.5v13c3.8 0 6.3.7 8 2 1.7-1.3 4.2-2 8-2v-13c-3.8 0-6.3.7-8 2z" /><path d="M12 6.5v13" /></>,
  i: <><path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1z" /><path d="M14 20v-5a1 1 0 0 1 1-1h5M8 9h8M8 12h4" /></>
};
export function KindIco(props: { k: string }): JSX.Element | null {
  const key = props.k.length === 1 ? props.k : kindKey(props.k);
  return key && KICO_D[key] ? <span className={'kico ki-' + key} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{KICO_D[key]}</svg></span> : null;
}
/** 색 점이 붙는 종류 글자 (fb-k, pn-ty, sx-ty, btag, kchip …). icon 이면 점 대신 동그라미 아이콘 */
export function KindTag(props: { k: string; className: string; children?: React.ReactNode; icon?: boolean }): JSX.Element {
  const key = kindKey(props.k);
  return <span className={props.className + (key ? ' c14-k' : '') + (key && props.icon ? ' has-kico' : '')} data-c14k={key}>{key && props.icon ? <KindIco k={key} /> : null}{props.children || props.k}</span>;
}

/** 해시 링크 (화면 이동)
    버튼 모양이면 시안(11/18 버튼 B안)처럼 화살표를 붙입니다: 채운 버튼(btn pri) = 오른쪽 원 화살표, '… 가기'·'자세히' = → */
/** 주소(#…)에 보이는 화면 이름. 화면 안쪽 이름은 그대로 두고 주소만 바꿔요: Client Solutions 목록 #solutions, 상세 #solution-12.
    예전 주소(#cases, #case-12)도 그대로 열려요 (MuniAgentHub readHash) */
export const HASH_NAME: { [v: string]: string } = { cases: 'solutions', case: 'solution' };
export const hashName = (v: string): string => HASH_NAME[v] || v;
export function Go(props: { go: (v: HubView, id?: number, sub?: number) => void; view: HubView; id?: number; sub?: number; className?: string; children: React.ReactNode; label?: string; style?: React.CSSProperties; current?: boolean }): JSX.Element {
  let cls = props.className || '';
  let kids = props.children;
  if (/\bbtn\b/.test(cls) && !/\b(b6-home|b6-more|b6-sbtn|b6-go|b6-none)\b/.test(cls)) {
    const text = typeof kids === 'string' ? kids.trim() : '';
    if (/\bpri\b/.test(cls)) {
      cls += ' b6-go';
      kids = <>{typeof kids === 'string' ? kids.replace(/\s*→\s*$/, '') : kids}<span className="b6-pk" aria-hidden="true"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></span></>;
    } else if (/^(자세히|전체 보기|지침 전체 보기)$/.test(text) || / 가기$/.test(text)) {
      cls += ' b6-more';
      kids = <>{kids}<span className="b6-ar" aria-hidden="true">→</span></>;
    }
  }
  return (
    <a href={'#' + hashName(props.view) + (props.id ? '-' + props.id + (props.sub ? '-' + props.sub : '') : '')} className={cls || undefined} aria-label={props.label} style={props.style} aria-current={props.current ? 'page' : undefined}
      onClick={e => { e.preventDefault(); props.go(props.view, props.id, props.sub); }}>{kids}</a>
  );
}

/** 댓글 · 리뷰 좋아요(따봉). .kn = 손마디 선: 눌렀을 때만 흰색으로 보여요 */
export const THUMB = <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3zM7 10l4.2-7.2A2 2 0 0 1 15 4v5h4.6a2 2 0 0 1 2 2.3l-1.3 8A2 2 0 0 1 18.3 21H7" /><path className="kn" d="M7.4 10.8v9.4M16.6 13h4.6M16.2 16.8h4.3" /></svg>;

/** 경로 사이에 넣는 아이디어 한 칸 (긴 제목은 줄여요) */
export const ideaStep = (idea?: { id: number; title: string }): { label: string; view: HubView; id: number }[] => idea ? [{ label: idea.title.length > 24 ? idea.title.slice(0, 24) + '…' : idea.title, view: 'idea', id: idea.id }] : [];
/** 나의 작업공간에서 들어온 상세의 경로: Home › 나의 작업공간 › 게시물 이름.
    나의 작업공간에서 연 아이디어의 결과물이면 그 아이디어를 사이에 넣어요 */
export const meCrumb = (title: string, idea?: { id: number; title: string }): { label: string; view?: HubView; id?: number }[] => [{ label: 'Home', view: 'home' }, { label: '나의 작업공간', view: 'me' }, ...ideaStep(idea), { label: title }];

/** 현재 위치: Home › Marketplace › Agent */
/** acts: 경로 줄 오른쪽 끝에 놓을 단추 (내 게시물의 수정 · 삭제 등) */
export function Crumb(props: { items: { label: string; view?: HubView; id?: number }[]; go: (v: HubView, id?: number, sub?: number, viaCrumb?: boolean) => void; acts?: React.ReactNode }): JSX.Element {
  const nav = (
    <nav className="crumb" aria-label="현재 위치">
      {props.items.map((it, k) => k < props.items.length - 1 && it.view
        ? <React.Fragment key={k}><Go go={(v, id, sub) => props.go(v, id, sub, true)} view={it.view} id={it.id}>{it.label}</Go>›</React.Fragment>
        : <span key={k} aria-current="page">{it.label}</span>)}
    </nav>
  );
  return props.acts ? <div className="crumb-row">{nav}<div className="crumb-acts">{props.acts}</div></div> : nav;
}

const PEN_IC = <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></svg>;
const TRASH_IC = <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>;
/** 내가 올린 게시물의 수정 · 삭제 단추 (상세 화면 경로 줄 오른쪽). 삭제는 한 번 더 물어봅니다 */
/** onDelete 가 없으면 수정 단추만 보여 줍니다 (Agent는 Hub에서 삭제하지 않아요) */
/** 상세 화면 오른쪽 위 '✎ 수정 · 🗑 삭제'. 삭제는 나의 작업공간과 같은 확인 창(confirm)으로 물어요
    (confirm 을 안 주면 예전처럼 그 자리에서 '삭제할까요?'로 물어요) */
export function OwnerActs(props: { what: string; onEdit: () => void; onDelete?: () => Promise<boolean>; confirm?: (a: IAsk) => void; name?: string }): JSX.Element {
  const [ask, setAsk] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const del = (): void => {
    if (!props.onDelete) { return; }
    setBusy(true);
    props.onDelete().then(ok => { setBusy(false); if (!ok) { setAsk(false); } }, () => { setBusy(false); setAsk(false); });
  };
  /** '이 Skill을 / 이 HTML을 / 이 사례를 / 이 아이디어를' */
  const obj = (w: string): string => { const c = w.charCodeAt(w.length - 1); const kor = c >= 0xac00 && c <= 0xd7a3; return w + (kor ? ((c - 0xac00) % 28 ? '을' : '를') : '을'); };
  const onDel = (): void => {
    if (!props.confirm) { setAsk(true); return; }
    props.confirm({
      title: `이 ${obj(props.what)} 삭제할까요?`,
      body: <>{props.name ? <>&lsquo;{props.name}&rsquo;<br /></> : null}삭제한 뒤에는 복구할 수 없어요.</>,
      ok: '삭제', cancel: '취소', onOk: del
    });
  };
  return ask ? (
    <span className="own-acts" role="group" aria-label={`${props.what} 삭제 확인`}>
      <span className="own-q">이 {props.what}을(를) 삭제할까요?</span>
      <button type="button" className="own-b del" onClick={del} disabled={busy}>{busy ? '삭제 중…' : '삭제'}</button>
      <button type="button" className="own-b" onClick={() => setAsk(false)} disabled={busy}>취소</button>
    </span>
  ) : (
    <span className="own-acts">
      <button type="button" className="own-b" onClick={props.onEdit}>{PEN_IC}수정</button>
      {props.onDelete ? <button type="button" className="own-b" onClick={onDel} disabled={busy}>{TRASH_IC}{busy ? '삭제 중…' : '삭제'}</button> : null}
    </span>
  );
}

/** 검색어 강조 */
export function Highlight(props: { text: string; q: string }): JSX.Element {
  const q = props.q.trim();
  if (!q) { return <>{props.text}</>; }
  const i = props.text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) { return <>{props.text}</>; }
  return <>{props.text.slice(0, i)}<mark>{props.text.slice(i, i + q.length)}</mark>{props.text.slice(i + q.length)}</>;
}

/* ---------- 별점 ---------- */
export function StarInput(props: { value: number; onChange: (n: number) => void; name: string }): JSX.Element {
  return (
    <span className="starin" role="radiogroup" aria-label="별점">
      {[1, 2, 3, 4, 5].map(n => (
        <label key={n} className={n <= props.value ? 'on' : ''} title={`${n}점`}>
          <input type="radio" name={props.name} id={`${props.name}-${n}`} checked={props.value === n} onChange={() => props.onChange(n)} />
          <span aria-hidden="true">★</span><span className="sr">{n}점</span>
        </label>
      ))}
    </span>
  );
}
export function RatingSummary(props: { reviews: IReaction[]; avg: number; n: number }): JSX.Element {
  return (
    <div className="rating">
      <div><div className="big">{props.n ? props.avg.toFixed(1) : '–'}</div><span style={{ fontSize: 13, color: 'var(--ink2)' }}>5점 만점 (리뷰 {props.reviews.length}개)</span></div>
      <div className="bars">
        {[5, 4, 3, 2, 1].map(s => {
          const c = props.reviews.filter(r => Math.round(r.rating || 0) === s).length;
          return <div key={s}>{s}<i><b style={{ width: props.n ? Math.round(c / props.n * 100) + '%' : 0 }} /></i></div>;
        })}
      </div>
    </div>
  );
}
/** 댓글·리뷰 글 좋아요 버튼 (♡ 수). 누르면 좋아요, 다시 누르면 취소 */
export function CommentLike(props: { r: IReaction; onToggle: () => void }): JSX.Element | null {
  if (!props.r.commentId) { return null; }
  const on = !!props.r.likedByMe;
  const n = props.r.likes || 0;
  return (
    <button type="button" className={'clike' + (on ? ' on' : '')} aria-pressed={on} aria-label={`좋아요 ${n}개${on ? ', 누름' : ''}`} title={on ? '좋아요 취소' : '좋아요'} onClick={props.onToggle}>
      <svg viewBox="0 0 24 24" width="14" height="14" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
      {n ? <span>{n}</span> : null}
    </button>
  );
}
/** 리뷰 한 줄. onEdit 이 있으면(내 리뷰) 오른쪽 끝 연필로 별점·내용을 고칠 수 있습니다. */
export function ReviewRow(props: { r: IReaction; me?: number; badge?: string; onLike?: () => void; onEdit?: (rating: number, body: string) => Promise<boolean> }): JSX.Element {
  const r = props.r;
  const lines = r.body.split('\n');
  const [editing, setEditing] = React.useState(false);
  const [n, setN] = React.useState(0);
  const [head, setHead] = React.useState('');
  const [body, setBody] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const open = (): void => { setN(r.rating || 0); setHead(lines[0] || ''); setBody(lines.slice(1).join('\n')); setErr(''); setEditing(true); };
  const save = async (): Promise<void> => {
    if (!props.onEdit) { return; }
    if (!n) { setErr('별점을 골라 주세요.'); return; }
    if (!head.trim()) { setErr('한 줄 평을 적어 주세요.'); return; }
    setBusy(true);
    const ok = await props.onEdit(n, head.trim() + (body.trim() ? '\n' + body.trim() : ''));
    setBusy(false);
    if (ok) { setEditing(false); }
  };
  if (editing) {
    return (
      <li className="rv-editing">
        <div className="rvform">
          <StarInput name={`hub-rve-${r.id}`} value={n} onChange={setN} />
          <input maxLength={40} placeholder="한 줄 평" value={head} onChange={e => setHead(e.target.value)} aria-label="한 줄 평" />
          <textarea maxLength={400} placeholder="어떻게 썼는지 더 적어 주세요 (선택)" value={body} onChange={e => setBody(e.target.value)} aria-label="리뷰 내용" />
          {err ? <p className="note" role="alert" style={{ margin: 0, color: '#b42318' }}>{err}</p> : null}
          <div className="r"><button type="button" className="btn sm" onClick={() => setEditing(false)}>취소</button>
            <button type="button" className="btn sm pri" disabled={busy} onClick={() => { save().catch(() => undefined); }}>{busy ? '저장하는 중…' : '저장'}</button></div>
        </div>
      </li>
    );
  }
  return (
    <li><Avatar p={r.author} me={props.me || 0} badge={props.badge} size={34} /><span className="t"><b>{r.rating ? stars(r.rating) : ''} {lines[0]}</b>
      <span>{lines.length > 1 ? lines.slice(1).join(' ') + ' · ' : ''}<Person p={r.author} />{r.created ? ' · ' + mmdd(r.created) : ''}</span></span>
      {props.onLike ? <CommentLike r={r} onToggle={props.onLike} /> : null}
      {props.onEdit ? (
        <button type="button" className="rv-edit" onClick={open} aria-label="내 리뷰 수정하기" title="수정하기">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>
        </button>
      ) : null}
    </li>
  );
}

/* ---------- 상세 화면 탭 ---------- */
export function DetailTabs(props: { tabs: { k: string; label: string; n?: number }[]; value: string; onChange: (k: string) => void; idBase: string; label: string }): JSX.Element {
  return (
    <div className="dp-tabs" role="tablist" aria-label={props.label}>
      {props.tabs.map(t => (
        <button key={t.k} type="button" role="tab" id={`${props.idBase}-t-${t.k}`} aria-selected={props.value === t.k} aria-controls={`${props.idBase}-p-${t.k}`}
          tabIndex={props.value === t.k ? 0 : -1} onClick={() => props.onChange(t.k)}>
          {t.label}{t.n !== undefined ? <> <span>{t.n}</span></> : null}
        </button>
      ))}
    </div>
  );
}

/** 긴 글: 처음엔 몇 줄만, '전체 보기'로 펼침 */
export function Clamp(props: { text: string; more: string }): JSX.Element {
  const [open, setOpen] = React.useState(false);
  const long = props.text.length > 220 || props.text.split('\n').length > 5;
  return (
    <>
      <div className={'prompt' + (long && !open ? ' clamp' : '')}>{props.text}</div>
      {/* 글 아래 가운데에 '전체 보기 ⌄' / '접기 ⌃' (굵은 글자 + 꺾쇠) */}
      {long ? <button type="button" className="clamp-tg" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? '접기' : props.more}
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={open ? { transform: 'rotate(180deg)' } : undefined}><path d="M4 6l4 4 4-4" /></svg>
      </button> : null}
    </>
  );
}

/* ---------- 아이디어 댓글 한 줄 (시안: <li><b>이름</b>내용 <small>날짜</small></li>)
   본인 댓글이면 고치기·지우기(두 단계)를 붙입니다. */
export function CommentRow(props: { r: IReaction; onEdit?: (body: string) => Promise<boolean>; onDelete?: () => Promise<boolean> }): JSX.Element {
  const [editing, setEditing] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const save = async (): Promise<void> => {
    const t = draft.trim();
    if (!props.onEdit || !t) { return; }
    if (t === props.r.body) { setEditing(false); return; }
    setBusy(true);
    const ok = await props.onEdit(t);
    setBusy(false);
    if (ok) { setEditing(false); }
  };
  const remove = async (): Promise<void> => {
    if (!props.onDelete) { return; }
    setBusy(true);
    const ok = await props.onDelete();
    if (!ok) { setBusy(false); setConfirming(false); }
  };
  return (
    <li>
      <b><Person p={props.r.author} fallback="나" /></b>{editing ? null : props.r.body} <small>{mmdd(props.r.created)}</small>
      {(props.onEdit || props.onDelete) && !editing ? (
        <span className="cact">
          {confirming ? <><span>삭제할까요?</span><button type="button" className="del" disabled={busy} onClick={() => { remove().catch(() => undefined); }}>삭제</button><button type="button" onClick={() => setConfirming(false)}>취소</button></>
            : <>{props.onEdit ? <button type="button" onClick={() => { setDraft(props.r.body); setEditing(true); }}>편집</button> : null}{props.onDelete ? <button type="button" onClick={() => setConfirming(true)}>삭제</button> : null}</>}
        </span>
      ) : null}
      {editing ? (
        <div className="cedit">
          <textarea id={`hub-c-edit-${props.r.id}`} maxLength={500} value={draft} autoFocus={true} onChange={e => setDraft(e.target.value)} aria-label="댓글 편집" />
          <div><button type="button" className="btn sm" disabled={busy} onClick={() => setEditing(false)}>취소</button><button type="button" className="btn sm pri" disabled={busy || !draft.trim()} onClick={() => { save().catch(() => undefined); }}>저장</button></div>
        </div>
      ) : null}
    </li>
  );
}

/** 화면 고정(position:fixed) 레이어를 실제 보이는 화면에 맞춥니다.
    Hub 루트(.mv-root)는 컨테이너 쿼리용 컨테이너라, 그 안의 fixed 요소는 화면이 아니라 Hub 영역 전체를 기준으로 놓여요.
    그래서 페이지를 내린 상태에서 열면 창의 위쪽이 화면 밖으로 잘렸어요. 보이는 화면의 위치를 계산해 그 자리에 놓습니다. */
export function useViewportPin(ref: React.RefObject<HTMLElement>, on: boolean): void {
  React.useEffect(() => {
    if (!on) { return undefined; }
    /** 실제로 보이는 영역: SharePoint는 위쪽 막대(검색 · 명령 줄 등)를 페이지 위에 겹쳐 그려서,
        창 전체가 아니라 Hub를 담은 스크롤 영역(보이는 부분)에 맞춰 놓아야 위가 잘리지 않아요 */
    const visibleBox = (el: HTMLElement): { top: number; left: number; width: number; height: number } => {
      let top = 0, left = 0, right = window.innerWidth, bottom = window.innerHeight;
      for (let p: HTMLElement | null = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = window.getComputedStyle(p);
        if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight) {
          const r = p.getBoundingClientRect();
          // 스크롤 막대 폭은 빼요 (막대까지 넣으면 창이 왼쪽으로 치우쳐 보여요)
          const inL = r.left + p.clientLeft, inT = r.top + p.clientTop;
          top = Math.max(top, inT); left = Math.max(left, inL); right = Math.min(right, inL + p.clientWidth); bottom = Math.min(bottom, inT + p.clientHeight);
          break;
        }
      }
      // 너무 좁아지면(이상한 레이아웃) 창 전체를 씁니다
      if (bottom - top < 240 || right - left < 280) { return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight }; }
      return { top, left, width: right - left, height: bottom - top };
    };
    const place = (): void => {
      const el = ref.current;
      if (!el) { return; }
      // 0,0에 놓아 보고 실제로 화면 어디에 놓이는지 잰 뒤, 그만큼 되돌려 보이는 영역 왼쪽 위에 맞춥니다
      // (Hub 영역 기준이든 화면 기준이든 같은 계산으로 맞아요)
      el.style.position = 'fixed';
      el.style.top = '0px';
      el.style.left = '0px';
      const r = el.getBoundingClientRect();
      const v = visibleBox(el);
      el.style.top = `${v.top - r.top}px`;
      el.style.left = `${v.left - r.left}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.width = `${v.width}px`;
      el.style.height = `${v.height}px`;
      // 안쪽 요소가 높이를 맞출 수 있게 (크게 보기 이미지 · 모달 최대 높이)
      el.style.setProperty('--pin-h', `${v.height}px`);
    };
    place();
    window.addEventListener('resize', place);
    // SharePoint는 창이 아니라 페이지 안쪽 영역이 스크롤돼서, 모든 스크롤을 잡습니다
    document.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); document.removeEventListener('scroll', place, true); };
  }, [on]);
}

/* ---------- 모달 (시안: .modal.on > .mbox > .mhead + .mbody) ---------- */
/** 확인 창 내용: 제목 · 설명 · 버튼 두 개 (cancel 왼쪽, ok 오른쪽 강조) */
/** cancel 을 비우면 버튼 하나(ok)만 보여요 */
export interface IAsk { title: string; body?: React.ReactNode; ok: string; cancel?: string; onOk: () => void; onCancel?: () => void }
/** 모달 위에 한 겹 더 뜨는 작은 확인 창. Esc · 바깥 클릭은 '취소'와 같아요 (뒤의 모달까지 닫히지 않게 Esc 를 여기서 멈춰요) */
export function ConfirmBox(props: { ask: IAsk; onDone: () => void }): JSX.Element {
  const box = React.useRef<HTMLDivElement>(null);
  const { ask } = props;
  const cancel = (): void => { props.onDone(); if (ask.onCancel) { ask.onCancel(); } };
  const ok = (): void => { props.onDone(); ask.onOk(); };
  const cancelRef = React.useRef(cancel);
  cancelRef.current = cancel;
  React.useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const b = box.current && box.current.querySelector('button') as HTMLElement | null;
    if (b) { b.focus(); }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cancelRef.current(); return; }
      // Tab 은 두 버튼 안에서만 돌아요
      if (e.key === 'Tab' && box.current) {
        const bs = box.current.querySelectorAll('button');
        const f = bs[0] as HTMLElement, l = bs[bs.length - 1] as HTMLElement;
        if (e.shiftKey && document.activeElement === f) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && document.activeElement === l) { e.preventDefault(); f.focus(); }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('keydown', onKey, true); if (prev && prev.focus && document.body.contains(prev)) { prev.focus(); } };
  }, [ask]);
  return (
    <div className="cfm-ov" onMouseDown={e => { if (e.target === e.currentTarget) { cancel(); } }}>
      <div className="cfm-box" ref={box} role="alertdialog" aria-modal="true" aria-labelledby="hub-cfm-t" aria-describedby={ask.body ? 'hub-cfm-b' : undefined}>
        <h3 id="hub-cfm-t">{ask.title}</h3>
        {ask.body ? <p id="hub-cfm-b">{ask.body}</p> : null}
        <div className="cfm-act">
          {ask.cancel ? <button type="button" className="cfm-btn cfm-no" onClick={cancel}>{ask.cancel}</button> : null}
          <button type="button" className="cfm-btn cfm-ok" onClick={ok}>{ask.ok}</button>
        </div>
      </div>
    </div>
  );
}

/** 일반 화면 위에 띄우는 확인 창 (모달 안이 아닐 때). 보이는 화면 높이에 맞춰 붙여요 */
export function ConfirmLayer(props: { ask?: IAsk; onDone: () => void }): JSX.Element | null {
  const ov = React.useRef<HTMLDivElement>(null);
  useViewportPin(ov, !!props.ask);
  if (!props.ask) { return null; }
  return <div ref={ov} className="modal on cfm-layer"><ConfirmBox ask={props.ask} onDone={props.onDone} /></div>;
}

/** guard: 바깥(배경)을 눌러도 닫히지 않아요 (작성 폼). overlay: 모달 위에 띄울 확인 창 */
export function Modal(props: { open: boolean; title: string; sub?: React.ReactNode; width?: number; onClose: () => void; children: React.ReactNode; guard?: boolean; overlay?: React.ReactNode }): JSX.Element | null {
  const ref = React.useRef<HTMLDivElement>(null);
  const ov = React.useRef<HTMLDivElement>(null);
  useViewportPin(ov, props.open);
  const last = React.useRef<Element | null>(null);
  React.useEffect(() => {
    if (!props.open) { return undefined; }
    last.current = document.activeElement;
    const t = window.setTimeout(() => {
      const f = ref.current && ref.current.querySelector('.mbody input:not([type=file]):not([type=radio]):not([type=checkbox]), .mbody select, .mbody textarea') as HTMLElement | null;
      if (f) { f.focus(); }
    }, 40);
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { props.onClose(); } };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      const prev = last.current as HTMLElement | null;
      if (prev && prev.focus) { prev.focus(); }
    };
  }, [props.open]);
  if (!props.open) { return null; }
  return (
    <div ref={ov} className="modal on" role="dialog" aria-modal="true" aria-labelledby="hub-m-title" onMouseDown={e => { if (e.target === e.currentTarget && !props.guard) { props.onClose(); } }}>
      <div className="mbox" ref={ref} style={props.width ? { width: `min(${props.width}px,calc(100% - 32px))` } : undefined}>
        <div className="mhead"><div><h2 id="hub-m-title">{props.title}</h2>{props.sub ? <p>{props.sub}</p> : null}</div>
          <button type="button" className="mclose" aria-label={`${props.title} 닫기`} onClick={props.onClose}>✕</button></div>
        <div className="mbody">{props.children}</div>
      </div>
      {props.overlay}
    </div>
  );
}

export function Toast(props: { message: string }): JSX.Element {
  return <div className={'toast' + (props.message ? ' on' : '')} role="status">{props.message}</div>;
}

/** 목록 하나를 읽지 못했을 때 그 화면에만 보이는 안내 (다른 화면은 그대로 열림) */
export function ListError(props: { what: string; message: string; library?: boolean }): JSX.Element {
  const kind = props.library ? '문서 라이브러리' : '목록';
  return <div className="state err-state" role="alert"><b>{props.what} {kind}을 불러오지 못했어요</b><p>{props.message}</p>
    <p style={{ fontSize: 13 }}>다른 메뉴는 그대로 쓸 수 있어요.</p></div>;
}

export function Empty(props:{ title: string; children?: React.ReactNode; actions?: React.ReactNode }): JSX.Element {
  return <div className="empty"><b>{props.title}</b>{props.children ? <span>{props.children}</span> : null}{props.actions ? <div>{props.actions}</div> : null}</div>;
}
