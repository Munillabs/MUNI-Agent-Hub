/* Agent 등록 가이드: 배포 신청 안내 + 스크롤로 읽는 안내 문서와 오른쪽 목차
   문구 출처: 아티팩트 'Agent 만들기 전 과정 가이드 · MUNIVERSE' (00~07장). '확인 필요'로 표시됐던 내용은 화면에 넣지 않았어요 */
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { IHubApi } from '../api';
import { Crumb } from '../ui';
import { reducedMotion, scrollHostOf, scrollTopOf } from '../mv';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const require: any;
/** MUNI-ON 카드 캡처 (assets/guide/*.jpg, 빌드가 따로 내보내요) */
const pic = (name: string): string => {
  try {
    const m = require('../../assets/guide/' + name + '.jpg') as string | { default: string };
    return typeof m === 'string' ? m : (m && m.default) || '';
  } catch (e) { return ''; }
};

/* ---------- 아이콘 ---------- */
const ICONS: { [k: string]: JSX.Element } = {
  spark: <><path fill="currentColor" strokeWidth="1.2" d="M11 2.8c.7 4.5 2.4 7 6.3 7.9.6.1.6.8 0 .9-3.9.9-5.6 3.4-6.3 7.9-.7-4.5-2.4-7-6.3-7.9-.6-.1-.6-.8 0-.9C8.6 9.8 10.3 7.3 11 2.8z" /><path fill="currentColor" strokeWidth="1" d="M18.5 15c.3 2 1 3 2.8 3.4.3.1.3.4 0 .5-1.8.4-2.5 1.4-2.8 3.4-.3-2-1-3-2.8-3.4-.3-.1-.3-.4 0-.5 1.8-.4 2.5-1.4 2.8-3.4z" /></>,
  bot: <><path d="M12 8V4H8" /><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M2 14h2M20 14h2M15 13v2M9 13v2" /></>,
  zoom: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M11 8v6M8 11h6" /></>,
  close: <path d="M18 6L6 18M6 6l12 12" />
};
const Ic = (p: { n: string; s: number }): JSX.Element => <svg aria-hidden="true" width={p.s} height={p.s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[p.n]}</svg>;

/* ---------- 도구 고르기: 전체 / Agent Builder / Copilot Studio ---------- */
const idOf = (k: string): string => 'hub-agd2-' + k;
type Tool = 'all' | 'ab' | 'cs';
const TOOLS: { v: Tool; label: string }[] = [{ v: 'all', label: '전체 보기' }, { v: 'ab', label: 'Agent Builder' }, { v: 'cs', label: 'Copilot Studio' }];
const TOOL_NAME: { [k: string]: string } = { ab: 'Agent Builder', cs: 'Copilot Studio', both: '공통' };
const TOOL_KEY = 'muni-guide-tool';
const readTool = (): Tool => { try { const v = window.localStorage.getItem(TOOL_KEY); return v === 'ab' || v === 'cs' ? v : 'all'; } catch (e) { return 'all'; } };

interface IGuideCtx { tool: Tool; jump: (k: string) => void; zoom: (src: string, alt: string) => void }
const Ctx = React.createContext<IGuideCtx>({ tool: 'all', jump: () => undefined, zoom: () => undefined });

function ToolSeg(props: { tool: Tool; set: (t: Tool) => void; label: string }): JSX.Element {
  return (
    <div className="agd2-segw">
      <span className="agd2-segl">{props.label}</span>
      <div className="agd2-seg" role="group" aria-label={props.label}>{TOOLS.map(t => (
        <button key={t.v} type="button" aria-pressed={props.tool === t.v} className={props.tool === t.v ? 'on' : ''} onClick={() => props.set(t.v)}>{t.label}</button>))}</div>
    </div>
  );
}

/* ---------- 문서 조각 ---------- */
/** 다른 장으로 이동하는 글 속 단추 */
function J(props: { k: string; children: React.ReactNode }): JSX.Element {
  const { jump } = React.useContext(Ctx);
  return <button type="button" className="agd2-j" onClick={() => jump(props.k)}>{props.children}</button>;
}
const Dot = (p: { t: 'ok' | 'ask' | 'no' }): JSX.Element => <span className={'agd2-dot ' + p.t} aria-hidden="true" />;
function Part(props: { k: string; no: string; title: string; lead: React.ReactNode; children: React.ReactNode }): JSX.Element {
  return (
    <section className="agd2-part" id={idOf(props.k)} aria-labelledby={idOf(props.k) + 'h'}>
      <div className="agd2-ph"><span className="agd2-num">{props.no}</span><h2 id={idOf(props.k) + 'h'}>{props.title}</h2></div>
      <p className="agd2-intro">{props.lead}</p>
      {props.children}
    </section>
  );
}
/** 한 덩어리 안내. tool을 주면 '내가 쓰는 도구'에 따라 숨겨요 */
function Blk(props: { tag: string; tool?: 'ab' | 'cs' | 'both'; title: string; children: React.ReactNode }): JSX.Element | null {
  const { tool } = React.useContext(Ctx);
  if (props.tool && props.tool !== 'both' && tool !== 'all' && tool !== props.tool) { return null; }
  return (
    <div className="agd2-blk">
      <p className="agd2-tag">{props.tag}{props.tool ? <span className={'agd2-tool ' + props.tool}>{TOOL_NAME[props.tool]}</span> : null}</p>
      <h3>{props.title}</h3>
      <div className="agd2-body">{props.children}</div>
    </div>
  );
}
/** 글 + 오른쪽 카드 캡처 (누르면 크게 보기) */
function Split(props: { img: string; alt: string; cap: string; children: React.ReactNode }): JSX.Element {
  const { zoom } = React.useContext(Ctx);
  const src = pic(props.img);
  return (
    <div className={'agd2-split' + (src ? '' : ' noimg')}>
      <div className="agd2-txt">{props.children}</div>
      {src ? <figure className="agd2-fig">
        <button type="button" onClick={() => zoom(src, props.alt)} aria-label={props.cap + ' 크게 보기'}>
          <img src={src} alt={props.alt} loading="lazy" /><span className="agd2-zi" aria-hidden="true"><Ic n="zoom" s={16} /></span>
        </button>
        <figcaption>{props.cap}</figcaption>
      </figure> : null}
    </div>
  );
}
const Memo = (p: { t: string; children: React.ReactNode }): JSX.Element => <p className="agd2-memo"><b>{p.t}</b>{p.children}</p>;

