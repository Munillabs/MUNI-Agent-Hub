/*
 * 새 사례 목록(HubCases)에 시험용 사례 1개 넣기 (브라우저 콘솔용)
 *
 * 쓰는 법: MUNIVERSE 사이트를 열고 F12 → Console 에 이 파일 전체를 붙여 넣고 Enter.
 *
 * - 지금 사례 화면이 쓰는 칸을 모두 채운 Agent 솔루션 사례 1개를 만들어요 (가상의 고객사 'B사').
 * - 담당자는 비워 둬서, 실행한 사람(만든 사람)이 담당자로 보여요. 수정 · 삭제 버튼도 그 사람에게 보여요.
 * - 실행할 때마다 새 항목이 하나 생겨요. 시험이 끝나면 화면의 '삭제'나 목록에서 지우면 돼요.
 */
(async () => {
  const LIST = 'HubCases';
  const solution = {
    kind: 'agent',
    name: '보험 약관 질의응답 Agent',
    does: '설계사가 묻는 상품 약관 · 인수 기준을 근거 조항과 함께 바로 답해요',
    use: '질의응답',
    desc: '상품별 약관과 인수 지침 문서를 지식 원본으로 연결해, 설계사가 Teams에서 질문하면 해당 조항을 찾아 요약하고 근거 위치를 함께 보여 주는 Agent예요.',
    before: '설계사가 고객 상담 중 약관 · 인수 기준이 헷갈리면 지원팀에 전화나 메일로 문의하고, 답을 받기까지 반나절 이상 기다렸어요.',
    after: '상담 중에 Teams에서 바로 물어보고, 근거 조항과 함께 답을 받아 그 자리에서 고객에게 안내해요. 지원팀 단순 문의가 크게 줄었어요.',
    who: ['보험 설계사', '영업 지원팀'],
    model: ['GPT-4.1'],
    run: ['대화형', '사용자 요청 시'],
    ins: '너는 B사 설계사를 돕는 약관 안내 도우미야.\n- 답변은 3문장 이내로 요약하고, 마지막 줄에 근거 문서 이름과 조항 번호를 적어.\n- 약관에 없는 내용은 추측하지 말고 "지원팀 확인이 필요해요"라고 답해.\n- 고객 개인정보는 묻지도 저장하지도 마.',
    data: ['상품별 약관 PDF · SharePoint 상품자료 라이브러리', '인수 지침서 · SharePoint 언더라이팅 폴더', '자주 묻는 질문 모음 · Excel'],
    tools: ['SharePoint 문서 검색 · SharePoint', '지원팀 문의 등록 · Microsoft Forms'],
    agents: [],
    skills: ['출처 달기'],
    ex: [
      { t: '가입 나이 확인', q: '실손보험 4세대 상품은 몇 살까지 가입할 수 있어?' },
      { t: '인수 기준', q: '고혈압 약을 먹고 있는 고객도 간편심사 상품에 가입할 수 있어? 근거 조항도 알려 줘.' },
      { t: '보장 범위', q: '암 진단비 특약에서 유사암은 어떻게 보장돼?' }
    ]
  };
  const item = {
    Title: '보험 설계사 약관 질의응답 지원',
    Industry: '금융·보험',
    Client: 'B사',
    Dept: '영업지원팀',
    Period: '2026 4분기',
    Solutions: JSON.stringify([solution])
  };

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: { Accept: 'application/json;odata=nometadata' } })).json()).FormDigestValue;
  const r = await fetch(`${web}/_api/web/lists/getbytitle('${LIST.replace(/'/g, "''")}')/items`, {
    method: 'POST',
    headers: { Accept: 'application/json;odata=nometadata', 'Content-Type': 'application/json;odata=nometadata', 'X-RequestDigest': digest },
    body: JSON.stringify(item)
  });
  if (!r.ok) { throw new Error(r.status + ' ' + (await r.text()).slice(0, 300)); }
  const made = await r.json();
  console.log(`✅ 시험용 사례를 만들었어요 (번호 ${made.Id}). MUNIVERSE의 Client Case에서 확인해 보세요 (주소 끝 #case-${made.Id}).`);
})().catch(e => console.error('중간에 멈췄어요:', e.message));
