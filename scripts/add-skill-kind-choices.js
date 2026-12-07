/*
 * Skill '유형' 선택지 추가: HubContents 의 Category(종류) 열에 새 유형 6개를 더합니다 (브라우저 콘솔용)
 *
 * 쓰는 법
 *   1. Hub 사이트를 사이트 소유자 계정으로 엽니다.
 *   2. F12 → Console 탭에 이 파일 전체를 붙여 넣고 Enter.
 *
 * 하는 일
 *   - Category 열이 '선택' 형식이면, 아래 6개 중 없는 것만 선택지 끝에 더합니다. 이미 있으면 건너뜁니다.
 *   - 예전 선택지(규칙 · 양식 · 참조 자료 · 체크리스트 · 업무 절차)와 HTML 종류(계산기 · 대시보드 …)는 지우지 않습니다.
 *     예전 값으로 저장된 Skill 이 있기 때문이에요. 다 옮긴 뒤 목록 설정에서 직접 지워도 돼요.
 *   - 항목의 값은 바꾸지 않습니다. 여러 번 실행해도 안전합니다.
 */
(async () => {
  const LIST = 'HubContents';
  const FIELD = 'Category';
  const ADD = ['특정 지식·자료 참조', '정해진 절차·방법 따르기', '일관된 규칙·스타일 준수', '지정된 구조·형식으로 생성', '검토·판단 기준 제공', '코드·스크립트 활용'];

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const H = { Accept: 'application/json;odata=nometadata' };
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: H })).json()).FormDigestValue;
  const base = `${web}/_api/web/lists/getbytitle('${LIST}')/fields/getbyinternalnameortitle('${FIELD}')`;

  const r = await fetch(`${base}?$select=TypeAsString,Choices,Title`, { headers: H });
  if (!r.ok) { console.error(`'${LIST}' 목록의 ${FIELD} 열을 찾지 못했어요:`, r.status, (await r.text()).slice(0, 200)); return; }
  const f = await r.json();
  if (f.TypeAsString !== 'Choice' && f.TypeAsString !== 'MultiChoice') {
    console.warn(`${FIELD} 열이 선택 형식이 아니에요(${f.TypeAsString}). 선택지를 따로 더할 필요 없이 값이 그대로 저장돼요.`);
    return;
  }
  const now = f.Choices || [];
  const missing = ADD.filter(x => now.indexOf(x) < 0);
  if (!missing.length) { console.log('건너뜀: 새 유형 6개가 이미 모두 있어요.', now); return; }
  const res = await fetch(base, {
    method: 'POST',
    headers: Object.assign({}, H, { 'Content-Type': 'application/json;odata=verbose', 'X-RequestDigest': digest, 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }),
    body: JSON.stringify({ __metadata: { type: f.TypeAsString === 'MultiChoice' ? 'SP.FieldMultiChoice' : 'SP.FieldChoice' }, Choices: { __metadata: { type: 'Collection(Edm.String)' }, results: now.concat(missing) } })
  });
  if (!res.ok) { console.error('선택지를 더하지 못했어요:', res.status, (await res.text()).slice(0, 300)); return; }
  console.table(missing.map(x => ({ 열: `${f.Title} (${FIELD})`, 선택지: x, 결과: '추가함' })));
})().catch(e => console.error('중간에 멈췄어요:', e.message));