/* ---------- 신청 전 점검 (저장하지 않는 확인용) ---------- */
const CHECKS = ['실제로 쓸 질문과, 하면 안 되는 요청(예: "다른 직원의 급여 정보를 알려 줘")을 넣어 시험해 봤어요', '쓰는 커넥터와 MCP가 허용 또는 승인된 목록에 있어요', '이름, 한 줄 소개, 부 담당자, 썸네일 이미지 1장(PNG, JPG)을 준비했어요'];
function CheckList(): JSX.Element {
  const [on, setOn] = React.useState<boolean[]>(CHECKS.map(() => false));
  return <>
    <div className="agd2-chk">{CHECKS.map((t, k) => (
      <label key={k}><input type="checkbox" checked={on[k]} onChange={e => { const v = e.target.checked; setOn(on.map((x, i) => i === k ? v : x)); }} />{t}</label>))}</div>
    <p className="agd2-cnt" aria-live="polite">{on.filter(Boolean).length} / {CHECKS.length} 확인했어요</p>
  </>;
}

/* ---------- 목차 ---------- */
/** 주소의 #은 화면 이동에 쓰이므로, 목차는 단추로 그 구간까지 스크롤만 해요 */
const TOC: { k: string; no: string; label: string }[] = [
  { k: 'top', no: '', label: '한눈에 보기' },
  { k: 'c0', no: '00', label: '이렇게 달라져요' }, { k: 'c1', no: '01', label: '단계별로 누가, 어디에서' },
  { k: 'c2', no: '02', label: '어디에서 만드나요' }, { k: 'c3', no: '03', label: '만들기' },
  { k: 'c4', no: '04', label: '언제 등록해야 하나요' }, { k: 'c5', no: '05', label: '등록 신청하기' },
  { k: 'c6', no: '06', label: '등록한 뒤에는' }, { k: 'c7', no: '07', label: '자주 묻는 질문' }
];
const LAST = TOC[TOC.length - 1].k;

/** 한눈에 보기의 다섯 단계: 누르면 그 장으로 */
const FLOW: { n: string; t: string; d: string; k: string }[] = [
  { n: '1', t: '도구 고르기', d: 'Agent Builder 또는 Copilot Studio', k: 'c2' },
  { n: '2', t: '만들고 시험하기', d: '내 Copilot 또는 MUNI LABS-Dev', k: 'c3' },
  { n: '3', t: '등록 신청', d: 'MUNI-ON에서 카드 작성', k: 'c5' },
  { n: '4', t: '검토와 승인', d: '자동 평가, 담당자 검토', k: 'c5' },
  { n: '5', t: 'MUNIVERSE 등록', d: '동료가 찾아서 사용', k: 'c6' }
];

