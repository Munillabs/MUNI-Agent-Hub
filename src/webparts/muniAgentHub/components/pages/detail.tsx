/* 상세 화면 (시안 그대로): Agent · Skill · HTML — 머리말, 요약 지표, 탭(개요 · 상세 정보 · 리뷰 · 업데이트 기록) */
import * as React from 'react';
import { HubView, IAgent, IHtmlTool, IIdea, IImage, IPerson, ISkill, IVersion, TargetType } from '../../models/types';
import { extLabel, first, isEmail, isHttpsUrl, mmdd, scopeName, splitLines, ymd } from '../../models/rules';
import { IHubApi } from '../api';
import { Clamp, Crumb, DetailTabs, Empty, Go, OwnerActs, RatingSummary, ideaStep, meCrumb, useViewportPin, THUMB } from '../ui';
import { Person } from '../persona';
import { BadgeMedal } from '../badge';
import { thumbBg } from './market';
import { SharpImg, SharpLayer } from '../sharp';

/** '이럴 때 써요': 한 줄에 하나씩. 줄 앞에 붙인 -, •, ·, 1. 같은 표시는 뗍니다 */
/** Idea Board(결과물)에서 들어온 상세의 경로: Home › Idea Board › 게시물 이름.
    아이디어 상세의 결과물 카드로 들어왔으면 그 아이디어를 사이에 넣어요: Home › Idea Board › 아이디어 › 게시물 이름 */
const ideasCrumb = (title: string, idea?: IIdea): { label: string; view?: HubView; id?: number }[] => [{ label: 'Home', view: 'home' }, { label: 'Idea Board', view: 'ideas' },
  ...ideaStep(idea), { label: title }];

function whenList(v: string): string[] {
  return splitLines(v).map(x => x.replace(/^([-*•·]|\d+[.)])\s*/, '')).filter(x => !!x);
}

/** 정보 상자 아래 'Teams로 묻기' (시안 askbtn): Owner·Sponsor·등록자에게 Teams 채팅 */
export function AskBtn(props: { api: IHubApi; who: (IPerson | undefined)[]; tip: string; label?: string }): JSX.Element {
  const mails = props.who.filter(p => !!p && isEmail(p.email)).map(p => p!.email).filter((m, i, all) => all.indexOf(m) === i);
  return (
    <button type="button" className="btn sm askbtn tipx" data-tip={props.tip}
      onClick={() => { if (mails.length) { window.open(`https://teams.microsoft.com/l/chat/0/0?users=${mails.map(encodeURIComponent).join(',')}`, '_blank', 'noopener'); } else { props.api.toast('연락할 사람의 메일 주소가 없어요.'); } }}>{props.label || 'Teams로 묻기'}</button>
  );
}
function useTab(init: string, key: number): [string, (k: string) => void] {
  const [tab, setTab] = React.useState(init);
  React.useEffect(() => { setTab(init); }, [key]);
  return [tab, setTab];
}
/** '이름 · 설명' 한 줄 → 이름 굵게 */
export function NameLine(props: { text: string }): JSX.Element {
  const i = props.text.indexOf(' · ');
  return i > 0 ? <li><b>{props.text.slice(0, i)}</b><span>{props.text.slice(i + 3)}</span></li> : <li><b>{props.text}</b></li>;
}
/** 상세 정보 탭의 값 칸 (비면 '없음') */
export function MpdValue(props: { title: string; value: string }): JSX.Element {
  return <section className={'grp' + (props.value ? '' : ' mpd-empty')}><h2>{props.title}</h2>{props.value ? <p className="mpd-v">{props.value}</p> : <p className="mpd-none">없음</p>}</section>;
}
/** 상세 정보 탭의 목록 칸 (제목 + 개수, 비면 '없음') */
export function MpdGroup(props: { title: string; items: JSX.Element[] }): JSX.Element {
  const n = props.items.length;
  return (
    <section className={'grp' + (n ? '' : ' mpd-empty')}><h2>{props.title}{n ? <span className="cnt">{n}</span> : null}</h2>
      {n ? <ul className="plain">{props.items}</ul> : <p className="mpd-none">없음</p>}</section>
  );
}
/** '제작자는 이렇게 썼어요': 글 + 이미지 최대 2장 (첨부 파일 result1.* · result2.*).
    올린 이미지만 칸 크기에 맞춰 보여 줍니다(넣지 않았으면 이미지 칸 없음). 이미지 넣기 · 바꾸기 · 빼기는 '나의 작업공간'의 수정 창에서 합니다. */
