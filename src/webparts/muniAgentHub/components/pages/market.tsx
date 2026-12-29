/* Marketplace (시안 그대로): 첫 화면, Agent 목록, Skill 목록, HTML 목록
   종류 탭(전체 · Agent · Skill · HTML)은 머리글 아래 mksub 에 있습니다. */
import * as React from 'react';
import { IAgent, IHtmlTool, ISkill } from '../../models/types';
import { AGENT_TOOLS, SKILL_AREAS, WORK_TYPES, contains, mmdd, monthDay, newestFirst, relDate } from '../../models/rules';
import { IHubApi } from '../api';
import { Empty, Go, Highlight, IconAgent, IconHtml, IconSkill, KindTag, ListError, Pill } from '../ui';
import { AgentThumbSvg } from '../mv';
import { InlineSearch } from '../searchov';
import { SharpLayer } from '../sharp';

/** 카드 알약 = 해시태그 (시안 c66: #띄어쓰기없이) */
const hash = (t: string): string => '#' + t.replace(/^#/, '').replace(/\s+/g, '');
/** 띄어쓰기를 살린 해시태그 (Agent 카드: #Copilot Studio · #Agent Builder) */
const hashSp = (t: string): string => '#' + t.replace(/^#/, '').trim();
import { Applied, FilterState, Filters, IFilterGroup, ListSearch, anyOf, feed, heat, hotList } from './common';

/** 목록 화면의 검색어 · 필터 · 정렬을 지금 방문 기록(history.state.mkList)에 적어 둬요.
    상세로 갔다가 뒤로 가기로 돌아오면 그대로 다시 열리고, 메뉴로 새로 열면(새 기록) 처음 상태예요 */
export function useKept<T>(key: string, init: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [v, setV] = React.useState<T>(() => {
    const kept = (window.history.state || {}).mkList;
    return kept && kept[key] !== undefined ? kept[key] as T : init;
  });
  React.useEffect(() => {
    try {
      const st = window.history.state || {};
      window.history.replaceState({ ...st, mkList: { ...(st.mkList || {}), [key]: v } }, '');
    } catch (e) { /* 무시 */ }
  }, [key, v]);
  return [v, setV];
}
/** 리뷰 수: 상세 화면의 '리뷰 n'과 같은 수 (별점만 남긴 리뷰도 셈) */
function reviewCount(api: IHubApi, t: 'Agent' | 'Skill' | 'Html', id: number): number {
  return api.reviews(t, id).length;
}

/* ---------- Marketplace 첫 화면 ---------- */
export function MarketView(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const d = api.data;
  const hot = hotList(api, 4);
  const news = feed(d, ['Agent', 'Skill', 'HTML'], 3);
  const isNew = (iso: string): boolean => api.now.getTime() - new Date(iso).getTime() < 7 * 86400000;
  const tOf = (k: string): 'Agent' | 'Skill' | 'Html' => k === 'Agent' ? 'Agent' : k === 'Skill' ? 'Skill' : 'Html';
  return (
    <div className="wrap">
      <div className="ptop mp"><div><h1>Marketplace</h1><p>동료들이 만든 AX 도구를 찾아 내 업무에 활용해 보세요</p></div></div>
      <InlineSearch api={api} scope="market" formId="mv-mkSearch" className="search mk-search" title="통합 검색" label="Marketplace 검색" placeholder="Agent, Skill, HTML 또는 업무 키워드로 찾아보세요" />
      <div className="fboards sec">
        <section className="fboard" aria-labelledby="hub-fb-hot"><header className="fb-h"><h2 id="hub-fb-hot">BEST</h2><span className="fb-sub">최근 30일</span></header>
          <div className="fb-cols" aria-hidden="true"><span>순위</span><span>구분</span><span>이름</span><span>평점</span><span>리뷰</span></div>
          <ul className="fb-list">{hot.map((h, k) => (
            <li key={h.kind + h.id}><Go go={api.go} view={h.view} id={h.id}>
              <span className="fb-rk">{(k < 9 ? '0' : '') + (k + 1)}</span><KindTag icon className="fb-k" k={h.kind} />
              <b className="fb-n"><span className="fb-t">{h.title}</span>{h.heat ? <span className="fb-up" aria-label="상승">▲</span> : null}</b>
              <span className="fb-c3">{h.n ? `★ ${h.avg.toFixed(1)}` : '—'}</span><span className="fb-c4">{reviewCount(api, tOf(h.kind), h.id)}</span>
            </Go></li>))}</ul>
          {!hot.length ? <p className="note" style={{ margin: 16 }}>아직 올라온 것이 없어요.</p> : null}
        </section>
        <section className="fboard fb-new" aria-labelledby="hub-fb-new"><header className="fb-h"><h2 id="hub-fb-new">NEW</h2><span className="fb-sub">등록 순</span></header>
          <div className="fb-cols" aria-hidden="true"><span>게시 날짜</span><span>구분</span><span>이름</span><span>등록자</span></div>
          <ul className="fb-list">{news.map(n => (
            <li key={n.kind + n.id}><Go go={api.go} view={n.view} id={n.id}>
              <span className="fb-rk">{monthDay(n.date)}</span><KindTag icon className="fb-k" k={n.kind} />
              <b className="fb-n"><span className="fb-t">{n.title}</span>{isNew(n.date) ? <span className="fb-newtag">new!</span> : null}</b>
              <span className="fb-c3">{n.who}</span>
            </Go></li>))}</ul>
          {!news.length ? <p className="note" style={{ margin: 16 }}>아직 올라온 것이 없어요.</p> : null}
        </section>
      </div>
    </div>
  );
}

function starOk(sel: string[] | undefined, avg: number): boolean {
  if (!sel || !sel.length) { return true; }
  const min = Math.min.apply(Math, sel.map(s => parseFloat(s.replace(/[^0-9.]/g, '')) || 0));
  return avg >= min;
}
function Sort(props: { id: string; value: string; onChange: (v: string) => void; options: [string, string][] }): JSX.Element {
  return <label className="sortsel">정렬<select id={props.id} value={props.value} onChange={e => props.onChange(e.target.value)}>{props.options.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></label>;
}
const STAR_GROUP: IFilterGroup = { k: 'star', label: '별점', items: ['4.5점 이상', '4.0점 이상', '3.0점 이상'] };
/* 사용 대상: 필터에는 새 이름, 목록에는 예전 선택 값 그대로 (Scope 열) */
const SCOPE_LABELS: { [label: string]: string } = { '사내 구성원': '사내 업무용', '고객사 및 외부 사용자': '고객 프로젝트용' };
const SCOPE_GROUP: IFilterGroup = { k: 'scope', label: '사용 대상', items: Object.keys(SCOPE_LABELS) };
const scopeSel = (sel?: string[]): string[] | undefined => sel ? sel.map(x => SCOPE_LABELS[x] || x) : sel;
/* Agent 업무 카테고리: 6개 + 기타 (목록에 없는 값이거나 비어 있는 Agent) */
const AGENT_WORKS: string[] = WORK_TYPES.concat(WORK_TYPES.indexOf('기타') < 0 ? ['기타'] : []);
const workOk = (sel: string[] | undefined, types: string[]): boolean => !sel || !sel.length
  || sel.some(s => s === '기타' ? (!types.length || types.indexOf('기타') >= 0 || types.some(t => WORK_TYPES.indexOf(t) < 0)) : types.indexOf(s) >= 0);
/* Agent 결과물 유형: 목록에 적힌 값(답변 · 문서 초안 · 표 …)을 이 묶음으로 나눠 걸러요 */
const AGENT_OUTS: string[] = ['결과물 없음(채팅 응답)', '문서(Word)', '스프레드시트(Excel)', '프레젠테이션(PowerPoint)', '메일·Teams 메시지', 'HTML', '이미지', '오디오·영상', '코드', '기타'];
function outGroup(v: string): string {
  const x = (v || '').toLowerCase();
  if (AGENT_OUTS.indexOf(v) >= 0) { return v; }
  if (/답변|채팅|대화|응답|chat/.test(x)) { return '결과물 없음(채팅 응답)'; }
  if (/메일|mail|teams|메시지/.test(x)) { return '메일·Teams 메시지'; }
  if (/엑셀|excel|스프레드|표|시트|체크리스트/.test(x)) { return '스프레드시트(Excel)'; }
  if (/ppt|파워포인트|powerpoint|프레젠테이션|발표|슬라이드/.test(x)) { return '프레젠테이션(PowerPoint)'; }
  if (/html|웹/.test(x)) { return 'HTML'; }
  if (/이미지|그림|image/.test(x)) { return '이미지'; }
  if (/오디오|영상|음성|비디오|audio|video/.test(x)) { return '오디오·영상'; }
  if (/코드|스크립트|code/.test(x)) { return '코드'; }
  if (/문서|워드|word|보고서|초안|요약/.test(x)) { return '문서(Word)'; }
  return '기타';
}
/** 검색어·필터로 아무것도 안 나올 때 (시안 .empty) */
function NoMatch(props: { api: IHubApi; lab: string; ga: string; q: string; filtered: boolean; total: number; onClearQ: () => void; onClearF: () => void; add?: React.ReactNode; cats?: string[] }): JSX.Element {
  if (!props.total) {
    return <Empty title={`아직 등록된 ${props.lab}${props.ga} 없어요`} actions={props.add}>{props.lab === 'Agent' ? 'Prod에 배포된 Agent가 여기에 모여요. Agent 등록 가이드를 보고 첫 Agent를 만들어 보세요.' : props.lab === 'Skill' ? '자주 쓰는 지침이나 양식이 있다면 처음으로 올려 주세요.' : '브라우저에서 바로 여는 도구를 만들었다면 처음으로 올려 주세요.'}</Empty>;
  }
  const q = props.q.trim();
  // 시안 mki: 검색어 없이 카테고리로 걸렀는데 0개면, 같은 카테고리의 Idea Board 아이디어로 이어 줍니다
  const cats = (props.cats || []).filter(x => x !== '전체');
  if (!q && cats.length) {
    const api = props.api;
    const ideas = api.data.ideas.filter(i => api.stageOf(i) !== 'archived' && cats.indexOf(i.category) >= 0);
    const go = (t: string): JSX.Element => (
      <div className="mki-a"><a className="mki-go" href="#ideas" onClick={e => { e.preventDefault(); api.openIdeas(cats.length === 1 ? { cat: cats[0] } : undefined); }}>{t} →</a>
        <button type="button" className="btn sm" onClick={props.onClearF}>필터 모두 지우기</button></div>
    );
    return (
      <div className="empty mki">
        <p className="mki-t">아직 이 업무에 맞는 {props.lab}{props.ga} 없어요.</p>
        {ideas.length
          ? <><p className="mki-s">관련 아이디어 <b>{ideas.length}개</b>를 발견했어요. 마음에 드는 아이디어에 공감하거나 제작에 참여해 보세요.</p>{go('Idea Board에서 보기')}</>
          : <><p className="mki-s">관련 아이디어도 아직 없어요. 필요한 도구를 처음으로 올려 보세요.</p>{go('Idea Board에 아이디어 올리기')}</>}
      </div>
    );
  }
  return (
    <Empty title={q ? `'${q}'에 맞는 ${props.lab}${props.ga} 없어요` : `선택한 조건에 맞는 ${props.lab}${props.ga} 없어요`}
      actions={<>{q ? <button type="button" className="btn sm" onClick={props.onClearQ}>검색어 지우기</button> : null}{props.filtered ? <button type="button" className="btn sm" onClick={props.onClearF}>필터 모두 지우기</button> : null}<Go go={props.api.go} view="ideas" className="btn sm pri">Idea Board에 제안하기</Go></>}>
      {q && props.filtered ? '검색어를 바꾸거나 필터를 하나씩 빼 보세요.' : q ? '철자를 바꾸거나 더 짧은 단어로 찾아 보세요.' : '필터를 하나씩 빼 보세요.'} 그래도 없으면 필요한 걸 제안해 주세요.
    </Empty>
  );
}
const filtered = (fl: FilterState): boolean => Object.keys(fl).some(k => (fl[k] || []).some(x => x !== '전체'));

/* ---------- Agent 목록 ---------- */
export function AgentCard(props: { api: IHubApi; agent: IAgent; q?: string }): JSX.Element {
  const { api, agent: a } = props;
  const r = api.rating('Agent', a.id);
  const thumb = a.thumb;
  return (
    <article className="card bc bc-a cl">
      <div className="bcov"><KindTag icon className="btag" k="Agent">Agent</KindTag>
        {/* 썸네일을 바꾸면 이름이 같아 예전 그림이 남지 않게 수정 시각을 주소 끝에 붙입니다 */}
        {thumb ? <div className="bthumb sharp-host" aria-hidden="true" style={{ ...thumbBg(thumb.url, a.modified), backgroundSize: 'cover', backgroundPosition: 'center' }}><SharpLayer src={`${thumb.url}?v=${encodeURIComponent(a.modified)}`} fit="cover" /></div>
          : <div className="bthumb c14-th" aria-hidden="true"><AgentThumbSvg name={a.title} seed={a.id} /></div>}</div>
      <div className="bbd">
        <h3><Go go={api.go} view="agent" id={a.id} className="stretch" style={{ textDecoration: 'none' }}><Highlight text={a.title} q={props.q || ''} /></Go></h3>
        <p><Highlight text={a.summary} q={props.q || ''} /></p>
        <div className="bpills">{a.tool ? <Pill>{hashSp(a.tool)}</Pill> : null}</div>
        <div className="ft"><span>{r.n ? `★ ${r.avg.toFixed(1)}` : '★ –'}</span><span>리뷰 {reviewCount(api, 'Agent', a.id)}</span></div>
      </div>
    </article>
  );
}
const AGENT_FILTERS: IFilterGroup[] = [
  { k: 'work', label: '업무 카테고리', items: AGENT_WORKS, open: true },
  { k: 'tool', label: '제작 도구', items: AGENT_TOOLS, single: true },
  { k: 'out', label: '결과물 유형', items: AGENT_OUTS },
  SCOPE_GROUP,
  { k: 'skill', label: 'Skill 사용 여부', items: ['사용함', '사용 안 함'], single: true },
  STAR_GROUP
];
/** MUNI-ON 캐릭터: 몸을 살짝 기울이고 손을 흔드는 모습 (둥실 떠다니기 · 눈 깜빡임 · 손 흔들기 · 별 반짝임) */
function MuniWave(): JSX.Element {
  return (
    <svg className="mw-mu" viewBox="-160 -160 320 326" aria-hidden="true">
      <defs><radialGradient id="hub-mwBody" cx=".36" cy=".28" r=".8"><stop offset="0" stopColor="#b6b8ff" /><stop offset=".55" stopColor="#a5a7fb" /><stop offset="1" stopColor="#8587ef" /></radialGradient></defs>
      <ellipse className="mw-sd" cx="0" cy="150" rx="70" ry="8" />
      <g className="mw-fl"><g transform="rotate(-7)">
        <g stroke="#a3a5fa" strokeWidth="13" strokeLinecap="round"><path d="M-56-116-42-86M58-116 46-86" /></g>
        <g fill="#a9abfd"><circle cx="-57" cy="-121" r="17" /><circle cx="59" cy="-121" r="17" /></g>
        <g stroke="#fff" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M-66-123q2-7 8-8M50-123q2-7 8-8" /></g>
        <g fill="#8f91f2"><ellipse cx="-33" cy="96" rx="21" ry="14" /><ellipse cx="33" cy="96" rx="21" ry="14" /></g>
        <circle r="100" fill="url(#hub-mwBody)" />
        <path d="M-64-55Q-44-82-10-85" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="12" strokeLinecap="round" />
        <g className="mw-ey"><ellipse cx="-40" cy="-16" rx="20" ry="24" fill="#05061f" /><circle cx="-33" cy="-26" r="6" fill="#fff" /></g>
        <g className="mw-ey"><ellipse cx="32" cy="-16" rx="20" ry="24" fill="#05061f" /><circle cx="39" cy="-26" r="6" fill="#fff" /></g>
        <g fill="#ffab9f"><ellipse cx="-62" cy="18" rx="15" ry="10" /><ellipse cx="58" cy="12" rx="15" ry="10" /></g>
        <path d="M-15 8C-10 25 12 24 15 6" fill="none" stroke="#05061f" strokeWidth="6.5" strokeLinecap="round" />
        <path fill="#2e2a98" d="M-34-94C10-133 80-112 99-46L83-42C64-100 14-112-34-94z" />
        <ellipse cx="84" cy="-22" rx="16" ry="31" fill="#15144f" />
        <path d="M95 6Q84 30 46 32" fill="none" stroke="#2e2a98" strokeWidth="5.5" />
        <rect x="22" y="23" width="31" height="17" rx="8.5" fill="#15144f" />
        <ellipse cx="101" cy="-22" rx="24" ry="31" fill="#2e2a98" />
        <path fill="#ffd02e" stroke="#ffd02e" strokeWidth="3.5" strokeLinejoin="round" d="M102 -38Q105.36 -25.36 118 -22Q105.36 -18.64 102 -6Q98.64 -18.64 86 -22Q98.64 -25.36 102 -38z" />
        <g className="mw-wv"><ellipse cx="-116" cy="-26" rx="21" ry="16" transform="rotate(62 -116 -26)" fill="#bfc0fb" /></g>
        <ellipse cx="88" cy="58" rx="21" ry="16" transform="rotate(-40 88 58)" fill="#bfc0fb" />
        <path className="mw-tw" fill="#ffd02e" stroke="#ffd02e" strokeWidth="2" strokeLinejoin="round" d="M-118 -75Q-116.11 -67.89 -109 -66Q-116.11 -64.11 -118 -57Q-119.89 -64.11 -127 -66Q-119.89 -67.89 -118 -75z" />
        <path className="mw-tw mw-t2" fill="#ffd02e" stroke="#ffd02e" strokeWidth="1.5" strokeLinejoin="round" d="M128 -99Q129.47 -93.47 135 -92Q129.47 -90.53 128 -85Q126.53 -90.53 121 -92Q126.53 -93.47 128 -99z" />
      </g></g>
    </svg>
  );
}

export function AgentStore(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const [q, setQ] = useKept('agent.q', '');
  const [fl, setFl] = useKept<FilterState>('agent.fl', {});
  const [sort, setSort] = useKept('agent.sort', 'hot');
  const [more, setMore] = useKept('agent.more', 6);
  const rows = api.data.agents.filter(a => {
    const sk = fl.skill && fl.skill[0];
    return anyOf(fl.tool, [a.tool]) && workOk(fl.work, a.workTypes) && anyOf(fl.out, a.outputs.map(outGroup)) && anyOf(scopeSel(fl.scope), a.scopes)
      && (!sk || sk === '전체' || (sk === '사용함') === (a.linkedSkills.length > 0)) && starOk(fl.star, api.rating('Agent', a.id).avg)
      && (!q.trim() || [a.title, a.summary, a.workType, a.does.join(' ')].some(x => contains(x, q.trim())));
  }).sort(sort === 'new' ? (a, b) => newestFirst(a.created, b.created)
    // 후기순 = 리뷰(별점 평가) 많은 순, 같으면 최신순
    : sort === 'review' ? (a, b) => api.rating('Agent', b.id).n - api.rating('Agent', a.id).n || newestFirst(a.created, b.created)
      // 인기순 = 별점 높은 순, 별점이 같으면 최신순
      : (a, b) => api.rating('Agent', b.id).avg - api.rating('Agent', a.id).avg || newestFirst(a.created, b.created));
  return (
    <div className="wrap">
      {/* Agent 는 Hub 에서 바로 올리지 않고 Agent 등록 가이드(만들기 · 배포 흐름)으로 이어져요 */}
      <div className="ptop mp"><div><h1>Agent</h1><p>반복되는 업무를 도와줄 AI가 필요할 때</p></div><Go go={api.go} view="maker" className="mw-cta"><span className="mw-bb"><b>Agent를 직접 만들고 싶나요?</b><small>제작·등록 가이드 보기 <svg className="mw-ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></small><svg className="mw-tl" viewBox="0 0 17 22" aria-hidden="true"><path d="M0 1C5 3 10 5 16 6 11 10 6 15 0 21" /></svg></span><MuniWave /></Go></div>
      {api.data.agentsError ? <ListError what="Agent" message={api.data.agentsError} /> : <div className="store">
        <Filters idBase="hub-af" label="필터" groups={AGENT_FILTERS} value={fl} onChange={setFl} />
        <div>
          <ListSearch id="hub-ag-q" label="Agent 검색" placeholder="어떤 업무를 도와줄 Agent가 필요하신가요?" value={q} onChange={setQ} />
          <div className="rbar"><span className="rcount" aria-live="polite"><b>{q.trim() ? `'${q.trim()}' ` : ''}Agent {rows.length}개</b></span><Applied groups={AGENT_FILTERS} value={fl} onChange={setFl} />
            <Sort id="hub-ag-sort" value={sort} onChange={setSort} options={[['hot', '인기순'], ['new', '최신순'], ['review', '후기순']]} /></div>
          {rows.length ? <div className="g3">{rows.slice(0, more).map(a => <AgentCard key={a.id} api={api} agent={a} q={q} />)}</div>
            : <NoMatch api={api} lab="Agent" ga="가" q={q} filtered={filtered(fl)} total={api.data.agents.length} cats={fl.work} onClearQ={() => setQ('')} onClearF={() => setFl({})}
              add={<Go go={api.go} view="maker" className="btn sm pri">＋ Agent 등록</Go>} />}
          {rows.length > more ? <div style={{ textAlign: 'center', margin: '28px 0 72px' }}><button type="button" className="btn" onClick={() => setMore(more + 6)}>더 보기 ({more} / {rows.length})</button></div> : <div style={{ height: 72 }} />}
        </div>
      </div>}
    </div>
  );
}

/* ---------- Skill 목록 ---------- */
/** Skill 카드의 '지침 미리보기': md·txt 파일 앞부분 (한 번 읽으면 기억) */
const previewCache: { [ref: string]: string } = {};
function useSkillPreview(api: IHubApi, k: ISkill): string {
  const can = (k.ext === 'md' || k.ext === 'txt') && !!k.fileRef;
  const [text, setText] = React.useState<string>(can ? (previewCache[k.fileRef] || '') : '');
  React.useEffect(() => {
    if (!can || previewCache[k.fileRef]) { return undefined; }
    let live = true;
    api.loadFileText(k.fileRef).then(t => {
      // 앞머리(--- name: … ---)는 빼고 본문만
      const body = t.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').replace(/\s+/g, ' ').trim().slice(0, 240);
      previewCache[k.fileRef] = body;
      if (live) { setText(body); }
    }, () => undefined);
    return () => { live = false; };
  }, [k.fileRef]);
  return text || k.purpose || k.usage;
}
/** 썸네일 배경: 어두운 화면 규칙(background … !important)이 인라인 그림을 지우지 않게 CSS 변수 --th 로 넘깁니다 */
export function thumbBg(url: string, stamp: string): React.CSSProperties {
  const u = `url("${url}?v=${encodeURIComponent(stamp)}")`;
  return { backgroundImage: u, ['--th' as string]: u } as React.CSSProperties;
}
export function SkillCard(props: { api: IHubApi; skill: ISkill; q?: string }): JSX.Element {
  const { api, skill: k } = props;
  const r = api.rating('Skill', k.id);
  const preview = useSkillPreview(api, k);
  return (
    <article className="card bc bc-s skcard cl">
      <div className="bcov"><KindTag icon className="btag" k="Skill">Skill</KindTag><span className="bdate" title={mmdd(k.modified)}>{relDate(k.modified, api.now)} 업데이트</span>
        {/* 카드에는 썸네일 대신 늘 지침 본문 앞부분을 보여 줍니다 (썸네일은 상세 머리에만) */}
        <div className="bpaper"><span className="skql">지침 미리보기</span><p>{preview}</p></div></div>
      <div className="bbd">
        <h3><Go go={api.go} view="skill" id={k.id} className="stretch" style={{ textDecoration: 'none' }}><Highlight text={k.title} q={props.q || ''} /></Go></h3>
        <p><Highlight text={k.summary} q={props.q || ''} /></p>
        <div className="bpills">{k.tools.map(t => <Pill key={t}>{hash(t)}</Pill>)}</div>
        <div className="ft"><span>{r.n ? `★ ${r.avg.toFixed(1)}` : '★ –'}</span><span className="skfile" title={k.files.map(x => x.name).join('\n') || k.fileName}>{k.fileName}{k.files.length > 1 ? ` 외 ${k.files.length - 1}개` : ''}</span></div>
      </div>
    </article>
  );
}
/* 파일 형식 필터: 보이는 이름 → 확장자 */
const SKILL_EXT_LABELS: { [label: string]: string } = { 'Markdown (.md)': 'md', 'ZIP (.zip)': 'zip', 'Skill (.skill)': 'skill' };
const extSel = (sel?: string[]): string[] | undefined => sel ? sel.map(x => SKILL_EXT_LABELS[x] || x.replace(/^\./, '')) : sel;
/* Skill 필터 순서: 업무 카테고리 > 파일 형식 > 유형 > 사용 대상 > 별점. Agent · HTML도 업무 카테고리가 맨 위이고, 처음에는 업무 카테고리만 펼쳐 둬요
   (활용 도구 필터는 지금 숨겨 둬요. 다시 쓰려면 SKILL_TOOLS 를 import 해서 넣어요) */
const SKILL_FILTERS: IFilterGroup[] = [
  { k: 'area', label: '업무 카테고리', items: SKILL_AREAS, open: true },
  { k: 'ext', label: '파일 형식', items: Object.keys(SKILL_EXT_LABELS) },
  // 유형 필터는 지금 숨겨 둬요 (등록 폼에서도 받지 않아서). 다시 쓰려면 SKILL_KINDS 를 import 하고 이 줄을 살려요: { k: 'kind', label: '유형', items: SKILL_KINDS },
  SCOPE_GROUP,
  STAR_GROUP
];
export function SkillStore(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const [q, setQ] = useKept('skill.q', '');
  const [fl, setFl] = useKept<FilterState>('skill.fl', {});
  const [sort, setSort] = useKept('skill.sort', 'hot');
  const rows = api.data.skills.filter(s => anyOf(fl.tool, s.tools) && anyOf(fl.area, s.areas) && anyOf(fl.kind, [s.kind]) && anyOf(extSel(fl.ext), [s.ext])
    && anyOf(scopeSel(fl.scope), s.scopes) && starOk(fl.star, api.rating('Skill', s.id).avg)
    && (!q.trim() || [s.title, s.summary, s.purpose, s.usage, s.fileName].some(x => contains(x, q.trim()))))
    .sort(sort === 'new' ? (a, b) => newestFirst(a.modified, b.modified)
      : sort === 'star' ? (a, b) => api.rating('Skill', b.id).avg - api.rating('Skill', a.id).avg
        : (a, b) => heat(api, 'Skill', b.id) - heat(api, 'Skill', a.id) || api.rating('Skill', b.id).avg - api.rating('Skill', a.id).avg);
  return (
    <div className="wrap">
      <div className="ptop mp"><div><h1>Skill</h1><p>AI에 지침과 노하우를 더해 맞춤형 결과를 얻고 싶을 때</p></div><button type="button" className="btn c11-pill" onClick={() => api.openSkillForm()}>＋ Skill 등록</button></div>
      {api.data.skillsError ? <ListError what="Skill" message={api.data.skillsError} /> : (
        <div className="store">
          <Filters idBase="hub-sf" label="Skill 필터" groups={SKILL_FILTERS} value={fl} onChange={setFl} />
          <div>
            <ListSearch id="hub-sk-q" label="Skill 검색" placeholder="어떤 작업에 필요한 Skill을 찾고 계신가요?" value={q} onChange={setQ} />
            <div className="rbar"><span className="rcount" aria-live="polite"><b>{q.trim() ? `'${q.trim()}' ` : ''}Skill {rows.length}개</b></span><Applied groups={SKILL_FILTERS} value={fl} onChange={setFl} />
              <Sort id="hub-sk-sort" value={sort} onChange={setSort} options={[['hot', '많이 쓰는 순'], ['new', '최신순'], ['star', '별점순']]} /></div>
            {rows.length ? <div className="g3" style={{ marginBottom: 72 }}>{rows.map(s => <SkillCard key={s.id} api={api} skill={s} q={q} />)}</div>
              : <NoMatch api={api} lab="Skill" ga="이" q={q} filtered={filtered(fl)} total={api.data.skills.length} cats={fl.area} onClearQ={() => setQ('')} onClearF={() => setFl({})}
                add={<button type="button" className="btn sm pri" onClick={() => api.openSkillForm()}>＋ Skill 등록</button>} />}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- HTML 목록 ---------- */
/** 카드 태그: 외부 AI로 만든 것만 표시해요. 그 밖(Copilot · Cowork 등)은 태그 없음 */
const madeTags = (tools: string[]): string[] => ([['Claude', /^claude/i], ['ChatGPT', /^chat\s*gpt/i]] as [string, RegExp][])
  .filter(x => tools.some(t => x[1].test(t.trim()))).map(x => `외부 AI (${x[0]})`);
export function HtmlCard(props: { api: IHubApi; tool: IHtmlTool; q?: string }): JSX.Element {
  const { api, tool: h } = props;
  const r = api.rating('Html', h.id);
  return (
    <article className={'card bc bc-h cl' + (h.thumb ? ' hfull' : '')}>
      <div className="bcov"><KindTag icon className="btag" k="HTML">HTML</KindTag><span className="bdate" title={mmdd(h.modified)}>{relDate(h.modified, api.now)} 업데이트</span>
        {/* 썸네일이 있으면 Agent 카드처럼 그림이 위쪽을 꽉 채우고, 없으면 브라우저 창 모양 */}
        {h.thumb ? <div className="bthumb hthumb sharp-host" aria-hidden="true" style={thumbBg(h.thumb.url, h.modified)}><SharpLayer src={`${h.thumb.url}?v=${encodeURIComponent(h.modified)}`} fit="contain" bg="#fff" /></div>
          : <div className="bshot" aria-hidden="true"><div className="bsbar"><i /><i /><i /><span>{h.title}</span></div><div className="aprev"><i /><i /><i /></div></div>}</div>
      <div className="bbd">
        <h3><Go go={api.go} view="htool" id={h.id} className="stretch" style={{ textDecoration: 'none' }}><Highlight text={h.title} q={props.q || ''} /></Go></h3>
        <p><Highlight text={h.summary} q={props.q || ''} /></p>
        <div className="bpills">{madeTags(h.tools).map(x => <Pill key={x}>{hashSp(x)}</Pill>)}</div>
        <div className="ft"><span>{r.n ? `★ ${r.avg.toFixed(1)}` : '★ –'}</span><span className="aown">{h.author ? h.author.name : ''}</span></div>
      </div>
    </article>
  );
}
/* HTML 제작 도구 필터: 보이는 이름 → 목록(Tools 열)에 저장된 값. '기타'는 위 셋에 해당하지 않는 값(예: Cowork)이거나 비어 있는 HTML */
const MADE_GROUPS: { [label: string]: string[] } = {
  'Microsoft 365 Copilot': ['Copilot', 'Microsoft 365 Copilot', 'M365 Copilot'],
  '외부 AI (Claude)': ['Claude'],
  '외부 AI (ChatGPT)': ['ChatGPT']
};
const MADE_LABELS: string[] = Object.keys(MADE_GROUPS).concat(['기타']);
const madeOk = (sel: string[] | undefined, tools: string[]): boolean => {
  if (!sel || !sel.length) { return true; }
  const known = Object.keys(MADE_GROUPS).reduce((all, k) => all.concat(MADE_GROUPS[k]), [] as string[]);
  return sel.some(l => l === '기타' ? (!tools.length || tools.some(t => known.indexOf(t) < 0)) : tools.some(t => (MADE_GROUPS[l] || [l]).indexOf(t) >= 0));
};
const HTML_FILTERS: IFilterGroup[] = [
  { k: 'area', label: '업무 카테고리', items: SKILL_AREAS, open: true },
  { k: 'made', label: '제작 도구', items: MADE_LABELS },
  // 종류 필터는 지금 숨겨 둬요 (등록 폼에서도 받지 않아서). 다시 쓰려면 HTML_KINDS 를 import 하고 이 줄을 살려요: { k: 'kind', label: '종류', items: HTML_KINDS },
  SCOPE_GROUP,
  STAR_GROUP
];
export function HtmlStore(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const [q, setQ] = useKept('html.q', '');
  const [fl, setFl] = useKept<FilterState>('html.fl', {});
  const [sort, setSort] = useKept('html.sort', 'hot');
  const rows = api.data.htmls.filter(h => {
    const text = [h.title, h.summary, h.workType, h.area, h.output, h.does.join(' ')].join(' ');
    return madeOk(fl.made, h.tools) && anyOf(fl.area, h.areas) && anyOf(fl.kind, [h.workType]) && anyOf(scopeSel(fl.scope), h.scopes)
      && starOk(fl.star, api.rating('Html', h.id).avg) && (!q.trim() || contains(text, q.trim()));
  }).sort(sort === 'new' ? (a, b) => newestFirst(a.modified, b.modified)
    : sort === 'star' ? (a, b) => api.rating('Html', b.id).avg - api.rating('Html', a.id).avg
      : (a, b) => heat(api, 'Html', b.id) - heat(api, 'Html', a.id));
  return (
    <div className="wrap">
      <div className="ptop mp"><div><h1>HTML</h1><p>업무에 유용한 웹도구가 필요할 때</p></div><button type="button" className="btn c11-pill" onClick={() => api.openHtmlForm()}>＋ HTML 등록</button></div>
      {api.data.htmlsError ? <ListError what="HTML" message={api.data.htmlsError} /> : (
        <div className="store">
          <Filters idBase="hub-hf" label="HTML 필터" groups={HTML_FILTERS} value={fl} onChange={setFl} />
          <div>
            <ListSearch id="hub-ht-q" label="HTML 검색" placeholder="어떤 업무에 활용할 HTML을 찾고 계신가요?" value={q} onChange={setQ} />
            <div className="rbar"><span className="rcount" aria-live="polite"><b>{q.trim() ? `'${q.trim()}' ` : ''}HTML {rows.length}개</b></span><Applied groups={HTML_FILTERS} value={fl} onChange={setFl} />
              <Sort id="hub-ht-sort" value={sort} onChange={setSort} options={[['hot', '많이 쓰는 순'], ['new', '최신순'], ['star', '별점순']]} /></div>
            {rows.length ? <div className="g3" style={{ marginBottom: 72 }}>{rows.map(h => <HtmlCard key={h.id} api={api} tool={h} q={q} />)}</div>
              : <NoMatch api={api} lab="HTML" ga="이" q={q} filtered={filtered(fl)} total={api.data.htmls.length} cats={fl.area} onClearQ={() => setQ('')} onClearF={() => setFl({})}
                add={<button type="button" className="btn sm pri" onClick={() => api.openHtmlForm()}>＋ HTML 등록</button>} />}
          </div>
        </div>
      )}
    </div>
  );
}