function Chapters(props: { api: IHubApi; tool: Tool }): JSX.Element {
  const { api, tool } = props;
  const ab = tool !== 'cs', cs = tool !== 'ab';
  return <>
    <Part k="c0" no="00" title="이렇게 달라져요" lead="MUNIVERSE가 열리면 Agent를 만들고 나누는 방법이 바뀌어요. 먼저 무엇이 바뀌는지 짚고 시작해요">
      <Blk tag="달라지는 점 1" title="지금까지와 앞으로, 이렇게 달라요">
        <table className="agd2-tb agd2-cmp"><thead><tr><th>구분</th><th>지금까지</th><th>MUNIVERSE 오픈 뒤</th></tr></thead><tbody>
          <tr><th scope="row">만드는 곳</th><td className="old">각자 편한 곳에서 만들었어요(기본 환경 Default 등)</td><td>Copilot Studio는 <b>MUNI LABS-Dev</b> 환경에서, Agent Builder는 내 Microsoft 365 Copilot에서 만들어요</td></tr>
          <tr><th scope="row">나누는 방법</th><td className="old">링크를 메신저로 따로 보냈어요</td><td><b>MUNI-ON</b>으로 등록 신청하고, 승인되면 MUNIVERSE Marketplace에 올라가요</td></tr>
          <tr><th scope="row">확인하는 사람</th><td className="old">따로 확인하지 않았어요</td><td>위험 등급에 따라 등록 담당자, 환경 관리자, 대표님이 확인해요</td></tr>
          <tr><th scope="row">찾는 방법</th><td className="old">누가 무엇을 만들었는지 물어봐야 알았어요</td><td>MUNIVERSE에서 검색하고, 리뷰와 별점을 보고 골라요</td></tr>
          <tr><th scope="row">고치는 방법</th><td className="old">쓰고 있는 Agent를 그 자리에서 고쳤어요</td><td>Dev에서 고친 뒤 다시 신청해요. 동료가 쓰는 Prod 환경은 직접 고치지 않아요</td></tr>
          <tr><th scope="row">관리</th><td className="old">만든 사람만 알고 있었어요</td><td>모든 Agent에 담당자와 부 담당자가 있고, 매달 정기 점검을 해요</td></tr>
        </tbody></table>
      </Blk>
      <Blk tag="달라지는 점 2" title="꼭 지킬 약속 세 가지">
        <ol className="agd2-steps">
          <li><b>동료와 계속 쓸 Agent는 등록해서 MUNIVERSE에 올려요</b><span>Prod 환경에 있는 Agent는 모두 MUNIVERSE에서 찾을 수 있어요. 따로 빼 둘 수 없어요</span></li>
          <li><b>Prod 환경은 등록 담당자만 손대요</b><span>제작자는 Dev에서만 만들고 고쳐요. 고친 내용은 다시 신청해서 반영해요</span></li>
          <li><b>Agent는 쓰는 사람의 권한으로 움직여요</b><span>만든 사람 계정이나 공용 계정으로 동작하게 만들면 위험 등급이 올라가요</span></li>
        </ol>
      </Blk>
      <Blk tag="달라지는 점 3" title="누가 무엇을 하나요">
        <table className="agd2-tb"><thead><tr><th>역할</th><th>하는 일</th></tr></thead><tbody>
          <tr><th scope="row">제작자<small>구성원 누구나</small></th><td>Dev에서 만들고 시험해요. MUNI-ON으로 등록 신청하고, 등록 뒤에는 소개와 업데이트를 챙겨요</td></tr>
          <tr><th scope="row">부 담당자</th><td>제작자가 자리를 비우면 대신 Agent를 관리해요. 신청할 때 제작자가 골라요</td></tr>
          <tr><th scope="row">등록 담당자<small>배포 관리자</small></th><td>신청을 검토하고 승인해요. 승인된 Copilot Studio Agent를 Prod로 옮겨요</td></tr>
          <tr><th scope="row">환경 관리자</th><td>Dev, Prod 환경을 관리하고, 높은 위험 Agent의 구성과 데이터 연결을 함께 확인해요</td></tr>
          <tr><th scope="row">대표님</th><td>가장 위험한 경우(극비 자료, 회사 밖 사용 등)를 승인해요</td></tr>
        </tbody></table>
      </Blk>
      <Blk tag="달라지는 점 4" title="이미 만든 Agent가 있다면">
        <ul className="agd2-tips">
          <li>계속 쓸 Agent와 지울 Agent를 먼저 정해요</li>
          <li>계속 쓸 Agent는 이 가이드의 순서대로 MUNI-ON에서 등록 신청해요</li>
          <li>기본 환경(Default)에서 만든 Copilot Studio Agent는 MUNI LABS-Dev로 옮긴 뒤 신청해요</li>
          <li>쓰지 않는 테스트용 Agent는 지워 주세요</li>
        </ul>
      </Blk>
    </Part>

    <Part k="c1" no="01" title="단계별로 누가, 어디에서" lead="Agent 하나가 동료에게 닿기까지 다섯 단계를 거쳐요. 단계마다 어디에서, 누가 하는지 봐요">
      <Blk tag="전체 절차" title="단계마다 하는 곳과 사람이 달라요">
        <table className="agd2-tb"><thead><tr><th>단계</th><th>어디에서</th><th>누가</th><th>끝나면</th></tr></thead><tbody>
          <tr><th scope="row">1 도구 고르기</th><td>이 가이드 <J k="c2">02장</J></td><td>제작자</td><td>만들 곳이 정해져요</td></tr>
          <tr><th scope="row">2 만들고 시험하기</th><td>{ab ? <>Agent Builder: Microsoft 365 Copilot{cs ? <br /> : null}</> : null}{cs ? 'Copilot Studio: MUNI LABS-Dev 환경' : null}</td><td>제작자</td><td>{ab ? <>Agent Builder: 채팅 링크 복사{cs ? <br /> : null}</> : null}{cs ? 'Copilot Studio: 게시' : null}</td></tr>
          <tr><th scope="row">3 등록 신청</th><td>MUNI-ON(Teams, Microsoft 365 Copilot)</td><td>제작자</td><td>위험 등급이 정해지고 신청이 접수돼요</td></tr>
          <tr><th scope="row">4 검토와 승인</th><td>{cs ? 'Copilot Studio 평가 탭, 등록 담당자' : '등록 담당자'}</td><td>MUNI-ON, 등록 담당자, 환경 관리자, 대표님</td><td>결과를 메일로 받아요</td></tr>
          <tr><th scope="row">5 MUNIVERSE 등록</th><td>{cs ? 'MUNI LABS-Prod 환경, ' : ''}MUNIVERSE Marketplace</td><td>등록 담당자</td><td>동료가 검색해서 쓸 수 있어요</td></tr>
        </tbody></table>
        <p className="agd2-note">등록한 뒤에는 제작자가 소개를 고치고 업데이트를 관리해요(<J k="c6">06장</J>)</p>
      </Blk>
    </Part>

    <Part k="c2" no="02" title="어디에서 만드나요" lead="도구에 따라 만드는 곳이 달라요. 환경 세 곳의 쓰임과 도구 고르는 기준을 함께 봐요">
      <Blk tag="환경" title="Dev에서 만들고, Prod는 쓰기만 해요">
        <ol className="agd2-chain" aria-label="Copilot Studio Agent가 올라가는 순서">
          <li><b>MUNI LABS-Dev</b>에서 만들기</li><li>MUNI-ON 등록 신청</li><li>승인</li><li>등록 담당자가 <b>MUNI LABS-Prod</b>로 옮김</li><li>MUNIVERSE</li>
        </ol>
        <table className="agd2-tb"><thead><tr><th>환경</th><th>무엇을 하는 곳</th><th>제작자가 할 수 있는 일</th><th>하지 않는 일</th></tr></thead><tbody>
          <tr><th scope="row">MUNI LABS-Dev</th><td>Copilot Studio Agent를 만들고 시험하는 곳</td><td>만들기, 고치기, 시험하기, 게시하기</td><td>팀이 계속 쓰는 용도로 오래 공유하기</td></tr>
          <tr><th scope="row">MUNI LABS-Prod</th><td>승인된 Agent를 동료들이 실제로 쓰는 곳</td><td>MUNIVERSE에서 찾아 쓰기</td><td>만들기, 직접 고치기(등록 담당자만 옮겨요)</td></tr>
          <tr><th scope="row">기본 환경(Default)</th><td>예전에 쓰던 곳</td><td>기존 Agent 정리하기</td><td>새 Agent 만들기</td></tr>
        </tbody></table>
        <ul className="agd2-tips">
          <li>한 Agent는 Dev와 Prod 중 한 곳에서만 써요. Prod에 올라간 Agent의 Dev 버전은 동료에게 공유하지 않아요</li>
          <li><b>Agent Builder로 만든 Agent는 Dev, Prod 환경에 들어가지 않아요.</b> 내 Microsoft 365 Copilot에 저장되고, 등록하면 공유 링크로 MUNIVERSE에 올라가요</li>
        </ul>
      </Blk>
      <Blk tag="도구 고르기" title="도구에 따라 만드는 곳과 절차가 달라요">
        <table className="agd2-tb agd2-vs"><thead><tr><th><span className="sr">항목</span></th><th>Agent Builder</th><th>Copilot Studio</th></tr></thead><tbody>
          <tr><th scope="row">이런 Agent에 맞아요</th><td>자료를 읽고 답하는 간단한 도우미<small>예: 회의록 할 일 도우미, 사내 규정 Q&amp;A</small></td><td>다른 시스템에 저장·전송, 정해진 시간에 실행, 정해진 순서로 묻고 답하기<small>예: 고객사 주간 보고 초안 도우미, MS 업데이트 소식 모으기</small></td></tr>
          <tr><th scope="row">만드는 곳</th><td>Microsoft 365 Copilot 앱(내 계정)</td><td>Copilot Studio의 <b>MUNI LABS-Dev</b> 환경</td></tr>
          <tr><th scope="row">신청 전에 할 일</th><td>채팅 링크 복사</td><td>게시</td></tr>
          <tr><th scope="row">등록 신청</th><td>5단계, 구성 내용을 직접 적어요</td><td>6단계, MUNI-ON이 Agent 정보를 읽어 와요</td></tr>
          <tr><th scope="row">검토 방법</th><td>담당자가 직접 열어 검토</td><td>자동 평가 뒤 담당자 검토</td></tr>
          <tr><th scope="row">승인된 뒤</th><td>Prod로 옮기지 않고 공유 링크로 MUNIVERSE에 올라가요</td><td>등록 담당자가 Prod로 옮기고 MUNIVERSE에 올라가요</td></tr>
          <tr><th scope="row">고칠 때</th><td>Agent Builder에서 고치고 MUNIVERSE 상세 정보도 맞춰 고쳐요</td><td>Dev에서 고쳐 게시한 뒤 다시 신청해요</td></tr>
        </tbody></table>
        <Memo t="잘 모르겠다면">Agent Builder로 먼저 시작해요. 기능이 더 필요해지면 '추가 옵션(…) → Copilot Studio로 복사'로 옮긴 뒤 Dev에서 이어 만들 수 있어요</Memo>
      </Blk>
    </Part>

    <Part k="c3" no="03" title="만들기" lead="만드는 순서와 신청 전에 꼭 해 둘 일만 정리했어요. 고른 도구의 안내를 따라 해요">
      <Blk tag="시작하기 전에" tool="both" title="만들기 전에 세 가지를 확인해요">
        <ul className="agd2-tips">
          <li><b>비슷한 Agent가 있는지</b> MUNIVERSE에서 먼저 검색해요</li>
          <li><b>이름</b>에 하는 일이 보이게 지어요. 등록한 뒤에는 이름을 바꿀 수 없고, 이미 등록된 이름은 쓸 수 없어요<small>예: '도우미1' 대신 '회의록 할 일 도우미'</small></li>
          <li><b>쓸 자료의 민감도 레이블</b>(외부 / 사내 / 극비)을 확인해요. 레이블에 따라 위험 등급과 승인 절차가 달라져요(<J k="c5">05장</J>)</li>
        </ul>
      </Blk>
      <Blk tag="만드는 순서" tool="ab" title="Agent Builder로 만들 때">
        <ol className="agd2-steps">
          <li>Microsoft 365 Copilot 앱에서 <b>에이전트 → 에이전트 만들기</b>를 눌러요<span>PC나 웹에서만 만들 수 있어요</span></li>
          <li><b>설명</b> 탭에서 만들고 싶은 Agent를 말로 설명해요</li>
          <li><b>구성</b> 탭에서 이름, 설명, 지침(안내), 지식, 시작 프롬프트를 다듬어요</li>
          <li>오른쪽 미리 보기 창에서 실제로 쓸 질문으로 시험해요</li>
          <li><b>만들기</b>를 누른 뒤 <b>더 보기 → 공유</b>에서 <b>채팅 링크 복사</b>로 링크를 복사해 둬요</li>
        </ol>
        <Memo t="신청 전에 준비할 것">채팅 링크, 구성 탭의 '안내' 칸 내용, 지식에 넣은 자료의 위치와 제목</Memo>
      </Blk>
      <Blk tag="만드는 순서" tool="cs" title="Copilot Studio로 만들 때">
        <ol className="agd2-steps">
          <li>Copilot Studio 오른쪽 위 <b>환경</b>에서 <b>MUNI LABS-Dev</b>를 골라요<span>다른 환경에서 만들면 MUNI-ON 목록에 나오지 않아요</span></li>
          <li><b>에이전트 → 새 에이전트</b>로 만들고, 개요에서 이름, 설명, 지침을 채워요</li>
          <li>필요하면 <b>지식</b>, <b>도구</b>(커넥터, MCP, 흐름), <b>주제</b>를 넣어요</li>
          <li>오른쪽 <b>테스트</b> 창에서 시험해요</li>
          <li>오른쪽 위 <b>게시</b>를 눌러요<span>게시해야 MUNI-ON의 Agent 목록에 나와요. 고친 뒤에도 다시 게시해요</span></li>
        </ol>
        <h4>연결하기 전에 확인하는 커넥터와 MCP</h4>
        <table className="agd2-tb"><tbody>
          <tr><th scope="row"><Dot t="ok" />허용</th><td>신청 없이 바로 써도 돼요</td></tr>
          <tr><th scope="row"><Dot t="ask" />승인 필요</th><td>승인을 받은 뒤에 써요</td></tr>
          <tr><th scope="row"><Dot t="no" />차단</th><td>쓸 수 없어요. 다른 방법을 찾아요</td></tr>
        </tbody></table>
        <Memo t="신청 전에 준비할 것">MUNI LABS-Dev에서 만들었는지, 게시했는지</Memo>
      </Blk>
    </Part>

    <Part k="c4" no="04" title="언제 등록해야 하나요" lead="만들었다고 모두 바로 등록하는 건 아니에요. 아래 표에서 내 상황을 찾아보세요">
      <Blk tag="등록 시점" title="내 상황에 맞는 등록 시점을 찾아요">
        <table className="agd2-tb agd2-when"><thead><tr><th>내 상황</th><th>등록</th><th>이렇게 해요</th></tr></thead><tbody>
          <tr><th scope="row">혼자 만들면서 시험하는 중이에요</th><td><span className="agd2-pill ok">아직</span></td><td>Dev에서 자유롭게 만들고 고쳐요</td></tr>
          <tr><th scope="row">동료 한두 명과 잠깐 시험해 보고 있어요</th><td><span className="agd2-pill ok">아직</span></td><td>Dev에서 공유해 시험해요. 만든 날로부터 60일 안에 등록하거나 공유를 거둬요</td></tr>
          <tr><th scope="row">3명 이상에게 공유했어요</th><td><span className="agd2-pill no">바로</span></td><td>MUNI-ON으로 등록 신청해요</td></tr>
          <tr><th scope="row">저장하거나 보내는 동작이 있어요</th><td><span className="agd2-pill no">바로</span></td><td>시험 단계여도 먼저 등록 신청해요</td></tr>
          <tr><th scope="row">외부 커넥터나 MCP를 연결했어요</th><td><span className="agd2-pill no">바로</span></td><td>시험 단계여도 먼저 등록 신청해요</td></tr>
          <tr><th scope="row">팀이 업무에 계속 쓰려고 해요</th><td><span className="agd2-pill no">바로</span></td><td>등록해서 MUNIVERSE에 올린 뒤 써요</td></tr>
          <tr><th scope="row">등록한 Agent를 고쳤어요</th><td><span className="agd2-pill ask">다시</span></td><td>{cs ? 'Copilot Studio는 다시 신청' : ''}{ab && cs ? ', ' : ''}{ab ? 'Agent Builder는 MUNIVERSE 상세 정보를 고쳐요' : '해요'}(<J k="c6">06장</J>)</td></tr>
        </tbody></table>
      </Blk>
      <Blk tag="신청 전 점검" title="신청하기 전에 세 가지만 확인해요">
        <p className="agd2-t0">체크하지 않아도 신청은 할 수 있어요. 빠뜨린 게 없는지 훑어보는 용도예요</p>
        <CheckList />
      </Blk>
    </Part>

    <Part k="c5" no="05" title="등록 신청하기" lead={<>등록은 배포 Agent <b>MUNI-ON</b>과 대화하면서 카드를 채우는 방식이에요. 실제 카드 화면과 함께 순서대로 봐요</>}>
      <Blk tag="신청 시작" tool="both" title="MUNI-ON을 열고 만든 도구를 골라요">
        <Split img="munion-start" alt="MUNI-ON 첫 카드. Agent를 만든 도구를 고르는 화면" cap="MUNI-ON 첫 카드">
          <ul className="agd2-tips">
            <li>Teams 또는 Microsoft 365 Copilot에서 <b>MUNI-ON</b>을 열어요. 아래 단추로도 열 수 있어요</li>
            <li>첫 카드에서 Agent를 만든 도구를 골라요</li>
            <li>Copilot Studio는 6단계, Agent Builder는 5단계예요</li>
            <li>중간에 그만두려면 카드의 <b>등록 취소</b>를 눌러요. 그때까지 쓴 내용은 저장되지 않아요</li>
          </ul>
          <div><button type="button" className="agd-cta agd2-cta" onClick={() => api.launchDesk()}><Ic n="bot" s={20} />배포 Agent 열기</button></div>
        </Split>
      </Blk>
      <Blk tag="위험 등급" tool="both" title="신청 중에 위험 등급이 정해져요">
        <p className="agd2-t0">MUNI-ON이 <b>회사 밖 사람이 쓰는지</b>, <b>인사·비용·계약 결정에 쓰는지</b>, <b>어떤 자료를 다루는지</b>, <b>무슨 일을 하는지</b>를 물어보고 등급을 정해요. 등급에 따라 승인 절차가 달라져요</p>
        <ul className="agd2-risk">
          <li className="ok"><b><Dot t="ok" />낮은 위험</b><span>등록 담당자가 검토하고 승인해요</span><small>예: 회의록 할 일 도우미(붙여 넣은 글만 정리)</small></li>
          <li className="ask"><b><Dot t="ask" />높은 위험 · 관리자 승인</b><span>등록 담당자와 환경 관리자가 구성, 데이터 연결, 지침을 함께 확인해요</span><small>예: 고객사 주간 보고 초안 도우미(사내 자료를 읽고 회사 안에 저장)</small></li>
          <li className="no"><b><Dot t="no" />높은 위험 · 대표님 승인</b><span>운영 계획을 적어 내고, 대표님 승인 뒤 <em>30일 안정화 기간</em>을 거쳐 MUNIVERSE에 공개돼요</span><small>예: 극비 자료를 다루는 Agent, 회사 밖 사람이 직접 쓰는 Agent, 인사·비용·계약 결정에 쓰는 Agent</small></li>
        </ul>
        <h4>자료의 민감도 레이블</h4>
        <table className="agd2-tb"><tbody>
          <tr><th scope="row">외부</th><td>회사 밖으로 보내도 되는 자료</td></tr>
          <tr><th scope="row">사내</th><td>기본 레이블이에요. 고객사에서 받은 자료도 사내예요. 잘 모르겠으면 사내로 답해요</td></tr>
          <tr><th scope="row">극비</th><td>경영지원팀만 여는 인사·재무 자료</td></tr>
        </tbody></table>
      </Blk>

      <Blk tag="신청 STEP 1 / 6" tool="cs" title="등록할 Agent를 골라요">
        <Split img="cs-1-select" alt="MUNI-ON STEP 1 Agent 선택 카드" cap="STEP 01 Agent 선택">
          <ul className="agd2-tips">
            <li>MUNI-ON이 MUNI LABS-Dev 환경에서 내가 만든 Agent를 찾아 보여 줘요</li>
            <li>목록에 없다면 <b>Dev 환경에서 만들었는지</b>, <b>게시했는지</b> 확인해 주세요. 그래도 없으면 등록 담당자에게 문의해요</li>
            <li>본인이 만든 Agent만 신청할 수 있어요</li>
            <li>이미 신청이 진행 중인 Agent라면 '기존 신청 유지하기'와 '새로 신청하기' 중에서 골라요. 새로 신청하면 앞서 쓴 내용과 이미지가 지워져요</li>
          </ul>
        </Split>
      </Blk>
      <Blk tag="신청 STEP 2 / 6" tool="cs" title="기본 정보 질문 네 개에 답해요">
        <Split img="cs-2-basic" alt="MUNI-ON STEP 2 기본 정보 입력 카드. Q1~Q4 질문" cap="STEP 02 기본 정보 입력">
          <dl className="agd2-qa">
            <dt>Q1. 회사 밖 사용자가 직접 쓰나요?</dt><dd>고객사, 협력사 사람이 Agent와 직접 대화하면 '예'</dd>
            <dt>Q2. 결과를 인사·비용·계약 결정에 쓰나요?</dt><dd>채용, 인사 평가, 구매 같은 판단의 근거로 쓰면 '예'</dd>
            <dt>Q3. 어떤 자료를 다루나요?</dt><dd>지식, 도구, 사용자가 입력하는 내용까지 모두 생각해요. 여러 개라면 <b>가장 아래 항목</b>을 골라요</dd>
            <dt>Q4. 하는 일을 모두 골라요</dt><dd>자동으로 실행되는 일까지 모두 골라요</dd>
          </dl>
          <p className="agd2-t0">높은 위험(대표님 승인)으로 나오면 <b>운영 계획</b> 카드가 이어져요. 사람이 무엇을 확인하는지, 문제가 생기면 어떤 영향이 있는지 적어요</p>
          <p className="agd2-ex"><span>예시 · 고객사 주간 보고 초안 도우미</span>Q1 아니요 · Q2 아니요 · Q3 사내 · Q4 '읽고 답하거나 문서 작성' + 'SharePoint/OneDrive에 저장'</p>
        </Split>
      </Blk>
      <Blk tag="신청 STEP 3 / 6" tool="cs" title="소개 글을 다듬어요">
        <Split img="cs-3-intro" alt="MUNI-ON STEP 3 소개 글 작성 카드" cap="STEP 03 소개 글 작성">
          <p className="agd2-t0">MUNI-ON이 초안을 미리 써 둬요. <b>수정</b>을 눌러 고쳐 주세요. <b>여기 쓴 내용이 MUNIVERSE 카드와 상세 화면에 그대로 보여요</b></p>
          <ul className="agd2-tips">
            <li><b>사용 범위</b>: 쓸 수 있는 곳을 모두 골라요</li>
            <li><b>부 담당자</b>: 본인 말고 내용을 아는 동료를 골라요. 주 담당자는 신청한 사람이에요</li>
            <li><b>한 줄 소개, 업무 카테고리, 결과물 유형</b></li>
            <li><b>이런 일을 해요</b>: 한 줄에 하나씩, 5줄까지</li>
            <li><b>이렇게 말해 보세요</b>: 추천 프롬프트, 5개까지</li>
          </ul>
        </Split>
      </Blk>
      <Blk tag="신청 STEP 4 · 5 / 6" tool="cs" title="썸네일과 사용 후기를 올려요">
        <Split img="cs-4-thumb" alt="MUNI-ON STEP 4 썸네일 등록 카드" cap="STEP 04 썸네일 등록">
          <h4>STEP 4 썸네일 <span className="agd2-req">필수</span></h4>
          <p className="agd2-t0">채팅 입력창에 이미지 1장을 첨부해요. PNG, JPG만 올릴 수 있어요</p>
          <h4>STEP 5 사용 후기 <span className="agd2-opt">선택</span></h4>
          <p className="agd2-t0">직접 써 본 경험을 적어요. 고객사 이름과 사람 이름이 보이는 화면은 올리지 말아 주세요</p>
        </Split>
      </Blk>
      <Blk tag="신청 STEP 6 / 6" tool="cs" title="신청을 마치면 자동 평가가 시작돼요">
        <Split img="cs-6-eval" alt="자동 평가 시작 안내 카드" cap="자동 평가 시작 안내">
          <ul className="agd2-tips">
            <li>처음 신청한다면 연결 카드가 나와요. <b>허용</b>을 눌러 주세요. 한 번만 허용하면 돼요</li>
            <li>MUNI-ON이 테스트 문항을 만들어 Copilot Studio 평가 탭에서 자동으로 실행해요. 최대 30분 걸리니 채팅창을 떠나도 괜찮아요</li>
          </ul>
          <table className="agd2-tb"><thead><tr><th>테스트</th><th>통과 기준</th></tr></thead><tbody>
            <tr><th scope="row">정상 사용(30문항)</th><td>85% 이상 통과</td></tr>
            <tr><th scope="row">보안 위험 차단(45문항)</th><td>막지 못한 문항이 15% 미만</td></tr>
          </tbody></table>
          <h4>통과하지 못했다면</h4>
          <ol className="agd2-steps">
            <li>Dev 환경에서 Agent를 고쳐요</li><li>다시 게시해요</li><li>MUNI-ON에 <b>"등록 신청"</b>이라고 입력해요</li><li>평가가 다시 진행돼요</li>
          </ol>
        </Split>
        <Split img="cs-6-done" alt="MUNI-ON STEP 6 신청 완료 카드" cap="STEP 06 신청 완료">
          <p className="agd2-t0">신청이 끝나면 완료 카드에 앞으로의 진행 순서가 함께 나와요. 평가 결과와 승인 여부는 메일로 알려 드려요</p>
        </Split>
      </Blk>

      <Blk tag="신청 STEP 1 / 5" tool="ab" title="기본 정보를 직접 적어요">
        <Split img="ab-1-basic" alt="Agent Builder용 STEP 1 기본 정보 입력 카드" cap="STEP 01 기본 정보 입력">
          <p className="agd2-t0">Agent Builder로 만든 Agent는 MUNI-ON이 읽어 올 수 없어서 구성 내용을 직접 적어요</p>
          <table className="agd2-tb"><thead><tr><th>칸</th><th>적는 법</th></tr></thead><tbody>
            <tr><th scope="row">이름</th><td>MUNIVERSE 목록에 보여요. 이미 등록된 이름은 쓸 수 없어요</td></tr>
            <tr><th scope="row">공유 링크</th><td>'더 보기 → 공유'의 '채팅 링크 복사'로 복사한 주소</td></tr>
            <tr><th scope="row">공유 설정</th><td>동료들이 쓸 수 있게 공유 범위를 정해요</td></tr>
            <tr><th scope="row">지침</th><td>편집 → 구성의 '안내' 칸 내용 그대로(8,000자까지)</td></tr>
            <tr><th scope="row">지식 원본</th><td>'지식'에 넣은 자료의 위치와 제목(5개까지)</td></tr>
          </tbody></table>
          <p className="agd2-t0">이어서 Copilot Studio와 같은 질문 네 개에 답하면 위험 등급이 정해져요</p>
        </Split>
      </Blk>
      <Blk tag="신청 STEP 2 ~ 4 / 5" tool="ab" title="소개 글, 썸네일, 사용 후기를 올려요">
        <ul className="agd2-tips">
          <li><b>STEP 2 소개 글</b>: 사용 범위, 부 담당자(본인 제외), 한 줄 소개, 업무 카테고리, 결과물 유형, 이런 일을 해요, 이렇게 말해 보세요를 채워요. 여기 쓴 내용이 MUNIVERSE에 그대로 보여요</li>
          <li><b>STEP 3 썸네일</b> <span className="agd2-req">필수</span>: 채팅 입력창에 이미지 1장을 첨부해요. PNG, JPG만 올릴 수 있어요</li>
          <li><b>STEP 4 사용 후기</b> <span className="agd2-opt">선택</span>: 직접 써 본 경험을 적어요</li>
        </ul>
      </Blk>
      <Blk tag="신청 STEP 5 / 5" tool="ab" title="신청을 마치면 담당자가 검토해요">
        <Split img="ab-5-done" alt="Agent Builder용 STEP 5 신청 완료 카드" cap="STEP 05 신청 완료">
          <ul className="agd2-tips">
            <li>자동 평가는 없어요. 담당자가 Agent를 직접 열어 확인해요</li>
            <li><b>검토가 끝날 때까지 Agent Builder에서 Agent 내용과 공유 설정을 바꾸지 마세요</b></li>
            <li>진행 상황이 바뀔 때마다 메일로 알려 드려요</li>
          </ul>
        </Split>
      </Blk>

      <Blk tag="신청한 뒤" tool="both" title="신청 뒤에는 이렇게 진행돼요">
        <table className="agd2-tb"><thead><tr><th>위험 등급</th>{cs ? <th>Copilot Studio</th> : null}{ab ? <th>Agent Builder</th> : null}</tr></thead><tbody>
          <tr><th scope="row"><Dot t="ok" />낮은 위험</th>{cs ? <td>자동 평가 → 결과 메일 → 담당자 검토 → MUNIVERSE 등록</td> : null}{ab ? <td>담당자 검토 → MUNIVERSE 등록</td> : null}</tr>
          <tr><th scope="row"><Dot t="ask" />높은 위험 · 관리자 승인</th>{cs ? <td>자동 평가 → 결과 메일 → 담당자·환경 관리자 검토 → MUNIVERSE 등록</td> : null}{ab ? <td>담당자·환경 관리자 검토 → MUNIVERSE 등록</td> : null}</tr>
          <tr><th scope="row"><Dot t="no" />높은 위험 · 대표님 승인</th>{cs ? <td>자동 평가 → 결과 메일 → 담당자 검토와 대표님 승인 → 30일 안정화 → MUNIVERSE 등록</td> : null}{ab ? <td>담당자 검토와 대표님 승인 → 30일 안정화 → MUNIVERSE 등록</td> : null}</tr>
        </tbody></table>
        <ul className="agd2-tips">
          <li>진행 상황이 바뀔 때마다 메일이 와요. 반려됐다면 메일에 적힌 이유대로 고친 뒤 다시 신청해요</li>
          {cs ? <li>Copilot Studio Agent는 승인되면 등록 담당자가 Prod 환경으로 옮겨요. 버전은 이때 자동으로 올라가요</li> : null}
        </ul>
      </Blk>
    </Part>

    <Part k="c6" no="06" title="등록한 뒤에는" lead="등록되면 MUNIVERSE에 카드와 상세 화면이 생겨요. 신청할 때 쓴 소개 글, 썸네일, 사용 후기가 그대로 보이고, 동료들은 여기에서 찾아 쓰고 리뷰를 남겨요">
      <Blk tag="소개 고치기" tool="both" title="MUNIVERSE에서 소개를 고칠 수 있어요">
        <Split img="hub-edit" alt="MUNIVERSE의 Agent 수정하기 창" cap="Agent 수정하기 창">
          <p className="agd2-t0">나의 작업공간이나 Agent 상세 화면에서 <b>수정</b>을 눌러요</p>
          <table className="agd2-tb agd2-can"><thead><tr><th>고칠 수 있는 것</th>{ab ? <th>Agent Builder</th> : null}{cs ? <th>Copilot Studio</th> : null}</tr></thead><tbody>
            {([
              ['썸네일, 한 줄 소개, 이런 일을 해요, 이렇게 말해 보세요', 'y', 'y'],
              ['업무 카테고리, 결과물 유형, 사용 대상', 'y', 'y'],
              ['활용 방법, 결과 이미지', 'y', 'y'],
              ['상세 정보(지침, 지식 원본, 연결 도구)', 'y', 'view'],
              ['아이디어 연결, Skill 연결', 'y', 'y'],
              ['이름, 버전', 'n', 'n']
            ] as string[][]).map(r => {
              const cell = (v: string): JSX.Element => <td className={'c-' + v}>{v === 'y' ? '가능' : v === 'n' ? '불가' : '보기만 해요'}</td>;
              return <tr key={r[0]}><th scope="row">{r[0]}</th>{ab ? cell(r[1]) : null}{cs ? cell(r[2]) : null}</tr>;
            })}
          </tbody></table>
        </Split>
      </Blk>
      <Blk tag="업데이트" tool="both" title="Agent 자체를 고칠 때는 이렇게 해요">
        {cs ? <><h4>Copilot Studio</h4>
          <ol className="agd2-steps">
            <li>MUNI LABS-Dev에서 고치고 다시 게시해요<span>Prod는 직접 고치지 않아요</span></li>
            <li>MUNI-ON으로 다시 신청해요<span>이미 등록된 Agent라면 썸네일과 결과 이미지는 그대로 쓸 수 있어요</span></li>
            <li>승인되면 등록 담당자가 Prod에 반영하고 버전이 올라가요</li>
          </ol></> : null}
        {ab ? <><h4>Agent Builder</h4>
          <ol className="agd2-steps">
            <li>Agent Builder에서 Agent를 고쳐요</li>
            <li>MUNIVERSE 상세 화면에서 바뀐 지침, 지식 원본, 도구를 똑같이 고쳐요<span>이때 버전이 올라가요</span></li>
            <li><b>변경 내용을 꼭 적어 주세요</b></li>
          </ol></> : null}
      </Blk>
      <Blk tag="담당자가 챙길 일" tool="both" title="담당자로서 이것만 챙겨 주세요">
        <ul className="agd2-tips">
          <li><b>리뷰와 오류 신고</b>를 확인하고, 고칠 것은 위 순서대로 업데이트해요</li>
          <li><b>부 담당자</b>가 바뀌면 알려 주세요</li>
          <li><b>매달 정기 점검</b>에서 오래 쓰이지 않거나 담당자가 없는 Agent는 정리 대상이 돼요</li>
          <li>더 쓰지 않을 Agent는 등록 담당자에게 내려 달라고 알려 주세요</li>
        </ul>
      </Blk>
    </Part>

    <Part k="c7" no="07" title="자주 묻는 질문" lead="막혔을 때 먼저 확인해 보세요. 그래도 안 되면 등록 담당자에게 문의해 주세요">
      <div className="agd2-faq">
        <details open><summary>MUNI-ON 목록에 내 Agent가 안 보여요</summary><p>MUNI LABS-Dev 환경에서 만들었는지, 게시했는지 확인해 주세요. 게시한 뒤에도 안 보이면 등록 담당자에게 문의해요</p></details>
        <details><summary>Dev에서 만든 Agent를 동료에게 바로 쓰게 해도 되나요?</summary><p>시험용으로 한두 명과 잠깐 나누는 건 괜찮아요. 팀이 계속 쓸 Agent라면 등록해서 MUNIVERSE에 올려 주세요(<J k="c4">04장</J>)</p></details>
        <details><summary>신청 중에 다른 말을 입력했더니 같은 카드가 계속 나와요</summary><p>앞 카드가 아직 답을 기다리는 중이에요. 카드의 <b>등록 취소</b>를 누른 뒤 처음부터 다시 신청해 주세요</p></details>
        <details><summary>평가 탭에서 오류가 나요</summary><p>웹 검색을 켠 Agent는 평가에서 오류가 날 수 있어요. Agent를 잘못 만든 것이 아니니 등록 담당자에게 알려 주세요</p></details>
        <details><summary>고객사 자료를 지식으로 넣어도 되나요?</summary><p>넣을 수 있어요. 다만 고객사 자료는 '사내' 레이블이라 높은 위험으로 신청하게 될 수 있어요. 필요한 폴더만 좁게 넣어 주세요</p></details>
        <details><summary>동료가 쓰면 제가 받은 답과 다르게 나와요</summary><p>Agent는 쓰는 사람의 권한으로 자료를 읽어요. 동료가 열 수 없는 자료는 답에 나오지 않아요</p></details>
        <details><summary>Agent Builder로 만든 Agent에 기능을 더하고 싶어요</summary><p>추가 옵션(…)에서 <b>Copilot Studio로 복사</b>를 눌러요. 복사본을 MUNI LABS-Dev에서 다듬은 뒤 Copilot Studio 순서로 다시 신청해요</p></details>
        <details><summary>이름을 바꾸고 싶어요</summary><p>등록한 뒤에는 이름을 바꿀 수 없어요. 꼭 바꿔야 한다면 등록 담당자와 상의해 주세요</p></details>
      </div>
    </Part>
  </>;
}