/** 결과 이미지 크게 보기: 어두운 배경 위에 이미지, 오른쪽 위 ✕ · Esc · 바깥 누르기로 닫아요 */
function ImageZoom(props: { src: string; alt: string; onClose: () => void }): JSX.Element {
  const ov = React.useRef<HTMLDivElement>(null);
  const xb = React.useRef<HTMLButtonElement>(null);
  useViewportPin(ov, true);
  React.useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    if (xb.current) { xb.current.focus(); }
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') { props.onClose(); } };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (last && last.focus) { last.focus(); } };
  }, []);
  return (
    <div ref={ov} className="izoom" role="dialog" aria-modal="true" aria-label={props.alt + ' 크게 보기'} onMouseDown={e => { if (e.target === e.currentTarget) { props.onClose(); } }}>
      {/* 이미지를 적당한 크기의 틀에 담고, 틀 오른쪽 위에 ✕ 닫기 */}
      <div className="izoom-box">
        <img src={props.src} alt={props.alt} />
        <button ref={xb} type="button" className="izoom-x" aria-label="닫기" title="닫기 (Esc)" onClick={props.onClose}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      </div>
    </div>
  );
}
function MakerNote(props: { text: string; images?: IImage[]; stamp?: string; max?: number }): JSX.Element | null {
  // 결과 이미지: Agent 2장, Skill · HTML 1장 (칸마다 한 장)
  const max = props.max || 1;
  const images: IImage[] = [];
  (props.images || []).forEach(im => { if (im.slot >= 1 && im.slot <= max && !images.some(x => x.slot === im.slot)) { images.push(im); } });
  const [zoom, setZoom] = React.useState('');
  if (!props.text.trim() && !images.length) { return null; }
  // 같은 이름으로 바꾸면 브라우저가 예전 그림을 보여 줘서, 수정한 때를 주소 끝에 붙입니다
  const urlOf = (im: IImage): string => `${im.url}?v=${encodeURIComponent(props.stamp || '')}`;
  return (
    <section className="dsec"><h2>제작자는 이렇게 썼어요</h2>
      <article className="mnote">
        {props.text.split(/\r?\n/).filter(x => !!x.trim()).map((p, k) => <p key={k}>{p}</p>)}
        {images.length ? <div className={'mimgs n' + max}>{images.map(im => (
          <div key={im.slot} className="shot">
            <button type="button" className="shot-zoom" title="크게 보기" onClick={() => setZoom(urlOf(im))}><SharpImg src={urlOf(im)} alt={`결과 이미지 ${im.slot}`} /></button>
          </div>
        ))}</div> : null}
        {zoom ? <ImageZoom src={zoom} alt="결과 이미지" onClose={() => setZoom('')} /> : null}
      </article></section>
  );
}

/** 정보 박스 '연결된 아이디어': 올릴 때 '이 아이디어로 만들었어요'로 고른 아이디어 (아이디어의 ResultRef가 agent:3 · skill:12 · html:7, 예전 방식은 같은 이름).
    한 줄로 보이고, 누르면 그 아이디어로 갑니다 */
function LinkedIdeaRow(props: { api: IHubApi; kind: 'agent' | 'skill' | 'html'; id: number; title: string }): JSX.Element {
  const key = `${props.kind}:${props.id}`;
  const name = props.title.trim().toLowerCase();
  const ideas = props.api.data.ideas.filter(i => { const r = (i.resultRef || '').trim().toLowerCase(); return !!r && (r === key || r === name); });
  return (
    <tr className="kv-idea"><th>연결된 아이디어</th>
      <td title={ideas.map(i => i.title).join(', ')}>{ideas.length ? ideas.map((i, k) => <React.Fragment key={i.id}>{k ? ', ' : ''}<Go go={props.api.go} view="idea" id={i.id} className="kv-link">{i.title}</Go></React.Fragment>) : '—'}</td></tr>
  );
}

