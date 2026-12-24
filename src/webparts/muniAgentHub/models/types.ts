/* MUNI AI Hub 데이터 모델
   SharePoint 목록 항목을 화면에서 쓰기 좋은 형태로 바꾼 것입니다.
   목록 열 이름(내부 이름)은 README의 'SharePoint 목록'과 같습니다. */

export type AgentTool = 'Copilot Studio' | 'Agent Builder';
/** 좋아요 = Agent·Skill·HTML에서는 즐겨찾기(♡, 이 브라우저에 저장), 아이디어에서는 공감(HubIdeas 평점 설정의 좋아요).
    리뷰 = 기본 별 등급(+ 항목 댓글), 댓글 = HubIdeas 항목 댓글, 만들래요 = HubIdeas 함께 만드는 사람 열, 시작 = HubIdeas 시작일 */
export type ReactionKind = '좋아요' | '리뷰' | '댓글' | '만들래요' | '시작';
export type TargetType = 'Agent' | 'Skill' | 'Html' | 'Idea';
export type SolutionKind = 'agent' | 'skill' | 'html';

/** 화면: 목록 화면 + 상세 화면(id 필요) */
export type HubView =
  | 'home' | 'market' | 'agents' | 'skills' | 'htools' | 'ideas' | 'cases' | 'maker' | 'search' | 'me' | 'badges'
  | 'agent' | 'skill' | 'htool' | 'idea' | 'case';

export interface IPerson {
  id: number;
  name: string;
  email: string;
}

/** AgentList 목록의 대표 행 중 운영 중인 Agent (Hub는 읽기만) */
export interface IAgent {
  id: number;
  title: string;
  summary: string;
  tool: string;
  /** 업무 분야(TaskArea, 여러 개)를 ' · '로 이은 것 (화면 표시용) */
  workType: string;
  workTypes: string[];
  scopes: string[];
  /** 결과물 형태(Output, 여러 개)를 ' · '로 이은 것 (화면 표시용) */
  output: string;
  outputs: string[];
  outputNote: string;
  /** 이런 일을 해요 (한 줄에 하나) */
  does: string[];
  /** 추천 프롬프트 (한 줄에 프롬프트 하나) */
  prompts: string[];
  makerNote: string;
  instructions: string;
  /** 사용 대상 (Config.audience) */
  audience: string[];
  /** 사용 모델 (Config.model) */
  model: string[];
  /** 실행 방식 (Config.run: "대화형" 또는 ["대화형", "사용자 요청 시"] → "대화형 (사용자 요청 시)") */
  runMode: string;
  /** [실행 방식, 실행 조건] (Config.run 원래 값) */
  run: string[];
  knowledge: string[];
  actions: string[];
  linkedAgents: string[];
  linkedSkills: string[];
  /** 연결된 Skill의 목록 번호와 이름 (수정 폼에서 고를 때) */
  skillRefs: ILinkRef[];
  version: string;
  /** 가장 최근 업데이트 기록의 내용 */
  changeNote: string;
  /** 업데이트 기록 (Releases JSON, 최신이 먼저) */
  releases: IVersion[];
  /** Teams 링크 (OpenUrl) */
  installLink: string;
  /** 환경 (Prod / Default) */
  env: string;
  /** 운영 상태 (OpsStatus) */
  opsStatus: string;
  /** Hub 조회수 (ViewCount 열. 열이 없으면 undefined) */
  views?: number;
  /** 최근 사용일 (LastUsedOn) */
  lastUsed: string;
  /** 결과 이미지 (첨부 파일 result1.* / result-1.*, result2.* / result-2.*) */
  images: IImage[];
  /** 목록 카드 썸네일 (첨부 파일 thumb.*) */
  thumb?: IImage;
  /** 상세 화면 프로필 (첨부 파일 icon.*, 정사각형). 없으면 썸네일을 씀 */
  icon?: IImage;
  owner?: IPerson;
  sponsor?: IPerson;
  /** 처음 배포일 (없으면 배포 일시, 항목 만든 날) */
  created: string;
  /** 배포 일시 (없으면 항목 수정한 날) */
  modified: string;
  /** 항목을 마지막으로 고친 때 (이미지 주소 뒤에 붙여, 바꾼 이미지가 예전 그림으로 보이지 않게) */
  stamp?: string;
}

