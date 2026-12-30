/* MUNI AI Hub 최상위 컴포넌트 (화면 구성과 모양은 MUNI AI Hub 메뉴 시안과 같음)
   - SharePoint 목록에서 데이터를 읽어 오고, 등록은 목록에, 별점·공감·댓글은 목록 기본 기능(평점 설정·항목 댓글)에 씁니다.
   - 화면 전환은 주소 끝(#market, #agent-12)으로 하여 링크로 공유하고 브라우저 뒤로 가기도 쓸 수 있습니다. */
import * as React from 'react';
import styles from './MuniAgentHub.module.scss';
import { HubService, HubError, reviewText } from '../services/HubService';
import {
  HubView, IAgent, IAgentEdit, IHtmlTool, IHubData, IIdea, IMe, INewCase, INewHtml, INewSkill, IPerson, IReaction, IReportTarget, ISkill, IVersion, ReactionKind, TargetType
} from '../models/types';
import { IDEA_CATS, first, nextVersion, ideaStage, isHttpsUrl, mmdd, ratingOf } from '../models/rules';
import { INotice, notices } from '../models/activity';
import { IHubApi, IIdeaPreset } from './api';
import { AgentForm, CaseForm, HtmlForm, IdeaEditForm, ReportForm, SkillForm } from './forms';
import { Go, hashName, IconAgent, IconBell, IconGrid, IconCases, IconHtml, IconIdeas, IconMarket, IconSearch, IconSkill, ConfirmBox, ConfirmLayer, IAsk, Modal, Toast } from './ui';
import { BadgeMedal } from './badge';
import { BadgeArt } from './badgeArt';
import { badgeSeries, pickedStep, profileArt, ratioOf } from '../models/badges';
import { BadgesPage } from './pages/badges';
import { HomeView } from './pages/home';
import { AgentStore, HtmlStore, MarketView, SkillStore } from './pages/market';
import { AgentPage, HtmlPage, SkillPage } from './pages/detail';
import { IdeaBoard, IdeaPage, withEtc } from './pages/ideas';
import { CaseLibrary, CasePage } from './pages/cases';
import { MakerLab } from './pages/maker';
import { MyWorkspace } from './pages/me';
import { SearchOverlay } from './searchov';
import { SpaceBg, ThemeSwitch, scrollHostOf, scrollTopOf, useReveal, useScrollTick } from './mv';
import { MUNI_LOGO } from '../assets/logo';
import MV_CSS from '../theme/muniverseCss';

/** MUNIVERSE 디자인 CSS를 페이지에 한 번만 넣습니다 (design/*.css → theme/muniverseCss.ts) */
function ensureDesignCss(): void {
  if (document.getElementById('mv-design-css')) { return; }
  const s = document.createElement('style');
  s.id = 'mv-design-css';
  s.textContent = MV_CSS;
  document.head.appendChild(s);
}
const XICON = <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>;
type Theme = 'light' | 'dark';
/** 저장한 선택 → 없으면 다크 (처음 방문하면 다크로 엽니다. 한 번 바꾸면 이 브라우저에 기억해요. 시안과 같은 키 muni-theme) */
function initialTheme(): Theme {
  let t: string | null = null;
  try { t = window.localStorage.getItem('muni-theme'); } catch (e) { /* 없음 */ }
  return t === 'light' ? 'light' : 'dark';
}

export interface IMuniAgentHubProps {
  service: HubService;
  /** 웹 파트 설정의 '사이트 주소'가 비어 있으면 현재 사이트 */
  siteUrl: string;
  /** 페이지 위쪽에 Hub 머리글(로고·메뉴)을 보일지 */
  showHeader: boolean;
  /** 머리글 로고 이미지 주소. 비어 있으면 패키지에 든 무늬랩스 로고 */
  logoUrl?: string;
  /** 오류 신고 메일의 참조(Hub 관리자). 여러 명이면 ; 로 구분 */
  adminEmail?: string;
  /** Teams의 MUNI-ON(등록 신청 Agent) 링크. 설정 키 이름 launchDeskUrl 은 이미 저장된 값이 사라지지 않게 그대로 둬요 */
  launchDeskUrl?: string;
  /** Client Solutions 사례 데이터 Excel 주소 */
  caseExcelUrl?: string;
}

type ModalState =
  | { kind: 'agent'; id: number }
  | { kind: 'skill'; id?: number }
  | { kind: 'html'; id?: number }
  | { kind: 'case'; id?: number }
  | { kind: 'idea'; id: number }
  | { kind: 'report'; target: IReportTarget }
  | undefined;
/** sub: 사례 상세에서 고른 솔루션 번호 (주소 #solution-12-1) */
/** from: 상세에 들어온 곳. 'me' = 나의 작업공간(주소 끝 @me), 'ideas' = Idea Board · 아이디어 상세의 결과물(@ideas).
    경로 · 메뉴 표시 · 삭제 뒤 이동이 그곳 기준이 돼요 */
type RouteFrom = 'me' | 'ideas';
/** fromIdea: 아이디어 상세의 결과물 카드로 들어왔을 때 그 아이디어 번호 (주소 끝 @ideas-12). 경로에서 그 아이디어로 돌아가요 */
interface IRoute { view: HubView; id?: number; sub?: number; from?: RouteFrom; fromIdea?: number }
const RESULT_VIEWS: HubView[] = ['agent', 'skill', 'htool'];
/** 출처를 남기는 화면: Agent · Skill · HTML은 둘 다, 아이디어 · 사례는 나의 작업공간에서 왔을 때만 */
const fromFor = (view: HubView, from?: RouteFrom): RouteFrom | undefined => RESULT_VIEWS.indexOf(view) >= 0 || (from === 'me' && (view === 'idea' || view === 'case')) ? from : undefined;

const LIST_VIEWS: HubView[] = ['home', 'market', 'agents', 'skills', 'htools', 'ideas', 'cases', 'maker', 'search', 'me', 'badges'];
const ITEM_VIEWS: HubView[] = ['agent', 'skill', 'htool', 'idea', 'case'];
/** 상세·하위 화면이 머리글 메뉴의 어디에 속하는지 (시안 NAVMAP) */
const NAV_OF: { [v: string]: string } = { htool: 'market', agents: 'market', skills: 'market', htools: 'market', agent: 'market', skill: 'market', case: 'cases', idea: 'ideas', maker: 'market' };
/** Marketplace 아래 종류 탭(전체 m · Agent a · Skill s · HTML h)이 보이는 화면 (시안 MKMAP) */
const MK_OF: { [v: string]: string } = { market: 'm', agents: 'a', agent: 'a', skills: 's', skill: 's', htools: 'h', htool: 'h' };
/** 시안 CSS가 #ideas, #agent 처럼 화면 id로 모양을 정하는 부분은 [data-hub-page="ideas"] 로 바꿔 두었습니다.
    (주소와 같은 id를 붙이면 브라우저가 그 위치로 스크롤하므로 id 대신 data 속성) */
const PAGE_ID: { [v: string]: string } = {
  home: 'home', market: 'market', agents: 'store', skills: 'toolkit', htools: 'htools', agent: 'agent', htool: 'htmlitem', skill: 'skill',
  ideas: 'ideas', idea: 'idea', cases: 'cases', case: 'case', maker: 'maker', search: 'search', me: 'me', badges: 'badges'
};
/** Home 자동 새로 고침 간격 (1분) */
const REFRESH_MS = 60000;
/** Client Solutions '사례 데이터 Excel' 버튼이 여는 주소 (웹 파트 설정 '사례 데이터 Excel 주소'를 비워 두면 이것). MuniAgentHub 사이트의 사례 데이터 Excel 파일 */
const CASE_EXCEL_URL = 'https://munilabskr.sharepoint.com/:x:/s/MuniAgentHub/cQoH5eCD6lBHTJAbu40zivY8EgUB1lCq4k1KF8F9RE5oS00Tdw';
const EMPTY: IHubData ={ agents: [], ideas: [], cases: [], reactions: [], skills: [], htmls: [] };
/** 작성 중인 폼을 닫을 때 묻는 창 */
const CLOSE_ASK = { title: '이대로 닫을까요?', body: '지금까지 작성한 내용은 저장되지 않아요.', ok: '닫기', cancel: '계속 작성' };
const TITLES: { [v: string]: string } = { search: '검색', case: '사례', skill: 'Skill', idea: '아이디어', me: '내 작업공간', awards: '랭킹 · 배지', badges: '배지 모음', market: 'Marketplace', htools: 'HTML', agents: 'Agent', skills: 'Skill', ideas: 'Idea Board', cases: 'Client Solutions', maker: 'Agent 등록 가이드' };