/* ---------- 리뷰 ---------- */
/** 시험 기간에는 내가 올린 Agent·Skill·HTML에도 리뷰(별점·댓글)를 남길 수 있게 둡니다. 오픈 전에 false로 바꾸세요. */
const ALLOW_SELF_REVIEW = true;
const STAR_PATH = 'M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.87l-5.5 2.88 1.05-6.12L3.1 9.3l6.15-.9z';
const STAR_LAB = ['', '별로예요', '아쉬워요', '보통이에요', '좋아요', '최고예요'];
/** 리뷰 (MUNIVERSE 시안 c16·c35·c37): 별점 + 한 칸 쓰기 → 별점 · 내용 · 좋아요 · 작성자 · 날짜 */
function Reviews(props: { api: IHubApi; t: TargetType; id: number; mine: boolean }): JSX.Element {
  const { api } = props;
  const list = api.reviews(props.t, props.id);
  const r = api.rating(props.t, props.id);
  const [n, setN] = React.useState(0);
  const [text, setText] = React.useState('');
  const [edit, setEdit] = React.useState<string>('');
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const tx = React.useRef<HTMLTextAreaElement>(null);
  const starRef = React.useRef<HTMLDivElement>(null);
  const reset = (): void => { setN(0); setText(''); setEdit(''); setErr(''); };
  const fit = (t: HTMLTextAreaElement): void => { t.style.height = 'auto'; t.style.height = Math.max(44, Math.min(t.scrollHeight + 2, 180)) + 'px'; };
  const iHave = list.some(x => !!x.author && x.author.id === api.me.id);
  // 리뷰 하나 = 항목 댓글 하나 (별점은 댓글 앞에 함께 저장)
  const submit = async (): Promise<void> => {
    if (props.mine && !ALLOW_SELF_REVIEW) { setErr('내가 올린 것에는 리뷰를 쓸 수 없어요.'); return; }
    if (!n) { setErr('별점을 골라 주세요.'); const b = starRef.current && starRef.current.querySelector('button'); if (b) { b.focus(); } return; }
    if (!text.trim()) { setErr('리뷰 내용을 적어 주세요.'); if (tx.current) { tx.current.focus(); } return; }
    setBusy(true);
    const ok = edit ? await api.editReview(edit, n, text.trim()) : await api.addReview(props.t, props.id, n, text.trim());
    setBusy(false);
    if (ok) { reset(); if (tx.current) { tx.current.style.height = ''; } }
  };
  const hideForm = iHave && !edit;
  /** 내 리뷰 삭제 (확인 창을 거쳐요). 고치던 리뷰를 지우면 고치기 칸도 닫아요 */
  const askRemove = (rid: string): void => {
    api.confirm({
      title: '이 리뷰를 삭제할까요?', body: '삭제한 리뷰는 복구할 수 없어요.', ok: '삭제', cancel: '취소',
      onOk: () => { api.deleteReview(rid).then(ok => { if (ok && edit === rid) { reset(); } }, () => undefined); }
    });
  };
  return (
    <>
      <div className="sec-h c45-rvh" style={{ marginTop: 8 }}><h2>리뷰 {list.length}</h2></div>
      <RatingSummary reviews={list} avg={r.avg} n={r.n} />
      <form className={'c16-form' + (edit ? ' c16-edit' : '')} noValidate hidden={hideForm} onSubmit={e => { e.preventDefault(); submit().catch(() => undefined); }}>
        <h3 className="c16-h" id={`hub-c16L-${props.id}`}>{edit ? '리뷰 수정하기' : '리뷰 작성하기'}</h3>
        <div className="c16-box">
          <div className="c16-stars" role="radiogroup" aria-labelledby={`hub-c16L-${props.id}`} ref={starRef}>
            {[1, 2, 3, 4, 5].map(v => (
              <button key={v} type="button" role="radio" aria-checked={n === v} aria-label={`${v}점`} className={v <= n ? 'on' : undefined} onClick={() => { setN(v); setErr(''); }}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={STAR_PATH} /></svg></button>
            ))}
            <span className={'c16-sl' + (n ? ' on' : '')}>{n ? `${n}점 · ${STAR_LAB[n]}` : '별점을 선택해 주세요'}</span>
          </div>
          <label className="sr" htmlFor={`hub-c16T-${props.id}`}>리뷰 내용</label>
          <div className="c16-row">
            <textarea id={`hub-c16T-${props.id}`} ref={tx} className="c16-tx" rows={1} maxLength={200} autoComplete="off" placeholder="이 콘텐츠를 사용해 본 경험을 공유해 주세요."
              value={text} onChange={e => { setText(e.target.value); fit(e.target); }} />
            <button type="button" className="c16-cx" hidden={!edit} onClick={reset}>취소</button>
            <button className="btn pri c16-ok" disabled={busy}>{busy ? '저장 중…' : edit ? '수정 저장' : '등록'}</button>
          </div>
          <p className="c16-err" role="alert" hidden={!err}>{err}</p>
        </div>
      </form>
      <ul className="c16-list">
        {list.length ? list.map(x => {
          const my = !!x.author && x.author.id === api.me.id;
          const st = Math.max(0, Math.min(5, x.rating || 0));
          const badge = api.avatarOf(x.author);
          const name = x.author ? x.author.name : '';
          return (
            <li key={x.id} data-c35="1"><div className="cbody">
              <p className="c16-st" aria-label={`별점 ${st}점`}>{'★★★★★'.slice(0, st) + '☆☆☆☆☆'.slice(0, 5 - st)}<em>{st.toFixed(1)}</em></p>
              {x.body ? <p className="ctext">{x.body}</p> : null}
              {x.commentId ? <button type="button" className={'c37-like' + (x.likedByMe ? ' on' : '')} aria-pressed={!!x.likedByMe} aria-label={`좋아요 ${x.likes || 0}개`} onClick={() => api.toggleCommentLike(x.id)}>{THUMB}<span>{x.likes || 0}</span></button> : null}
              <p className="c35-who"><span className="cav b9-av" aria-hidden="true">{badge && badge !== 'photo' ? <BadgeMedal k={badge} size={22} ribbon={false} /> : <span className="c35-ini">{name.trim().charAt(0)}</span>}</span><b>{name}</b>{my ? <span className="cown">내 리뷰</span> : null}</p>
              <p className="chead c35-ft"><small>{x.created ? mmdd(x.created) : ''}</small>
                {my ? <span className="c16-act"><button type="button" onClick={() => { setEdit(x.id); setN(st); setText(x.body); setErr(''); window.setTimeout(() => { if (tx.current) { tx.current.focus(); fit(tx.current); } }, 0); }}>수정</button><button type="button" onClick={() => askRemove(x.id)}>삭제</button></span> : null}</p>
            </div></li>
          );
        }) : <li className="cempty">아직 리뷰가 없어요.</li>}
      </ul>
    </>
  );
}

/* ---------- 업데이트 기록 ---------- */
function Updates(props: { api: IHubApi; t: 'Agent' | 'Skill' | 'Html'; id: number; fallback: IVersion; stamp: string; fileName?: string }): JSX.Element {
  const [list, setList] = React.useState<IVersion[] | undefined>(undefined);
  React.useEffect(() => {
    let live = true;
    setList(undefined);
    // 버전 기록은 보조 정보라 못 읽으면 지금 버전만 보여 줍니다
    props.api.loadVersions(props.t, props.id).then(v => { if (live) { setList(v); } }, () => { if (live) { setList([]); } });
    return () => { live = false; };
  }, [props.id, props.stamp]);
  if (!list) { return <p className="note">기록을 불러오는 중이에요</p>; }
  const rows = list.length ? list : (props.fallback.version ? [props.fallback] : []);
  if (!rows.length) { return <p className="note">아직 업데이트 기록이 없어요.</p>; }
  return (
    // 시안 c44: 버전 | 내용 | 날짜(오른쪽 회색). 최신이 맨 위.
    // Skill · HTML은 수정 창과 같은 저장된 버전(1.0, 1.1 …), Agent는 같은 형식으로 순서를 매겨요 (가장 오래된 기록이 1.0, 배포 버전은 올리면 보여요)
    <>
      <div className="vl-cols"><span>버전</span><span>업데이트 내용</span><span>업데이트 날짜</span></div>
      <ul className="vlist big">
        {rows.map((v, k) => <li key={k} data-c44="1">{props.t === 'Agent' ? <b title={v.version ? `배포 버전: ${v.version}` : undefined}>{`1.${rows.length - 1 - k}`}</b> : <b>{v.version || '—'}</b>}<span className="c44-tx">{v.note || '—'}{props.t === 'Skill' && props.fileName && k === 0 ? ` (${props.fileName})` : ''}</span><span className="c44-dt">{mmdd(v.date)}</span></li>)}
      </ul>
    </>
  );
}