export interface IImage {
  /** 1 또는 2 */
  slot: number;
  name: string;
  url: string;
  /** 서버 경로 (사례 첨부 파일만: 글 내용을 읽을 때 써요) */
  ref?: string;
}

/** HubIdeas 목록: 한 줄 아이디어(포스트잇) */
export interface IIdea {
  id: number;
  title: string;
  /** 카테고리 (Category): IDEA_CATS 중 하나. 예전 아이디어는 비어 있을 수 있음 */
  category: string;
  /** 외부에서 스크랩한 아이디어면 원문 주소, 주소 없이 스크랩이면 '외부', 아니면 빈 값 (ScrapSource) */
  source: string;
  /** Client Solutions 솔루션에서 올린 아이디어면 그 사례 · 솔루션 (ScrapSource 열의 case:…) */
  caseRef?: ICaseRef;
  /** 자세한 내용 (선택) */
  detail: string;
  /** 모집 중 / 제작 중 / 완성 / 보관. '만들기 완료'를 누르면 '완성'. 운영 담당자가 '완성'·'보관'으로 바꿔도 그대로 따릅니다. */
  status: string;
  /** 공감(좋아요)한 사람: 목록 평점 설정의 LikedBy */
  likers: IPerson[];
  /** 함께 만드는 사람 (Makers) */
  makers: IPerson[];
  /** 만들기 시작한 날 (StartedOn) */
  startedOn: string;
  /** 진행 책임자 (HubIdeas Lead 사람 열): '만들기 시작'을 누른 사람, 또는 그 사람이 넘겨준 사람. 결과물 연결 · 완성은 이 사람만 해요.
      열이 없거나 비어 있으면(예전 아이디어) 함께 만드는 사람 누구나 */
  lead?: IPerson;
  /** 완성일 (DoneAt) */
  doneAt: string;
  /** 결과물: 주소 또는 Agent·Skill·HTML 이름 (ResultRef) */
  resultRef: string;
  /** 보관일 (ArchivedOn). 운영 담당자가 넣으면 바로 보관됨 */
  archivedOn: string;
  /** 보관 해제한 날. 보관까지 남은 날을 이 날부터 다시 셉니다. */
  revivedOn: string;
  /** 지금 겪는 불편 (Pain) */
  pain: string;
  /** 빈도: 매일 / 매주 / 매월 / 가끔 */
  frequency: string;
  /** 1회 소요 시간(분) */
  minutes?: number;
  author?: IPerson;
  created: string;
  modified: string;
}

export interface INewIdea {
  title: string;
  /** Client Solutions 솔루션에서 올린 아이디어 (ScrapSource 열의 case:…) */
  caseRef?: ICaseRef;
  category?: string;
  source?: string;
  detail?: string;
  pain?: string;
  frequency?: string;
  minutes?: number;
}

/** 아이디어 단계: 공감 모으기 → 만드는 중 → 완성, 또는 보관됨 */
export type IdeaStage = 'live' | 'making' | 'done' | 'archived';

