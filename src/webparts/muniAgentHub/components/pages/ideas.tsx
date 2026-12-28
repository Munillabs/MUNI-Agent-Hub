/* Idea Board (시안 그대로): 포스트잇 붙이기(한 줄 + 자세한 내용), 모집 중 · 제작 중 · 완성 · 보관함 / 아이디어 상세 */
import * as React from 'react';
import { ICaseRef, IIdea, IPerson, IReaction } from '../../models/types';
import { IDEA_ARCHIVE_DAYS, IDEA_CATS, IDEA_CAT_DESC, IDEA_CAT_PAL, IDEA_SCRAP, calDaysSince, daysSince, daysToArchive, first, ideaStart, isEmail, mmdd, relDate } from '../../models/rules';
import { IHubApi } from '../api';
import { Avatar, Crumb, Empty, Go, ListError, Modal, OwnerActs, meCrumb, THUMB } from '../ui';
import { Person } from '../persona';
import { BadgeMedal } from '../badge';

/** 댓글·리뷰 좋아요 (시안 c37: 엄지 + 숫자, 누르면 남색) */
const Heart = (props: { on: boolean }): JSX.Element => <svg viewBox="0 0 24 24" width="15" height="15" fill={props.on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>;

/* ---------- 시안 11/25 ib3: 카테고리 색 · 외부 스크랩 ---------- */
/** 카테고리 선택 값: SharePoint HubIdeas 카테고리 열의 선택 값, 못 읽으면 시안의 6개 */
/** 아이디어 카테고리: HubIdeas 열 선택지(없으면 기본 7개). 열 선택지에 '기타'가 아직 없어도 맨 끝에 '기타'를 붙여요
    (저장하려면 scripts/add-etc-category.js 로 열에도 '기타'를 더해 두세요) */
export function ideaCats(api: IHubApi): string[] { return withEtc(api.data.ideaCats && api.data.ideaCats.length ? api.data.ideaCats : IDEA_CATS); }
export function withEtc(list: string[]): string[] { return list.indexOf('기타') >= 0 ? list : list.concat(['기타']); }
const PALS = IDEA_CATS.map(k => IDEA_CAT_PAL[k]);
/** 카테고리 색 [종이, 글자, 형광펜]. 시안 6개는 정해진 색, 목록에서 새로 더한 값은 순서대로 6색을 돌려 씁니다 */
export function palOf(cat: string, cats?: string[]): [string, string, string] | undefined {
  if (!cat) { return undefined; }
  if (IDEA_CAT_PAL[cat]) { return IDEA_CAT_PAL[cat]; }
  let k = (cats || []).indexOf(cat);
  if (k < 0) { k = 0; for (let j = 0; j < cat.length; j++) { k += cat.charCodeAt(j); } }
  return PALS[k % PALS.length];
}
/** 카테고리 색 변수 (종이 · 글자 · 형광펜). 카테고리가 없으면 시안 기본색(노랑 종이, 남색 글자) */
export function catVars(cat: string, cats?: string[]): React.CSSProperties {
  const p = palOf(cat, cats);
  return (p ? { '--ib3-bg': p[0], '--ib3-fg': p[1], '--ib3-hl': p[2] } : {}) as React.CSSProperties;
}
/** 포스트잇 위 라벨: SharePoint 카테고리 열 값 (예전 유형은 보여 주지 않음) */
export function catLabel(i: IIdea): string { return i.category || '카테고리 없음'; }
/** 원문 주소 (스크랩인데 주소가 없으면 빈 값) */
/** 보관되는 날: 올린 날(보관 해제했으면 그날)부터 IDEA_ARCHIVE_DAYS 일 뒤 → '2027년 2월 28일' */
function archiveDate(i: IIdea, now: Date): string {
  const d = new Date(now.getTime() + daysToArchive(i, now) * 86400000);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}
function srcUrl(i: IIdea): string { return /^https?:\/\//i.test(i.source || '') ? i.source : ''; }
const LINK = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></svg>;
/* SCRAP 도장은 쓰지 않아요 (참고한 원문은 '참고 링크' · '참고한 원문' 줄로 보여요) */
/** 사람 동그라미 (ui.tsx 의 Avatar 와 같음) */
const Av = Avatar;
/** 보관된 날: 보관일(운영 담당자가 넣음)이 있으면 그 날, 없으면 계산한 날 */
function archivedOn(i: IIdea): string {
  if (i.archivedOn) { return i.archivedOn; }
  const d = new Date(ideaStart(i));
  d.setDate(d.getDate() + IDEA_ARCHIVE_DAYS);
  return d.toISOString();
}
/** 결과물(ResultRef): 주소면 새 창 링크, Agent·Skill·HTML 이름과 같으면 그 화면, 아니면 글자 그대로 */
type Result = { label: string; href?: string; view?: 'agent' | 'skill' | 'htool'; id?: number };
function resultOf(api: IHubApi, ref: string): Result | undefined {
  const r = (ref || '').trim();
  if (!r) { return undefined; }
  if (/^https:\/\//i.test(r)) { return { label: '결과물', href: r }; }
  // 번호로 저장한 결과물 (agent:3 · skill:12 · html:7): 이름이 바뀌어도 지금 이름으로 이어집니다
  const m = /^(agent|skill|html):(\d+)$/i.exec(r);
  if (m) {
    const k = m[1].toLowerCase(), id = Number(m[2]);
    const hit: { title: string } | undefined = k === 'agent' ? first(api.data.agents, x => x.id === id) : k === 'skill' ? first(api.data.skills, x => x.id === id) : first(api.data.htmls, x => x.id === id);
    return hit ? { label: hit.title, view: k === 'agent' ? 'agent' : k === 'skill' ? 'skill' : 'htool', id } : { label: '결과물 (지워졌거나 숨겨졌어요)' };
  }
  // 예전 방식: 이름이 같은 Agent·Skill·HTML
  const same = (t: string): boolean => t.trim().toLowerCase() === r.toLowerCase();
  const a = first(api.data.agents, x => same(x.title));
  if (a) { return { label: a.title, view: 'agent', id: a.id }; }
  const s = first(api.data.skills, x => same(x.title));
  if (s) { return { label: s.title, view: 'skill', id: s.id }; }
  const h = first(api.data.htmls, x => same(x.title));
  if (h) { return { label: h.title, view: 'htool', id: h.id }; }
  return { label: r };
}
function ResultLink(props: { api: IHubApi; r: Result; className: string; prefix?: string; children?: React.ReactNode }): JSX.Element {
  const { r } = props;
  const text = props.children !== undefined ? props.children : (props.prefix || '') + r.label;
  if (r.view && r.id) { return <Go go={props.api.go} view={r.view} id={r.id} className={props.className}>{text}</Go>; }
  if (r.href) { return <a className={props.className} href={r.href} target="_blank" rel="noopener noreferrer">{text}</a>; }
  return <span className={props.className}>{text}</span>;
}

/** 만들기 완료: 결과물 연결 모달 (검색 · 유형 필터 → 고르기 → 유형 · 이름 확인 → 완료).
    함께 만드는 사람만 열 수 있어요. 완성하려면 결과물을 꼭 하나 연결해야 해요 (결과물 없이 완성 없음).
    목록에는 이 아이디어를 '함께해요'한 사람(제작자)이 올린 Agent · Skill · HTML 만 보여요 */
type PickKind = 'all' | 'agent' | 'skill' | 'html' | 'link';
const PICK_LABEL: { [k: string]: string } = { agent: 'Agent', skill: 'Skill', html: 'HTML', link: '링크' };
interface IPickRow { ref: string; kind: 'agent' | 'skill' | 'html'; title: string; summary: string; owner?: IPerson }
function FinishModal(props: { api: IHubApi; idea: IIdea; onClose: () => void; onDone: (ref: string) => Promise<boolean> }): JSX.Element {
  const { api } = props;
  const [kind, setKind] = React.useState<PickKind>('all');
  const [q, setQ] = React.useState('');
  const [pick, setPick] = React.useState('');
  const [url, setUrl] = React.useState('');
  const [step, setStep] = React.useState<'pick' | 'confirm'>('pick');
  const [busy, setBusy] = React.useState(false);
  const me = api.me.id;
  // 이 아이디어의 제작자('함께해요' 누른 사람)가 올린 것만
  const makerIds = api.makers(props.idea.id).map(p => p.id);
  const byMaker = (r: IPickRow): boolean => !!r.owner && makerIds.indexOf(r.owner.id) >= 0;
  const rows: IPickRow[] = ([] as IPickRow[]).concat(
    api.data.agents.map(x => ({ ref: `agent:${x.id}`, kind: 'agent' as const, title: x.title, summary: x.summary, owner: x.owner })),
    api.data.skills.map(x => ({ ref: `skill:${x.id}`, kind: 'skill' as const, title: x.title, summary: x.summary, owner: x.author })),
    api.data.htmls.map(x => ({ ref: `html:${x.id}`, kind: 'html' as const, title: x.title, summary: x.summary, owner: x.author }))).filter(byMaker);
  const qq = q.trim().toLowerCase();
  // 내가 올린 것 먼저, 그다음 이름순
  const shown = rows.filter(r => (kind === 'all' || r.kind === kind) && (!qq || (r.title + ' ' + r.summary).toLowerCase().indexOf(qq) >= 0))
    .sort((a, b) => Number(!!b.owner && b.owner.id === me) - Number(!!a.owner && a.owner.id === me) || a.title.localeCompare(b.title, 'ko'));
  const okUrl = /^https:\/\/\S+$/i.test(url.trim());
  const sel = kind === 'link' ? undefined : first(rows, r => r.ref === pick);
  const ref = kind === 'link' ? (okUrl ? url.trim() : '') : (sel ? sel.ref : '');
  const canNext = !!ref;
  const done = (): void => {
    if (!ref) { return; }
    setBusy(true);
    props.onDone(ref).then(ok => { if (!ok) { setBusy(false); } }, () => setBusy(false));
  };
  const counts = (k: PickKind): number => k === 'all' ? rows.length : rows.filter(r => r.kind === k).length;
  return (
    <Modal open={true} title="결과물 연결" sub="아이디어를 완성으로 바꾸고 만든 결과물을 연결해요" width={640} onClose={props.onClose}>
      {step === 'pick' ? (
        <div className="fpick">
          <div className="fpick-tabs" role="tablist" aria-label="결과물 유형">
            {/* 링크 탭은 뺐어요 (Hub 에 올라온 Agent · Skill · HTML 만 연결) */}
            {(['all', 'agent', 'skill', 'html'] as PickKind[]).map(k => (
              <button key={k} type="button" role="tab" aria-selected={kind === k} className={kind === k ? 'on' : undefined} onClick={() => { setKind(k); }}>
                {k === 'all' ? '전체' : PICK_LABEL[k]}{k !== 'link' ? <small>{counts(k)}</small> : null}</button>
            ))}
          </div>
          {kind === 'link' ? (
            <div className="field"><label htmlFor="hub-fpick-url">결과물 주소</label>
              <input id="hub-fpick-url" type="url" inputMode="url" placeholder="https://" value={url} autoFocus={true} onChange={e => { setUrl(e.target.value); }} />
              <span className="hint">MUNIVERSE 밖에 있는 결과물이면 주소를 넣어 주세요. https:// 로 시작해야 해요.</span></div>
          ) : <>
            <label className="fpick-q"><span className="sr">결과물 검색</span>
              <input type="search" placeholder="이름이나 소개로 찾기" value={q} autoFocus={true} onChange={e => setQ(e.target.value)} /></label>
            <ul className="fpick-list" role="listbox" aria-label="결과물 목록">
              {shown.length ? shown.map(r => (
                <li key={r.ref} role="option" aria-selected={pick === r.ref} className={pick === r.ref ? 'on' : undefined}
                  tabIndex={0} onClick={() => { setPick(r.ref); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPick(r.ref); } }}>
                  <span className={'fpick-k k-' + r.kind}>{PICK_LABEL[r.kind]}</span>
                  <span className="fpick-t"><b>{r.title}</b><small>{r.summary || '—'}</small></span>
                  <span className="fpick-o">{r.owner ? r.owner.name : ''}{r.owner && r.owner.id === me ? ' (나)' : ''}</span>
                </li>
              )) : <li className="fpick-empty">{qq ? `‘${q.trim()}’에 맞는 결과물이 없어요.` : '함께 만드는 사람이 올린 결과물이 아직 없어요. Agent · Skill · HTML을 먼저 등록해 주세요.'}</li>}
            </ul>
          </>}
          <div className="mact">
            <button type="button" className="btn pri" disabled={!canNext} onClick={() => setStep('confirm')}>다음</button>
          </div>
        </div>
      ) : (
        <div className="fpick">
          {/* 확인: 결과물 유형 · 이름을 보고 완료 */}
          <p className="fpick-ask">이 결과물로 완성할까요?</p>
          {(
            <dl className="fpick-card">
              <div><dt>유형</dt><dd>{kind === 'link' ? '링크' : sel ? PICK_LABEL[sel.kind] : ''}</dd></div>
              <div><dt>이름</dt><dd>{kind === 'link' ? url.trim() : sel ? sel.title : ''}</dd></div>
              {sel && sel.owner ? <div><dt>등록자</dt><dd>{sel.owner.name}</dd></div> : null}
            </dl>
          )}
          <div className="mact">
            <button type="button" className="btn" disabled={busy} onClick={() => setStep('pick')}>이전</button>
            <button type="button" className="btn pri" disabled={busy} onClick={done}>{busy ? '저장 중…' : '완료'}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** 포스트잇 한 장 (Main.dc 시안의 단계별 카드 구성 + 기존 포스트잇 · 버튼 디자인)
    - 참여 모으는 중: '함께 만들 사람 모집 중' 안내 (함께하기는 상세 화면에서)
    - 공감은 아이디어 응원용이라 단계와 관계없이 언제든 누르고 취소할 수 있어요 (제작자 모집과 상관없음)
    - 제작 중: 제작자 얼굴 + 'N명이 함께 만들고 있어요' · 제작 완료: 완성일 + 결과물 박스 + 링크 · 보관됨: 보관 사유
    - 링크가 있으면 '링크 · 사이트 주소' 줄이 보여요 (포스트잇 모양은 그대로) */
const CMT = <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>;
/** 손바닥 그림 (STEP 2 함께 만들기 · 포스트잇의 모집 중 안내) */
const HAND = <><path d="M18 11V6a2 2 0 0 0-4 0" /><path d="M14 10V4a2 2 0 0 0-4 0v2" /><path d="M10 10.5V6a2 2 0 0 0-4 0v8" /><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></>;
const IC = {
  hand: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{HAND}</svg>,
  lock: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>,
  check: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>,
  chev: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>,
  arch: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1z" /><path d="M10 12h4" /></svg>,
  out: <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><path d="M15 3h6v6" /><path d="M10 14L21 3" /></svg>,
  go: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>,
  agent: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 4v4M9 13v1M15 13v1M10 17h4" /><circle cx="12" cy="3.5" r="1" /></svg>,
  skill: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4a2 2 0 1 1 4 0v2h4a1 1 0 0 1 1 1v4h-2a2 2 0 1 0 0 4h2v4a1 1 0 0 1-1 1h-4v-2a2 2 0 1 0-4 0v2H6a1 1 0 0 1-1-1v-4h2a2 2 0 1 0 0-4H5V7a1 1 0 0 1 1-1h4z" /></svg>,
  html: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 13l-2 2 2 2M15 13l2 2-2 2" /></svg>
};
/** 탭 앞 아이콘 (시안: 전구 · 렌치 · 체크 · 보관함) */
const TAB_IC: { [v: string]: JSX.Element } = {
  live: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" /></svg>,
  make: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>,
  done: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>,
  arch: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8v13H3V8" /><path d="M1 3h22v5H1z" /><path d="M10 12h4" /></svg>
};
/** 공감 Top 3: 기간 (이번 주 = 오늘 포함 최근 7일 · 이번 달 = 오늘 포함 최근 30일에 올라온 아이디어, 시각 말고 날짜로 세요). SharePoint가 공감한 날짜를 남기지 않아 올린 날로 기간을 나눠요 */
type TopPeriod = 'week' | 'month' | 'all';
const TOP_PERIODS: { v: TopPeriod; label: string; days: number; sub: string }[] = [
  { v: 'week', label: '이번 주', days: 7, sub: '최근 7일' }, { v: 'month', label: '이번 달', days: 30, sub: '최근 30일' }, { v: 'all', label: '전체', days: 0, sub: '전체 기간' }
];
const CROWN = <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" /></svg>;
const STAR = <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" /></svg>;
/** 이번 주 인기 Top 3 (Idea Board 맨 위): 보관된 아이디어는 빼고, 공감 + 댓글 + 함께 만드는 사람 수를 더한 점수가 1 이상인 것만 높은 순 (같으면 최신순) */
function TopIdeas(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const [period, setPeriod] = React.useState<TopPeriod>('week');
  const p = TOP_PERIODS.filter(x => x.v === period)[0];
  const top = api.data.ideas
    .filter(i => api.stageOf(i) !== 'archived' && (!p.days || (!!i.created && calDaysSince(i.created, api.now) < p.days)))
    .map(i => ({ i, n: api.likeCount('Idea', i.id) + api.comments(i.id).length + api.makers(i.id).length }))
    .filter(x => x.n > 0)
    .sort((x, y) => y.n - x.n || (y.i.created || '').localeCompare(x.i.created || '') || y.i.id - x.i.id)
    .slice(0, 3);
  return (
    <section className="ibtop" aria-labelledby="hub-ibtop-h">
      <div className="ibtop-hd">
        <div><h2 id="hub-ibtop-h"><span className="ibtop-cr">{CROWN}</span>{p.label} 인기 Top 3</h2><p>{p.sub} · 공감, 댓글, 함께 만들 사람 수를 더한 순</p></div>
        <div className="ibtop-seg" role="group" aria-label="기간">{TOP_PERIODS.map(x => (
          <button key={x.v} type="button" aria-pressed={period === x.v} className={period === x.v ? 'on' : undefined} onClick={() => setPeriod(x.v)}>{x.label}</button>))}</div>
      </div>
      {top.length ? <div className="wall ibtop-w">{top.map((x, k) => <Note key={x.i.id} api={api} idea={x.i} rank={k + 1} />)}</div>
        : <p className="ibtop-none">{p.days ? `${p.sub} 동안 공감이나 댓글을 받은 아이디어가 아직 없어요` : '아직 공감이나 댓글을 받은 아이디어가 없어요'}</p>}
    </section>
  );
}
/** 제작자 얼굴 하나: MUNIVERSE 프로필과 같게 (고른 배지 → 프로필 사진 → 이름 첫 글자) */
function Face(props: { p: IPerson; me: number; badge?: string; src: string }): JSX.Element {
  const [bad, setBad] = React.useState(false);
  const { p } = props;
  if (props.badge) { return <i title={p.name} style={{ background: 'transparent', border: 0, overflow: 'visible' }}><BadgeMedal k={props.badge} size={24} ribbon={false} /></i>; }
  if (props.src && !bad) { return <i title={p.name} style={{ overflow: 'hidden', padding: 0 }}><img src={props.src} alt="" onError={() => setBad(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: '50%' }} /></i>; }
  return <i title={p.name} className={p.id === props.me ? 'me' : undefined}>{(p.name || '?').trim().charAt(0)}</i>;
}
/** 포스트잇 공감 버튼 하트 (프로토타입과 같은 모양, 누르면 채워짐) */
const LIKE_HEART = (on: boolean): JSX.Element => <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>;
function Note(props: { api: IHubApi; idea: IIdea; rank?: number }): JSX.Element {
  const { api, idea: i } = props;
  const makers = api.makers(i.id);
  const c = makers.length;
  const st = api.stageOf(i);
  const left = daysToArchive(i, api.now);
  const soon = !c && st === 'live' && left <= 14;
  const liked = api.liked('Idea', i.id);
  const n = api.likeCount('Idea', i.id);
  const comments = api.comments(i.id).length;
  const result = resultOf(api, i.resultRef);
  const src = st !== 'archived' ? srcUrl(i) : '';
  const host = ((): string => { try { return new URL(src).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })();
  const ymd = (s?: string): string => { const d = s ? new Date(s) : undefined; return d && !isNaN(d.getTime()) ? `${d.getFullYear()}/${('0' + (d.getMonth() + 1)).slice(-2)}/${('0' + d.getDate()).slice(-2)}` : ''; };
  const kind = result && result.view === 'agent' ? 'agent' : result && result.view === 'skill' ? 'skill' : result && result.view === 'htool' ? 'html' : '';
  const kindLabel = kind === 'agent' ? 'Agent' : kind === 'skill' ? 'Skill' : kind === 'html' ? 'HTML' : '결과물';
  const mine = !!(i.author && i.author.id === api.me.id);
  /** Top 3 접힌 포스트잇: 마우스가 올라오면 펼침. 페이지를 연 직후 첫 :hover 를 놓쳐도 포인터 이벤트로 펼쳐지게 */
  const [hv, setHv] = React.useState(false);
  const srcLink = src ? <a className={'pn-srcln' + (st === 'done' ? ' pn-srcln-done' : '')} href={src} target="_blank" rel="noopener noreferrer" title={src}>{IC.out}<span>참고 링크{host ? ' · ' + host : ''}</span></a> : null;
  return (
    <div className={'ib3-sh' + (props.rank ? ' ibtop-f' + (hv ? ' hv' : '') : '')}
      onPointerEnter={props.rank ? e => { if (e.pointerType === 'mouse') { setHv(true); } } : undefined}
      onPointerMove={props.rank ? e => { if (e.pointerType === 'mouse' && !hv) { setHv(true); } } : undefined}
      onPointerLeave={props.rank ? () => setHv(false) : undefined}><article style={catVars(i.category, ideaCats(api))} className={`pn ib3 t-etc ibx ibx-${st}${soon ? ' soon' : ''}${st === 'archived' ? ' archived' : ''}`}>
      <div className="pn-row"><span className="pn-ty">{catLabel(i)}</span>
        {props.rank ? <span className={'ibtop-rk r' + props.rank}>{props.rank === 1 ? CROWN : STAR}{props.rank}위</span>
          : st === 'done' && i.doneAt ? <time className="pn-old ibx-date" dateTime={(i.doneAt || '').slice(0, 10)} title={`제작 완료일 ${ymd(i.doneAt)}`}>{relDate(i.doneAt, api.now)}</time>
          : soon ? <span className="pn-old" title="3개월 동안 만들 사람이 없으면 보관함으로 옮겨져요">{left}일 뒤 보관</span> : null}</div>
      <Go go={api.go} view="idea" id={i.id} className="open"><b>{i.title}</b></Go>
      {st !== 'done' ? srcLink : null}
      {st === 'live' ? <Go go={api.go} view="idea" id={i.id} className="ibx-msg ibx-open" label={(c ? `${c}명이 함께 만들고 있어요` : '함께 만들 사람 모집 중') + ', 상세 화면에서 함께하기'}>{IC.hand}<span><strong>{c ? `${c}명이 함께 만들고 있어요` : '함께 만들 사람 모집 중'}</strong></span>{IC.chev}</Go> : null}
      {st === 'making' ? (
        <div className="ibx-rise-w"><div className="ibx-rise">
          <span className="avs" role="img" aria-label={`제작자 ${c}명`}>{makers.slice(0, 3).map(p => <Face key={p.id} p={p} me={api.me.id} badge={api.avatarOf(p)} src={api.photoOf(p)} />)}</span>
          <span><strong>{c}명</strong>이 함께 만들고 있어요</span>
        </div></div>
      ) : null}
      {/* 제작 완료: 참고한 원문 링크는 결과물 카드 바로 위 (둘이 함께 공감·댓글 줄 위에 붙어요) */}
      {st === 'done' ? srcLink : null}
      {st === 'done' ? (result && kind ? (
        <ResultLink api={api} r={result} className={'ibx-prod k-' + kind}>
          <span className="ibx-pic" aria-hidden="true">{IC[kind as 'agent' | 'skill' | 'html']}</span>
          <span className="ibx-pt"><span className="ibx-pk">{IC.check}<span>{kindLabel} 완성</span></span><span className="ibx-pn" title={result.label}>{result.label}</span></span>
          <span className="ibx-pgo" aria-hidden="true">{IC.go}</span>
        </ResultLink>
      ) : <p className="ibx-msg">{IC.check}<span><strong>완성</strong> · 결과물은 상세 화면에서 확인해요</span></p>) : null}
      {st === 'archived' ? <p className="ibx-msg ibx-why">{IC.arch}<span>{i.archivedOn || i.status === '보관' ? '보관된 아이디어예요' : <><strong>{IDEA_ARCHIVE_DAYS}일이 지나</strong> 자동으로 보관됐어요</>}</span></p> : null}
      <div className="acts">
        <button type="button" className={'pn-pill pn-like' + (liked ? ' on' : '')} aria-pressed={liked} aria-label={`공감 ${n}`} title={liked ? '공감 취소하기' : '이 아이디어 응원하기 (공감)'} onClick={() => api.toggleLike('Idea', i.id)}>{LIKE_HEART(liked)}<span>공감 <span className="n">{n}</span></span></button>
        <span className="pn-cmt" aria-label={`댓글 ${comments}개`} title={`댓글 ${comments}개`}>{CMT}{comments}</span>
        {st === 'archived' && mine ? <button type="button" className="pn-pill" onClick={() => { api.reviveIdea(i.id).catch(() => undefined); }}>보관 해제</button> : null}
      </div>
      {props.rank ? <span className="ibtop-fd" aria-hidden="true"><span className="ibtop-fl">{LIKE_HEART(true)}{n}</span><span className="ibtop-fc">{CMT}{comments}</span></span> : null}
    </article></div>
  );
}

/** 쓰기 칸의 카테고리 고르기 (시안 ib3-dd: 단추 + 설명이 있는 목록). 목록은 접힌 모서리(mask) 밖으로 나오도록 쓰기 칸 바깥에 둡니다 */
export function useCatPicker(cats: string[], value: string, onPick: (v: string) => void): { button: (invalid: boolean) => JSX.Element; list: JSX.Element } {
  const [open, setOpen] = React.useState(false);
  const [act, setAct] = React.useState(0);
  const btnRef = React.useRef<HTMLButtonElement>(null);
  const lbRef = React.useRef<HTMLUListElement>(null);
  const n = cats.length;
  const close = (focus: boolean): void => { setOpen(false); if (focus && btnRef.current) { btnRef.current.focus(); } };
  const show = (): void => { const k = cats.indexOf(value); setAct(k < 0 ? 0 : k); setOpen(true); };
  const pick = (k: number): void => { onPick(cats[k]); close(true); };
  // 목록에 포커스를 줄 때 바깥(창 · 페이지)이 따라 스크롤되지 않게 preventScroll
  React.useEffect(() => { if (open && lbRef.current) { lbRef.current.focus({ preventScroll: true }); } }, [open]);
  React.useEffect(() => {
    if (!open || !lbRef.current) { return; }
    // 고른 항목이 보이게 목록 안에서만 스크롤 (scrollIntoView 는 바깥 창까지 같이 내려가서 안 써요)
    const lb = lbRef.current, li = lb.children[act] as HTMLElement | undefined;
    if (li) { if (li.offsetTop < lb.scrollTop) { lb.scrollTop = li.offsetTop; } else if (li.offsetTop + li.offsetHeight > lb.scrollTop + lb.clientHeight) { lb.scrollTop = li.offsetTop + li.offsetHeight - lb.clientHeight; } }
  }, [open, act]);
  React.useEffect(() => {
    if (!open) { return undefined; }
    const out = (e: MouseEvent): void => {
      const t = e.target as Node;
      if (btnRef.current && btnRef.current.contains(t)) { return; }
      if (lbRef.current && lbRef.current.contains(t)) { return; }
      setOpen(false);
    };
    document.addEventListener('click', out);
    return () => document.removeEventListener('click', out);
  }, [open]);
  const p = palOf(value, cats);
  const CH = <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5b5b5b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
  const button = (invalid: boolean): JSX.Element => (
    <div className="ib3-dd">
      <button type="button" ref={btnRef} className="ib3-ddb" aria-haspopup="listbox" aria-expanded={open} aria-invalid={invalid || undefined} aria-label={value ? '카테고리: ' + value : '카테고리 선택'}
        onClick={() => { if (open) { close(true); } else { show(); } }}
        onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(); } }}>
        {p ? <b style={{ color: p[1], background: `linear-gradient(transparent 55%,${p[2]} 55%)` }}>{value}</b> : <b className="ph">카테고리 선택</b>}{CH}
      </button>
    </div>
  );
  const list = (
    <ul ref={lbRef} className="ib3-lb" role="listbox" aria-label="카테고리" tabIndex={-1} hidden={!open} aria-activedescendant={open ? 'hub-ib3o' + act : undefined}
      onKeyDown={e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setAct((act + 1) % n); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setAct((act + n - 1) % n); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(act); }
        else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(true); }
      }}>
      {cats.map((k, j) => (
        <li key={k} id={'hub-ib3o' + j} role="option" aria-selected={k === value} className={j === act ? 'act' : undefined}
          onClick={() => pick(j)} onMouseMove={() => { if (act !== j) { setAct(j); } }}>
          <span className="ib3-lt"><b style={{ color: palOf(k, cats)![1], '--pc': palOf(k, cats)![1], background: `linear-gradient(transparent 55%,${palOf(k, cats)![2]} 55%)` } as React.CSSProperties}>{k}</b>{IDEA_CAT_DESC[k] ? <small>{IDEA_CAT_DESC[k]}</small> : null}</span>
        </li>
      ))}
    </ul>
  );
  return { button, list };
}

type View = 'live' | 'make' | 'done' | 'arch';
/** 카테고리를 골랐는데 그 탭에 아이디어가 없을 때: [제목, 설명] */
const CAT_EMPTY: { [v in View]: [string, string] } = {
  live: ['참여를 모으는 아이디어가 없어요', '이 카테고리의 첫 번째 아이디어를 남겨 보세요'],
  make: ['제작 중인 아이디어가 없어요', '이 카테고리에서 제작을 시작하면 여기에 보여요'],
  done: ['제작 완료된 아이디어가 없어요', '이 카테고리에서 제작을 마치면 여기에 보여요'],
  arch: ['보관된 아이디어가 없어요', `이 카테고리에서 ${IDEA_ARCHIVE_DAYS}일이 지난 아이디어는 여기에 보관돼요`]
};
export function IdeaBoard(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const [text, setText] = React.useState('');
  const [cat, setCat] = React.useState('');
  const [scrap, setScrap] = React.useState(false);
  const [link, setLink] = React.useState('');
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  // 고른 탭은 브라우저 기록(history.state)에 적어 둬요: 결과물·아이디어를 열었다가 '뒤로'를 누르면 그 탭으로 돌아와요
  const [view, setViewRaw] = React.useState<View>(() => {
    const t = (window.history.state || {}).ideaTab;
    return t === 'make' || t === 'done' || t === 'arch' ? t : 'live';
  });
  const setView = (v: View): void => {
    setViewRaw(v);
    try { window.history.replaceState({ ...(window.history.state || {}), ideaTab: v }, ''); } catch (e) { /* 무시 */ }
  };
  // 시안: 보드 첫 칸 '+ 새 아이디어 올리기'를 누르면 그 자리에서 쓰기 포스트잇이 열려요
  const [composing, setComposing] = React.useState(false);
  const openCompose = (): void => { setComposing(true); setTimeout(() => { const t = document.getElementById('mv-noteText'); if (t) { t.focus(); } }, 0); };
  const closeCompose = (): void => { setComposing(false); setErr(''); };
  // Marketplace 빈 화면 · 사례에서 넘어오면 미리 걸러 둔 조건으로 시작합니다 (한 번 쓰면 비움)
  // 그 밖에는 카테고리 필터 · 사례 조건 · 정렬을 지금 방문 기록(history.state.ideaList)에서 꺼내요:
  // 아이디어를 열었다가 '뒤로'를 누르면 고른 필터 그대로, 메뉴로 새로 열면(새 기록) 처음 상태예요
  const preset = api.ideaPreset;
  const kept = preset ? undefined : (window.history.state || {}).ideaList;
  const [fcat, setFcat] = React.useState<string>(preset ? (preset.cat || '') : kept && typeof kept.cat === 'string' ? kept.cat : '');
  const [fcase, setFcase] = React.useState(preset ? preset.caseRef : kept ? kept.caseRef as ICaseRef | undefined : undefined);
  React.useEffect(() => { if (api.ideaPreset) { api.clearIdeaPreset(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [sort, setSort] = React.useState<'new' | 'likes' | 'makers'>(kept && (kept.sort === 'likes' || kept.sort === 'makers') ? kept.sort : 'new');
  React.useEffect(() => {
    try { window.history.replaceState({ ...(window.history.state || {}), ideaList: { cat: fcat, caseRef: fcase, sort } }, ''); } catch (e) { /* 무시 */ }
  }, [fcat, fcase, sort]);
  const [colW, setColW] = React.useState(0);
  const wallRef = React.useRef<HTMLDivElement>(null);
  const linkRef = React.useRef<HTMLInputElement>(null);
  const picker = useCatPicker(ideaCats(api), cat, v => { setCat(v); if (err && /골라/.test(err)) { setErr(''); } });
  // 시안 ib3: 쓰기 칸 가로 = 보드 포스트잇 한 칸 가로
  React.useEffect(() => {
    const w = wallRef.current;
    if (!w) { return undefined; }
    const measure = (): void => { const c = parseFloat(getComputedStyle(w).gridTemplateColumns.split(' ')[0]); if (c > 0) { setColW(c); } };
    measure();
    let ro: { observe: (el: Element) => void; disconnect: () => void } | undefined;
    const RO = (window as unknown as { ResizeObserver?: new (cb: () => void) => { observe: (el: Element) => void; disconnect: () => void } }).ResizeObserver;
    if (RO) { ro = new RO(measure); ro.observe(w); }
    window.addEventListener('resize', measure);
    return () => { window.removeEventListener('resize', measure); if (ro) { ro.disconnect(); } };
  }, [!!api.data.ideasError]);
  const by: { [v: string]: IIdea[] } = { live: [], make: [], done: [], arch: [] };
  api.data.ideas.forEach(i => { const st = api.stageOf(i); by[st === 'making' ? 'make' : st === 'archived' ? 'arch' : st].push(i); });
  const match = (i: IIdea): boolean => fcase ? !!i.caseRef && i.caseRef.caseId === fcase.caseId && i.caseRef.sol === fcase.sol : !fcat || i.category === fcat;
  // 순서: 최근에 올린 아이디어가 맨 앞 (올린 때가 같으면 번호가 큰 것 = 나중에 올린 것)
  const order = (x: IIdea, y: IIdea): number => (y.created || '').localeCompare(x.created || '') || y.id - x.id;
  // 정렬: 최신순(기본, 보관함은 보관된 때 순) · 공감순(공감 많은 것) · 제작자순(함께 만드는 사람 많은 것). 같으면 최신순
  const newest = view === 'arch' ? (x: IIdea, y: IIdea): number => archivedOn(y).localeCompare(archivedOn(x)) || order(x, y) : order;
  const sorter = sort === 'likes' ? (x: IIdea, y: IIdea): number => api.likeCount('Idea', y.id) - api.likeCount('Idea', x.id) || newest(x, y)
    : sort === 'makers' ? (x: IIdea, y: IIdea): number => api.makers(y.id).length - api.makers(x.id).length || newest(x, y) : newest;
  const rows = by[view].slice().sort(sorter).filter(match);
  const post = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const t = text.trim();
    if (!t) { setErr('만들고 싶은 것을 한 줄 써 주세요'); (document.getElementById('mv-noteText') as HTMLElement).focus(); return; }
    // 시안 ib3: 카테고리는 꼭 골라요
    if (!cat) { setErr('카테고리를 골라 주세요'); const b = document.querySelector('.ib3-ddb') as HTMLElement | null; if (b) { b.focus(); } return; }
    const l = link.trim();
    // 참고한 원문: 카테고리와 상관없이 체크하면 링크를 적을 수 있어요 (체크만 하고 비우면 '외부'로 남아요). 포스트잇 모양은 바뀌지 않아요
    const source = scrap ? (l ? (/^https?:\/\//i.test(l) ? l : 'https://' + l) : IDEA_SCRAP) : '';
    setBusy(true);
    const ok = await api.addIdea({ title: t, category: cat, source, detail: '', pain: '', frequency: '', minutes: undefined });
    setBusy(false);
    if (ok) { setText(''); setCat(''); setScrap(false); setLink(''); setErr(''); setView('live'); setComposing(false); }
  };
  const tint = palOf(cat, ideaCats(api));
  const formStyle = { ...(tint ? { '--ib3-tint': tint[0] } : {}), ...(colW ? { '--ib3-colw': colW + 'px' } : {}) } as React.CSSProperties;
  const tab = (v: View, label: string, tip: string): JSX.Element => (
    <button type="button" role="tab" aria-selected={view === v} aria-controls="mv-wall" data-iv={v} data-tip={tip} onClick={() => setView(v)}><span className="itab-ic">{TAB_IC[v]}</span>{label} <span>{by[v].length}</span></button>
  );
  // 시안 문구 그대로
  const empty = fcase ? '이 사례에서 나온 아이디어가 이 탭에는 없어요.' : fcat ? <><b>{CAT_EMPTY[view][0]}</b><small>{CAT_EMPTY[view][1]}</small></>
    : view === 'make' ? '아직 만들고 있는 아이디어가 없어요.' : view === 'done' ? '아직 완성된 아이디어가 없어요.' : view === 'arch' ? '보관된 아이디어가 없어요.' : null;
  // '참여 모으는 중'이 비어 있으면 안내 글 대신 첫 칸의 이름이 '첫 아이디어 올리기'로 바뀌어요
  const newLabel = by.live.length ? '새 아이디어 올리기' : '첫 아이디어 올리기';
  return (
    <div className="wrap">
      <div className="ptop"><div><span className="k">Idea Board</span><h1>Idea Board</h1><p>필요한 AI 도구 아이디어를 자유롭게 나누고, 관심 있는 동료들과 함께 만들어 보세요</p></div></div>
      <div className="ib"><div className="ib-main">
        {/* 공감 Top 3: 이번 주 · 이번 달 · 전체 */}
        <TopIdeas api={api} />
        <h2 className="sr">아이디어</h2>
        <div className="sec-h" style={{ marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div className="itabs" role="tablist" aria-label="아이디어 보기">
            {tab('live', '참여 모으는 중', '함께 만들 사람을 모으고 있어요')}
            {tab('make', '제작 중', '동료들이 함께 만들고 있어요')}
            {tab('done', '제작 완료', '동료들이 제작까지 끝낸 아이디어예요')}
            {tab('arch', '보관됨', `게시된 지 ${IDEA_ARCHIVE_DAYS / 30}개월이 지나 보관된 아이디어예요`)}
          </div>
          <div className="ib3-flt">
            {/* 사례의 '관련 아이디어 n개 보기'로 오면 '📚 ○○ 사례' 항목을 잠깐 넣어 골라 둡니다. 다른 카테고리를 고르면 풀려요 */}
            <span className="sortsel"><select aria-label="카테고리로 거르기" value={fcase ? '__case' : fcat} onChange={e => { if (e.target.value === '__case') { return; } setFcase(undefined); setFcat(e.target.value); }}>
              <option value="">카테고리 전체</option>
              {fcase ? <option value="__case">📚 {fcase.sol} 사례</option> : null}
              {ideaCats(api).map(k => <option key={k} value={k}>{k}</option>)}</select></span>
            <span className="sortsel"><select aria-label="정렬" value={sort} onChange={e => setSort(e.target.value as 'new' | 'likes' | 'makers')}>
              <option value="new">최신순</option>
              <option value="likes">공감순</option>
              <option value="makers">제작자순</option></select></span>
          </div>
        </div>
        {api.data.ideasError ? <ListError what="Idea Board" message={api.data.ideasError} /> : <div className="wall" id="mv-wall" role="tabpanel" data-view={view} ref={wallRef}>
          {view === 'live' ? (composing ? (
            <div className="ib3-csh ibn-open">
            <form className="note-new ib3f" id="mv-noteForm" aria-label="새 아이디어 포스트잇" noValidate={true} style={formStyle} onSubmit={e => { post(e).catch(() => undefined); }}>
              <div className="ibn-head">{picker.button(!!err && !cat && !!text.trim())}<button type="button" className="ibn-x" aria-label="입력 닫기" title="닫기" onClick={closeCompose}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18" /><path d="M6 6l12 12" /></svg></button></div>
              <label className="sr" htmlFor="mv-noteText">아이디어 한 줄</label>
              <textarea id="mv-noteText" className="noteText" maxLength={60} rows={2} placeholder={'이런 AI 도구가 있으면 좋겠다!\n자유롭게 아이디어를 적어 보세요.'} aria-describedby="mv-noteErr" aria-invalid={!!err && !text.trim()} value={text}
                onChange={e => { setText(e.target.value.replace(/[\r\n]+/g, ' ')); if (e.target.value.trim() && /한 줄/.test(err)) { setErr(''); } }}
                onKeyDown={e => { if (e.key === 'Enter' && !(e.nativeEvent as KeyboardEvent).isComposing) { e.preventDefault(); post(e).catch(() => undefined); } }} />
              <p className="nerr" id="mv-noteErr" role="alert" hidden={!err}>{err}</p>
              <label className="ib3-ck"><input type="checkbox" id="mv-noteExt" checked={scrap} onChange={e => { setScrap(e.target.checked); if (e.target.checked) { setTimeout(() => { if (linkRef.current) { linkRef.current.focus(); } }, 0); } }} /><i aria-hidden="true" />🔭 참고한 링크 추가</label>
              <div className={'ib3-ln' + (link ? '' : ' ib3-lnph')} hidden={!scrap}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8c8c8c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></svg>
                <label className="sr" htmlFor="mv-noteLink">링크 (선택)</label>
                <input ref={linkRef} id="mv-noteLink" type="url" inputMode="url" aria-describedby="mv-noteLinkPh" autoComplete="off" value={link} onChange={e => setLink(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !(e.nativeEvent as KeyboardEvent).isComposing) { e.preventDefault(); post(e).catch(() => undefined); } }} />
                {/* 입력칸 위에 한 줄로 겹쳐 보여 주는 안내 문구: 입력하면 숨겨요 */}
                <span className="ib3-ph" id="mv-noteLinkPh" hidden={!!link}>기사·영상 등 참고한 링크를 붙여주세요</span>
                <button type="button" className="x" aria-label="링크 지우기" hidden={!link} onClick={() => { setLink(''); if (linkRef.current) { linkRef.current.focus(); } }}><svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#8c8c8c" strokeWidth="2.6" strokeLinecap="round" /></svg></button>
              </div>
              <div className="ib3-ft"><span className="ib2-cnt" id="mv-noteCnt" aria-live="polite">{text.length} / 60</span><button className="btn sm pri" type="submit" disabled={busy || !text.trim()}>게시</button></div>
            </form>
            {picker.list}
            </div>
          ) : (
            <div className="ibn-slot"><button type="button" className="ibn-plus" aria-label={newLabel} onClick={openCompose}>
              <span className="ibn-in"><span className="ibn-dot" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14" /><path d="M5 12h14" /></svg></span>
                <b>{newLabel}</b><small>한 줄이면 충분해요</small></span>
            </button></div>
          )) : null}
          {rows.length ? rows.map(i => <Note key={i.id} api={api} idea={i} />) : empty === null ? null : <p className={'note' + (fcat && !fcase ? ' ib-none' : '')}>{empty}</p>}
        </div>}
      </div></div>
    </div>
  );
}

/* ---------- 아이디어 상세 ---------- */
/** 상세 진행 단계: 보드 위 단계 안내와 같은 이름 · 색 */
const STEPS: { t: string; icon?: JSX.Element }[] = [
  { t: '아이디어 올리기' },
  { t: '함께 만들기', icon: <span className="idp-hand" aria-hidden="true">✋</span> },
  { t: '완성하고 공유하기' }
];
function CommentItem(props: { api: IHubApi; c: IReaction; authorId?: number }): JSX.Element {
  const { api, c } = props;
  const mine = !!(c.author && c.author.id === api.me.id);
  const [edit, setEdit] = React.useState(false);
  const [ask, setAsk] = React.useState(false);
  const [draft, setDraft] = React.useState(c.body);
  const [busy, setBusy] = React.useState(false);
  const save = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!draft.trim() || draft.trim() === c.body) { setEdit(false); return; }
    setBusy(true);
    const ok = await api.editComment(c.id, draft.trim());
    setBusy(false);
    if (ok) { setEdit(false); }
  };
  return (
    <li><Av p={c.author} me={api.me.id} badge={api.avatarOf(c.author)} /><div className="cbody">
      <p className="chead"><b><Person p={c.author} /></b>{c.author && c.author.id === props.authorId ? <span className="cown">작성자</span> : null}<small>{mmdd(c.created)}</small>
        {mine && !edit && !ask ? <span className="cact"><button type="button" onClick={() => { setDraft(c.body); setEdit(true); }}>수정</button><button type="button" onClick={() => setAsk(true)}>삭제</button></span> : null}</p>
      {edit ? (
        <form className="cedit" onSubmit={e => { save(e).catch(() => undefined); }}><label className="sr" htmlFor={`hub-ce-${c.id}`}>댓글 수정</label>
          <input id={`hub-ce-${c.id}`} value={draft} autoComplete="off" onChange={e => setDraft(e.target.value)} /><button className="btn sm pri" disabled={busy}>저장</button><button type="button" className="btn sm" onClick={() => setEdit(false)}>취소</button></form>
      ) : <><p className="ctext">{c.body}</p>
        {c.commentId ? <button type="button" className={'c37-like' + (c.likedByMe ? ' on' : '')} aria-pressed={!!c.likedByMe} aria-label={`좋아요 ${c.likes || 0}개`} onClick={() => api.toggleCommentLike(c.id)}>{THUMB}<span>{c.likes || 0}</span></button> : null}</>}
      {ask ? <div className="cconf" role="group" aria-label="댓글 삭제 확인"><span>이 댓글을 지울까요?</span>
        <button type="button" className="btn sm pri" disabled={busy} onClick={() => { setBusy(true); api.deleteComment(c.id).then(ok => { if (!ok) { setBusy(false); setAsk(false); } }, () => setBusy(false)); }}>삭제</button>
        <button type="button" className="btn sm" onClick={() => setAsk(false)}>취소</button></div> : null}
    </div></li>
  );
}

/* 상세: 제작 완료된 아이디어의 '언제 올렸는지 / 언제 완료했는지' 줄 */
const toDate = (s?: string): Date | undefined => { const d = s ? new Date(s) : undefined; return d && !isNaN(d.getTime()) ? d : undefined; };
const slashYmd = (s?: string): string => { const d = toDate(s); return d ? `${d.getFullYear()}/${('0' + (d.getMonth() + 1)).slice(-2)}/${('0' + d.getDate()).slice(-2)}` : ''; };
const korYmd = (s?: string): string => { const d = toDate(s); return d ? `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일` : ''; };
const CLOCK = <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
const DONE_IC = <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.8" /></svg>;

export function IdeaPage(props: { api: IHubApi; idea?: IIdea }): JSX.Element {
  const { api } = props;
  const i = props.idea;
  const [text, setText] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [doneAsk, setDoneAsk] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  /** '참고한 링크 추가'로 열었을 때: 카드는 그대로 두고 링크 칸만 보여 줘요 */
  const [linking, setLinking] = React.useState(false);
  const [eTitle, setETitle] = React.useState('');
  const [eCat, setECat] = React.useState('');
  const [eLink, setELink] = React.useState('');
  const [eBusy, setEBusy] = React.useState(false);
  const eLinkRef = React.useRef<HTMLInputElement>(null);
  // 수정 중 카테고리 고르기: 보드의 새 아이디어 포스트잇과 같은 드롭다운 (훅이라 아래 '없는 아이디어' return 보다 먼저)
  const ePicker = useCatPicker(ideaCats(api), eCat, setECat);
  if (!i) {
    return <div className="wrap"><Crumb go={api.go} items={api.fromMe ? meCrumb('아이디어') : [{ label: 'Home', view: 'home' }, { label: 'Idea Board', view: 'ideas' }, { label: '아이디어' }]} />
      <Empty title="요청하신 아이디어를 찾을 수 없어요." actions={<Go go={api.go} view="ideas" className="btn">Idea Board로</Go>} /></div>;
  }
  const makers = api.makers(i.id);
  const st = api.stageOf(i);
  const started = api.started(i.id);
  const likes = api.likeCount('Idea', i.id);
  const liked = api.liked('Idea', i.id);
  const joined = makers.some(p => p.id === api.me.id);
  const comments = api.comments(i.id);
  const mine = !!(i.author && i.author.id === api.me.id);
  const result = resultOf(api, i.resultRef);
  const days = daysSince(i.created, api.now);
  // 오른쪽 상태: 함께 만들 사람 모집(올리자마자) → 제작 중 → 제작 완료
  // 공감은 응원용이라 단계와 상관없어요 (공감 수로 모집이 열리거나 닫히지 않아요)
  const pstage: 'open' | 'making' | 'done' = st === 'done' ? 'done' : started ? 'making' : 'open';
  // 진행 단계에서 빛나는 STEP: 1 올림 → 2 내가 '함께 만들게요'를 눌렀거나 제작이 시작됨 → 3 완성
  const pcur = pstage === 'done' ? 2 : pstage === 'making' || joined ? 1 : 0;
  const rkind = result && result.view === 'agent' ? 'agent' : result && result.view === 'skill' ? 'skill' : result && result.view === 'htool' ? 'html' : '';
  /** 메모장 안에서 바로 고치기 (카테고리 · 아이디어 · 참고 링크) */
  const startEdit = (): void => { setETitle(i.title); setECat(i.category || ''); setELink(srcUrl(i)); setLinking(false); setEditing(true); };
  /** 참고 링크만 추가 (제목 · 카테고리는 그대로) */
  const startLink = (): void => {
    setELink(''); setLinking(true);
    setTimeout(() => { if (eLinkRef.current) { eLinkRef.current.focus(); } }, 0);
  };
  const stopEdit = (): void => { setEditing(false); setLinking(false); };
  const saveEdit = async (): Promise<void> => {
    if (eBusy || (linking && !eLink.trim())) { return; }
    const t = linking ? i.title : eTitle.replace(/\s+/g, ' ').trim();
    if (!t) { api.toast('아이디어를 한 줄 적어 주세요'); return; }
    const l = eLink.trim();
    // 링크를 비우면 참고 링크가 지워져요 (사례에서 온 아이디어는 사례 연결이 그대로 남아요)
    const source = l ? (/^https?:\/\//i.test(l) ? l : 'https://' + l) : '';
    setEBusy(true);
    const ok = await api.updateIdea(i.id, { title: t, category: linking ? i.category : eCat, source, caseRef: i.caseRef, detail: i.detail, pain: i.pain, frequency: i.frequency, minutes: i.minutes });
    setEBusy(false);
    if (ok) { setEditing(false); setLinking(false); }
  };
  // Teams 채팅 대상: 올린 사람 + 함께해요 누른 사람 (나는 빼고, 메일이 있는 사람만, 중복 없이)
  const chat = ([i.author] as (IPerson | undefined)[]).concat(makers)
    .filter(p => !!p && p.id !== api.me.id && isEmail(p.email)).map(p => p!.email.toLowerCase())
    .filter((m, k, all) => all.indexOf(m) === k);
  // Teams 딥 링크: 메일은 쉼표로 이어 붙이고(쉼표는 인코딩하지 않음), 여러 명이면 아이디어 제목을 채팅방 이름으로
  const chatUrl = chat.length ? `https://teams.microsoft.com/l/chat/0/0?users=${chat.map(encodeURIComponent).join(',')}${chat.length > 1 ? '&topicName=' + encodeURIComponent(i.title.slice(0, 60)) : ''}` : '';
  const NO_CHAT = '올린 사람 · 함께하는 사람이 나뿐이라 아직 채팅할 사람이 없어요';
  const openChat = (): void => { if (chatUrl) { window.open(chatUrl, '_blank', 'noopener'); } else { api.toast('아직 함께 채팅할 사람이 없어요. 함께하는 사람이 생기면 채팅할 수 있어요'); } };
  /** 참여자 상자 맨 아래 Teams 줄 (함께하는 사람에게만) */
  const teamsRow = joined ? (
    <button type="button" className="idp-teams" title={chatUrl ? undefined : NO_CHAT} onClick={openChat}>
      <span className="idp-tav" aria-hidden="true">{makers.slice(0, 3).map(p => <Av key={p.id} p={p} me={api.me.id} badge={api.avatarOf(p)} />)}</span>
      <span className="idp-ttx"><b>Teams에서 대화하기</b><small>동료들과 의견을 나눠보세요.</small></span>
      <span className="idp-tgo" aria-hidden="true">{IC.go}</span></button>
  ) : null;
  // 시작한 사람은 따로 남지 않아서, 함께 만드는 사람이면 누구나 멈출 수 있습니다
  // 결과물 연결 · 완성 · 중지는 함께 만드는 사람이면 누구나
  const canFinish = !!started && api.canFinish(i.id);
  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const t = text.trim();
    if (!t) { return; }
    setBusy(true);
    const ok = await api.addComment(i.id, t);
    setBusy(false);
    if (ok) { setText(''); }
  };
  return (
    <div className="wrap">
      <Crumb go={api.go} items={api.fromMe ? meCrumb('아이디어') : [{ label: 'Home', view: 'home' }, { label: 'Idea Board', view: 'ideas' }, { label: '아이디어' }]} />
      <div className="idw"><div>
        <div className="idboard">
          {/* 시안 c31: 보드 포스트잇과 같은 모양. 수정 · 삭제는 메모장 안 오른쪽 위, 수정은 메모장에서 바로 (c42) */}
          <div className="ib3-sh c31-pn"><article style={catVars(editing ? eCat : i.category, ideaCats(api))} className={`pn ib3 ib3d t-etc${editing ? ' c42-on' : ''}`}>
            {mine && !editing ? <span className="ids-acts"><OwnerActs what="아이디어" confirm={api.confirm} name={i.title} onEdit={() => startEdit()} onDelete={() => api.deleteIdea(i.id).then(ok => { if (ok) { api.go(api.fromMe ? 'me' : 'ideas'); } return ok; })} /></span> : null}
            {/* 왼쪽은 아이디어 자체만 (카테고리 · 제목 · 올린 사람 · 본문 · 참고 링크). 함께하는 사람 · 보관 일정 같은 상태는 오른쪽 */}
            <div className="pn-row">
              {editing ? ePicker.button(false)
                : <span className="pn-ty ib3-k">{catLabel(i)}</span>}
            </div>
            {editing ? (
              <textarea className="c42-in" maxLength={60} rows={3} aria-label="아이디어" autoFocus value={eTitle} onChange={e => setETitle(e.target.value.replace(/[\r\n]+/g, ' '))}
                onKeyDown={e => { if (e.key === 'Enter' && !(e.nativeEvent as KeyboardEvent).isComposing) { e.preventDefault(); saveEdit().catch(() => undefined); } else if (e.key === 'Escape') { setEditing(false); } }} />
            ) : <h1 className="c31-t ids-title" title={i.title}><b>{i.title}</b></h1>}
            {!editing && i.detail && i.detail.trim() ? <p className="ids-body">{i.detail}</p> : null}
            {!editing && st === 'done' ? <>
              <span className="who"><Av p={i.author} me={api.me.id} badge={api.avatarOf(i.author)} /><b><Person p={i.author} fallback="" /></b><span>님이 올렸어요</span></span>
              <span className="ids-dates">
                <span className="ids-dt">{CLOCK}<span>{days ? `${days}일 전 올림` : '오늘 올림'}{slashYmd(i.created) ? ` · ${slashYmd(i.created)}` : ''}</span></span>
                {korYmd(i.doneAt) ? <span className="ids-dt ids-dt-done">{DONE_IC}<span><b>{korYmd(i.doneAt)}</b> 제작 완료</span></span> : null}
              </span>
            </> : !editing ? <span className="who"><Av p={i.author} me={api.me.id} badge={api.avatarOf(i.author)} /><b><Person p={i.author} fallback="" /></b><span>{days ? `${days}일 전 올림` : '오늘 올림'}</span></span> : null}
            {!editing && i.caseRef ? <span className="ib3-srcw ci-srcw">📚 Client Solutions · {(() => { const ref = i.caseRef!; const c = first(api.data.cases, x => x.id === ref.caseId); const k = c ? c.solutions.map(x => x.name).indexOf(ref.sol) : -1;
              return c ? <Go go={api.go} view="case" id={c.id} sub={k > 0 ? k : undefined}>{ref.sol} →</Go> : <span>{ref.sol}</span>; })()}</span> : null}
            {!editing && srcUrl(i) ? <span className="ib3-srcw"><span className="ids-reflab">참고 링크</span><a className="ib3-src" href={srcUrl(i)} target="_blank" rel="noopener noreferrer">{LINK}<span className="ib3-url">{srcUrl(i)}</span></a></span> : null}
            {/* 사례에서 온 아이디어는 링크와 사례 연결이 같은 칸(ScrapSource)이라, 링크를 넣으면 사례 연결이 지워져서 버튼을 숨겨요 */}
            {!editing && !linking && mine && !srcUrl(i) && !i.caseRef ? <button type="button" className="ids-addlink" onClick={startLink}>{LINK}참고한 링크 추가</button> : null}
            {editing || linking ? (
              <label className="ids-elink">{LINK}<span className="sr">{linking ? '참고 링크' : '참고 링크 (선택)'}</span>
                <input ref={eLinkRef} type="url" inputMode="url" placeholder={linking ? '기사·영상 등 참고한 링크를 붙여주세요' : '링크 (선택)'} autoComplete="off" value={eLink} onChange={e => setELink(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !(e.nativeEvent as KeyboardEvent).isComposing) { e.preventDefault(); saveEdit().catch(() => undefined); } else if (e.key === 'Escape') { stopEdit(); } }} /></label>
            ) : null}
            {editing || linking ? (
              <div className="c42-bar"><button type="button" className="c42-x" onClick={stopEdit}>취소</button><button type="button" className="c42-ok" disabled={eBusy || (linking && !eLink.trim())} onClick={() => { saveEdit().catch(() => undefined); }}>{eBusy ? '저장 중…' : linking ? '등록' : '저장'}</button></div>
            ) : null}
          </article>{editing ? ePicker.list : null}</div>
        </div>
        <section className="dsec idcmt" aria-labelledby="hub-cmt-h"><h2 id="hub-cmt-h">댓글 {comments.length}</h2>
          <form className="cform" id="mv-cmtForm" onSubmit={e => { submit(e).catch(() => undefined); }}>
            <label className="sr" htmlFor="mv-cmtIn">댓글 쓰기</label>
            <textarea id="mv-cmtIn" className="cmtIn" rows={1} maxLength={500} placeholder="이 아이디어, 어떻게 생각하세요?" autoComplete="off" value={text}
              onChange={e => { setText(e.target.value); const t = e.target; t.style.height = 'auto'; t.style.height = Math.max(44, Math.min(t.scrollHeight + 2, 180)) + 'px'; }} />
            <button className="btn pri" id="mv-cmtBtn" type="submit" disabled={busy || !text.trim()}>등록</button></form>
          <ul className="cmt2" id="mv-cmtList">{comments.length ? comments.slice().reverse().map(c => <CommentItem key={c.id} api={api} c={c} authorId={i.author ? i.author.id : undefined} />)
            : <li className="cempty">아직 댓글이 없어요. 궁금한 점이나 공감하는 점을 자유롭게 남겨 보세요.</li>}</ul>
        </section>
      </div>
        <aside className="idside"><div className="box idmini idp" data-stage={pstage}>
          {/* 보관 상태 · 보관 해제 */}
          {st === 'archived' ? (
            <div className="ids-arch"><p>{i.archivedOn || i.status === '보관' ? '보관된 아이디어예요.' : `만드는 사람 없이 ${IDEA_ARCHIVE_DAYS / 30}개월이 지나 보관됐어요.`}{mine ? '' : ' 올린 사람이 보관을 해제할 수 있어요.'}</p>
              {mine ? <button type="button" className="btn imteams" onClick={() => { api.reviveIdea(i.id).catch(() => undefined); }}>보관 해제</button> : null}</div>
          ) : null}
          {/* 공감: 아이디어 응원용. 단계와 관계없이 언제든 누르고 취소할 수 있어요 (제작자 모집과는 따로) */}
          {/* 프로토타입처럼 한 줄: 왼쪽 'N명이 공감했어요' · 오른쪽 공감 버튼 */}
          <div className="idp-lrow">
            <p className="idp-count"><span className="idp-num">{likes}</span><span>명이 공감했어요</span></p>
            <button type="button" className="idp-like" aria-pressed={liked} title={liked ? '다시 누르면 공감이 취소돼요' : '공감으로 이 아이디어를 응원해 주세요'} onClick={() => api.toggleLike('Idea', i.id)}><Heart on={liked} /><span>{liked ? '공감했어요' : '공감하기'}</span></button>
          </div>
          {/* 함께 만들 사람: 공감 수와 상관없이 처음부터 참여할 수 있어요 */}
          <div className="idp-in idp-mk">
            <hr className="idp-hr" />
            <h3 className="idp-h">{pstage === 'making' ? '함께 만드는 사람' : pstage === 'done' ? '함께 만든 사람' : '함께 만들 사람'} {makers.length}명</h3>
            {pstage === 'open' ? <>
              <p className="idp-sub">좋은 아이디어를 함께 실현해 보세요.</p>
              {st === 'live' && !makers.length ? <p className="idp-small" title="3개월 동안 만들 사람이 없으면 보관함으로 옮겨져요">제작자가 없으면 {daysToArchive(i, api.now)}일 뒤({archiveDate(i, api.now)}) 보관돼요</p> : null}
              {/* 함께하는 사람 상자: 내 줄에 참여 취소, 참여했으면 맨 아래에 Teams 대화 */}
              {makers.length ? <div className="idp-team">
                <ul className="idp-plist" aria-label="함께하는 사람">{makers.map(p => <li key={p.id}><Av p={p} me={api.me.id} badge={api.avatarOf(p)} /><span className="idp-pn"><Person p={p} /></span>{p.id === api.me.id ? <><span className="idp-me">나</span><button type="button" className="idp-leave" onClick={() => api.toggleMake(i.id)}>참여 취소</button></> : null}</li>)}</ul>
                {teamsRow}
              </div> : null}
              {!joined ? <button type="button" className="idp-main" onClick={() => api.toggleMake(i.id)}><span className="idp-hand" aria-hidden="true">✋</span><span>함께 만들게요</span></button> : null}
            </> : <>
              {pstage === 'making' && started ? <p className="idp-sub">함께 만들 사람이 모여 {mmdd(started.date)}에 제작이 시작됐어요</p> : null}
              {/* 모집 중과 같은 참여자 상자 (참여 취소는 모집 중에만, Teams 줄은 모집 중 · 제작 중에만) */}
              {makers.length ? <div className="idp-team">
                <ul className="idp-plist" aria-label={pstage === 'done' ? '함께 만든 사람' : '함께 만드는 사람'}>{makers.map(p => <li key={p.id}><Av p={p} me={api.me.id} badge={api.avatarOf(p)} /><span className="idp-pn"><Person p={p} /></span>{p.id === api.me.id ? <span className="idp-me">나</span> : null}</li>)}</ul>
                {pstage === 'making' ? teamsRow : null}
              </div> : null}
            </>}
            {pstage === 'open' && joined ? <button type="button" className="idp-main" title="만들기 시작했으면 눌러 주세요. 다음 단계로 넘어가요" onClick={() => api.toggleStart(i.id)}>만들기 시작하기</button> : null}
            {pstage === 'making' ? (canFinish ? (
              <>
                <button type="button" className="idp-main fin" onClick={() => setDoneAsk(true)}>만들기 완료</button>
                <button type="button" className="idp-stop" onClick={() => api.toggleStart(i.id)}>만들기 중지</button>
              </>) : null) : null}
            {pstage === 'done' ? (result && rkind ? (
              <ResultLink api={api} r={result} className={'idp-prod k-' + rkind}>
                <span className="idp-tile" aria-hidden="true">{IC[rkind as 'agent' | 'skill' | 'html']}</span>
                <span className="idp-pt"><span className="idp-pl">{IC.check}<span>{rkind === 'agent' ? 'Agent' : rkind === 'skill' ? 'Skill' : 'HTML'} 완성{i.doneAt ? ` · ${mmdd(i.doneAt)}` : ''}</span></span><span className="idp-pname">{result.label}</span></span>
                <span className="idp-go" aria-hidden="true">{IC.go}</span>
              </ResultLink>
            ) : <p className="idp-small">{i.doneAt ? `${mmdd(i.doneAt)}에 완성했어요` : '완성했어요'}{result ? ` · ${result.label}` : ''}</p>) : null}
          </div>
          {/* 진행 단계 (세로, 메인 STEP 색) */}
          {st !== 'archived' ? <>
            <hr className="idp-hr" />
            <ol className="idp-steps" aria-label="진행 단계">{STEPS.map((x, k) => {
              const state = k < pcur ? 'done' : k === pcur ? 'now' : 'future';
              return (
                <li key={k} data-state={state} data-i={k} data-fill={state === 'done' && k < STEPS.length - 1 ? '1' : '0'} aria-current={state === 'now' ? 'step' : undefined}>
                  {k < STEPS.length - 1 ? <span className="idp-seg" aria-hidden="true"><i /><b className="idp-flow" /></span> : null}
                  <span className="idp-dotc"><span className="idp-dot" /></span>
                  <span className="idp-row"><span className="idp-step">STEP {k + 1}</span><span className="idp-t">{x.icon}<span>{x.t}</span><span className="sr">{state === 'done' ? '완료' : state === 'now' ? (pstage === 'done' ? '완료' : pstage === 'making' ? '제작 중' : '진행 중') : '예정'}</span></span></span>
                </li>
              );
            })}</ol>
          </> : null}
          {doneAsk && canFinish && st !== 'done' ? <FinishModal api={api} idea={i} onClose={() => setDoneAsk(false)} onDone={ref => api.finishIdea(i.id, ref).then(ok => { if (ok) { setDoneAsk(false); } return ok; })} /> : null}
        </div></aside>
      </div>
    </div>
  );
}
