/*
 * Hub 목록의 '첨부 파일' 기능 켜기 (브라우저 콘솔용)
 *
 * 왜 필요한가요
 *   Case Library 사례의 원본 파일, Agent · Skill · HTML의 썸네일 · 결과 이미지는 목록 항목의 첨부 파일로 저장돼요.
 *   목록 설정에서 첨부 파일이 꺼져 있으면 저장할 때 이런 오류가 나요:
 *   "목록 항목을 저장했지만 첨부 파일 기능을 이 목록에 사용할 수 없기 때문에 첨부 파일을 저장할 수 없습니다."
 *
 * 쓰는 법
 *   1. Hub 사이트를 사이트 소유자 계정으로 엽니다.
 *   2. F12 → Console 탭에 이 파일 전체를 붙여 넣고 Enter.
 *   3. 끝나면 목록마다 결과가 표로 나와요.
 *
 * 하는 일
 *   - 아래 목록마다 첨부 파일 기능(EnableAttachments)이 꺼져 있으면 켭니다. 이미 켜져 있으면 그대로 둡니다.
 *   - 데이터 · 열 · 보기는 건드리지 않아요. 여러 번 실행해도 안전합니다.
 *   - 웹 파트 속성에서 목록 이름을 바꿨다면 LISTS 의 이름을 그 이름으로 고쳐 주세요.
 *
 * 손으로 켜는 방법 (같은 결과)
 *   목록 → 설정(톱니) → 목록 설정 → 고급 설정 → '첨부 파일' 사용 → 확인
 */
(async () => {
  const LISTS = ['HubCases', 'HubContents', 'AgentList', 'HubIdeas'];

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const H = { Accept: 'application/json;odata=nometadata' };
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: H })).json()).FormDigestValue;
  const out = [];
  for (const name of LISTS) {
    const base = `${web}/_api/web/lists/getbytitle('${encodeURIComponent(name)}')`;
    try {
      const r = await fetch(`${base}?$select=Title,EnableAttachments`, { headers: H });
      if (r.status === 404) { out.push({ 목록: name, 결과: '목록이 없어요 (이름 확인)' }); continue; }
      if (!r.ok) { throw new Error(r.status + ' ' + (await r.text()).slice(0, 160)); }
      const info = await r.json();
      if (info.EnableAttachments) { out.push({ 목록: name, 결과: '이미 켜져 있어요' }); continue; }
      const m = await fetch(base, {
        method: 'POST',
        headers: Object.assign({}, H, { 'Content-Type': 'application/json;odata=verbose', 'X-RequestDigest': digest, 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' }),
        body: JSON.stringify({ __metadata: { type: 'SP.List' }, EnableAttachments: true })
      });
      if (!m.ok) { throw new Error(m.status + ' ' + (await m.text()).slice(0, 160)); }
      out.push({ 목록: name, 결과: '✅ 첨부 파일을 켰어요' });
    } catch (e) {
      out.push({ 목록: name, 결과: '❌ ' + e.message });
    }
  }
  console.table(out);
})();