/** 사례의 솔루션. 종류에 따라 상세가 다릅니다 (Agent: 지침·도구·데이터, Skill: 설명·본문, HTML: 설명·화면 구성) */
/** 사례의 솔루션 하나 (HubCases Solutions JSON). Client Solutions 목록은 솔루션 한 줄씩 보여 줍니다. */
export interface ISolution {
  kind: SolutionKind;
  name: string;
  /** 목록 · 상세 머리의 한 줄 설명 (이 솔루션이 하는 일) */
  does?: string;
  /** 활용 방식 (CASE_USES 중 하나) */
  use?: string;
  /** 활용 목적: 이런 상황에서 / 이런 결과로 */
  before?: string;
  after?: string;
  /** 개요(설명) */
  desc?: string;
  /** Agent: 지침 · 연결 도구 및 커넥터 · 지식 원본 · 사용 대상 · 사용 모델 · 실행 방식 · 연결 에이전트 · Skill · 예시 프롬프트 */
  ins?: string;
  tools?: string[];
  data?: string[];
  who?: string[];
  model?: string[];
  /** [실행 방식, 실행 조건] 예: ['자동 실행', '매일 오전 8시'] */
  run?: string[];
  agents?: string[];
  skills?: string[];
  ex?: { t: string; q: string }[];
  /** Skill 본문: 예전 사례만 있어요. 지금은 첨부 파일을 읽어 미리보기로 보여 주고 JSON 에는 넣지 않아요 */
  body?: string;
  /** HTML: 화면 구성 */
  parts?: string[];
  /** 원본 파일 이름: 솔루션이 여러 개인 예전 사례에서 첨부 파일의 주인을 가릴 때만 봐요 (caseFilesOf). 새로 쓰지 않아요 */
  file?: string;
}
/** 사례의 재사용 프롬프트 (Use Case). step = 연결한 After 단계 (0부터, 없으면 -1) */
/** 아이디어가 나온 사례 솔루션 (HubIdeas ScrapSource 열: "case:사례 번호|솔루션 이름") */
export interface ICaseRef { caseId: number; sol: string }
export interface ICasePrompt {
  name: string;
  step: number;
  text: string;
}

/** HubCases 목록 (승인 없이 바로 공개) */
export interface ICase {
  id: number;
  title: string;
  industry: string;
  client: string;
  dept: string;
  period: string;
  solutions: ISolution[];
  /** 항목 첨부 파일 (솔루션 원본 파일) */
  files: IImage[];
  progress: string;
  /** 프로젝트명 (ProjectSummary 열) */
  summary: string;
  /** 대표 효과 (예: 보고서 작성 시간 62% 감소) */
  keyEffect: string;
  /** 대표 효과를 큰 숫자(62% 감소)와 아래 작은 설명(보고서 작성 시간)으로 나눈 것 */
  keyValue: string;
  keyNote: string;
  /** 목록의 사례 이름 아래 한 줄 설명 (After 설명의 첫 문장) */
  oneLine: string;
  /** 문의 담당자 이름 (HubCases Contact) */
  contact: string;
  contactPerson?: IPerson;
  /** 어떻게 측정했나요 */
  how: string;
  /** 재사용 프롬프트 (Use Case 여러 개) */
  prompts: ICasePrompt[];
  /** 업무 변화: 도입 전 / 도입 후를 한두 문장으로 */
  beforeText: string;
  afterText: string;
  /** 적용 포인트 (한 줄에 하나) */
  points: string[];
  area: string;
  /** Copilot 활용 방식 */
  pattern: string;
  products: string[];
  /** 업무 프로세스 단계: 도입 전 / 도입 후 */
  before: string[];
  after: string[];
  /** After 단계 중 AI가 맡는 단계 (0부터, 없으면 -1) */
  aiStep: number;
  /** 시간 · 품질 · 정신적 노력: [도입 전, 도입 후] */
  effects: { label: string; before: string; after: string }[];
  verify: string[];
  prompt: string;
  author?: IPerson;
  created: string;
  /** 목록에 콘텐츠 승인이 켜져 있을 때만 쓰임: 아직 승인 전 (작성자 본인에게만 보임) */
  pending: boolean;
}

/** 사례 올리기 · 고치기 폼 */
export interface INewCase {
  title: string;
  industry: string;
  client: string;
  dept: string;
  period: string;
  project: string;
  area: string;
  pattern: string;
  /** 문의 담당자 이메일 (비우면 올린 사람) */
  contact: string;
  products: string[];
  keyValue: string;
  keyNote: string;
  /** [도입 전, 도입 후] */
  time: [string, string];
  quality: [string, string];
  effort: [string, string];
  beforeText: string;
  afterText: string;
  beforeSteps: string[];
  afterSteps: string[];
  how: string;
  solutions: ISolution[];
  prompts: ICasePrompt[];
  /** 항목에 새로 첨부할 파일 (같은 이름이 있으면 바꿔요) */
  addFiles?: { name: string; data: ArrayBuffer }[];
  /** 폼에서 뺀 첨부 파일 이름 */
  dropFiles?: string[];
}