function NotFound(props: { api: IHubApi; what: string; back: 'agents' | 'skills' | 'htools' }): JSX.Element {
  return <div className="wrap"><Crumb go={props.api.go} items={[{ label: 'Home', view: 'home' }, { label: 'Marketplace', view: 'market' }, { label: '찾을 수 없음' }]} />
    <Empty title={`요청하신 ${props.what}${props.what === 'Agent' ? '를' : '을'} 찾을 수 없어요.`} actions={<Go go={props.api.go} view={props.back} className="btn">목록으로</Go>} /></div>;
}
/* 상세 머리말의 작은 버튼 줄(링크 복사 · 내용 복사 · 새 버전 · 삭제)은 시안에 맞춰 없앴습니다.
   새 버전 올리기와 삭제는 '나의 작업공간'의 내 콘텐츠 목록에서 합니다. */

/* ================= Agent ================= */
export function AgentPage(props: { api: IHubApi; agent?: IAgent }): JSX.Element {
  const { api } = props;
  const a = props.agent;
  const [tab, setTab] = useTab('ov', a ? a.id : 0);
  if (!a) { return <NotFound api={api} what="Agent" back="agents" />; }
  const r = api.rating('Agent', a.id);
  const mine = !!(a.owner && a.owner.id === api.me.id);
  const agentByName = (n: string): IAgent | undefined => first(api.data.agents, x => x.title === n);
  const skillByName = (n: string): ISkill | undefined => first(api.data.skills, x => x.title === n);
  const ib = `hub-a${a.id}`;
  return (
    <div className="wrap mh">
      <Crumb go={api.go} items={api.fromMe ? meCrumb(a.title, api.fromIdea) : api.fromIdeas ? ideasCrumb(a.title, api.fromIdea) : [{ label: 'Home', view: 'home' }, { label: 'Marketplace', view: 'market' }, { label: 'Agent', view: 'agents' }, { label: a.title }]}
        acts={mine ? <OwnerActs what="Agent" onEdit={() => api.openAgentForm(a.id)} /> : undefined} />
      <header className="dp-head">
        {/* 썸네일: AgentList 항목 첨부 파일 thumb.png (없으면 이름 첫 글자) */}
        {a.icon ? <span className="ad-icon dthumb hth icn sharp-host" aria-hidden="true" style={thumbBg(a.icon.url, a.modified)}><SharpLayer src={`${a.icon.url}?v=${encodeURIComponent(a.modified)}`} fit="cover" /></span>
          : a.thumb ? <span className="ad-icon dthumb hth acap sharp-host" aria-hidden="true" style={thumbBg(a.thumb.url, a.modified)}><SharpLayer src={`${a.thumb.url}?v=${encodeURIComponent(a.modified)}`} fit="cover" /></span>
          : <span className="ad-icon" aria-hidden="true">{a.title.trim().charAt(0)}</span>}
        <div className="dp-title">
          <h1>{a.title}</h1>
          <p className="sub">{a.summary}</p>
        </div>
        <div className="dp-cta">
          {isHttpsUrl(a.installLink)
            ? <a className="btn pri big" href={a.installLink} target="_blank" rel="noopener noreferrer">Copilot에서 열기</a>
            : <button type="button" className="btn pri big" disabled={true} title="열기 링크가 아직 없어요">Copilot에서 열기</button>}
          <a className="rlink" href="#report" onClick={e => { e.preventDefault(); api.openReport({ type: 'Agent', title: a.title, owner: a.owner, id: a.id }); }}><span aria-hidden="true">⚠</span> 오류 신고</a>
        </div>
      </header>
      <dl className="dp-meta">
        <div><dt>평점</dt><dd><a href={`#${ib}-p-rv`} className="mlink" onClick={e => { e.preventDefault(); setTab('rv'); }}>{r.n ? `★ ${r.avg.toFixed(1)}` : '★ –'}</a><span className="mh-cnt">(리뷰 {api.reviews('Agent', a.id).length}개)</span></dd></div>
        <div><dt>업무 카테고리</dt><dd className="mh-cat">{a.workType || '—'}</dd></div>
        <div><dt>결과물 유형</dt><dd>{a.output || '—'}</dd></div>
        <div><dt>최근 업데이트</dt><dd>{mmdd(a.modified)}</dd></div>
      </dl>
      <DetailTabs idBase={ib} label="Agent 상세" value={tab} onChange={setTab}
        tabs={[{ k: 'ov', label: '개요' }, { k: 'dt', label: '상세 정보' }, { k: 'rv', label: '리뷰', n: r.n }, { k: 'up', label: '업데이트 기록' }]} />
      {tab === 'ov' ? (
        <section className="dp-panel" id={`${ib}-p-ov`} role="tabpanel" aria-labelledby={`${ib}-t-ov`}><div className="dgrid">
          <div>
            <section><h2 className="dph">이런 일을 해요</h2>{a.does.length ? <ul className="does">{a.does.map((x, k) => <li key={k}>{x}</li>)}</ul> : <p className="note">아직 소개가 없어요.</p>}</section>
            {/* 결과 이미지: AgentList 항목 첨부 파일 result1.* · result2.* (Owner는 여기서 넣기 · 바꾸기 · 빼기) */}
            <MakerNote text={a.makerNote} images={a.images} stamp={a.stamp || a.modified} max={2} />
            {a.prompts.length ? (
              <section className="dsec"><h2>이렇게 말해 보세요</h2>
                <ul className="pex">{a.prompts.map((p, k) => {
                  // 리스트에는 '제목|프롬프트'로 저장돼요. 위에 제목, 아래에 프롬프트 (| 가 없으면 전체가 프롬프트, 제목은 카테고리)
                  const bar = p.indexOf('|');
                  const title = bar >= 0 ? p.slice(0, bar).trim() : (a.workTypes[0] || '');
                  const text = bar >= 0 ? p.slice(bar + 1).trim() : p;
                  return <li key={k}>{title ? <span className="ptag">{title}</span> : null}<p>{text}</p><button className="btn sm" type="button" onClick={() => api.copy(text, '복사했어요')}>복사</button></li>;
                })}</ul></section>
            ) : null}
          </div>
          <aside className="dp-side"><div className="box"><h3>기본 정보</h3>
            <table className="kv"><tbody>
              <tr><th>담당자</th><td><Person p={a.owner} /></td></tr>
              <tr><th>부 담당자</th><td>{a.sponsor ? <Person p={a.sponsor} /> : '—'}</td></tr>
              <tr><th>처음 등록</th><td>{ymd(a.created)}</td></tr>
              <tr><th>사용 대상</th><td>{a.scopes.length ? a.scopes.map(scopeName).join(' · ') : '—'}</td></tr>
              <LinkedIdeaRow api={api} kind="agent" id={a.id} title={a.title} />
            </tbody></table>
            <AskBtn api={api} who={[a.owner, a.sponsor]} label="담당자에게 Teams로 문의하기" tip={a.sponsor ? '담당자, 부 담당자에게 Teams 채팅을 열어요' : '담당자에게 Teams 채팅을 열어요'} /></div></aside>
        </div></section>
      ) : null}
      {tab === 'dt' ? (
        <section className="dp-panel" id={`${ib}-p-dt`} role="tabpanel" aria-labelledby={`${ib}-t-dt`}><div className="mpd">
          {/* Agent 구성 정보: 사용 대상 · 사용 모델 · 실행 방식(비어 있어도 3칸, 빈 칸은 '없음') + 지침(한 줄 전체) */}
          <h3 className="mpd-h">Agent 구성 정보</h3>
          <div className="dstack mpd-grid mpd-g3">
            <MpdValue title="사용 대상" value={a.audience.join(', ')} />
            <MpdValue title="사용 모델" value={a.model.join(', ')} />
            <MpdValue title="실행 방식" value={a.runMode} />
            <section className="grp mpd-full"><h2>지침</h2>{a.instructions ? <Clamp text={a.instructions} more="지침 전체 보기" /> : <p className="mpd-none">공개된 지침이 없어요.</p>}</section>
          </div>
          {/* 연결된 자료와 도구: 비어 있어도 4칸 모두, 빈 칸은 '없음' */}
          <h3 className="mpd-h">연결된 자료와 도구</h3>
          <div className="dstack mpd-grid">
            <MpdGroup title="지식 원본" items={a.knowledge.map((x, k) => <NameLine key={k} text={x} />)} />
            <MpdGroup title="연결 도구 및 커넥터" items={a.actions.map((x, k) => <NameLine key={k} text={x} />)} />
            <MpdGroup title="연결 에이전트" items={a.linkedAgents.map(n => { const x = agentByName(n); return <li key={n}>{x ? <Go go={api.go} view="agent" id={x.id}><b>{n}</b></Go> : <b>{n}</b>}</li>; })} />
            <MpdGroup title="Skill" items={a.linkedSkills.map(n => { const x = skillByName(n); return <li key={n}>{x ? <Go go={api.go} view="skill" id={x.id}><b>{n}</b></Go> : <b>{n}</b>}</li>; })} />
          </div>
        </div></section>
      ) : null}
      {tab === 'rv' ? <section className="dp-panel" id={`${ib}-p-rv`} role="tabpanel" aria-labelledby={`${ib}-t-rv`}><Reviews api={api} t="Agent" id={a.id} mine={mine} /></section> : null}
      {tab === 'up' ? <section className="dp-panel" id={`${ib}-p-up`} role="tabpanel" aria-labelledby={`${ib}-t-up`}><Updates api={api} t="Agent" id={a.id} stamp={a.stamp || a.modified} fallback={{ version: a.version, note: a.changeNote, date: a.modified }} /></section> : null}
    </div>
  );
}