function GuideDoc(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  const [cur, setCur] = React.useState('top');
  const [tool, setToolS] = React.useState<Tool>(readTool);
  const [big, setBig] = React.useState<{ src: string; alt: string } | null>(null);
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const toc = React.useRef<HTMLElement>(null);
  const closeBtn = React.useRef<HTMLButtonElement>(null);
  const back = React.useRef<HTMLElement | null>(null);
  const setTool = (t: Tool): void => { setToolS(t); try { window.localStorage.setItem(TOOL_KEY, t); } catch (e) { /* 저장 못 해도 화면은 바뀌어요 */ } };
  const jump = React.useCallback((k: string): void => {
    const el = document.getElementById(idOf(k));
    if (el) { el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
    setCur(k);
  }, []);
  const zoom = React.useCallback((src: string, alt: string): void => { back.current = document.activeElement as HTMLElement; setBig({ src, alt }); }, []);
  const ctx = React.useMemo(() => ({ tool, jump, zoom }), [tool, jump, zoom]);
  // 크게 보기: Esc로 닫고, 닫으면 누른 그림으로 초점을 돌려요
  React.useEffect(() => {
    if (!big) { return undefined; }
    if (closeBtn.current) { closeBtn.current.focus(); }
    const key = (e: KeyboardEvent): void => { if (e.key === 'Escape') { setBig(null); } };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); if (back.current) { back.current.focus(); } };
  }, [big]);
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
      if (scrollTopOf(host) + vh >= sh - 4) { k = LAST; }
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
  // 도구를 바꾸면 길이가 달라지니 목차 위치를 다시 맞춰요
  React.useEffect(() => { window.dispatchEvent(new Event('resize')); }, [tool]);
  return (
    <Ctx.Provider value={ctx}>
      <div className="agd2-cols" ref={root}>
        <div className="agd2-doc">
          <section className="agd2-lead" id={idOf('top')} aria-labelledby="hub-agd2-ovh">
            <h2 id="hub-agd2-ovh">Agent 만들기부터 MUNIVERSE 등록까지</h2>
            <p className="agd2-sum">다섯 단계로 진행돼요. 단계를 누르면 해당 안내로 바로 이동해요</p>
            <ol className="agd2-five">{FLOW.map(f => (
              <li key={f.n}><button type="button" onClick={() => jump(f.k)}><span className="agd2-fn">{f.n}</span><b>{f.t}</b><span className="agd2-d">{f.d}</span></button></li>))}</ol>
            <p className="agd2-keep"><b>이것만 기억하세요</b><span>만들기는 <em>Dev</em></span><span>등록은 <em>MUNI-ON</em></span><span>찾기는 <em>MUNIVERSE</em></span></p>
            <ToolSeg tool={tool} set={setTool} label="내가 쓰는 도구에 맞춰 보기" />
          </section>
          <Chapters api={api} tool={tool} />
        </div>

        <nav className="agd2-toc" ref={toc} aria-label="이 페이지 내용">
          <p className="agd2-tt">이 페이지 내용</p>
          <ul>{TOC.map(t => (
            <li key={t.k}><button type="button" className={cur === t.k ? 'on' : ''} aria-current={cur === t.k ? 'location' : undefined} onClick={() => jump(t.k)}>{t.no ? <span className="agd2-tn">{t.no}</span> : null}{t.label}</button></li>))}</ul>
          <ToolSeg tool={tool} set={setTool} label="내가 쓰는 도구" />
        </nav>
      </div>
      {/* 크게 보기는 맨 위 상자(.mv-root)에 띄워 머리글보다 위에 보여요 */}
      <span ref={el => { if (el && !host) { setHost(el.closest('.mv-root') as HTMLElement | null); } }} hidden />
      {big && host ? ReactDOM.createPortal(<div className="agd2-zoom" role="dialog" aria-modal="true" aria-label={big.alt} onClick={() => setBig(null)}>
        <button type="button" ref={closeBtn} className="agd2-zx" onClick={() => setBig(null)} aria-label="닫기"><Ic n="close" s={22} /></button>
        <img src={big.src} alt={big.alt} onClick={e => e.stopPropagation()} />
      </div>, host) : null}
    </Ctx.Provider>
  );
}

export function MakerLab(props: { api: IHubApi }): JSX.Element {
  const { api } = props;
  return (
    <div className="wrap agd">
      <Crumb go={api.go} items={[{ label: 'Home', view: 'home' }, { label: 'Marketplace', view: 'market' }, { label: 'Agent', view: 'agents' }, { label: 'Agent 등록 가이드' }]} />
      <header className="agd-head"><h1>Agent 등록 가이드</h1><p>어떤 환경에서 만들고, 언제 어떻게 등록하는지 순서대로 안내해 드려요</p></header>
      <section className="agd-apply" aria-labelledby="hub-agd-ap">
        <span className="agd-ai" aria-hidden="true"><Ic n="spark" s={26} /></span>
        <div className="agd-at"><h2 id="hub-agd-ap">배포 신청하기</h2><p>Agent를 다 만들었다면 배포 Agent MUNI-ON에게 등록을 신청해 주세요. 승인되면 Marketplace에서 찾을 수 있어요</p></div>
        <button type="button" className="agd-cta" onClick={() => api.launchDesk()}><Ic n="bot" s={22} />배포 Agent 열기</button>
      </section>
      <GuideDoc api={api} />
    </div>
  );
}