/** HubContents 목록의 Skill (구분 = Skill): 항목 하나 = Skill 하나, 파일은 첨부 파일 */
export interface ISkill {
  id: number;
  title: string;
  summary: string;
  /** 이럴 때 써요 */
  purpose: string;
  /** 활용 방법 */
  usage: string;
  tools: string[];
  /** 종류 (Category) */
  kind: string;
  /** 사용 범위 (Scope, 여러 개)를 ' · '로 이은 것 */
  scope: string;
  scopes: string[];
  /** 업무 분야 (WorkArea, 여러 개)를 ' · '로 이은 것 */
  area: string;
  areas: string[];
  /** 업데이트 기록(Releases)의 가장 최근 버전 */
  version: string;
  changeNote: string;
  /** 첨부 파일로 저장된 이름 (앞에 붙인 숫자 포함) */
  storedName: string;
  /** 내려받을 때 쓰는 원래 파일 이름 */
  fileName: string;
  /** md · txt · docx */
  ext: string;
  /** 서버 기준 경로 (/sites/…/Lists/HubContents/Attachments/…) */
  fileRef: string;
  /** 브라우저에서 여는 전체 주소 */
  fileUrl: string;
  /** 임시저장본이면 true (Hub 공개 화면에는 나오지 않아요) */
  draft?: boolean;
  /** Skill 파일 전부 (올린 순서). 위의 storedName · fileName · ext · fileRef · fileUrl 은 첫 번째 파일이에요 */
  files: ISkillFile[];
  /** 목록 카드 썸네일 (첨부 파일 thumb.*, 없으면 지침 미리보기) */
  thumb?: IImage;
  icon?: IImage;
  /** '제작자는 이렇게 썼어요' 이미지 (첨부 파일 result1.* · result2.*) */
  images: IImage[];
  author?: IPerson;
  created: string;
  modified: string;
  /** Hub 조회수 (ViewCount 열) */
  views?: number;
}

/** Skill 에 붙은 파일 하나 */
export interface ISkillFile {
  /** 첨부 파일로 저장된 이름 (앞에 붙인 숫자 포함) */
  stored: string;
  /** 원래 파일 이름 */
  name: string;
  ext: string;
  ref: string;
  url: string;
}

export interface INewSkill {
  title: string;
  summary: string;
  purpose: string;
  usage: string;
  tools: string[];
  kind: string;
  scope: string;
  /** 사용 범위 여러 개 (있으면 scope 대신 이것을 저장) */
  scopes?: string[];
  area: string;
  version: string;
  changeNote: string;
  /** 새로 올리는 파일들 (여러 개). md·txt는 text, docx는 data */
  files?: { name: string; text?: string; data?: ArrayBuffer }[];
  /** true: 임시저장 (Hidden · Draft 를 '예'로) · false: 임시저장본을 올리기 (둘 다 '아니요'로) · 없으면 그대로 */
  draft?: boolean;
  /** 고칠 때 남겨 둘 지금 파일 (저장된 이름). 여기에 없는 지금 파일은 지워요. 비워 두면(undefined) 모두 남겨요 */
  keepFiles?: string[];
  /** 새 썸네일 (첨부 파일 thumb.<ext>로 저장) */
  thumb?: INewThumb;
  /** 편집할 때 지금 썸네일을 지움 */
  dropThumb?: boolean;
  /** '제작자는 이렇게 썼어요' 이미지: 새로 넣거나 바꿀 칸 */
  shots?: INewShot[];
  /** 편집할 때 뺄 이미지 칸 (1 · 2) */
  dropShots?: number[];
}