function readHash(): IRoute {
  // 주소 이름 → 화면 이름 (#solutions → cases, #solution-12 → case-12). 예전 #cases · #case-12 도 그대로
  const h = (window.location.hash || '').replace(/^#/, '').replace(/^solutions$/, 'cases').replace(/^solution-/, 'case-');
  const m = /^(agent|skill|htool|idea|case)-(\d+)(?:-(\d+))?(?:@(me|ideas)(?:-(\d+))?)?$/.exec(h);
  if (m) {
    const from = fromFor(m[1] as HubView, m[4] as RouteFrom | undefined);
    return { view: m[1] as HubView, id: Number(m[2]), sub: m[3] ? Number(m[3]) : undefined, from, fromIdea: from && m[5] && RESULT_VIEWS.indexOf(m[1] as HubView) >= 0 ? Number(m[5]) : undefined };
  }
  return { view: LIST_VIEWS.indexOf(h as HubView) >= 0 ? h as HubView : 'home' };
}
function hashOf(r: IRoute): string {
  return '#' + hashName(r.view) + (r.id && ITEM_VIEWS.indexOf(r.view) >= 0 ? '-' + r.id + (r.sub ? '-' + r.sub : '') + (r.from ? '@' + r.from + (r.fromIdea ? '-' + r.fromIdea : '') : '') : '');
}
/** 조회수: 올린 사람이 자기 게시물을 본 것도 셀지 (true = 셈) */
const COUNT_OWN_VIEWS = true;
/* 알림 읽음·삭제 표시는 이 브라우저에만 저장합니다 (다른 기기와는 따로) */
interface IReadState { ids: string[]; all: string; del: string[] }
function loadRead(key: string): IReadState {
  try { const v = JSON.parse(window.localStorage.getItem(key) || ''); if (v && v.ids) { return { ids: v.ids, all: v.all || '', del: v.del || [] }; } } catch (e) { /* 없음 */ }
  return { ids: [], all: '', del: [] };
}
function saveRead(key: string, s: IReadState): void {
  try { window.localStorage.setItem(key, JSON.stringify({ ids: s.ids.slice(-300), all: s.all, del: s.del.slice(-500) })); } catch (e) { /* 저장 못 해도 동작 */ }
}

export default function MuniAgentHub(props: IMuniAgentHubProps): JSX.Element {
  const { service } = props;
  ensureDesignCss();
  const [theme, setThemeState] = React.useState<Theme>(initialTheme);
  const setTheme = (t: Theme): void => { setThemeState(t); try { window.localStorage.setItem('muni-theme', t); } catch (e) { /* 저장 못 해도 동작 */ } };
  const [route, setRoute] = React.useState<IRoute>(readHash);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [modal, setModal] = React.useState<ModalState>(undefined);
  /* ---------- 작성 중 이탈 막기 (Skill · HTML 올리기 폼) ----------
     - 바깥(배경)을 눌러도 닫히지 않아요
     - 무엇이든 입력한 뒤 ✕ · 취소 · Esc · 브라우저 뒤로 가기를 누르면 '이대로 닫을까요?'를 물어요
     - 새로고침 · 탭 닫기는 브라우저 기본 확인 창이 떠요 */
  const [ask, setAsk] = React.useState<IAsk | undefined>(undefined);
  // 모달이 없는 화면에서 띄우는 확인 창 (나의 작업공간 삭제 확인 등)
  const [pageAsk, setPageAsk] = React.useState<IAsk | undefined>(undefined);
  const dirtyRef = React.useRef(false);
  const guardedRef = React.useRef(false);
  const routeRef = React.useRef<IRoute>(route);
  routeRef.current = route;
  const guarded = !!modal && (modal.kind === 'skill' || modal.kind === 'html');
  guardedRef.current = guarded;
  React.useEffect(() => { dirtyRef.current = false; setAsk(undefined); }, [modal]);
  React.useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent): void => {
      if (guardedRef.current && dirtyRef.current) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);
  const [viewer, setViewer] = React.useState<{ tool: IHtmlTool; html?: string; err?: string } | undefined>(undefined);
  const [me, setMe] = React.useState<IMe | undefined>(undefined);
  const [data, setData] = React.useState<IHubData>(EMPTY);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string>('');
  const [toastMsg, setToastMsg] = React.useState('');
  const [menu, setMenu] = React.useState<'' | 'market' | 'account' | 'notif'>('');
  const [readState, setReadState] = React.useState<IReadState>({ ids: [], all: '', del: [] });
  const rootRef = React.useRef<HTMLDivElement>(null);
  /* 스크롤 위치 기억: 보던 위치를 지금 기록(history.state.hubY)에 적어 두었다가, 뒤로·앞으로 가기로 돌아오면 그 위치로 되돌려요 */
  const saveTimer = React.useRef(0);
  /** 되돌릴 위치 (뒤로 가기 직후 ~ 되돌리기 끝날 때까지). 이 동안에는 위치를 새로 적지 않아요 */
  const restoreY = React.useRef<number | undefined>(undefined);
  /** 뒤로·앞으로 가기마다 1씩 올라, 같은 화면으로 돌아와도 위치를 되돌리게 해요 */
  const [backTick, setBackTick] = React.useState(0);
  const saveScroll = React.useCallback((y?: number): void => {
    window.clearTimeout(saveTimer.current);
    if (restoreY.current !== undefined) { return; }
    const v = y === undefined ? scrollTopOf(scrollHostOf(rootRef.current)) : y;
    try { window.history.replaceState({ ...(window.history.state || {}), hubY: Math.round(v) }, ''); } catch (e) { /* 무시 */ }
  }, []);
  /* 프로필 패널이 놓일 자리 = Hub가 실제로 보이는 영역 (웹 파트 상자 ∩ 스크롤 상자 ∩ 창, 위쪽 막대 아래).
     패널이 브라우저 화면 전체가 아니라 서비스 안에 담기게 합니다. */
  const [paneBox, setPaneBox] = React.useState<{ top: number; bottom: number; left: number; right: number } | undefined>(undefined);
  React.useEffect(() => {
    if (menu !== 'account') { setPaneBox(undefined); return undefined; }
    const measure = (): void => {
      let bottom = 0;
      ['#SuiteNavWrapper', '#SuiteNavPlaceHolder', '#O365_NavHeader', '#suiteBarDelta', '[data-automationid="SuiteNav"]'].forEach(sel => {
        const el = document.querySelector(sel);
        if (el) {
          const r = el.getBoundingClientRect();
          if (r.height > 0 && r.top < 10) { bottom = Math.max(bottom, r.bottom); }
        }
      });
      // 화면 맨 위를 덮고 있는 Hub 밖의 막대(SharePoint 위쪽 막대, 워크벤치·브라우저 확장 막대 등)를 모두 찾습니다.
      // 패널이 이미 그 자리를 덮고 있어도 아래에 겹친 요소까지 보도록 elementsFromPoint 를 씁니다.
      const root = rootRef.current;
      const W = window.innerWidth;
      const seen: Element[] = [];
      const scan = (x: number, y: number): void => {
        const list: Element[] = document.elementsFromPoint ? document.elementsFromPoint(x, y)
          : (document.elementFromPoint(x, y) ? [document.elementFromPoint(x, y) as Element] : []);
        list.forEach(start => {
          for (let el: Element | null = start; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
            if (root && (root.contains(el) || el.contains(root))) { break; }
            if (seen.indexOf(el) >= 0) { continue; }
            seen.push(el);
            const r = el.getBoundingClientRect();
            const pos = window.getComputedStyle(el).position;
            const pinned = pos === 'fixed' || pos === 'sticky' || pos === 'absolute';
            if (r.top <= 1 && r.height > 0 && r.height <= 160 && r.width >= W / 3 && (pinned || r.bottom > bottom)) { bottom = Math.max(bottom, r.bottom); }
          }
        });
      };
      [2, 12, 24].forEach(y => [W - 24, W - 160, W - 320].forEach(x => { if (x > 0) { scan(x, y); } }));
      // Hub가 보이는 영역: 웹 파트 루트와 스크롤 상자(있으면)와 창이 겹치는 부분
      const H = window.innerHeight;
      let top = Math.max(0, bottom), bot = H, left = 0, right = W;
      const clip = (r: { top: number; bottom: number; left: number; right: number }): void => {
        top = Math.max(top, r.top); bot = Math.min(bot, r.bottom); left = Math.max(left, r.left); right = Math.min(right, r.right);
      };
      if (root) { clip(root.getBoundingClientRect()); }
      const host = scrollHostOf(root);
      if (host !== window) { clip((host as HTMLElement).getBoundingClientRect()); }
      // 너무 좁거나 낮으면(예: Hub가 거의 안 보일 때) 창 기준으로
      if (bot - top < 240 || right - left < 320) { top = Math.max(0, bottom); bot = H; left = 0; right = W; }
      const next = { top: Math.round(top), bottom: Math.round(H - bot), left: Math.round(left), right: Math.round(W - right) };
      setPaneBox(p => p && p.top === next.top && p.bottom === next.bottom && p.left === next.left && p.right === next.right ? p : next);
    };
    measure();
    // 막대가 늦게 그려지는 경우가 있어 잠시 뒤 한 번 더
    const t = window.setTimeout(measure, 250);
    window.addEventListener('resize', measure);
    // 페이지(또는 SharePoint 스크롤 상자)를 스크롤하면 보이는 영역이 바뀌므로 다시 맞춥니다
    window.addEventListener('scroll', measure, true);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [menu]);
  const customLogo = (props.logoUrl || '').trim();
  const [customLogoFailed, setCustomLogoFailed] = React.useState(false);
  React.useEffect(() => { setCustomLogoFailed(false); }, [customLogo]);
  const logoSrc = customLogo && !customLogoFailed ? customLogo : MUNI_LOGO;
  const toastTimer = React.useRef<number>(0);
  const bellRef = React.useRef<HTMLAnchorElement>(null);
  const now = React.useMemo(() => new Date(), [data]);
  const readKey = me ? `muniAiHub.read.${me.id}` : '';
  React.useEffect(() => { if (readKey) { setReadState(loadRead(readKey)); } }, [readKey]);
  /** 프로필 사진을 못 불러오면(사진 없음 등) 이름 첫 글자로 */
  const [photoFailed, setPhotoFailed] = React.useState(false);

  const toast = React.useCallback((m: string): void => {
    setToastMsg(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 2800);
  }, []);
  const fail = (e: unknown): void => {
    const msg = e instanceof HubError || e instanceof Error ? e.message : '';
    // 목록의 첨부 파일 기능이 꺼져 있을 때: 글은 저장됐고 파일만 못 올라갔다고 알기 쉽게 알려 줍니다
    if (/첨부 파일 기능|attachments? (are|is) not (enabled|supported)|EnableAttachments/i.test(msg)) {
      toast('내용은 저장했지만 파일은 올리지 못했어요. 이 목록의 첨부 파일 기능이 꺼져 있어요. 사이트 관리자에게 scripts/enable-attachments.js 실행을 요청해 주세요.');
      return;
    }
    toast(msg || '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
  };

  /* ---------- 불러오기 ---------- */
  const load = React.useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const m = me || await service.getMe();
      if (!me) { setMe(m); }
      // 방문 기록(하루 1회)은 읽기와 함께 보내고, 실패해도 화면은 그대로 엽니다. 저장된 내 방문 수를 바로 반영합니다.
      const [d, n] = await Promise.all([service.loadAll(), service.recordVisit(m.id, m.email).then(v => v, () => undefined)]);
      setData(n ? { ...d, visits: { ...(d.visits || {}), [m.id]: { name: m.name, count: n } } } : d);
    } catch (e) {
      setError(e instanceof Error ? e.message : '데이터를 불러오지 못했어요.');
    } finally {
      setLoading(false);
    }
  }, [service, me]);
  React.useEffect(() => { load().catch(() => undefined); }, [service]);

  /* ---------- 자동 새로 고침 (Home의 '지금 부문별 1위'를 실시간으로) ----------
     Home을 보고 있고 팝업이 없고 브라우저 탭이 보일 때만 1분마다 조용히 다시 읽습니다.
     다른 탭에 있다 돌아오면 바로 한 번 읽습니다. 불러오는 중 표시나 오류 화면은 띄우지 않습니다. */
  const refreshing = React.useRef(false);
  const lastRefresh = React.useRef(0);
  const liveOn = route.view === 'home' && !modal && !loading && !error && !!me;
  React.useEffect(() => {
    if (!liveOn) { return undefined; }
    const refresh = (): void => {
      if (refreshing.current || document.visibilityState === 'hidden') { return; }
      refreshing.current = true;
      lastRefresh.current = Date.now();
      service.loadAll().then(d => setData(d), () => undefined).then(() => { refreshing.current = false; }, () => { refreshing.current = false; });
    };
    const timer = window.setInterval(refresh, REFRESH_MS);
    const onVisible = (): void => { if (document.visibilityState === 'visible' && Date.now() - lastRefresh.current > 15000) { refresh(); } };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [liveOn, service]);

  /** 지금 보고 있는 상세 중 이미 센 것 ('Agent:7'). 상세를 떠나면 비웁니다 */
  const viewCounted = React.useRef('');
  /* ---------- 조회 기록 ----------
     Agent·Skill·HTML 상세를 열면 그 항목의 ViewCount 를 1 올립니다(AgentList · HubContents).
     들어올 때마다 1회 셉니다. 상세에 머무는 동안 데이터를 다시 읽어도 또 세지 않고, 다른 화면에 갔다가 다시 들어오면 또 셉니다. */
  React.useEffect(() => {
    const t: TargetType | undefined = route.view === 'agent' ? 'Agent' : route.view === 'skill' ? 'Skill' : route.view === 'htool' ? 'Html' : undefined;
    const tag = t && route.id ? `${t}:${route.id}` : '';
    // 상세를 떠나면(또는 다른 게시물로 가면) 다음에 들어올 때 다시 셀 수 있게 비웁니다
    if (viewCounted.current && viewCounted.current !== tag) { viewCounted.current = ''; }
    if (!t || !tag || !me || viewCounted.current === tag) { return; }
    const item = t === 'Agent' ? first(data.agents, a => a.id === route.id) : t === 'Skill' ? first(data.skills, s => s.id === route.id) : first(data.htmls, h => h.id === route.id);
    if (!item) { return; }
    // 지금은 내 게시물을 내가 본 것도 셉니다. 빼려면 위쪽 COUNT_OWN_VIEWS 를 false 로
    const poster = t === 'Agent' ? (item as IAgent).owner : (item as ISkill | IHtmlTool).author;
    if (!COUNT_OWN_VIEWS && poster && poster.id === me.id) { return; }
    viewCounted.current = tag;
    const id = item.id;
    const bump = <T extends { id: number; views?: number }>(x: T): T => x.id === id ? { ...x, views: (x.views || 0) + 1 } : x;
    service.recordView(t, id).then(() => {
      // 다시 읽기 전에도 숫자가 바로 오르게
      setData(d => t === 'Agent' ? { ...d, agents: d.agents.map(bump) } : t === 'Skill' ? { ...d, skills: d.skills.map(bump) } : { ...d, htmls: d.htmls.map(bump) });
    }, e => {
      // 화면에는 띄우지 않고, 원인을 F12 콘솔에 남깁니다
      console.warn(`[MUNI AI Hub] 조회수를 올리지 못했어요 (${tag}):`, e instanceof Error ? e.message : e);
    });
  }, [route.view, route.id, me, data.agents.length, data.skills.length, data.htmls.length]);

  /* ---------- 화면 전환 ---------- */
  React.useEffect(() => {
    const onHash = (): void => {
      // 작성 중인 폼이 열려 있으면 주소를 되돌리고 먼저 물어요. '닫기'를 누르면 그때 이동해요
      if (guardedRef.current && dirtyRef.current) {
        const target = readHash();
        // 되돌린 뒤 따라오는 신호(popstate 다음 hashchange)는 주소가 그대로라 무시해요
        if (hashOf(target) === hashOf(routeRef.current)) { return; }
        try { window.history.pushState(window.history.state, '', hashOf(routeRef.current)); } catch (e) { /* 무시 */ }
        setAsk({ ...CLOSE_ASK, onOk: () => {
          dirtyRef.current = false;
          setModal(undefined); setMenu(''); setRoute(target);
          try { window.history.pushState(window.history.state, '', hashOf(target)); } catch (e) { /* 무시 */ }
        } });
        return;
      }
      window.clearTimeout(saveTimer.current);
      const y = (window.history.state || {}).hubY;
      restoreY.current = typeof y === 'number' ? y : undefined;
      setRoute(readHash()); setModal(undefined); setMenu('');
      // 화면을 먼저 바꾼 뒤 위치를 되돌려요
      if (restoreY.current !== undefined) { setBackTick(n => n + 1); }
    };
    window.addEventListener('popstate', onHash);
    window.addEventListener('hashchange', onHash);
    return () => { window.removeEventListener('popstate', onHash); window.removeEventListener('hashchange', onHash); };
  }, []);
  const go = React.useCallback((view: HubView, id?: number, sub?: number, viaCrumb?: boolean): void => {
    // 나의 작업공간에서 Agent · Skill · HTML · 아이디어 · 사례 상세로 가면(등록 · 수정 뒤 이동 포함) 출처를 이어 가요. 같은 상세 안에서 움직일 때도 유지
    const cur = routeRef.current;
    // Idea Board(카드 · 아이디어 상세)의 결과물에서 들어와도 같은 방식으로 출처를 이어 가요
    // 나의 작업공간 › 아이디어 › 결과물로 들어갔거나 그 길로 아이디어에 돌아올 때도 나의 작업공간을 이어 가요
    const viaMe = cur.from === 'me' && ((cur.view === 'idea' && (RESULT_VIEWS.indexOf(view) >= 0 || (view === 'idea' && cur.id === id))) || (view === 'idea' && !!id && cur.fromIdea === id));
    const src: RouteFrom | undefined = cur.view === 'me' || viaMe ? 'me' : cur.view === 'ideas' || cur.view === 'idea' ? 'ideas' : cur.view === view && cur.id === id ? cur.from : undefined;
    const r: IRoute = { view, id, sub, from: fromFor(view, src) };
    if (r.from && RESULT_VIEWS.indexOf(view) >= 0) { r.fromIdea = cur.view === 'idea' ? cur.id : cur.view === view && cur.id === id ? cur.fromIdea : undefined; }
    // Idea Board 탭(ideaTab)은 그 기록에만 남겨요: 메뉴 등으로 새로 여는 Idea Board는 첫 탭부터.
    // 보드에서 아이디어·결과물로 들어간 길에는 보던 탭(ideaTabBack)을 들고 다니다가, 경로의 'Idea Board'로 돌아갈 때 다시 열어요
    restoreY.current = undefined;
    saveScroll();
    const prev = window.history.state || {};
    const st = { ...prev }; delete st.ideaTab; delete st.ideaTabBack; delete st.hubY; delete st.mkList; delete st.ideaList; delete st.listBack;
    const back = cur.view === 'ideas' ? prev.ideaTab : prev.ideaTabBack;
    if (back) {
      if (view === 'ideas') { if (cur.view === 'idea' || cur.from === 'ideas') { st.ideaTab = back; } }
      else if (view === 'idea' || r.from === 'ideas') { st.ideaTabBack = back; }
    }
    // 목록의 검색어 · 필터 · 정렬(mkList · ideaList)도 같은 방식: 목록에서 상세로 들어가면 listBack 으로 들고 다니다가
    // (상세 → 상세로 옮겨 가도 유지) 경로(viaCrumb)로 그 목록에 다시 가면 그대로 열어요. 메뉴로 새로 열면 처음 상태예요
    // 보던 스크롤 위치(y)도 함께 들고 다녀요 (바로 위 saveScroll 이 지금 위치를 prev.hubY 에 적어 둠)
    const lb = ITEM_VIEWS.indexOf(cur.view) < 0 ? { v: cur.view, mk: prev.mkList, il: prev.ideaList, y: prev.hubY } : undefined;
    const carry = ITEM_VIEWS.indexOf(cur.view) < 0 ? lb : prev.listBack;
    if (carry && ITEM_VIEWS.indexOf(view) >= 0) { st.listBack = carry; }
    const crumbBack = viaCrumb && prev.listBack && prev.listBack.v === view && ITEM_VIEWS.indexOf(cur.view) >= 0 ? prev.listBack : undefined;
    if (crumbBack) {
      if (crumbBack.mk) { st.mkList = crumbBack.mk; }
      if (crumbBack.il) { st.ideaList = crumbBack.il; }
    }
    try { window.history.pushState(st, '', hashOf(r)); } catch (e) { /* 무시 */ }
    // 기록을 먼저 바꾼 뒤 화면을 바꿔요 (Idea Board가 열릴 때 기록의 탭을 읽어요)
    setModal(undefined);
    setMenu('');
    setRoute(r);
    const el = rootRef.current;
    if (el && el.getBoundingClientRect().top < 0) { el.scrollIntoView({ block: 'start' }); }
    // 경로로 목록에 돌아가면 뒤로 가기처럼 보던 위치로
    if (crumbBack && typeof crumbBack.y === 'number' && crumbBack.y > 0) { restoreY.current = crumbBack.y; setBackTick(n => n + 1); }
  }, [saveScroll]);
  /** Idea Board를 열 때 미리 걸러 둘 조건 (Marketplace 빈 화면의 카테고리, 사례의 '관련 아이디어 n개 보기') */
  const [ideaPreset, setIdeaPreset] = React.useState<IIdeaPreset | undefined>(undefined);
  /* 로고: 홈이 아닐 때는 홈으로, 홈에 있을 때도 새로고침처럼 맨 위로 올리고 홈 화면을 처음부터 다시 그려요 (데이터도 다시 읽어요) */
  const [homeTick, setHomeTick] = React.useState(0);
  const goHome = (): void => {
    if (routeRef.current.view === 'home') {
      setHomeTick(t => t + 1);
      const host = scrollHostOf(rootRef.current);
      if (host === window) { window.scrollTo(0, 0); } else { (host as HTMLElement).scrollTop = 0; }
    } else { go('home'); }
    load().catch(() => undefined);
  };
  /* 검색: 흐린 화면 위로 열리는 검색 창 (시안 c11). 옛 주소 #search 로 들어오면 홈에서 검색 창만 엽니다 */
  const [sx, setSx] = React.useState<{ open: boolean; scope: 'all' | 'market'; q: string }>({ open: false, scope: 'all', q: '' });
  const search = (q: string, scope?: 'all' | 'market'): void => { setSearchQuery(q); setMenu(''); setSx({ open: true, scope: scope || 'all', q }); };
  React.useEffect(() => {
    if (route.view !== 'search') { return; }
    setRoute({ view: 'home' });
    try { window.history.replaceState(window.history.state, '', '#home'); } catch (e) { /* 무시 */ }
    setSx({ open: true, scope: 'all', q: searchQuery });
  }, [route.view]); // eslint-disable-line react-hooks/exhaustive-deps

  /* 머리글: 홈 맨 위에서는 바탕 없음(hm-top), 홈에서는 스크롤해도 투명(c19-clear), 스크롤하면 b3-scr */
  const [hdTop, setHdTop] = React.useState(true);
  useScrollTick(rootRef, y => {
    const t = y <= 4; setHdTop(p => p === t ? p : t);
    if (restoreY.current === undefined) { window.clearTimeout(saveTimer.current); saveTimer.current = window.setTimeout(() => saveScroll(y), 150); }
  }, [route.view]);
  /* 뒤로·앞으로 가기로 돌아오면 적어 둔 위치로. 내용이 늦게 차거나 그려지면서 위치가 밀리면 다시 맞추고(최대 3초),
     0.6초 동안 그대로면 끝내요. 그 사이 사용자가 직접 스크롤하면 바로 멈춰요 */
  React.useEffect(() => {
    const y = restoreY.current;
    if (y === undefined) { return undefined; }
    let raf = 0;
    const until = Date.now() + 3000;
    let since = 0; // 제자리에 있기 시작한 때
    const halt = (): void => {
      window.cancelAnimationFrame(raf);
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(n => window.removeEventListener(n, stop, true));
    };
    function stop(): void { halt(); restoreY.current = undefined; }
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(n => window.addEventListener(n, stop, true));
    const step = (): void => {
      const host = scrollHostOf(rootRef.current);
      const now = Date.now();
      if (Math.abs(scrollTopOf(host) - y) >= 2) {
        since = 0;
        if (host === window) { window.scrollTo(0, y); } else { (host as HTMLElement).scrollTop = y; }
      }
      if (Math.abs(scrollTopOf(host) - y) < 2) { since = since || now; }
      if ((since && now - since > 600) || now > until) { stop(); return; }
      raf = window.requestAnimationFrame(step);
    };
    step();
    // 뒤로 가기 한 번에 신호가 두 번(popstate · hashchange) 와요. 여기서 restoreY 를 지우면 두 번째 되돌리기가 취소되므로 멈추기만 해요
    return halt;
  }, [backTick]);
  useReveal(rootRef, route.view + ':' + (route.id || '') + ':' + (loading ? 'l' : 'r') + ':' + homeTick);

  /* 푸터 고정 (시안 c71): 내용이 짧은 화면(예: 상세 > 업데이트 기록)에서도 푸터가 화면 맨 아래에 있게,
     본문 최소 높이 = 보이는 높이 − 본문 위쪽까지 − 푸터 높이. SharePoint 위쪽 막대 높이가 달라도 실제로 재서 맞춥니다 */
  const mainRef = React.useRef<HTMLElement>(null);
  const footRef = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const fit = (): void => {
      const m = mainRef.current, f = footRef.current;
      if (!m || !f) { return; }
      const host = scrollHostOf(rootRef.current);
      const isWin = host === window;
      const hostTop = isWin ? 0 : (host as HTMLElement).getBoundingClientRect().top;
      const viewH = isWin ? window.innerHeight : (host as HTMLElement).clientHeight;
      const top = m.getBoundingClientRect().top - hostTop + scrollTopOf(host);
      const need = Math.floor(viewH - top - f.offsetHeight);
      m.style.minHeight = need > 0 ? need + 'px' : '';
    };
    fit();
    const t = window.setTimeout(fit, 300);
    window.addEventListener('resize', fit);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', fit); };
  }, [route.view, route.id, loading]);

  // 바깥을 누르거나 Esc 면 펼친 메뉴·알림을 닫습니다
  React.useEffect(() => {
    if (!menu) { return undefined; }
    const close = (e: MouseEvent): void => { const t = e.target as Element; if (!t.closest || !t.closest('.menu-host')) { setMenu(''); } };
    const key = (e: KeyboardEvent): void => { if (e.key === 'Escape') { setMenu(''); } };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', key); };
  }, [menu]);

  /* ---------- 반응 (SharePoint 기본 평점·좋아요·항목 댓글) ---------- */
  const isMe = (p?: IPerson): boolean => !!me && !!p && (p.id ? p.id === me.id : !!p.email && p.email.toLowerCase() === me.email.toLowerCase());
  const mineOf = (t: TargetType, id: number, kind: ReactionKind): IReaction | undefined =>
    first(data.reactions, r => r.targetType === t && r.targetId === id && r.kind === kind && isMe(r.author));
  const meAsPerson = (): IPerson => ({ id: me!.id, name: me!.name, email: me!.email });
  // 즐겨찾기(♡)는 SharePoint에 둘 곳이 없어 이 브라우저에만 저장합니다
  const favKey = me ? `muniAiHub.fav.${me.id}` : '';
  const [favs, setFavs] = React.useState<string[]>([]);
  React.useEffect(() => {
    if (!favKey) { return; }
    try { const v = JSON.parse(window.localStorage.getItem(favKey) || '[]'); setFavs(Object.prototype.toString.call(v) === '[object Array]' ? v : []); } catch (e) { setFavs([]); }
  }, [favKey]);
  const toggleFav = (t: TargetType, id: number): boolean => {
    const k = `${t}:${id}`;
    const on = favs.indexOf(k) < 0;
    const next = on ? favs.concat([k]) : favs.filter(x => x !== k);
    setFavs(next);
    try { window.localStorage.setItem(favKey, JSON.stringify(next)); } catch (e) { /* 저장 못 해도 이번 화면에서는 동작 */ }
    return on;
  };
  /** 아이디어를 바꾸고, 그 아이디어에서 나온 공감·만들래요·시작 반응도 다시 만듭니다 */
  const withIdeas = (d: IHubData, ideas: IIdea[]): IHubData => ({
    ...d, ideas, reactions: d.reactions.filter(r => !/^(lk|mk|st):Idea:/.test(r.id)).concat(HubService.ideaReactions(ideas))
  });
  const patchIdea = (id: number, change: (i: IIdea) => IIdea): void => setData(d => withIdeas(d, d.ideas.map(i => i.id === id ? change(i) : i)));
  /** 사람 열(공감한 사람·함께 만드는 사람)에 나를 넣거나 빼고, 저장한 뒤의 실제 명단으로 맞춥니다 */
  const togglePeople = async (id: number, field: 'likers' | 'makers'): Promise<boolean> => {
    const cur = first(data.ideas, i => i.id === id);
    if (!cur || !me) { return false; }
    const on = !cur[field].some(p => isMe(p));
    const before = data.ideas;
    patchIdea(id, i => ({ ...i, [field]: on ? i[field].concat([meAsPerson()]) : i[field].filter(p => !isMe(p)) }));
    try {
      if (field === 'likers') { await service.setLike(id, on); return on; }
      const ids = await service.setMaker(id, me.id, on);
      if (!ids.length) { patchIdea(id, i => ({ ...i, startedOn: '', status: '모집 중' })); }
      // 다른 사람이 그사이 눌렀으면 그 사람 이름은 다음 새로 읽기에서 채워집니다
      if (ids.some(x => !cur[field].some(p => p.id === x) && x !== me.id)) { service.getIdeas().then(ideas => setData(d => withIdeas(d, ideas)), () => undefined); }
      return on;
    } catch (e) { setData(d => withIdeas(d, before)); throw e; }
  };
  /** 공감 켜기·끄기. 빠르게 여러 번 눌러도 SharePoint 요청은 한 번에 하나씩, 마지막으로 누른 상태에 맞춰 보내요
      (동시에 보내면 순서가 뒤바뀌어 '취소'가 먼저 가면서 오류가 났어요) */
  const likeSync = React.useRef<{ [id: number]: { want: boolean; server: boolean; running: boolean } }>({});
  const toggleIdeaLike = async (id: number): Promise<boolean> => {
    const cur = first(data.ideas, i => i.id === id);
    if (!cur || !me) { return false; }
    const was = cur.likers.some(p => isMe(p));
    const on = !was;
    const s = likeSync.current[id] || (likeSync.current[id] = { want: was, server: was, running: false });
    s.want = on;
    patchIdea(id, i => ({ ...i, likers: on ? i.likers.filter(p => !isMe(p)).concat([meAsPerson()]) : i.likers.filter(p => !isMe(p)) }));
    if (s.running) { return on; }
    s.running = true;
    try {
      while (s.server !== s.want) {
        const target = s.want;
        await service.setLike(id, target);
        s.server = target;
      }
      return on;
    } catch (e) {
      // 실패하면 서버에 실제로 남은 상태로 화면을 되돌려요
      const keep = s.server;
      s.want = keep;
      patchIdea(id, i => ({ ...i, likers: keep ? i.likers.filter(p => !isMe(p)).concat([meAsPerson()]) : i.likers.filter(p => !isMe(p)) }));
      throw e;
    } finally { s.running = false; }
  };
  const addIdeaComment = async (id: number, text: string): Promise<IReaction> => {
    const saved = await service.addComment('Idea', id, text);
    const r: IReaction = { ...saved, author: saved.author && saved.author.id ? saved.author : meAsPerson(), created: saved.created || new Date().toISOString() };
    setData(d => ({ ...d, reactions: d.reactions.concat([r]) }));
    return r;
  };
  const removeComment = async (r: IReaction): Promise<void> => {
    await service.removeComment(r.targetType, r.targetId, r.commentId || 0);
    setData(d => ({ ...d, reactions: d.reactions.filter(x => x.id !== r.id) }));
  };
  /** 리뷰: 별점은 기본 별 등급(다시 매기면 바뀜), 글은 항목 댓글 */
  const addReview = async (t: TargetType, id: number, rating: number, body: string): Promise<boolean> => {
    if (!me || t === 'Idea') { return false; }
    try {
      // 리뷰는 여러 개 남길 수 있습니다. 각 리뷰의 별점은 댓글 앞('[★4] ')에 남기고,
      // 목록의 평점(별 등급, 1인 1개)은 가장 최근 별점으로 맞춰 SharePoint 화면에서도 보이게 합니다.
      const saved = await service.addComment(t, id, reviewText(rating, body.trim()));
      await service.setRating(t, id, rating).catch(() => undefined);
      setData(d => {
        // 별점만 있던 내 줄(SharePoint 화면에서 누른 별점)은 새 리뷰로 대신합니다
        const rest = d.reactions.filter(r => !(r.targetType === t && r.targetId === id && r.kind === '리뷰' && isMe(r.author) && r.id.indexOf('rt:') === 0));
        const mine: IReaction = { ...saved, rating, author: saved.author && saved.author.id ? saved.author : meAsPerson(), created: saved.created || new Date().toISOString() };
        return { ...d, reactions: rest.concat([mine]) };
      });
      toast('리뷰를 남겼어요');
      return true;
    } catch (e) { fail(e); return false; }
  };
  /** 내 리뷰 고치기. SharePoint 기본 댓글은 고칠 수 없어서, 고친 내용으로 새 댓글을 달고 이전 댓글을 지웁니다(날짜는 고친 날로 바뀜). */
  const editReview = async (rid: string, rating: number, body: string): Promise<boolean> => {
    const old = first(data.reactions, x => x.id === rid);
    if (!me || !old || old.targetType === 'Idea' || !isMe(old.author)) { return false; }
    const t = old.targetType;
    try {
      const saved = await service.addComment(t, old.targetId, reviewText(rating, body.trim()));
      await service.setRating(t, old.targetId, rating).catch(() => undefined);
      let removed = true;
      if (old.commentId) { await service.removeComment(t, old.targetId, old.commentId).catch(() => { removed = false; }); }
      const mine: IReaction = { ...saved, rating, author: saved.author && saved.author.id ? saved.author : meAsPerson(), created: saved.created || new Date().toISOString() };
      setData(d => ({ ...d, reactions: d.reactions.filter(x => !(removed && x.id === rid)).concat([mine]) }));
      toast(removed ? '리뷰를 수정했어요' : '수정한 리뷰를 올렸어요. 이전 리뷰는 지우지 못했어요.');
      return true;
    } catch (e) { fail(e); return false; }
  };

  /** 내 리뷰 삭제. 리뷰 글(항목 댓글)을 지우고, 별점(목록의 별 등급, 1인 1개)은
      남은 내 리뷰가 있으면 그 중 가장 최근 별점으로, 없으면 지워요.
      SharePoint 가 별점 지우기를 받아 주지 않아도, Hub 는 리뷰 글이 없는 별점을 세지 않아서(HubService.pairReviews) 되살아나지 않아요 */
  const deleteReview = async (rid: string): Promise<boolean> => {
    const old = first(data.reactions, x => x.id === rid);
    if (!me || !old || old.targetType === 'Idea' || !isMe(old.author)) { return false; }
    const t = old.targetType;
    try {
      if (old.commentId) { await service.removeComment(t, old.targetId, old.commentId); }
      const left = data.reactions.filter(x => x.id !== rid && x.targetType === t && x.targetId === old.targetId && x.kind === '리뷰' && isMe(x.author) && x.id.indexOf('rt:') !== 0)
        .sort((x, y) => (y.created || '').localeCompare(x.created || ''));
      if (left.length) { if (left[0].rating) { await service.setRating(t, old.targetId, left[0].rating).catch(() => undefined); } }
      else { await service.clearRating(t, old.targetId).catch(() => undefined); }
      setData(d => ({ ...d, reactions: d.reactions.filter(x => x.id !== rid && !(!left.length && x.targetType === t && x.targetId === old.targetId && x.kind === '리뷰' && isMe(x.author) && x.id.indexOf('rt:') === 0)) }));
      toast('리뷰를 삭제했어요');
      return true;
    } catch (e) { fail(e); return false; }
  };

  /* ---------- 등록 (Agent는 배포 흐름이 AgentList에 채우므로 Hub에서 등록하지 않습니다) ---------- */
  // Skill·HTML 올리기는 실패하면 오류를 던집니다. 폼이 받아서 버튼 위에 자세한 안내를 띄웁니다.
  // Skill·HTML 올리기 화면의 '이 아이디어로 만들었어요' 후보: 내가 함께 만드는 제작 중 아이디어
  const myMaking = me ? data.ideas.filter(i => ideaStage(i, now) === 'making' && i.makers.some(p => p.id === me.id)) : [];
  /** 이 게시물과 이미 연결된 아이디어 (아이디어 ResultRef가 agent:3 · skill:12 · html:7, 예전 방식은 같은 이름) */
  const linkedIdeas = (k: 'agent' | 'skill' | 'html', id: number, title: string): IIdea[] => {
    const key = `${k}:${id}`, name = title.trim().toLowerCase();
    return data.ideas.filter(i => { const r = (i.resultRef || '').trim().toLowerCase(); return !!r && (r === key || r === name); });
  };
  /** 올린 Skill·HTML로 아이디어를 완성합니다. 결과물은 번호(skill:12)로 남겨 이름이 바뀌어도 이어집니다. 실패해도 올리기는 성공으로 둡니다 */
  const finishWith = async (ideaId: number | undefined, ref: string, prev: IIdea[] = []): Promise<string> => {
    if (!ideaId) { return ''; }
    // 연결은 하나만: 이 게시물에 이미 연결된 다른 아이디어는 연결을 풀고 '제작 중'으로 되돌립니다
    for (const old of prev.filter(x => x.id !== ideaId)) {
      try {
        await service.unlinkIdea(old.id);
        patchIdea(old.id, x => ({ ...x, status: '제작 중', doneAt: '', resultRef: '' }));
      } catch (e) { /* 예전 연결을 못 풀어도 새 연결은 계속합니다 */ }
    }
    try {
      const at = await service.setDone(ideaId, ref);
      patchIdea(ideaId, x => ({ ...x, status: '완성', doneAt: at, resultRef: ref }));
      return ' 아이디어도 완성으로 바꿨어요 🎉';
    } catch (e) { return ' 아이디어를 완성으로 바꾸지 못했어요. 아이디어 화면에서 \'만들기 완료\'를 눌러 주세요.'; }
  };
  /** 임시저장 뒤: 임시저장 목록을 다시 읽고, 폼을 닫고, 나의 작업공간에서 이어서 쓸 수 있다고 알려요 */
  const afterDraft = async (): Promise<void> => {
    const [sd, hd] = await Promise.all([service.getSkillDrafts().catch(() => undefined), service.getHtmlDrafts().catch(() => undefined)]);
    setData(d => ({ ...d, skillDrafts: sd || d.skillDrafts, htmlDrafts: hd || d.htmlDrafts }));
    dirtyRef.current = false;
    setModal(undefined);
    toast('임시저장되었어요. 나의 작업공간에서 확인하고 이어서 작성할 수 있어요.');
  };
  const submitSkill = async (s: INewSkill, editId?: number, ideaId?: number): Promise<void> => {
    const cur = editId ? first(data.skills, x => x.id === editId) || first(data.skillDrafts || [], x => x.id === editId) : undefined;
    const id = cur ? (await service.updateSkill(cur, s), cur.id) : await service.createSkill(s);
    if (s.draft) { await afterDraft(); return; }
    // 임시저장본을 올렸으면 임시저장 목록에서도 빼요
    if (cur && cur.draft) { setData(d => ({ ...d, skillDrafts: (d.skillDrafts || []).filter(x => x.id !== cur.id) })); }
    const idea = await finishWith(ideaId, `skill:${id}`, cur ? linkedIdeas('skill', cur.id, cur.title) : []);
    // 저장은 끝났으니, 목록 새로 읽기가 실패해도 성공으로 봅니다
    const skills = await service.getSkills().catch(() => undefined);
    if (skills) { setData(d => ({ ...d, skills, skillsError: undefined })); }
    go('skill', id);
    toast((cur && !cur.draft ? `저장했어요. 지금 버전은 v${s.version}이에요.` : 'Skill을 올렸어요.') + idea);
  };
  const submitAgent = async (a: IAgent, e: IAgentEdit, ideaId?: number): Promise<void> => {
    await service.updateAgent(a, e);
    const idea = await finishWith(ideaId, `agent:${a.id}`, linkedIdeas('agent', a.id, a.title));
    // 저장은 끝났으니, 목록 새로 읽기가 실패해도 성공으로 봅니다
    const agents = await service.getAgents().catch(() => undefined);
    if (agents) { setData(d => ({ ...d, agents, agentsError: undefined })); }
    setModal(undefined);
    go('agent', a.id);
    toast('Agent 소개를 수정했어요.' + idea);
  };
  const submitHtml = async (h: INewHtml, editId?: number, ideaId?: number): Promise<void> => {
    const cur = editId ? first(data.htmls, x => x.id === editId) || first(data.htmlDrafts || [], x => x.id === editId) : undefined;
    const id = cur ? (await service.updateHtml(cur, h), cur.id) : await service.createHtml(h);
    if (h.draft) { await afterDraft(); return; }
    if (cur && cur.draft) { setData(d => ({ ...d, htmlDrafts: (d.htmlDrafts || []).filter(x => x.id !== cur.id) })); }
    const idea = await finishWith(ideaId, `html:${id}`, cur ? linkedIdeas('html', cur.id, cur.title) : []);
    const htmls = await service.getHtmls().catch(() => undefined);
    if (htmls) { setData(d => ({ ...d, htmls, htmlsError: undefined })); }
    go('htool', id);
    toast((cur && !cur.draft ? `저장했어요. 지금 버전은 v${h.version}이에요.` : 'HTML을 올렸어요.') + idea);
  };
  const submitCase = async (c: INewCase, editId?: number): Promise<boolean> => {
    try {
      // 승인 단계 없이 바로 공개됩니다. 올린(고친) 사례의 상세 화면으로 이동합니다.
      const old = editId ? first(data.cases, x => x.id === editId) : undefined;
      const id = editId ? (await service.updateCase(editId, c, old ? old.files : undefined), editId) : await service.createCase(c);
      const cases = await service.getCases().catch(() => undefined);
      if (cases) { setData(d => ({ ...d, cases, casesError: undefined })); }
      go('case', id);
      toast(editId ? '사례를 수정했어요.' : '사례를 올렸어요.');
      return true;
    } catch (e) { fail(e); return false; }
  };
  const copy = (text: string, done: string): void => {
    const nav = window.navigator as Navigator & { clipboard?: { writeText(t: string): Promise<void> } };
    if (nav.clipboard) { nav.clipboard.writeText(text).then(() => toast(done), () => toast('복사하지 못했어요.')); } else { toast('복사하지 못했어요.'); }
  };
  const soon = (what: string): void => toast(`${what} · 준비 중이에요`);
  const openHtml = (tool: IHtmlTool): void => {
    setViewer({ tool });
    service.getFileText(tool.fileRef).then(html => setViewer(v => v && v.tool.id === tool.id ? { tool, html } : v),
      e => setViewer(v => v && v.tool.id === tool.id ? { tool, err: e instanceof Error ? e.message : '파일을 읽지 못했어요.' } : v));
  };

  /* ---------- 하위 화면에 내려 줄 동작 ---------- */
  const reviewsOf = (t: TargetType, id: number): IReaction[] => data.reactions
    .filter(r => r.targetType === t && r.targetId === id && r.kind === '리뷰').sort((x, y) => (y.created || '').localeCompare(x.created || ''));
  const markRead = (ids: string[]): void => {
    const n = { ids: readState.ids.concat(ids.filter(i => readState.ids.indexOf(i) < 0)), all: readState.all, del: readState.del };
    setReadState(n); if (readKey) { saveRead(readKey, n); }
  };
  // 지운 알림은 목록과 숫자에서 빠집니다 (원래 리뷰·댓글은 그대로)
  const removeNotices = (ids: string[], msg: string): void => {
    const n = { ids: readState.ids, all: readState.all, del: readState.del.concat(ids.filter(i => readState.del.indexOf(i) < 0)) };
    setReadState(n); if (readKey) { saveRead(readKey, n); }
    toast(msg);
  };
  /* ---------- 프로필 배지 ----------
     배지는 모두가 보는 목록 데이터로 계산하므로 다른 사람 것도 같은 결과가 나옵니다.
     고른 배지는 HubProfiles 목록(사람당 한 줄, AvatarBadge)에 저장합니다. */
  const avatarCache: { [id: number]: string | undefined } = {};
  const avatarOf = (p?: IPerson): string | undefined => {
    if (!p || !p.id) { return undefined; }
    if (p.id in avatarCache) { return avatarCache[p.id]; }
    const pick = (data.avatars || {})[p.id] || '';
    // 'photo' = 사진 · 고른 칸이 있으면 그 칸의 지금 단계 그림 · 아니면 가장 최근에 받은 배지 그림
    const k = pick === 'photo' ? undefined : profileArt(badgeSeries(data, p), pick);
    avatarCache[p.id] = k;
    return k;
  };
  const pickAvatar = (key: string): void => {
    if (!me) { return; }
    const before = data.avatars || {};
    setData(d => ({ ...d, avatars: { ...(d.avatars || {}), [me.id]: key } }));
    service.setAvatarBadge(me.id, me.email, key).then(
      () => toast(key === 'photo' ? '프로필을 내 사진으로 바꿨어요' : key ? '프로필을 이 배지로 바꿨어요' : '최근 받은 배지를 프로필로 써요'),
      e => { setData(d => ({ ...d, avatars: before })); fail(e); });
  };

  const api: IHubApi | undefined = me ? {
    data, me, now, searchQuery, go, search,
    photoOf: p => p && p.email ? `${props.siteUrl.replace(/\/+$/, '')}/_layouts/15/userphoto.aspx?size=S&accountname=${encodeURIComponent(p.email)}` : '',
    fromMe: route.from === 'me',
    fromIdeas: route.from === 'ideas',
    fromIdea: route.fromIdea ? first(data.ideas, x => x.id === route.fromIdea) : undefined,
    ideaPreset,
    openIdeas: p => { setIdeaPreset(p); go('ideas'); },
    clearIdeaPreset: () => setIdeaPreset(undefined),
    // 아이디어는 공감 수, Agent·Skill·HTML은 즐겨찾기(이 브라우저)라 수를 세지 않습니다
    likeCount: (t, id) => t === 'Idea' ? data.reactions.filter(r => r.targetType === 'Idea' && r.targetId === id && r.kind === '좋아요').length : 0,
    liked: (t, id) => t === 'Idea' ? !!mineOf('Idea', id, '좋아요') : favs.indexOf(`${t}:${id}`) >= 0,
    favorites: () => favs.map(k => { const i = k.indexOf(':'); return { t: k.slice(0, i) as TargetType, id: Number(k.slice(i + 1)) }; }),
    toggleLike: (t, id) => {
      if (t !== 'Idea') { toast(toggleFav(t, id) ? '즐겨찾기에 넣었어요' : '즐겨찾기에서 뺐어요'); return; }
      toggleIdeaLike(id).then(on => toast(on ? '공감했어요' : '공감을 취소했어요')).catch(fail);
    },
    reviews: reviewsOf,
    rating: (t, id) => ratingOf(reviewsOf(t, id)),
    addReview,
    editReview,
    deleteReview,
    makers: id => { const i = first(data.ideas, x => x.id === id); return i ? i.makers : []; },
    started: id => { const i = first(data.ideas, x => x.id === id); return i && i.startedOn ? { who: i.lead, date: i.startedOn } : undefined; },
    // 진행 책임자 구분 없이, 함께 만드는 사람이면 누구나 완성 · 중지할 수 있어요
    canFinish: id => { const i = first(data.ideas, x => x.id === id); return !!i && i.makers.some(isMe); },
    setLead: async (id, personId) => {
      const i = first(data.ideas, x => x.id === id);
      const p = i ? first(i.makers, x => x.id === personId) : undefined;
      try { await service.setLead(id, personId); patchIdea(id, x => ({ ...x, lead: p })); toast(p ? `${p.name}님이 진행 책임자가 되었어요` : '진행 책임자를 바꿨어요'); return true; }
      catch (e) { toast('진행 책임자를 바꾸지 못했어요. 목록에 Lead 열이 있는지 확인해 주세요'); return false; }
    },
    toggleStart: id => {
      const i = first(data.ideas, x => x.id === id);
      if (!i) { return; }
      const on = !i.startedOn;
      service.setStarted(id, on, me ? me.id : undefined).then(at => {
        patchIdea(id, x => ({ ...x, startedOn: at, status: on ? '제작 중' : '모집 중', lead: on && me ? first(x.makers, p => p.id === me.id) || { id: me.id, name: me.name, email: me.email } : undefined }));
        toast(on ? '만들기를 시작했어요. 다 만들면 \'만들기 완료\'를 눌러 주세요' : '만들기를 멈췄어요. 다시 시작할 수 있어요');
      }).catch(fail);
    },
    finishIdea: async (id, resultRef) => {
      // 권한: 함께 만드는 사람만 결과물 연결 · 완성
      const fi = first(data.ideas, x => x.id === id);
      if (fi && !fi.makers.some(isMe)) { toast('함께 만드는 사람만 완성할 수 있어요'); return false; }
      // 완성에는 결과물이 꼭 있어야 해요 (결과물 없이 완성 없음)
      if (!(resultRef || '').trim()) { toast('완성하려면 결과물을 연결해 주세요'); return false; }
      try {
        const at = await service.setDone(id, resultRef);
        patchIdea(id, x => ({ ...x, status: '완성', doneAt: at, resultRef }));
        toast('완성했어요! 함께 만든 분들 수고 많으셨어요');
        return true;
      } catch (e) { fail(e); return false; }
    },
    stageOf: i => ideaStage(i, now),
    updateIdea: async (id, idea) => {
      try {
        await service.updateIdea(id, idea);
        patchIdea(id, i => ({ ...i, ...idea, detail: idea.detail || '', pain: idea.pain || '', frequency: idea.frequency || '', category: idea.category !== undefined ? idea.category : i.category, source: idea.source !== undefined ? idea.source : i.source, caseRef: idea.source ? undefined : i.caseRef }));
        toast('아이디어를 수정했어요'); return true;
      } catch (e) { fail(e); return false; }
    },
    deleteIdea: async id => {
      try { await service.deleteIdea(id); setData(d => ({ ...d, ideas: d.ideas.filter(i => i.id !== id) })); toast('삭제되었습니다'); return true; } catch (e) { fail(e); return false; }
    },
    editComment: async (rid, body) => {
      const old = first(data.reactions, x => x.id === rid);
      if (!old || !isMe(old.author)) { return false; }
      try {
        await addIdeaComment(old.targetId, body.trim());
        let removed = true;
        await removeComment(old).catch(() => { removed = false; });
        toast(removed ? '댓글을 수정했어요' : '수정한 댓글을 올렸어요. 이전 댓글은 지우지 못했어요.');
        return true;
      } catch (e) { fail(e); return false; }
    },
    deleteCase: async id => {
      try { await service.deleteCase(id); setData(d => ({ ...d, cases: d.cases.filter(c => c.id !== id) })); toast('삭제되었습니다'); return true; } catch (e) { fail(e); return false; }
    },
    toggleMake: id => {
      const i = first(data.ideas, x => x.id === id);
      const others = i ? i.makers.filter(p => !isMe(p)).length : 0;
      togglePeople(id, 'makers').then(on => toast(!on ? '참여를 취소했어요' : others ? '만들래요에 참여했어요. 만드는 사람들과 Teams로 이야기해 보세요' : '손을 들었어요. 같이 할 사람을 기다려요')).catch(fail);
    },
    comments: id => data.reactions.filter(r => r.targetType === 'Idea' && r.targetId === id && r.kind === '댓글').sort((x, y) => (x.created || '').localeCompare(y.created || '')),
    addIdea: async idea => {
      try {
        const id = await service.createIdea(idea); const ideas = await service.getIdeas(); setData(d => withIdeas(d, ideas));
        const saved = ideas.filter(x => x.id === id)[0];
        // HubIdeas 에 Category 열이 아직 없으면 카테고리만 빠지고 저장됩니다
        // 사례 연결은 ScrapSource 열에 들어가므로 그 열이 없으면 사례 연결만 빠지고 저장됩니다
        toast(saved && idea.category && !saved.category ? '포스트잇을 붙였어요. 목록에 Category 열이 없어 카테고리는 저장되지 않았어요'
          : saved && idea.caseRef && !saved.caseRef ? 'Idea Board에 포스트잇을 붙였어요. 목록에 ScrapSource 열이 없어 사례 연결은 저장되지 않았어요'
            : idea.caseRef ? 'Idea Board에 포스트잇을 붙였어요' : '포스트잇을 붙였어요');
        return true;
      } catch (e) { fail(e); return false; }
    },
    addComment: async (id, body) => {
      try { await addIdeaComment(id, body); toast('댓글을 달았어요'); return true; } catch (e) { fail(e); return false; }
    },
    deleteComment: async rid => {
      const r = first(data.reactions, x => x.id === rid);
      if (!r) { return false; }
      try { await removeComment(r); toast('댓글을 지웠어요'); return true; } catch (e) { fail(e); return false; }
    },
    toggleCommentLike: rid => {
      const r = first(data.reactions, x => x.id === rid);
      if (!r || !r.commentId) { return; }
      const on = !r.likedByMe;
      // 먼저 화면에 반영하고, 저장에 실패하면 되돌립니다
      const patch = (liked: boolean, delta: number): void => setData(d => ({ ...d, reactions: d.reactions.map(x => x.id === rid ? { ...x, likedByMe: liked, likes: Math.max(0, (x.likes || 0) + delta) } : x) }));
      patch(on, on ? 1 : -1);
      service.likeComment(r.targetType, r.targetId, r.commentId, on).catch(e => { patch(!on, on ? -1 : 1); fail(e); });
    },
    reviveIdea: async id => {
      try { const at = await service.reviveIdea(id); patchIdea(id, i => ({ ...i, revivedOn: at, archivedOn: '', status: '모집 중' })); toast('보관을 해제했어요'); return true; } catch (e) { fail(e); return false; }
    },
    openAgentForm: id => setModal({ kind: 'agent', id }),
    openSkillForm: id => setModal({ kind: 'skill', id }),
    openHtmlForm: id => setModal({ kind: 'html', id }),
    openCaseForm: id => setModal({ kind: 'case', id }),
    openIdeaForm: id => setModal({ kind: 'idea', id }),
    openReport: target => setModal({ kind: 'report', target }),
    openHtml,
    deleteAgent: async id => {
      try {
        // 삭제 후 안내는 '삭제되었습니다' 한 줄만 (실패하면 오류는 그대로 알려요)
        await service.retireAgent(id);
        setData(d => ({ ...d, agents: d.agents.filter(x => x.id !== id) }));
        go('agents');
        toast('삭제되었습니다');
        return true;
      } catch (e) { fail(e); return false; }
    },
    deleteSkill: async id => {
      try { await service.deleteSkill(id); setData(d => ({ ...d, skills: d.skills.filter(x => x.id !== id), skillDrafts: (d.skillDrafts || []).filter(x => x.id !== id) })); go(routeRef.current.view === 'me' || routeRef.current.from === 'me' ? 'me' : routeRef.current.from === 'ideas' ? 'ideas' : 'skills'); toast('삭제되었습니다'); return true; } catch (e) { fail(e); return false; }
    },
    deleteHtml: async id => {
      try { await service.deleteHtml(id); setData(d => ({ ...d, htmls: d.htmls.filter(x => x.id !== id), htmlDrafts: (d.htmlDrafts || []).filter(x => x.id !== id) })); go(routeRef.current.view === 'me' || routeRef.current.from === 'me' ? 'me' : routeRef.current.from === 'ideas' ? 'ideas' : 'htools'); toast('삭제되었습니다'); return true; } catch (e) { fail(e); return false; }
    },
    loadFileText: ref => service.getFileText(ref),
    loadVersions: (t, id): Promise<IVersion[]> => t === 'Agent' ? service.getAgentVersions(id) : t === 'Skill' ? service.getSkillVersions(id) : service.getHtmlVersions(id),
    saveShots: async (t, id, add, drop) => {
      const item = t === 'Agent' ? first(data.agents, x => x.id === id) : t === 'Skill' ? first(data.skills, x => x.id === id) : first(data.htmls, x => x.id === id);
      if (!item) { return false; }
      try {
        await service.saveShots(t, id, item.images, add, drop);
        // 저장은 끝났으니, 목록 새로 읽기가 실패해도 성공으로 봅니다
        if (t === 'Agent') { const agents = await service.getAgents().catch(() => undefined); if (agents) { setData(d => ({ ...d, agents })); } }
        else if (t === 'Skill') { const skills = await service.getSkills().catch(() => undefined); if (skills) { setData(d => ({ ...d, skills })); } }
        else { const htmls = await service.getHtmls().catch(() => undefined); if (htmls) { setData(d => ({ ...d, htmls })); } }
        toast(add.length ? '이미지를 넣었어요' : '이미지를 뺐어요');
        return true;
      } catch (e) { fail(e); return false; }
    },
    avatarOf,
    isRead: (id, date) => readState.ids.indexOf(id) >= 0 || (!!readState.all && date <= readState.all),
    markRead,
    markAllRead: () => { const n = { ids: [], all: new Date().toISOString(), del: readState.del }; setReadState(n); if (readKey) { saveRead(readKey, n); } toast('모두 읽음으로 표시했어요'); },
    copy,
    copyLink: (v, id) => copy(window.location.href.replace(/#.*$/, '') + hashOf({ view: v, id }), '링크를 복사했어요'),
    launchDesk: () => {
      const u = (props.launchDeskUrl || '').trim();
      if (isHttpsUrl(u)) { window.open(u, '_blank', 'noopener'); toast('Teams에서 MUNI-ON이 열려요'); } else { soon('MUNI-ON 연결'); }
    },
    openCaseExcel: () => {
      const u = (props.caseExcelUrl || '').trim() || CASE_EXCEL_URL;
      if (isHttpsUrl(u)) { window.open(u, '_blank', 'noopener'); } else { soon('사례 데이터 Excel'); }
    },
    soon,
    confirm: a => setPageAsk(a),
    toast
  } : undefined;

  /* ---------- 알림 ---------- */
  const allNotices: INotice[] = api ? notices(data, api.me, now).filter(n => readState.del.indexOf(n.id) < 0) : [];
  const unread = api ? allNotices.filter(n => !api.isRead(n.id, n.date)) : [];
  const shownNotices = allNotices;
  /* 프로필 패널(시안): 내 배지 · 도전할 배지는 3개씩만, 나머지는 '전체 보기'(배지 모음)에서 */
  /* 배지 (시안 배지 도감): 칸 14개 × 단계. 내 배지 = 받은 칸(지금 단계), 도전할 배지 = 다음 단계 진행률 높은 순 */
  const mySeries = api ? badgeSeries(data, api.me) : [];
  const myPick = me ? ((data.avatars || {})[me.id] || '') : '';
  // 지금 프로필 배지: 고른 배지(단계마다 따로) → 없으면 가장 최근에 받은 칸의 지금 단계
  const latestGot = mySeries.filter(x => !!x.top).sort((a, b) => (b.top!.date || '').localeCompare(a.top!.date || ''))[0];
  const repStep = myPick === 'photo' ? undefined : (pickedStep(mySeries, myPick) || (latestGot ? latestGot.top : undefined));
  const repSid = repStep ? repStep.sid : '';
  const gotSeries = mySeries.filter(x => !!x.top).sort((a, b) => (a.sid === repSid ? -1 : b.sid === repSid ? 1 : (b.top!.date || '').localeCompare(a.top!.date || '')));
  const todoSeries = mySeries.filter(x => !!x.next && !x.hid).sort((a, b) => ratioOf(b) - ratioOf(a));
  // 프로필 동그라미: 고른 배지 → 없으면 최근 배지. 사진을 골랐거나 배지가 없으면 Microsoft 365 프로필 사진
  const myAvatarKey = me ? avatarOf(me) : undefined;
  const avBadge = myAvatarKey ? { k: myAvatarKey, title: repStep ? repStep.n : '' } : undefined;
  const photoUrl = me && me.email && !photoFailed
    ? `${props.siteUrl.replace(/\/+$/, '')}/_layouts/15/userphoto.aspx?size=M&accountname=${encodeURIComponent(me.email)}` : '';
  // 배지가 있으면 동그라미 전체를 배지로, 없으면 프로필 사진(없으면 이름 첫 글자)
  // 크기·모양은 CSS가 늦게 반영돼도 깨지지 않게 요소에 직접 지정합니다
  const avFace = (cls: string, size: number): JSX.Element => {
    const box: React.CSSProperties = { width: size, height: size, flex: 'none', display: 'grid', placeItems: 'center', borderRadius: '50%', overflow: 'hidden' };
    if (avBadge) {
      // 메달이 동그라미 밖으로 잘리지 않게 배경 없이 그대로
      return (
        <span className={cls} aria-hidden="true" title={avBadge.title} style={{ ...box, background: 'transparent', overflow: 'visible', borderRadius: 0 }}>
          <BadgeMedal k={avBadge.k} size={size + 4} ribbon={false} />
        </span>
      );
    }
    return (
      <span className={cls} aria-hidden="true" style={box}>
        {photoUrl
          ? <img src={photoUrl} alt="" onError={() => setPhotoFailed(true)} style={{ width: size, height: size, maxWidth: size, objectFit: 'cover', display: 'block' }} />
          : (me ? me.name.trim().charAt(0) : '')}
      </span>
    );
  };
  const groupOf = (iso: string): string => { const d = Math.floor((now.getTime() - new Date(iso).getTime()) / 86400000); return d < 1 && new Date(iso).getDate() === now.getDate() ? '오늘' : d < 7 ? '이번 주' : '이전'; };
  const bellPos = (): React.CSSProperties => {
    const b = bellRef.current;
    if (!b) { return {}; }
    const r = b.getBoundingClientRect();
    return { top: r.bottom + 10, right: Math.max(12, window.innerWidth - r.right - 6) };
  };

  /* ---------- 본문 ---------- */
  // 나의 작업공간에서 들어온 상세: 상단 메뉴는 켜지 않고(프로필에 표시), Marketplace 종류 탭도 숨겨요
  const navOn = route.from || NAV_OF[route.view] || route.view;
  const mkOn = route.from ? '' : MK_OF[route.view];
  let body: React.ReactNode = null;
  if (api) {
    const id = route.id || 0;
    switch (route.view) {
      case 'market': body = <MarketView api={api} />; break;
      case 'agents': body = <AgentStore api={api} />; break;
      case 'skills': body = <SkillStore api={api} />; break;
      case 'htools': body = <HtmlStore api={api} />; break;
      case 'agent': body = <AgentPage api={api} agent={first(data.agents, x => x.id === id)} />; break;
      case 'skill': body = <SkillPage api={api} skill={first(data.skills, x => x.id === id)} />; break;
      case 'htool': body = <HtmlPage api={api} tool={first(data.htmls, x => x.id === id)} />; break;
      case 'ideas': body = <IdeaBoard api={api} />; break;
      case 'idea': body = <IdeaPage api={api} idea={first(data.ideas, x => x.id === id)} />; break;
      case 'cases': body = <CaseLibrary api={api} />; break;
      case 'case': body = <CasePage api={api} item={first(data.cases, x => x.id === id)} sol={route.sub || 0} />; break;
      case 'maker': body = <MakerLab api={api} />; break;
      case 'search': body = null; break;
      case 'me': body = <MyWorkspace api={api} />; break;
      case 'badges': body = <BadgesPage api={api} series={mySeries} pick={repStep ? repStep.id : ''} rawPick={myPick} repArt={myAvatarKey} onPick={pickAvatar} onOpenProfile={() => setMenu('account')} />; break;
      default: body = <HomeView key={homeTick} api={api} dark={theme === 'dark'} rootRef={rootRef} />;
    }
  }

  /* ---------- 모달 ---------- */
  let modalTitle = '';
  let modalSub: React.ReactNode = undefined;
  let modalBody: React.ReactNode = null;
  let modalWidth: number | undefined;
  const closeModal = (): void => setModal(undefined);
  /** Skill · HTML 폼: 입력한 내용이 있으면 닫기 전에 물어요 */
  const requestClose = (): void => {
    if (guarded && dirtyRef.current) { setAsk({ ...CLOSE_ASK, onOk: () => { dirtyRef.current = false; closeModal(); } }); } else { closeModal(); }
  };
  const markDirty = (): void => { dirtyRef.current = true; };
  if (api && modal) {
    if (modal.kind === 'agent') {
      const cur = first(data.agents, x => x.id === modal.id);
      modalTitle = 'Agent 수정하기';
      modalWidth = 720;
      modalSub = '기존 Agent의 소개와 이미지를 업데이트해요.';
      modalBody = cur ? <AgentForm key={cur.id} agent={cur} skills={data.skills} libName={service.listName('agents')} ideas={myMaking} linked={linkedIdeas('agent', cur.id, cur.title)} onCancel={closeModal} onSubmit={(e, ideaId) => submitAgent(cur, e, ideaId)} /> : null;
    } else if (modal.kind === 'skill') {
      const cur = modal.id ? first(data.skills, x => x.id === modal.id) || first(data.skillDrafts || [], x => x.id === modal.id) : undefined;
      // 신규(임시저장본 이어 쓰기 포함) = '신규 Skill 등록하기', 고치기(SCR-SK-031) = 'Skill 수정하기'
      modalTitle = cur && !cur.draft ? 'Skill 수정하기' : '신규 Skill 등록하기';
      // 입력칸 한 줄(오른쪽 안내 칸 없음)이라 모달도 좁게
      modalWidth = 720;
      // 수정: 프로덕트명 · 지금 버전 · 새 버전 안내
      modalSub = cur && !cur.draft ? `${cur.title} · 지금 v${(cur.version || '1.0').replace(/^v/i, '')} · 새 파일을 올리면 v${nextVersion(cur.version || '1.0')}로 자동으로 올라가요` : cur ? `임시저장본 · ${cur.title}` : '동료와 함께 사용할 Skill을 공유해요.';
      modalBody = <SkillForm key={modal.id || 0} skill={cur} existingTitles={data.skills.map(s => s.title)} libName={service.listName('contents')} ideas={myMaking} linked={cur && !cur.draft ? linkedIdeas('skill', cur.id, cur.title) : undefined} onCancel={requestClose} onDirty={markDirty} ask={setAsk} onSubmit={(s, ideaId) => submitSkill(s, cur ? cur.id : undefined, ideaId)} />;
    } else if (modal.kind === 'html') {
      const cur = modal.id ? first(data.htmls, x => x.id === modal.id) || first(data.htmlDrafts || [], x => x.id === modal.id) : undefined;
      // 신규(임시저장본 이어 쓰기 포함) = '신규 HTML 등록하기', 고치기 = 'HTML 수정하기' (Skill 모달과 같은 방식)
      modalTitle = cur && !cur.draft ? 'HTML 수정하기' : '신규 HTML 등록하기';
      modalWidth = 720;
      modalSub = cur && !cur.draft ? '기존 HTML의 정보와 파일을 업데이트해요.' : cur ? `임시저장본 · ${cur.title}` : '동료가 브라우저에서 바로 쓸 수 있는 도구를 공유해요.';
      modalBody = <HtmlForm key={modal.id || 0} tool={cur} existingTitles={data.htmls.map(h => h.title)} libName={service.listName('contents')} ideas={myMaking} linked={cur && !cur.draft ? linkedIdeas('html', cur.id, cur.title) : undefined} onCancel={requestClose} onDirty={markDirty} ask={setAsk} onSubmit={(h, ideaId) => submitHtml(h, cur ? cur.id : undefined, ideaId)} />;
    } else if (modal.kind === 'case') {
      const cur = modal.id ? first(data.cases, x => x.id === modal.id) : undefined;
      modalTitle = cur ? '사례 수정하기' : '사례 올리기';
      modalWidth = 720;
      modalBody = <CaseForm key={modal.id || 0} now={now} item={cur} onCancel={closeModal} onSubmit={c => submitCase(c, cur ? cur.id : undefined)} />;
    } else if (modal.kind === 'idea') {
      const cur = first(data.ideas, x => x.id === modal.id);
      modalTitle = '아이디어 수정하기';
      modalWidth = 560;
      modalBody = cur ? <IdeaEditForm idea={cur} cats={withEtc(data.ideaCats && data.ideaCats.length ? data.ideaCats : IDEA_CATS)} onCancel={closeModal} onSubmit={async idea => { const ok = await api.updateIdea(cur.id, idea); if (ok) { closeModal(); } return ok; }} /> : null;
    } else {
      const t = modal.target;
      modalTitle = '오류 신고';
      modalWidth = 640;
      modalSub = `${t.owner ? '담당자' : '관리자'}에게 오류 내용을 메일로 알려요`;
      modalBody = <ReportForm target={t} adminEmail={props.adminEmail || ''} reporter={api.me.name} onCancel={closeModal} onSent={() => { closeModal(); toast('Outlook 앱을 열었어요. 화면 캡처를 첨부해 보내 주세요'); }} />;
    }
  }

  /** 다른 메뉴(Idea Board 등)·로고·오른쪽 아이콘으로 마우스가 넘어가면 Marketplace 메뉴를 닫아요 */
  const closeMk = (): void => { if (menu === 'market') { setMenu(''); } };
  /** tip: 마우스를 올리거나 키보드로 고르면 메뉴 아래에 뜨는 보라 말풍선 */
  const nav = (v: HubView, icon: JSX.Element, label: string, cls?: string, tip?: string): JSX.Element => (
    <a key={v} href={'#' + hashName(v)} className={cls} aria-current={navOn === v ? 'page' : undefined}
      onMouseEnter={closeMk} onFocus={closeMk}
      onClick={e => { e.preventDefault(); if (v === 'home') { goHome(); } else { go(v); } }}>{icon}{label}{tip ? <span className="nav-tip">{tip}</span> : null}</a>
  );
  const groups: string[] = [];
  shownNotices.forEach(n => { const g = groupOf(n.date); if (groups.indexOf(g) < 0) { groups.push(g); } });

  return (
    <div ref={rootRef} className={`${styles.muniHub} mv-root hvs-dot${sx.open ? ' c11-lock' : ''}${modal ? ' mopen' : ''}`} data-theme={theme}>
      <SpaceBg on={theme === 'dark'} home={route.view === 'home'} />
      {props.showHeader ? (
        <header className={'hd' + (route.view === 'home' ? ' c19-clear' : '') + (route.view === 'home' && hdTop ? ' hm-top' : '') + (!hdTop ? ' b3-scr' : '') + (menu === 'market' ? ' b3-open' : '')}
          onMouseLeave={() => { if (menu === 'market') { setMenu(''); } }}>
          <div className="wrap">
            <a className="logo" href="#home" title="홈으로" aria-label="MUNIVERSE 홈" onMouseEnter={closeMk} onClick={e => { e.preventDefault(); goHome(); }}>
              {customLogo && !customLogoFailed
                ? <img src={logoSrc} alt="" style={{ height: 24, width: 'auto', display: 'block' }} onError={() => { if (logoSrc !== MUNI_LOGO) { setCustomLogoFailed(true); } }} />
                : <span className="lg-mark"><i /></span>}
              <span className="lg-word" aria-hidden="true">MUNI<b>VERSE</b></span></a>
            <nav className="gnav" aria-label="전역 메뉴">
              <a href="#market" id="mv-mktBtn" data-nav="market" className="menu-host" aria-current={navOn === 'market' ? 'page' : undefined} aria-haspopup="true" aria-expanded={menu === 'market'} aria-controls="hub-mkmenu"
                onMouseEnter={() => setMenu('market')} onFocus={() => setMenu('market')}
                onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setMenu('market'); } }}
                onClick={e => { e.preventDefault(); go('market'); }}><IconMarket />Marketplace<i className="caret" aria-hidden="true" /></a>
              {nav('ideas', <IconIdeas />, 'Idea Board')}
              {/* 순서: Marketplace · Idea Board · Client Solutions (Agent 등록 가이드는 상단 메뉴에서 뺌) */}
              {nav('cases', <IconCases />, 'Client Solutions', undefined, '고객사 전용 솔루션')}
            </nav>
            <div className="util" onMouseEnter={closeMk}>
              <a role="button" tabIndex={0} href="#search" aria-haspopup="dialog" aria-label="통합 검색" onClick={e => { e.preventDefault(); search(''); }}
                onKeyDown={e => { if (e.key === ' ') { e.preventDefault(); search(''); } }}><IconSearch />검색</a>
              {/* 다크 모드 스위치: 검색 오른쪽 */}
              <ThemeSwitch dark={theme === 'dark'} onToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
              <span className="menu-host" style={{ display: 'contents' }}>
                <a href="#notif" id="mv-notifBtn" className="notifBtn" ref={bellRef} role="button" aria-haspopup="dialog" aria-controls="mv-notifPanel" aria-expanded={menu === 'notif'} aria-label={`알림 ${unread.length}개`}
                  onClick={e => { e.preventDefault(); setMenu(menu === 'notif' ? '' : 'notif'); }}><IconBell /><span className="sr">알림</span>{unread.length ? <span className="nbadge" aria-hidden="true">{unread.length}</span> : null}</a>
              </span>
              <div className="umenu menu-host">
                <button type="button" className={'avbtn' + (navOn === 'me' ? ' on' : '')} aria-haspopup="dialog" aria-expanded={menu === 'account'} aria-controls="mv-meDrawer" onClick={() => setMenu(menu === 'account' ? '' : 'account')}>
                  {avFace('av', 30)}<span className="sr">내 프로필 열기</span></button>
              </div>
            </div>
          </div>
          {/* menu-host: 메뉴 안을 누를 때 '바깥 누르면 닫기'가 먼저 메뉴를 닫아 클릭이 사라지지 않게 */}
          <div className="mktmenu menu-host" id="hub-mkmenu" hidden={menu !== 'market'} onMouseEnter={() => setMenu('market')}>
            <div className="wrap"><p className="mk-h">우리 업무에 쓰는 도구들</p><div className="mk-grid">
              <Go go={go} view="agents" className="mk-card"><span className="mk-top"><IconAgent /></span><b>Agent</b><span>반복되는 업무를 도와줄 AI가 필요할 때</span></Go>
              <Go go={go} view="skills" className="mk-card"><span className="mk-top"><IconSkill /></span><b>Skill</b><span>AI에 지침과 노하우를 더해 맞춤형 결과를 얻고 싶을 때</span></Go>
              <Go go={go} view="htools" className="mk-card"><span className="mk-top"><IconHtml /></span><b>HTML</b><span>업무에 유용한 웹도구가 필요할 때</span></Go>
              <Go go={go} view="market" className="mk-all"><b>Marketplace 전체 보기 →</b><span>동료들이 만든 다양한 도구와 자료를 살펴보세요</span></Go>
            </div></div>
          </div>
          {/* Marketplace 아래 화면에서만 보이는 종류 탭 (시안 mkSub) */}
          {mkOn ? (
            <nav className="mksub" aria-label="Marketplace 종류"><div className="wrap">
              <Go go={go} view="market" className="mks-home" current={mkOn === 'm'}><IconGrid />전체</Go>
              <Go go={go} view="agents" current={mkOn === 'a'}><IconAgent />Agent</Go>
              <Go go={go} view="skills" current={mkOn === 's'}><IconSkill />Skill</Go>
              <Go go={go} view="htools" current={mkOn === 'h'}><IconHtml />HTML</Go>
            </div></nav>
          ) : null}
        </header>
      ) : null}

      <main ref={mainRef} className="page on" id={'mv-' + PAGE_ID[route.view]} data-hub-page={PAGE_ID[route.view]} aria-label={TITLES[route.view] || 'Home'}>
        {error ? (
          <div className="wrap"><div className="state err-state" role="alert"><b>MUNIVERSE를 불러오지 못했어요</b><p>{error}</p>
            <button type="button" className="btn" onClick={() => { load().catch(() => undefined); }}>다시 시도</button></div></div>
        ) : loading && !api ? (
          <div className="wrap"><div className="state" aria-busy="true"><span className="spin" aria-hidden="true" /><p>MUNIVERSE를 불러오는 중이에요</p></div></div>
        ) : <>
          {data.reactionsError ? <div className="wrap"><p className="note" role="status" style={{ margin: '16px 0 0', color: '#b42318' }}>별점 · 공감 · 댓글 일부를 불러오지 못했어요. {data.reactionsError}</p></div> : null}
          {body}
        </>}
      </main>

      {/* 푸터: 왼쪽 큰 문구 + 오른쪽 사이트맵(가로로 4묶음) + 아래 안내 링크 한 줄 + 저작권 */}
      {route.view !== 'home' ? (
        /* 홈이 아닌 화면: 예전처럼 한 줄짜리 작은 푸터 (도움말 링크 + 저작권) */
        <footer className="sfoot" ref={footRef}><div className="wrap"><nav aria-label="도움말">
          <a href="#guide" onClick={e => { e.preventDefault(); go('maker'); }}>Agent 등록 가이드</a>
          <a href="#" onClick={e => { e.preventDefault(); soon('운영 기준'); }}>운영 기준</a>
          <a href="#" onClick={e => { e.preventDefault(); soon('문의 채널'); }}>문의 (Teams 채널)</a>
          <a href="#" onClick={e => { e.preventDefault(); soon('개인정보·보안 안내'); }}>개인정보·보안 안내</a>
        </nav><span>© 2026 MUNI LABS. All rights reserved.</span></div></footer>
      ) : (
      /* 홈: 사이트맵 푸터 */
      <footer className="sfoot smap" ref={footRef}><div className="wrap">
        <div className="smap-in">
          <p className="smap-tag"><a href="#home" onClick={e => { e.preventDefault(); goHome(); }}>우리의 AX 경험이 모여<br />함께 빛나는 곳, MUNI<b>VERSE</b></a></p>
          <div className="smap-r">
            <div className="smap-grid">
              {([
                ['Marketplace', [['agents', 'Agent'], ['skills', 'Skill'], ['htools', 'HTML']]],
                ['', [['cases', 'Client Solutions'], ['ideas', 'Idea Board']]],
                ['내 공간', [['me', '나의 작업공간'], ['badges', '배지 모음']]]
              ] as [string, [HubView, string][]][]).map(([h, links]) => !h ? (
                // 하위 메뉴가 없는 메뉴: 제목 자체가 링크
                <nav key="solo" className="smap-col smap-solo" aria-label="Client Solutions · Idea Board">
                  {links.map(([v, label]) => <h2 key={v}><a className="smap-h" href={'#' + hashName(v)} onClick={e => { e.preventDefault(); go(v); }}>{label}</a></h2>)}
                </nav>
              ) : (
                <nav key={h} className="smap-col" aria-label={h}><h2>{h === 'Marketplace' ? <a className="smap-h" href="#market" onClick={e => { e.preventDefault(); go('market'); }}>{h}</a> : h}</h2><ul>
                  {links.map(([v, label]) => <li key={v}><a href={'#' + hashName(v)} onClick={e => { e.preventDefault(); if (v === 'home') { goHome(); } else { go(v); } }}>{label}</a></li>)}
                </ul></nav>
              ))}
              <nav className="smap-col" aria-label="이용 안내"><h2>이용 안내</h2><ul>
                <li><a href="#guide" onClick={e => { e.preventDefault(); go('maker'); }}>Agent 등록 가이드</a></li>
                <li><a href="#" onClick={e => { e.preventDefault(); soon('문의 채널'); }}>문의 (Teams 채널)</a></li>
              </ul></nav>
            </div>
            <div className="smap-bot">
              <nav className="smap-pol" aria-label="운영 안내">
                <a href="#" className="em" onClick={e => { e.preventDefault(); soon('개인정보·보안 안내'); }}>개인정보·보안 안내</a>
                <a href="#" onClick={e => { e.preventDefault(); soon('운영 기준'); }}>운영 기준</a>
              </nav>
              <span className="smap-copy">© 2026 MUNI LABS. All rights reserved.</span>
            </div>
          </div>
        </div>
      </div></footer>
      )}

      {menu === 'notif' && api ? (
        <>
          <div className="scrim on nScrim" id="mv-nScrim" onClick={() => setMenu('')} />
          <aside className="drawer npanel on menu-host" id="mv-notifPanel" role="dialog" aria-modal="true" aria-labelledby="hub-nT" style={bellPos()}>
            {/* 시안 11/18 알림 패널: 머리 = 알림+개수 원, 모두 읽음·모두 지우기 밑줄 글자, X / 날짜 묶음 / 점 + 굵은 제목 */}
            <div className="dh nx-h"><b id="hub-nT">알림 <span className="nx-cnt">{unread.length}</span></b>
              <button type="button" className="nx-tl" onClick={api.markAllRead}>모두 읽음</button>
              {shownNotices.length ? <button type="button" className="nx-tl" onClick={() => removeNotices(shownNotices.map(n => n.id), '알림을 모두 지웠어요')}>모두 지우기</button> : null}
              <button type="button" className="nx-x" aria-label="알림 닫기" onClick={() => setMenu('')}>{XICON}</button></div>
            <div className="nbody nx-body">
              {groups.map(g => (
                <section key={g} className="nx-g"><h3>{g}</h3>
                  <ul className="nx-list">{shownNotices.filter(n => groupOf(n.date) === g).map(n => (
                    <li key={n.id} className={api.isRead(n.id, n.date) ? '' : 'unread'}><span className="nx-dot" aria-hidden="true" />
                      <Go go={v => { markRead([n.id]); go(v, n.target || undefined); }} view={n.view} id={n.target || undefined} className="nx-go">
                        <b>{n.title}</b><span>{n.sub ? n.sub + ' · ' : ''}{g === '오늘' ? new Date(n.date).toTimeString().slice(0, 5) : mmdd(n.date)}</span></Go>
                      <button type="button" className="nx-del" aria-label="이 알림 지우기" title="알림 지우기" onClick={() => removeNotices([n.id], '알림을 지웠어요')}>{XICON}</button></li>
                  ))}</ul></section>
              ))}
              {!shownNotices.length ? <p className="nx-empty"><b>새 알림이 없어요</b>내 콘텐츠에 리뷰가 달리거나 배지를 받으면 여기에 알려 드려요.</p> : null}
            </div>
            <div className="nfoot nx-foot"><Go go={go} view="me">나의 작업공간에서 모두 보기 →</Go></div>
          </aside>
        </>
      ) : null}

      {/* 프로필 패널: 내 콘텐츠로 가기, 받은 배지 (시안 meDrawer) */}
      {menu === 'account' && api ? (
        <>
          <div className="scrim mescrim on" id="mv-meScrim" onClick={() => setMenu('')}
            style={paneBox ? { top: paneBox.top, bottom: paneBox.bottom, left: paneBox.left, right: paneBox.right } : undefined} />
          <aside className="drawer medrawer on menu-host" id="mv-meDrawer" role="dialog" aria-modal="true" aria-labelledby="hub-meT"
            style={paneBox ? { top: paneBox.top, bottom: paneBox.bottom, right: paneBox.right, height: 'auto', maxHeight: 'none', maxWidth: `calc(100vw - ${paneBox.left + paneBox.right}px)` } : undefined}>
            <div className="mdh">{avFace('av mav', 44)}<b id="hub-meT">{api.me.name}</b>
              <button type="button" aria-label="닫기" onClick={() => setMenu('')}>✕</button></div>
            {/* 시안 11/18 프로필 패널: 나의 작업공간 바로 가기 / 내 배지(누르면 프로필 배지로) / 도전할 배지(진행 막대) */}
            <div className="mdbody">
              <nav className="mnav" aria-label="내 메뉴"><Go go={go} view="me" className="b7p-nav"><span><b>나의 작업공간</b></span><i className="b7p-go">바로 가기<span aria-hidden="true"> →</span></i></Go></nav>
              <section aria-labelledby="hub-mbH" className="b7p">
                <div className="b7p-hr"><h2 id="hub-mbH" className="b7p-h">내 배지 <span className="b7p-n">{gotSeries.length}</span></h2>
                  <Go go={go} view="badges" className="b7p-all">전체 보기<span aria-hidden="true"> →</span></Go></div>
                {gotSeries.length ? <>
                  <p className="b7p-tip">누르면 프로필 배지가 바뀌어요</p>
                  <ul className="b7p-list" role="list">{gotSeries.slice(0, 3).map(x => {
                    const on = x.sid === repSid;
                    // 프로필로 쓰는 칸은 고른 단계 배지를, 나머지 칸은 지금 단계 배지를 보여요
                    const b = on && repStep ? repStep : x.top!;
                    return (
                      <li key={x.sid}><button type="button" className={'b7p-card b7p-sel' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { if (!on) { pickAvatar(b.id); } }}>
                        <span className="b7p-em"><BadgeArt art={b.art} on={true} /></span>
                        <span className="b7p-tx"><b>{b.n}</b>{b.date ? <small>{mmdd(b.date)} 획득</small> : null}</span>
                        {on ? <span className="b7p-use"><span aria-hidden="true">✓</span> 프로필로 사용 중</span> : null}</button></li>
                    );
                  })}</ul>
                </> : <p className="b7p-tip">아직 받은 배지가 없어요. 아이디어를 올리거나 Agent를 배포하면 받을 수 있어요.</p>}
                {todoSeries.length ? <>
                  <div className="b7p-hr b7p-h2"><h2 className="b7p-h">도전할 배지 <span className="b7p-n">{todoSeries.length}</span></h2>
                    <Go go={go} view="badges" className="b7p-all">전체 보기<span aria-hidden="true"> →</span></Go></div>
                  <ul className="b7p-list">{todoSeries.slice(0, 3).map(x => {
                    const nx = x.next!;
                    return (
                      <li key={x.sid} className="b7p-card b7p-todo"><span className="b7p-em"><BadgeArt art={nx.art} on={false} /></span>
                        <span className="b7p-tx"><b>{nx.n}</b><small>{nx.c}</small>
                          <span className="b7p-bar" aria-hidden="true"><i style={{ width: Math.max(3, ratioOf(x) * 100).toFixed(0) + '%' }} /></span>
                          <small className="b7p-num">{nx.cur} / {nx.need}</small></span></li>
                    );
                  })}</ul>
                </> : null}
              </section>
            </div>
          </aside>
        </>
      ) : null}

      <Modal open={!!modal && !!modalBody} title={modalTitle} sub={modalSub} width={modalWidth} onClose={guarded ? requestClose : closeModal} guard={guarded}
        overlay={ask ? <ConfirmBox ask={ask} onDone={() => setAsk(undefined)} /> : undefined}>{modalBody}</Modal>
      <ConfirmLayer ask={modal ? undefined : pageAsk} onDone={() => setPageAsk(undefined)} />

      {viewer ? (
        <div className="viewer" role="dialog" aria-modal="true" aria-label={viewer.tool.title}>
          <div className="vbar"><b>{viewer.tool.title}</b><span style={{ fontSize: 13, color: 'var(--ink2)' }}>격리된 창에서 열려요</span>
            <button type="button" className="btn sm" onClick={() => setViewer(undefined)}>닫기 ✕</button></div>
          {viewer.html !== undefined
            ? <iframe title={viewer.tool.title} sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads" srcDoc={viewer.html} />
            : <div className="state" style={{ margin: 0, background: '#fff', flex: 1, borderRadius: '0 0 14px 14px' }}>{viewer.err ? <p>{viewer.err}</p> : <><span className="spin" /><p>여는 중이에요</p></>}</div>}
        </div>
      ) : null}
      {api ? <SearchOverlay api={api} open={sx.open} scope={sx.scope} initial={sx.q} onClose={() => setSx(s => ({ ...s, open: false }))} /> : null}
      <Toast message={toastMsg} />
    </div>
  );
}
