/*
 * 아이디어 진행 책임자 열 추가: HubIdeas 에 Lead (사람) (브라우저 콘솔용)
 *
 * 쓰는 법
 *   1. Hub 사이트를 사이트 소유자 계정으로 엽니다.
 *   2. F12 → Console 탭에 이 파일 전체를 붙여 넣고 Enter.
 *
 * 하는 일
 *   - HubIdeas 에 Lead 열(사람, 한 명)이 없으면 추가합니다. 이미 있으면 건너뜁니다. 여러 번 실행해도 안전합니다.
 *   - '만들기 시작하기'를 누른 사람이 진행 책임자로 저장되고, 결과물 연결 · 완성 · 만들기 중지는 이 사람만 할 수 있어요.
 *     책임자는 상세 화면에서 함께 만드는 다른 사람에게 넘길 수 있어요.
 *   - 이 열이 없거나 비어 있는 아이디어(예전에 시작한 것)는 지금처럼 함께 만드는 사람 누구나 완성할 수 있어요.
 *   - 새 열은 새 항목/편집 양식에서 숨깁니다 (Hub가 관리하는 열이라서).
 */
(async () => {
  const LIST = 'HubIdeas';
  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const H = { Accept: 'application/json;odata=nometadata' };
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: H })).json()).FormDigestValue;
  const base = `${web}/_api/web/lists/getbytitle('${LIST}')`;
  const r = await fetch(`${base}/fields?$select=InternalName&$top=1000`, { headers: H });
  if (!r.ok) { console.error(`'${LIST}' 목록을 찾지 못했어요:`, r.status); return; }
  const fields = (await r.json()).value.map(f => f.InternalName);
  if (fields.indexOf('Lead') >= 0) { console.log('건너뜀: Lead 열이 이미 있어요.'); return; }
  const xml = '<Field Type="User" Name="Lead" StaticName="Lead" DisplayName="진행 책임자" UserSelectionMode="PeopleOnly" Mult="FALSE" Required="FALSE" ShowInNewForm="FALSE" ShowInEditForm="FALSE" />';
  const res = await fetch(`${base}/fields/createfieldasxml`, {
    method: 'POST',
    headers: Object.assign({}, H, { 'Content-Type': 'application/json;odata=verbose', 'X-RequestDigest': digest }),
    body: JSON.stringify({ parameters: { __metadata: { type: 'SP.XmlSchemaFieldCreationInformation' }, SchemaXml: xml, Options: 8 } })
  });
  if (!res.ok) { console.error('Lead 열을 만들지 못했어요:', res.status, (await res.text()).slice(0, 300)); return; }
  console.log('추가함: HubIdeas 에 Lead(진행 책임자) 열을 만들었어요.');
})().catch(e => console.error('중간에 멈췄어요:', e.message));