/** Hub에서 고치는 Agent 소개 (AgentList 항목). 이름 · 지침 · 구성 · 버전은 배포 흐름이 관리해서 여기서 고치지 않습니다 */
/** 연결한 항목 하나 (조회 열의 번호와 이름) */
export interface ILinkRef { id: number; title: string }
/** 수정 폼 '상세 정보'에서 바뀐 값만 (Agent Builder로 만든 Agent만 고칠 수 있어요) */
export interface IAgentDetailEdit {
  instructions?: string;
  /** '이름 · 위치' 줄 (Config JSON 의 knowledge) */
  knowledge?: string[];
  /** '이름 · 커넥터' 줄 (Config JSON 의 tools) */
  actions?: string[];
}
export interface IAgentEdit {
  summary: string;
  does: string[];
  prompts: string[];
  makerNote: string;
  /** Agent 구성 정보 (Config JSON 의 audience · model · run 에 저장, 나머지 Config 값은 그대로) */
  audience: string[];
  model: string[];
  /** [실행 방식, 실행 조건] 예: ['대화형', '사용자 요청 시'] */
  run: string[];
  /** 업무 카테고리(TaskArea) · 결과물(Output). 여러 개 선택, 바뀌었을 때만 */
  areas?: string[];
  outputs?: string[];
  detail?: IAgentDetailEdit;
  /** 연결한 Skill (Skills 조회 열의 번호). 바뀌었을 때만 */
  skillIds?: number[];
  /** 사용 범위 (AgentList Scope, 여러 개 선택). 없으면 그대로 둡니다 */
  scopes?: string[];
  /** 업데이트 기록에 남길 내용 (폼에서 비우면 바뀐 항목으로 자동으로 채웁니다) */
  changeNote?: string;
  /** true면 업데이트 기록에 새 줄(새 버전)을 더하고, 아니면 가장 최근 줄의 내용만 바꿔요 (Agent Builder 상세 정보를 고쳤을 때 true) */
  bump?: boolean;
  thumb?: INewThumb;
  dropThumb?: boolean;
  /** 새 프로필 (첨부 파일 icon.<ext>) */
  icon?: INewThumb;
  dropIcon?: boolean;
  shots?: INewShot[];
  dropShots?: number[];
}

/** 등록 화면에서 고른 썸네일 이미지 */
export interface INewThumb {
  /** png · jpg · jpeg · gif · webp */
  ext: string;
  data: ArrayBuffer;
}
/** '제작자는 이렇게 썼어요'에 넣을 이미지 한 장 (slot 1 · 2 → 첨부 파일 result1.<ext> · result2.<ext>) */
export interface INewShot extends INewThumb {
  slot: number;
}

/** HubContents 목록의 HTML (구분 = HTML): 브라우저에서 바로 여는 .html 도구 (파일은 첨부 파일) */
export interface IHtmlTool {
  id: number;
  /** 임시저장본이면 true (Hub 공개 화면에는 나오지 않아요) */
  draft?: boolean;
  title: string;
  summary: string;
  /** 이런 일을 해요 (한 줄에 하나) */
  does: string[];
  makerNote: string;
  /** 만든 도구 (Tools, 여러 개)를 ' · '로 이은 것 */
  madeWith: string;
  tools: string[];
  scope: string;
  scopes: string[];
  /** 종류 (Category: 계산기 · 대시보드 · 점검표 …) */
  workType: string;
  /** 업무 분야 (WorkArea, 여러 개) */
  area: string;
  areas: string[];
  output: string;
  version: string;
  changeNote: string;
  storedName: string;
  fileName: string;
  fileRef: string;
  fileUrl: string;
  /** 올린 파일 전부 (.html · .zip, 올린 순서). 위의 storedName · fileName · fileRef · fileUrl 은 대표 파일(첫 .html, 없으면 첫 파일)이에요 */
  files: ISkillFile[];
  /** 목록 카드 썸네일 (첨부 파일 thumb.*, 없으면 기본 그림) */
  thumb?: IImage;
  /** 상세 화면 프로필 (첨부 파일 icon.*, 정사각형). 없으면 썸네일을 씀 */
  icon?: IImage;
  /** '제작자는 이렇게 썼어요' 이미지 (첨부 파일 result1.* · result2.*) */
  images: IImage[];
  author?: IPerson;
  created: string;
  modified: string;
  /** Hub 조회수 (ViewCount 열) */
  views?: number;
}

