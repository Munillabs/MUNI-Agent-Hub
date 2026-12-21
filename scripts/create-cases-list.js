/*
 * MUNIVERSE Client Case 목록(HubCases) 만들기 (브라우저 콘솔용)
 *   지금 사례 화면 · 사례 수정 폼이 쓰는 열만 만듭니다:
 *   Title(기본 열) · Industry · Client · Dept · Period · Contact · Solutions + 첨부 파일
 *   (예전 사례 형식의 열 Project · KeyResult · Compare · Process … 은 만들지 않아요. 웹 파트는 없어도 동작합니다)
 *
 * 쓰는 법
 *   1. 예전 HubCases 목록이 있으면 먼저 지우거나 이름을 바꿉니다. (이 스크립트는 지우지 않아요)
 *      데이터가 필요하면 목록에서 'Excel로 내보내기'로 먼저 받아 두세요. 첨부 파일은 따로 받아야 해요.
 *   2. MUNIVERSE 사이트(예: https://munilabskr.sharepoint.com/sites/MuniAgentHub)를 사이트 소유자 계정으로 엽니다.
 *   3. F12 → Console 탭에 이 파일 전체를 붙여 넣고 Enter.
 *      (처음 붙여 넣을 때 'allow pasting' 을 입력하라고 하면 그대로 입력한 뒤 다시 붙여 넣습니다.)
 *   4. 끝나면 표로 결과가 나옵니다.
 *
 * 하는 일
 *   - 목록이 없으면 만들고, 있으면 그대로 씁니다. (지우거나 덮어쓰는 일은 없습니다)
 *   - 없는 열만 추가합니다. 이미 있는 열은 건드리지 않고, 형식이 다르면 '형식 다름'으로 알려 줍니다.
 *   - 내부 이름은 영문, 표시 이름은 한글로 만듭니다.
 *   - 콘텐츠 승인 끄기(사례는 바로 공개) · 첨부 파일 켜기(솔루션 원본 파일) · 버전 관리 켜기.
 *   - 여러 번 실행해도 안전합니다.
 *
 * 선택 값은 src/webparts/muniAgentHub/models/rules.ts 의 CASE_INDUSTRIES · CASE_PERIODS 와 같아야 합니다.
 * 분기가 바뀌면 rules.ts 의 CASE_PERIODS 에 더하고, 목록의 '프로젝트 시기' 열에도 같은 값을 더해 주세요.
 * (Period 는 '직접 입력 허용'으로 만들어서, 목록 선택지에 없어도 저장은 됩니다)
 *
 * 다른 이름으로 만들려면 LIST 를 바꾸고, 웹 파트 속성의 사례 목록 이름도 같은 이름으로 바꿔 주세요.
 */