const FL_SV = (p: React.ReactNode): JSX.Element => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>;
export const FL_DOC = FL_SV(<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M9 13h6M9 17h6" /></>);
export const FL_ZIP = FL_SV(<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /><path d="M11 4v2M11 8v2M11 12v2" /><rect x="9.5" y="15" width="3" height="3.5" rx="1" /></>);
export const FL_DL = FL_SV(<><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 19h14" /></>);

/* ================= Skill ================= */
export function SkillPage(props: { api: IHubApi; skill?: ISkill }): JSX.Element {
  const { api } = props;
  const k = props.skill;
  const [tab, setTab] = useTab('ov', k ? k.id : 0);
  const [text, setText] = React.useState<string | undefined>(undefined);
  const [err, setErr] = React.useState('');
  // 미리보기: 처음에는 닫혀 있어요(-1). '미리보기'를 누른 파일 내용이 목록 아래에 펼쳐지고, 같은 버튼을 다시 누르면 접혀요
  const [fsel, setFsel] = React.useState(-1);
  const files = k ? (k.files.length ? k.files : [{ stored: k.storedName, name: k.fileName, ext: k.ext, ref: k.fileRef, url: k.fileUrl }]) : [];
  const fon = fsel >= 0 ? files[fsel] : undefined;
  const readable = !!fon && (fon.ext === 'md' || fon.ext === 'txt');
  React.useEffect(() => { setFsel(-1); }, [k ? k.id : 0]);
  React.useEffect(() => {
    let live = true;
    setText(undefined); setErr('');
    if (fon && readable) { api.loadFileText(fon.ref).then(t => { if (live) { setText(t); } }, e => { if (live) { setErr(e instanceof Error ? e.message : '파일을 읽지 못했어요.'); } }); }
    return () => { live = false; };
  }, [k ? k.id : 0, k ? k.modified : '', fon ? fon.ref : '']);
  if (!k) { return <NotFound api={api} what="Skill" back="skills" />; }
  const when = whenList(k.purpose);
  /** 파일 모두 받기: 하나씩 차례로 내려받아요 (브라우저가 '여러 파일 다운로드'를 한 번 물을 수 있어요) */
  const downloadAll = (e: React.MouseEvent): void => {
    if (files.length < 2) { return; }
    e.preventDefault();
    files.forEach((f, i) => window.setTimeout(() => {
      const a = document.createElement('a');
      a.href = f.url + '?download=1'; a.download = f.name; a.style.display = 'none';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }, i * 400));
  };
  const r = api.rating('Skill', k.id);
  const mine = !!(k.author && k.author.id === api.me.id);
  const ib = `hub-s${k.id}`;
  return (
    <div id="mv-skillOut" className="wrap mh skillOut">
      <Crumb go={api.go} items={api.fromMe ? meCrumb(k.title, api.fromIdea) : api.fromIdeas ? ideasCrumb(k.title, api.fromIdea) : [{ label: 'Home', view: 'home' }, { label: 'Marketplace', view: 'market' }, { label: 'Skill', view: 'skills' }, { label: k.title }]}
        acts={mine ? <OwnerActs what="Skill" confirm={api.confirm} name={k.title} onEdit={() => api.openSkillForm(k.id)} onDelete={() => api.deleteSkill(k.id)} /> : undefined} />
      <header className="dp-head">
        {/* Skill 머리는 썸네일 대신 늘 Skill 아이콘 */}
        <span className="ad-icon sk" aria-hidden="true"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="M10 4a2 2 0 1 1 4 0v2h4a1 1 0 0 1 1 1v4h-2a2 2 0 1 0 0 4h2v4a1 1 0 0 1-1 1h-4v-2a2 2 0 1 0-4 0v2H6a1 1 0 0 1-1-1v-4h2a2 2 0 1 0 0-4H5V7a1 1 0 0 1 1-1h4z" /></svg></span>
        <div className="dp-title"><h1>{k.title}</h1><p className="sub">{k.summary}</p></div>
        <div className="dp-cta">
          <a className="btn pri big" href={k.fileUrl + '?download=1'} download={k.fileName} onClick={downloadAll}>{files.length > 1 ? `파일 다운로드 (${files.length}개)` : '파일 다운로드'}</a>
          <a className="rlink" href="#report" onClick={e => { e.preventDefault(); api.openReport({ type: 'Skill', title: k.title, owner: k.author, id: k.id }); }}><span aria-hidden="true">⚠</span> 오류 신고</a>
        </div>
      </header>
      <dl className="dp-meta">
        <div><dt>평점</dt><dd><a href={`#${ib}-p-rv`} className="mlink" onClick={e => { e.preventDefault(); setTab('rv'); }}>{r.n ? `★ ${r.avg.toFixed(1)}` : '★ –'}</a><span className="mh-cnt">(리뷰 {api.reviews('Skill', k.id).length}개)</span></dd></div>
        <div><dt>업무 카테고리</dt><dd className="mh-cat">{k.area || '—'}</dd></div>
        <div><dt>공유 형식</dt><dd>{extLabel(k.ext)}</dd></div>
        <div><dt>최근 업데이트</dt><dd>{mmdd(k.modified)}</dd></div>
      </dl>
      <DetailTabs idBase={ib} label="Skill 상세" value={tab} onChange={setTab} tabs={[{ k: 'ov', label: '개요' }, { k: 'rv', label: '리뷰', n: r.n }, { k: 'up', label: '업데이트 기록' }]} />
      {tab === 'ov' ? (
        <section className="dp-panel" id={`${ib}-p-ov`} role="tabpanel" aria-labelledby={`${ib}-t-ov`}><div className="dgrid"><div>
          {/* 이럴 때 써요 · 제작자는 이렇게 썼어요는 선택 입력이라, 비어 있으면 칸을 숨겨요 */}
          {when.length ? <section><h2 className="dph">이럴 때 써요</h2><ul className="does">{when.map((w, n) => <li key={n}>{w}</li>)}</ul></section> : null}
          <MakerNote text={k.usage} images={k.images} stamp={k.modified} max={2} />
          <section className="dsec"><h2>본문</h2>
            {/* 파일 목록: 한 상자 안에 줄로 (아이콘 · 이름 · 미리보기 · 다운로드). 미리보기를 누르면 아래에 그 파일 내용이 보여요 */}
            <ul className="flist dl" aria-label={`파일 ${files.length}개`}>{files.map((f, i) => {
              const can = f.ext === 'md' || f.ext === 'txt';
              return (
                <li key={f.stored || i} className={i === fsel ? 'on' : undefined}>
                  <span className="fl-ic">{f.ext === 'zip' || f.ext === 'skill' ? FL_ZIP : FL_DOC}</span>
                  <span className="fl-nm" title={f.name}>{f.name}</span>
                  {can ? <button type="button" className="fl-act" aria-pressed={i === fsel} aria-expanded={i === fsel} onClick={() => setFsel(i === fsel ? -1 : i)}>{i === fsel ? '접기' : '미리보기'}</button> : <span className="fl-act none" aria-hidden="true" />}
                  <a className="fl-dl" href={f.url + '?download=1'} download={f.name} aria-label={`${f.name} 다운로드`} title="다운로드">{FL_DL}</a>
                </li>
              );
            })}</ul>
            {/* 고른 파일 내용 (미리보기를 눌렀을 때만) */}
            {!fon ? null : (!readable ? <p className="note">{fon && (fon.ext === 'zip' || fon.ext === 'skill') ? '묶음 파일(.zip · .skill)은' : 'Word 문서는'} '파일 다운로드'로 받아 확인해 주세요.</p> : err ? <p className="note">{err}</p> : text === undefined ? <p className="note">파일을 불러오는 중이에요</p> : <Clamp text={text} more="전체 보기" />)}
          </section>
        </div>
        <aside className="dp-side"><div className="box"><h3>기본 정보</h3>
          <table className="kv"><tbody>
            <tr><th>등록자</th><td><Person p={k.author} /></td></tr>
            <tr><th>처음 등록</th><td>{ymd(k.created)}</td></tr>
            <tr><th>사용 대상</th><td>{(k.scopes && k.scopes.length ? k.scopes : (k.scope || '').split(/\s*[·,]\s*/).filter(x => !!x)).map(scopeName).join(' · ') || '—'}</td></tr>
            {/* 활용 도구는 이제 입력받지 않아요. 예전에 고른 값이 있을 때만 보여요 */}
            {k.tools.length ? <tr><th>활용 도구</th><td>{k.tools.map((t, i) => <React.Fragment key={t}>{i ? <br /> : null}{t}</React.Fragment>)}</td></tr> : null}
            <LinkedIdeaRow api={api} kind="skill" id={k.id} title={k.title} />
          </tbody></table>
          <AskBtn api={api} who={[k.author]} label="담당자에게 Teams로 문의하기" tip="등록자에게 Teams 채팅을 열어요" /></div></aside>
        </div></section>
      ) : null}
      {tab === 'rv' ? <section className="dp-panel" id={`${ib}-p-rv`} role="tabpanel" aria-labelledby={`${ib}-t-rv`}><Reviews api={api} t="Skill" id={k.id} mine={mine} /></section> : null}
      {tab === 'up' ? <section className="dp-panel" id={`${ib}-p-up`} role="tabpanel" aria-labelledby={`${ib}-t-up`}><Updates api={api} t="Skill" id={k.id} stamp={k.modified} fileName={k.fileName} fallback={{ version: k.version, note: k.changeNote, date: k.modified }} /></section> : null}
    </div>
  );
}

/** 파일 여러 개 내려받기: 하나씩 차례로 (브라우저가 '여러 파일 다운로드'를 한 번 물을 수 있어요) */
function downloadFiles(files: { url: string; name: string }[]): void {
  files.forEach((f, i) => window.setTimeout(() => {
    const a = document.createElement('a');
    a.href = f.url + '?download=1'; a.download = f.name; a.style.display = 'none';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }, i * 400));
}

/** 올린 HTML 을 새 탭에서 열어 봐요. 같은 사이트 권한으로 돌지 않게, 격리된 칸(sandbox iframe) 안에서만 실행해요 */
export function openHtmlTab(name: string, html: string): void {
  const w = window.open('', '_blank');
  if (!w) { return; }
  const esc = (t: string): string => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  w.document.open();
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(name) + '</title>'
    + '<style>html,body{margin:0;height:100%;background:#fff}iframe{border:0;width:100%;height:100%;display:block}</style></head><body>'
    + '<iframe sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads" srcdoc="' + esc(html) + '"></iframe></body></html>');
  w.document.close();
}

/* ================= HTML ================= */
export function HtmlPage(props: { api: IHubApi; tool?: IHtmlTool }): JSX.Element {
  const { api } = props;
  const h = props.tool;
  const [tab, setTab] = useTab('ov', h ? h.id : 0);
  if (!h) { return <NotFound api={api} what="HTML" back="htools" />; }
  const r = api.rating('Html', h.id);
  const mine = !!(h.author && h.author.id === api.me.id);
  const ib = `hub-h${h.id}`;
  return (
    <div className="wrap mh">
      <Crumb go={api.go} items={api.fromMe ? meCrumb(h.title, api.fromIdea) : api.fromIdeas ? ideasCrumb(h.title, api.fromIdea) : [{ label: 'Home', view: 'home' }, { label: 'Marketplace', view: 'market' }, { label: 'HTML', view: 'htools' }, { label: h.title }]}
        acts={mine ? <OwnerActs what="HTML" confirm={api.confirm} name={h.title} onEdit={() => api.openHtmlForm(h.id)} onDelete={() => api.deleteHtml(h.id)} /> : undefined} />
      <header className="dp-head">
        {h.icon ? <span className="ad-icon dthumb hth icn sharp-host" aria-hidden="true" style={thumbBg(h.icon.url, h.modified)}><SharpLayer src={`${h.icon.url}?v=${encodeURIComponent(h.modified)}`} fit="cover" /></span>
          : h.thumb ? <span className="ad-icon dthumb hth hcap sharp-host" aria-hidden="true" style={thumbBg(h.thumb.url, h.modified)}><SharpLayer src={`${h.thumb.url}?v=${encodeURIComponent(h.modified)}`} fit="cover-lt" /></span>
          : <span className="ad-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 13l-2 2 2 2M15 13l2 2-2 2" /></svg></span>}
        <div className="dp-title"><h1>{h.title}</h1><p className="sub">{h.summary}</p></div>
        <div className="dp-cta">
          {/* 파일이 여러 개(.html · .zip)면 하나씩 차례로 모두 내려받아요 */}
          <a className="btn pri big" href={h.fileUrl + '?download=1'} download={h.fileName} onClick={e => { if (h.files.length < 2) { return; } e.preventDefault(); downloadFiles(h.files); }}>{h.files.length > 1 ? `파일 다운로드 (${h.files.length}개)` : '파일 다운로드'}</a>
          <a className="rlink" href="#report" onClick={e => { e.preventDefault(); api.openReport({ type: 'HTML', title: h.title, owner: h.author, id: h.id }); }}><span aria-hidden="true">⚠</span> 오류 신고</a>
        </div>
      </header>
      <dl className="dp-meta">
        <div><dt>평점</dt><dd><a href={`#${ib}-p-rv`} className="mlink" onClick={e => { e.preventDefault(); setTab('rv'); }}>{r.n ? `★ ${r.avg.toFixed(1)}` : '★ –'}</a><span className="mh-cnt">(리뷰 {api.reviews('Html', h.id).length}개)</span></dd></div>
        <div><dt>업무 카테고리</dt><dd className="mh-cat">{h.area || '—'}</dd></div>
        <div><dt>결과물 유형</dt><dd>{h.output || '—'}</dd></div>
        <div><dt>최근 업데이트</dt><dd>{mmdd(h.modified)}</dd></div>
      </dl>
      <DetailTabs idBase={ib} label="HTML 상세" value={tab} onChange={setTab} tabs={[{ k: 'ov', label: '개요' }, { k: 'rv', label: '리뷰', n: r.n }, { k: 'up', label: '업데이트 기록' }]} />
      {tab === 'ov' ? (
        <section className="dp-panel" id={`${ib}-p-ov`} role="tabpanel" aria-labelledby={`${ib}-t-ov`}><div className="dgrid"><div>
          <section><h2 className="dph">이런 일을 해요</h2><ul className="does">{h.does.map((x, i) => <li key={i}>{x}</li>)}</ul></section>
          <MakerNote text={h.makerNote} images={h.images} stamp={h.modified} max={2} />
          {/* 파일 목록: Skill 상세와 같은 줄 목록 (아이콘 · 이름 · 열기(.html, 새 탭) · 다운로드) */}
          {h.files.length ? (
            <section className="dsec"><h2>파일</h2>
              <ul className="flist dl" aria-label={`파일 ${h.files.length}개`}>{h.files.map((f, i) => (
                <li key={f.stored || i}>
                  <span className="fl-ic">{f.ext === 'zip' ? FL_ZIP : FL_DOC}</span>
                  <span className="fl-nm" title={f.name}>{f.name}</span>
                  {f.ext === 'html' || f.ext === 'htm'
                    ? <button type="button" className="fl-act" title="새 탭에서 열어 봐요" aria-label={`${f.name} 새 탭에서 열기`} onClick={() => { api.loadFileText(f.ref).then(t => openHtmlTab(f.name, t), () => api.toast('파일을 열지 못했어요. 다운로드해서 열어 주세요.', 'error')); }}>열기</button>
                    : <span className="fl-act none" aria-hidden="true" />}
                  <a className="fl-dl" href={f.url + '?download=1'} download={f.name} aria-label={`${f.name} 다운로드`} title="다운로드">{FL_DL}</a>
                </li>
              ))}</ul>
            </section>
          ) : null}
        </div>
        <aside className="dp-side"><div className="box"><h3>기본 정보</h3>
          <table className="kv"><tbody>
            <tr><th>등록자</th><td><Person p={h.author} /></td></tr>
            <tr><th>처음 등록</th><td>{ymd(h.created)}</td></tr>
            <tr><th>사용 대상</th><td>{h.scopes.length ? h.scopes.map(scopeName).join(' · ') : '—'}</td></tr>
            {/* 제작 도구는 이제 입력받지 않아요. 예전에 고른 값이 있을 때만 보여요 */}
            {h.madeWith ? <tr><th>제작 도구</th><td>{h.madeWith}</td></tr> : null}
            <LinkedIdeaRow api={api} kind="html" id={h.id} title={h.title} />
          </tbody></table>
          <AskBtn api={api} who={[h.author]} label="담당자에게 Teams로 문의하기" tip="등록자에게 Teams 채팅을 열어요" /></div></aside>
        </div></section>
      ) : null}
      {tab === 'rv' ? <section className="dp-panel" id={`${ib}-p-rv`} role="tabpanel" aria-labelledby={`${ib}-t-rv`}><Reviews api={api} t="Html" id={h.id} mine={mine} /></section> : null}
      {tab === 'up' ? <section className="dp-panel" id={`${ib}-p-up`} role="tabpanel" aria-labelledby={`${ib}-t-up`}><Updates api={api} t="Html" id={h.id} stamp={h.modified} fallback={{ version: h.version, note: h.changeNote, date: h.modified }} /></section> : null}
    </div>
  );
}
