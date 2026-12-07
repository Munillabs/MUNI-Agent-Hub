/*
 * 업무 카테고리에 '기타' 추가 (브라우저 콘솔용)
 *
 * 대상 열 (선택 · 선택 여러 개 열일 때만)
 *   - AgentList   의 TaskArea  (Agent 업무 카테고리)
 *   - HubContents 의 WorkArea  (Skill · HTML 업무 카테고리)
 *   - HubIdeas    의 Category  (아이디어 카테고리)
 *
 * 쓰는 법
 *   1. Hub 사이트를 사이트 소유자 계정으로 엽니다.
 *   2. F12 → Console 탭에 이 파일 전체를 붙여 넣고 Enter.
 *
 * 하는 일
 *   - 위 열의 선택지 끝에 '기타'가 없으면 더합니다. 이미 있으면 건너뜁니다. 여러 번 실행해도 안전합니다.
 *   - 항목의 값은 바꾸지 않습니다.
 *   - 이 스크립트를 돌리기 전에는 Hub 폼에서 '기타'를 골라 저장하면 '선택지에 없는 값' 오류가 날 수 있어요.
 *     (Idea Board 의 카테고리 목록은 HubIdeas 열 선택지를 그대로 보여 줘서, 돌린 뒤에 '기타'가 나타나요)
 */
(async () => {
  const ADD = '기타';
  const TARGETS = [
    { lists: ['AgentList', 'Agent List'], field: 'TaskArea' },
    { lists: ['HubContents'], field: 'WorkArea' },
    { lists: ['HubIdeas'], field: 'Category' }
  ];

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const H = { Accept: 'application/json;odata=nometadata' };
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: H })).json()).FormDigestValue;

  const report = [];
  for (const t of TARGETS) {
    let base = null, list = t.lists[0];
    for (const name of t.lists) {
      const b = `${web}/_api/web/lists/getbytitle('${name}')`;
      const r = await fetch(`${b}?$select=Id`, { headers: H });
      if (r.ok) { base = b; list = name; break; }
    }
    if (!base) { report.push({ 목록: t.lists[0], 열: t.field, 결과: '⚠ 목록을 찾지 못했어요' }); continue; }
    const fb = `${base}/fields/getbyinternalnameortitle('${t.field}')`;
    const r = await fetch(`${fb}?$select=TypeAsString,Choices`, { headers: H });
    if (!r.ok) { report.push({ 목록: list, 열: t.field, 결과: '⚠ 열을 찾지 못했어요' }); continue; }
    const f = await r.json();
    if (f.TypeAsString !== 'Choice' && f.TypeAsString !== 'MultiChoice') { report.push({ 목록: list, 열: t.field, 결과: `건너뜀 (선택 열 아님: ${f.TypeAsString})` }); continue; }
    const now = f.Choices || [];
    if (now.indexOf(ADD) >= 0) { report.push({ 목록: list, 열: t.field, 결과: '건너뜀 (이미 있음)' }); continue; }
    const res = await fetch(fb, {
      method: 'POST',
      headers: Object.assign({}, H, { 'Content-Type': 'application/json;odata=verbose', 'X-RequestDigest': digest, 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }),
      body: JSON.stringify({ __metadata: { type: f.TypeAsString === 'MultiChoice' ? 'SP.FieldMultiChoice' : 'SP.FieldChoice' }, Choices: { __metadata: { type: 'Collection(Edm.String)' }, results: now.concat([ADD]) } })
    });
    report.push({ 목록: list, 열: t.field, 결과: res.ok ? '추가함' : '⚠ 실패: ' + res.status + ' ' + (await res.text()).slice(0, 120) });
  }
  console.table(report);
})().catch(e => console.error('중간에 멈췄어요:', e.message));