(async () => {
  const LIST = 'HubCases';
  const INDUSTRIES = ['제조', '금융·보험', 'IT·통신·미디어', '유통·커머스', '공공·국제기관', '교육', '의료·복지', '건설·부동산', '에너지·환경',
    '물류·운송', '관광·숙박·외식', '전문·사업서비스', '문화·스포츠·여가', '농림수산·광업', '생활·기타서비스'];
  const PERIODS = ['2025 3분기', '2025 4분기', '2026 1분기', '2026 2분기', '2026 3분기', '2026 4분기'];
  // [내부 이름, 형식, 표시 이름, 선택지]
  const FIELDS = [
    ['Industry', 'Choice', '업종', INDUSTRIES],
    ['Client', 'Text', '고객사'],
    ['Dept', 'Text', '부서'],
    ['Period', 'Choice', '프로젝트 시기', PERIODS],
    ['Contact', 'User', '담당자'],
    ['Solutions', 'Note', '솔루션 (JSON)']
  ];

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const esc = s => s.replace(/'/g, "''");
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: { Accept: 'application/json;odata=nometadata' } })).json()).FormDigestValue;
  const req = async (method, path, body, extra) => {
    const r = await fetch(web + '/_api/' + path, {
      method: method === 'MERGE' ? 'POST' : method,
      headers: Object.assign({ Accept: 'application/json;odata=nometadata', 'Content-Type': 'application/json;odata=verbose', 'X-RequestDigest': digest }, extra || {}),
      body: body ? JSON.stringify(body) : undefined
    });
    if (!r.ok && r.status !== 404) { throw new Error(path + ' → ' + r.status + ' ' + (await r.text()).slice(0, 300)); }
    return r.status === 404 ? null : (r.status === 204 ? {} : r.json().catch(() => ({})));
  };
  const schema = (name, type, display, choices) => {
    const head = `Type="${type}" Name="${name}" StaticName="${name}" DisplayName="${x(display)}" Required="FALSE"`;
    if (type === 'Choice') {
      // 업종은 목록에서만 고르고, 시기는 새 분기를 바로 쓸 수 있게 직접 입력도 허용
      const fill = name === 'Period' ? 'TRUE' : 'FALSE';
      return `<Field ${head} Format="Dropdown" FillInChoice="${fill}"><CHOICES>${choices.map(c => `<CHOICE>${x(c)}</CHOICE>`).join('')}</CHOICES></Field>`;
    }
    if (type === 'Note') { return `<Field ${head} NumLines="6" RichText="FALSE" RichTextMode="Compatible" UnlimitedLengthInDocumentLibrary="TRUE" />`; }
    if (type === 'User') { return `<Field ${head} UserSelectionMode="PeopleOnly" UserSelectionScope="0" />`; }
    return `<Field ${head} />`;
  };

  const report = [];
  const base = `web/lists/getbytitle('${esc(LIST)}')`;
  const list = await req('GET', base + '?$select=Id,BaseTemplate');
  if (list && list.BaseTemplate !== 100) {
    console.error(`'${LIST}'은(는) 목록이 아니에요 (${list.BaseTemplate === 101 ? '문서 라이브러리' : '종류 ' + list.BaseTemplate}). 이름을 바꾸고 다시 실행해 주세요.`);
    return;
  }
  if (!list) {
    await req('POST', 'web/lists', { __metadata: { type: 'SP.List' }, Title: LIST, BaseTemplate: 100, AllowContentTypes: true, ContentTypesEnabled: false });
    report.push({ 열: '(목록)', 결과: '새로 만듦' });
  } else {
    report.push({ 열: '(목록)', 결과: '이미 있음' });
  }
  // 콘텐츠 승인 끄기 · 첨부 파일 켜기 · 버전 관리 켜기
  await req('MERGE', base, { __metadata: { type: 'SP.List' }, EnableModeration: false, EnableAttachments: true, EnableVersioning: true }, { 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' });
  report.push({ 열: '(설정)', 결과: '콘텐츠 승인 끔 · 첨부 파일 켬 · 버전 관리 켬' });
  // Title 표시 이름: 프로젝트 이름
  await req('MERGE', `${base}/fields/getbyinternalnameortitle('Title')`, { __metadata: { type: 'SP.Field' }, Title: '프로젝트 이름' }, { 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' });
  report.push({ 열: 'Title', 결과: "표시 이름 '프로젝트 이름'" });

  // 열은 한 번에 읽습니다 (없는 열을 하나씩 물으면 SharePoint가 400을 돌려줍니다)
  const have = {};
  ((await req('GET', `${base}/fields?$select=InternalName,TypeAsString&$top=1000`)) || { value: [] }).value
    .forEach(f => { have[f.InternalName] = f; });
  for (const [name, type, display, choices] of FIELDS) {
    const f = have[name];
    if (f) {
      report.push({ 열: name, 결과: f.TypeAsString === type ? '이미 있음' : `⚠ 형식 다름 (지금 ${f.TypeAsString}, 필요 ${type})` });
      continue;
    }
    await req('POST', `${base}/fields/createfieldasxml`, { parameters: { __metadata: { type: 'SP.XmlSchemaFieldCreationInformation' }, SchemaXml: schema(name, type, display, choices), Options: 8 } });
    await req('POST', `${base}/defaultview/viewfields/addviewfield('${name}')`).catch(() => undefined);
    report.push({ 열: name, 결과: '추가함' });
  }
  console.table(report);
  const warn = report.filter(r => /다름/.test(r.결과));
  console.log(warn.length
    ? `⚠ 확인이 필요한 열 ${warn.length}개가 있어요 (위 표의 '형식 다름'). 그 열을 지우고 다시 실행해 주세요.`
    : `✅ '${LIST}' 목록이 준비됐어요. 권한(예: 본인 항목만 편집)이 필요하면 목록 설정에서 직접 해 주세요.`);
})().catch(e => console.error('중간에 멈췄어요:', e.message));
