/*
 * 임시저장 열 추가: HubContents 에 Draft (예/아니요) (브라우저 콘솔용)
 *
 * 쓰는 법
 *   1. Hub 사이트를 사이트 소유자 계정으로 엽니다.
 *   2. F12 → Console 탭에 이 파일 전체를 붙여 넣고 Enter.
 *
 * 하는 일
 *   - HubContents 에 Draft 열이 없으면 추가합니다. 이미 있으면 건너뜁니다. 여러 번 실행해도 안전합니다.
 *     Draft (예/아니요, '임시저장', 기본값 아니요) : Skill · HTML 올리기 폼의 '임시저장'으로 저장한 항목
 *   - 임시저장 항목은 Hidden(숨김)도 '예'로 저장해서 Hub 공개 화면(Marketplace · 검색 · 홈)에는 나오지 않습니다.
 *     나의 작업공간에서 본인 것만 보이고, '이어서 작성'으로 열어 올리면 Draft · Hidden 이 모두 '아니요'가 됩니다.
 *   - 새 열은 새 항목/편집 양식에서 숨깁니다 (Hub가 관리하는 열이라서).
 *   - 이 열이 없으면 '임시저장'만 실패하고(안내가 나와요), 나머지 기능은 그대로 동작합니다.
 */
(async () => {
  const LISTS = [['HubContents']];

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const H = { Accept: 'application/json;odata=nometadata' };
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: H })).json()).FormDigestValue;
  const req = async (method, url, body, extra) => {
    const r = await fetch(url, {
      method, headers: Object.assign({}, H, { 'Content-Type': 'application/json;odata=verbose', 'X-RequestDigest': digest }, extra || {}),
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 404) { return null; }
    if (!r.ok) { throw new Error(r.status + ' ' + (await r.text()).slice(0, 200)); }
    return r.status === 204 ? {} : r.json().catch(() => ({}));
  };
  const COLS = [
    ['Draft', '<Field Type="Boolean" Name="Draft" StaticName="Draft" DisplayName="임시저장" Required="FALSE" ShowInNewForm="FALSE" ShowInEditForm="FALSE"><Default>0</Default></Field>']
  ];

  const report = [];
  for (const titles of LISTS) {
    let base = null;
    for (const t of titles) {
      const b = `${web}/_api/web/lists/getbytitle('${t}')`;
      if (await req('GET', `${b}?$select=Id`)) { base = b; break; }
    }
    if (!base) { report.push({ 목록: titles[0], 열: '-', 결과: '⚠ 목록을 찾지 못했어요' }); continue; }
    const fields = ((await req('GET', `${base}/fields?$select=InternalName&$top=1000`)) || { value: [] }).value.map(f => f.InternalName);
    for (const [name, xml] of COLS) {
      if (fields.indexOf(name) >= 0) { report.push({ 목록: titles[0], 열: name, 결과: '건너뜀 (이미 있음)' }); continue; }
      try {
        await req('POST', `${base}/fields/createfieldasxml`, { parameters: { __metadata: { type: 'SP.XmlSchemaFieldCreationInformation' }, SchemaXml: xml, Options: 8 } });
        report.push({ 목록: titles[0], 열: name, 결과: '추가함' });
      } catch (e) {
        report.push({ 목록: titles[0], 열: name, 결과: '⚠ 실패: ' + e.message });
      }
    }
  }
  console.table(report);
})().catch(e => console.error('중간에 멈췄어요:', e.message));
