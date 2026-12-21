/*
 * 새 사례 목록(HubCases)에 시험용 사례 6개 넣기 (브라우저 콘솔용)
 *
 * 쓰는 법: MUNIVERSE 사이트를 열고 F12 → Console 에 이 파일 전체를 붙여 넣고 Enter.
 *
 * - 업종 · 솔루션 종류(Agent · Skill · HTML) · 활용 방식이 고루 섞인 가상 사례 6개예요. 고객사 이름은 모두 가명이에요.
 * - 담당자는 실행한 사람으로 넣어요 (목록의 '담당자' 열에도 보여요).
 * - 실행할 때마다 6개가 또 생겨요. 한 번만 실행하세요.
 */
(async () => {
  const LIST = 'HubCases';
  const CASES = [
    {
      Title: '자동차 사고 접수 상담 요약 · 보상 안내', Industry: '금융·보험', Client: 'H손해보험', Dept: '보상서비스팀', Period: '2026 2분기',
      sol: {
        kind: 'agent', name: '사고 접수 상담 요약', use: '요약 분류',
        does: '사고 접수 통화 기록을 읽고 사고 개요 · 과실 쟁점 · 다음 안내 사항을 요약',
        desc: '상담사가 통화 녹취 텍스트를 붙여 넣으면 사고 일시 · 장소 · 차량 정보 · 피해 내용을 정해진 항목으로 정리하고, 약관 기준으로 고객에게 안내할 보상 절차를 함께 알려 줘요.',
        before: '상담사가 통화가 끝난 뒤 녹취를 다시 들으며 접수 시스템 항목을 직접 채웠어요. 건당 10분 넘게 걸렸고, 누락된 항목 때문에 보상 담당자가 고객에게 다시 전화하는 일이 잦았어요.',
        after: '통화가 끝나면 Agent가 요약을 채워 주고, 빠진 정보가 있으면 표시해 줘요. 상담사는 확인만 하고 바로 다음 접수를 받아요.',
        who: ['보상 접수 상담사'], model: ['GPT-4.1'], run: ['대화형', '사용자 요청 시'],
        ins: '너는 자동차 사고 접수 상담 요약 도우미야.\n- 사고 일시 · 장소 · 차량 · 운전자 · 피해 내용 · 과실 쟁점 순서로 요약해.\n- 녹취에 없는 내용은 [확인 필요]로 표시해.\n- 마지막에 고객에게 안내할 다음 절차를 3줄 이내로 적어.',
        data: ['자동차보험 약관 · SharePoint 상품자료', '보상 처리 절차 안내서 · SharePoint 보상 매뉴얼'],
        tools: ['접수 요약 저장 · Microsoft Lists'], agents: [], skills: ['출처 달기'],
        ex: [{ t: '통화 요약', q: '아래 통화 내용을 사고 접수 양식으로 요약해 줘.' }, { t: '안내 문구', q: '쌍방 과실 사고일 때 고객에게 보낼 보상 절차 안내 문자를 써 줘.' }]
      }
    },
    {
      Title: '점포별 주간 판매 현황 대시보드', Industry: '유통·커머스', Client: 'L마트', Dept: 'MD기획팀', Period: '2026 3분기',
      sol: {
        kind: 'html', name: '주간 판매 대시보드', use: '데이터 분석',
        does: 'POS 판매 데이터 Excel을 올리면 점포 · 카테고리별 주간 추이를 한 화면에 보여 줌',
        desc: '매주 월요일 POS에서 내려받은 판매 데이터 파일을 끌어다 놓으면, 브라우저에서 바로 점포별 매출 순위 · 카테고리 추이 · 전주 대비 증감을 차트로 그려 줘요. 설치 없이 HTML 파일 하나로 열려요.',
        before: 'MD가 매주 POS 데이터를 Excel로 내려받아 피벗과 차트를 다시 만들었어요. 보고 자료를 만드는 데 반나절이 걸렸고, 사람마다 기준이 달라 숫자가 맞지 않는 일도 있었어요.',
        after: '파일만 올리면 같은 기준의 대시보드가 바로 나와요. 회의 전에 화면을 띄워 놓고 바로 논의해요.',
        parts: ['점포별 매출 순위 표', '카테고리별 주간 추이 차트', '전주 대비 증감 상위 · 하위 10개 품목', '필터 (지역 · 점포 유형 · 기간)']
      }
    },
    {
      Title: '보도자료 표기 · 용어 규칙 검토', Industry: '공공·국제기관', Client: 'G공단', Dept: '홍보실', Period: '2026 1분기',
      sol: {
        kind: 'skill', name: '보도자료 표기 규칙 검토', use: '검토 점검',
        does: '보도자료 초안을 기관 표기 규칙 · 공공언어 기준으로 점검하고 고칠 곳을 표로 정리',
        desc: '기관명 · 사업명 표기, 숫자 · 단위 쓰기, 외래어와 어려운 행정 용어를 기관 규칙에 맞춰 점검해요. 고칠 곳마다 원문 · 수정안 · 근거 규칙을 표로 보여 줘요.',
        before: '홍보실 담당자가 보도자료마다 표기 규칙 문서를 옆에 띄워 놓고 한 줄씩 대조했어요. 검토자마다 놓치는 부분이 달라 배포 후 정정 요청이 들어오기도 했어요.',
        after: '초안을 넣으면 Skill이 규칙 위반을 모두 찾아 표로 보여 줘요. 담당자는 수정안을 골라 반영하고 내용 검토에 시간을 더 써요.',
        body: '# 보도자료 표기 규칙 검토\n\n보도자료 초안을 기관 표기 규칙과 공공언어 기준으로 점검한다.\n\n## 점검 항목\n- 기관명 · 사업명 정식 명칭과 약칭\n- 숫자 · 단위 · 날짜 표기\n- 외래어 · 어려운 행정 용어 → 쉬운 말\n\n## 출력\n| 위치 | 원문 | 수정안 | 근거 규칙 |\n\n## 규칙\n- 내용(사실관계)은 고치지 않는다.\n- 규칙 문서에 없는 항목은 "검토 필요"로 표시한다.'
      }
    },
    {
      Title: '현장 일일 안전 브리핑 자동 작성', Industry: '건설·부동산', Client: 'P건설', Dept: '현장안전팀', Period: '2025 4분기',
      sol: {
        kind: 'agent', name: '일일 안전 브리핑 작성', use: '문서 작성',
        does: '매일 아침 날씨 · 작업 계획 · 전날 위험 보고를 모아 현장 안전 브리핑 문서를 작성',
        desc: '매일 오전 6시 30분에 자동으로 실행돼요. 오늘 작업 계획표와 기상 정보, 전날 올라온 아차사고 보고를 읽고 공종별 주의 사항을 담은 TBM 브리핑 문서를 만들어 현장 채널에 올려요.',
        before: '안전관리자가 매일 아침 작업 계획표와 날씨를 확인하고 브리핑 자료를 손으로 정리했어요. 현장이 바쁜 날은 자료가 늦어져 TBM이 형식적으로 끝나기도 했어요.',
        after: '출근하면 브리핑 문서가 이미 채널에 올라와 있어요. 안전관리자는 현장 상황에 맞게 한두 줄만 보태 TBM을 시작해요.',
        who: ['현장 안전관리자', '공종별 작업반장'], model: ['GPT-4.1'], run: ['자동 실행', '매일 오전 6시 30분'],
        ins: '너는 건설 현장 안전 브리핑 작성 도우미야.\n- 오늘 작업 계획의 공종별로 주요 위험 요인과 예방 조치를 2줄씩 적어.\n- 기상 특보 · 강풍 · 폭염이 있으면 맨 위에 강조해.\n- 전날 아차사고 보고는 재발 방지 포인트만 요약해.',
        data: ['일일 작업 계획표 · SharePoint 현장 문서', '아차사고 보고 · Microsoft Lists', '공종별 안전 수칙 · SharePoint 안전 매뉴얼'],
        tools: ['기상 정보 조회 · 기상청 API', '브리핑 게시 · Teams'], agents: [], skills: [],
        ex: [{ t: '오늘 브리핑', q: '오늘 작업 계획 기준으로 TBM 브리핑 써 줘.' }, { t: '폭염 대응', q: '폭염 특보일 때 공종별로 추가할 안전 조치만 정리해 줘.' }]
      }
    },
    {
      Title: '고객 VOC 자동 분류 기준 정비', Industry: 'IT·통신·미디어', Client: 'T통신', Dept: '고객경험팀', Period: '2026 4분기',
      sol: {
        kind: 'skill', name: 'VOC 유형 분류', use: '요약 분류',
        does: '고객 문의 · 불만 글을 회사 VOC 분류 체계(대 · 중 · 소)에 맞춰 분류하고 핵심 요구를 한 줄로 요약',
        desc: '앱 리뷰 · 상담 메모 · 게시판 글을 넣으면 회사 VOC 분류 체계에 따라 유형을 붙이고, 감정(긍정 · 중립 · 부정)과 고객 요구를 한 줄로 정리해요. 분류가 애매한 글은 후보 두 개를 함께 보여 줘요.',
        before: '매주 수천 건의 VOC를 담당자 3명이 나눠 읽고 엑셀에 유형을 직접 입력했어요. 사람마다 분류 기준이 달라 월간 리포트 숫자를 다시 맞추는 데 시간이 많이 들었어요.',
        after: 'Skill이 같은 기준으로 먼저 분류하고, 애매한 건만 담당자가 확인해요. 월간 리포트는 분류 결과를 그대로 집계해 만들어요.',
        body: '# VOC 유형 분류\n\n고객 VOC를 회사 분류 체계에 맞춰 분류하고 요약한다.\n\n## 입력\n- VOC 원문 (앱 리뷰 · 상담 메모 · 게시판 글)\n- VOC 분류 체계표 (대 · 중 · 소 분류)\n\n## 출력\n| 원문 번호 | 대분류 | 중분류 | 소분류 | 감정 | 핵심 요구 (한 줄) |\n\n## 규칙\n- 분류 체계표에 있는 이름만 쓴다.\n- 애매하면 후보 두 개와 이유를 적는다.\n- 개인정보(이름 · 전화번호)는 요약에 넣지 않는다.'
      }
    },
    {
      Title: '강의계획서 표준 양식 변환', Industry: '교육', Client: 'M대학교', Dept: '교무처', Period: '2026 2분기',
      sol: {
        kind: 'html', name: '강의계획서 양식 변환기', use: '양식 변환',
        does: '교수별로 다른 형식의 강의계획서를 붙여 넣으면 학교 표준 양식으로 바꿔 Word로 내려받기',
        desc: '강의계획서 내용을 붙여 넣으면 과목 정보 · 학습 목표 · 주차별 계획 · 평가 방법을 표준 항목에 맞춰 나눠 주고, 빠진 항목은 빨간색으로 알려 줘요. 완성본은 학교 표준 Word 양식으로 내려받아요.',
        before: '학기 초마다 교무처 직원이 교수들이 보낸 제각각의 강의계획서를 표준 양식에 옮겨 붙였어요. 수백 건을 옮기느라 몇 주가 걸렸고, 빠진 항목은 일일이 다시 요청했어요.',
        after: '교수가 직접 변환기에 붙여 넣어 표준 양식으로 제출해요. 교무처는 빠진 항목 없는 파일만 받아 바로 게시해요.',
        parts: ['원문 붙여 넣기 칸', '표준 항목별 미리보기 (빠진 항목 빨간색 표시)', '주차별 계획 표 편집', 'Word 내려받기 버튼']
      }
    }
  ];

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const me = window._spPageContextInfo && window._spPageContextInfo.userId;
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: { Accept: 'application/json;odata=nometadata' } })).json()).FormDigestValue;
  const report = [];
  for (const c of CASES) {
    const item = { Title: c.Title, Industry: c.Industry, Client: c.Client, Dept: c.Dept, Period: c.Period, ContactId: me || null, Solutions: JSON.stringify([c.sol]) };
    const r = await fetch(`${web}/_api/web/lists/getbytitle('${LIST.replace(/'/g, "''")}')/items`, {
      method: 'POST',
      headers: { Accept: 'application/json;odata=nometadata', 'Content-Type': 'application/json;odata=nometadata', 'X-RequestDigest': digest },
      body: JSON.stringify(item)
    });
    if (!r.ok) { report.push({ 사례: c.Title, 결과: '실패 ' + r.status + ' ' + (await r.text()).slice(0, 120) }); continue; }
    const made = await r.json();
    report.push({ 사례: c.Title, 결과: '번호 ' + made.Id });
  }
  console.table(report);
  console.log('✅ 끝났어요. MUNIVERSE의 Client Case에서 확인해 보세요.');
})().catch(e => console.error('중간에 멈췄어요:', e.message));
