/*
 * AgentList 운영 상태(OpsStatus)에 '중단' 선택지 추가하기 (브라우저 콘솔용)
 *
 * 왜 필요한가요
 *   Hub에서 Agent '삭제'를 누르면 AgentList 항목을 지우지 않고(배포 · 승인 기록이라서),
 *   운영 상태(OpsStatus)를 '중단'(없으면 '폐기')으로 바꿔 Hub에서만 보이지 않게 해요.
 *   OpsStatus 선택지에 둘 다 없으면 이런 오류가 나요:
 *   "AgentList 운영 상태(OpsStatus)에 '중단'이나 '폐기' 값이 없어 Hub에서 내릴 수 없어요."
 *
 * 쓰는 법
 *   1. Hub 사이트를 사이트 소유자(또는 목록 관리 권한이 있는) 계정으로 엽니다.
 *   2. F12 → Console 탭에 이 파일 전체를 붙여 넣고 Enter.
 *
 * 하는 일
 *   - OpsStatus 선택지에 '중단'이나 '폐기'가 이미 있으면 아무것도 바꾸지 않아요.
 *   - 없으면 기존 선택지는 그대로 두고 맨 뒤에 ADD 값을 하나 더합니다. 항목 데이터는 건드리지 않아요.
 *   - 여러 번 실행해도 안전합니다.
 *
 * 손으로 하는 방법 (같은 결과)
 *   AgentList → 설정(톱니) → 목록 설정 → 열 '운영 상태(OpsStatus)' → 선택 항목 맨 아래에 '중단' 한 줄 추가 → 확인
 */
(async () => {
  const LIST = 'AgentList';   // 웹 파트 속성에서 목록 이름을 바꿨다면 여기도 바꿔 주세요
  const ADD = '중단';

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const H = { Accept: 'application/json;odata=nometadata' };
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: H })).json()).FormDigestValue;
  const field = `${web}/_api/web/lists/getbytitle('${encodeURIComponent(LIST)}')/fields/getbyinternalnameortitle('OpsStatus')`;

  const r = await fetch(`${field}?$select=Choices,TypeAsString`, { headers: H });
  if (!r.ok) { console.error('OpsStatus 열을 찾지 못했어요:', r.status, (await r.text()).slice(0, 200)); return; }
  const f = await r.json();
  const choices = f.Choices || [];
  console.log('지금 선택지:', choices.join(' / '));
  if (choices.some(c => /중단|폐기/.test(c))) { console.log('✅ 이미 \'중단\'이나 \'폐기\'가 있어요. 바꿀 것이 없어요.'); return; }

  const type = f.TypeAsString === 'MultiChoice' ? 'SP.FieldMultiChoice' : 'SP.FieldChoice';
  const m = await fetch(field, {
    method: 'POST',
    headers: Object.assign({}, H, { 'Content-Type': 'application/json;odata=verbose', 'X-RequestDigest': digest, 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }),
    body: JSON.stringify({ __metadata: { type }, Choices: { __metadata: { type: 'Collection(Edm.String)' }, results: choices.concat([ADD]) } })
  });
  if (!m.ok) { console.error('❌ 선택지를 더하지 못했어요 (목록 관리 권한 확인):', m.status, (await m.text()).slice(0, 200)); return; }
  console.log(`✅ OpsStatus 선택지에 '${ADD}'를 더했어요. 이제 Hub에서 Agent 삭제를 다시 눌러 보세요.`);
})();