export interface INewHtml {
  /** true: 임시저장 · false: 임시저장본을 올리기 · 없으면 그대로 */
  draft?: boolean;
  title: string;
  summary: string;
  does: string[];
  makerNote: string;
  madeWith: string;
  /** 만든 도구 여러 개 (있으면 madeWith 대신 이것을 저장) */
  madeWiths?: string[];
  scope: string;
  /** 사용 범위 여러 개 (있으면 scope 대신 이것을 저장) */
  scopes?: string[];
  /** 종류 (Category) */
  workType: string;
  /** 업무 분야 (선택) */
  area: string;
  output: string;
  version: string;
  changeNote: string;
  /** 새로 올리는 파일들 (.html 은 text, .zip 은 data). 여러 개 가능 */
  files?: { name: string; text?: string; data?: ArrayBuffer }[];
  /** 고칠 때 남겨 둘 지금 파일 (저장된 이름). 여기에 없는 지금 파일은 지워요. 비워 두면(undefined) 모두 남겨요 */
  keepFiles?: string[];
  thumb?: INewThumb;
  dropThumb?: boolean;
  /** 새 프로필 (첨부 파일 icon.<ext>) */
  icon?: INewThumb;
  dropIcon?: boolean;
  shots?: INewShot[];
  dropShots?: number[];
}

/** 업데이트 기록 한 줄 (AgentList · HubContents 의 업데이트 기록(Releases) JSON: {"v","d","n"}) */
export interface IVersion {
  version: string;
  note: string;
  date: string;
}

/** 반응 한 건. 별도 목록 없이 각 목록의 기본 기능(평점 설정의 별 등급·좋아요, 항목 댓글)에서 읽어 이 모양으로 바꿉니다. */
export interface IReaction {
  /** 화면용 고유 키 (예: cm:Idea:12:3, rt:Agent:5:7) */
  id: string;
  targetType: TargetType;
  targetId: number;
  kind: ReactionKind;
  body: string;
  /** 리뷰 별점 1~5 */
  rating?: number;
  /** 항목 댓글이면 그 댓글 번호 (지울 때 씀) */
  commentId?: number;
  /** 항목 댓글의 좋아요 수 (SharePoint 댓글 좋아요) */
  likes?: number;
  /** 내가 이 댓글에 좋아요를 눌렀는지 */
  likedByMe?: boolean;
  author?: IPerson;
  /** 별점·좋아요는 SharePoint가 날짜를 남기지 않아 빈 값입니다. 최근 30일 계산에서는 빠집니다. */
  created: string;
}

export interface IMe {
  id: number;
  name: string;
  email: string;
}

export interface IHubData {
  agents: IAgent[];
  ideas: IIdea[];
  /** HubIdeas 카테고리 열의 선택 값 (목록 순서). 열이 없거나 못 읽으면 비어 있고, 화면은 IDEA_CATS 를 씁니다 */
  ideaCats?: string[];
  cases: ICase[];
  reactions: IReaction[];
  skills: ISkill[];
  htmls: IHtmlTool[];
  /** 임시저장한 Skill · HTML (HubContents Draft 열 = 예). 화면에서는 내 것만 보여요 */
  skillDrafts?: ISkill[];
  htmlDrafts?: IHtmlTool[];
  /** 사람별 프로필 배지 선택 (사람 Id → 배지 키 · 'photo'(사진) · ''(자동: 최근 배지)). HubProfiles 목록 */
  avatars?: { [personId: number]: string };
  /** 사람별 Hub 방문한 날 수 (사람 Id → 이름·횟수). HubProfiles 목록의 VisitCount 열. 열이 없으면 비어 있음 */
  visits?: { [personId: number]: { name: string; count: number } };
  /** 목록을 읽지 못했을 때의 안내. 그 목록을 쓰는 화면에만 보이고 다른 화면은 그대로 씁니다. */
  agentsError?: string;
  ideasError?: string;
  casesError?: string;
  reactionsError?: string;
  skillsError?: string;
  htmlsError?: string;
}

export interface IHubLists {
  agents: string;
  ideas: string;
  cases: string;
  /** Skill과 HTML을 함께 담는 목록 (구분 열로 나눔) */
  contents: string;
  /** 사람별 프로필 배지 선택 (사람당 한 줄). 없으면 모두 최근 배지 자동 */
  profiles?: string;
}

/** 오류 신고 대상 */
export interface IReportTarget {
  type: 'Agent' | 'Skill' | 'HTML';
  title: string;
  owner?: IPerson;
  /** 신고 메일의 '바로 가기' 링크용 */
  id?: number;
}
