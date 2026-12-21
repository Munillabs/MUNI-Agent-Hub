/*
 * HubCases — 솔루션 파일을 '첨부 파일' 칸으로 모으고 '파일 이름' · '미리보기 내용' 열 지우기 (브라우저 콘솔용)
 *
 * 하는 일
 *   1. 솔루션(JSON)에 본문(body)이 있으면 '<솔루션 이름>.md' 로 첨부하고, JSON 에서 본문(body)과 파일 이름(file)을 빼요.
 *      - 이미 .md · .txt 가 붙어 있으면 새로 첨부하지 않고 그 파일을 써요.
 *      - 첨부에 성공한 항목만 고쳐요. 나머지 내용(개요 · 활용 목적 · 지침 등)은 그대로예요.
 *      - 솔루션이 여러 개인 예전 사례는 파일 주인을 이름으로 가려야 해서 JSON 은 그대로 둬요.
 *   2. 목록의 기본 보기에 '첨부 파일' 열을 보여 줘요. (파일 이름은 항목을 열면 맨 아래 '첨부 파일' 칸에 보여요)
 *   3. '파일 이름'(CaseFileName) · '미리보기 내용'(FilePreview) 열을 지워요. 없으면 넘어가요.
 *      - 1번에서 실패한 항목이 있으면 지우지 않아요.
 *      - 열을 지우면 그 열에 적힌 값도 함께 지워지고 되돌릴 수 없어요. 첨부 파일은 그대로예요.
 *
 * ⚠️ 새 버전을 배포한 뒤에 실행하세요. 예전 버전 화면은 JSON 의 file 이 없으면 파일을 못 찾고, 사례를 고칠 때 첨부 파일을 지워요.
 * 쓰는 법: 사이트 소유자 계정으로 MUNIVERSE 사이트를 열고 F12 → Console 에 이 파일 전체를 붙여 넣고 Enter. 여러 번 실행해도 괜찮아요.
 */
(async () => {
  const LIST = 'HubCases';
  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const base = `${web}/_api/web/lists/getbytitle('${LIST}')`;
  const J = { Accept: 'application/json;odata=nometadata' };
  const must = async r => { if (!r.ok) { throw new Error(r.status + ' ' + (await r.text()).slice(0, 160)); } return r; };
  const get = async u => (await must(await fetch(u, { headers: J }))).json();
  const digest = (await (await must(await fetch(web + '/_api/contextinfo', { method: 'POST', headers: J }))).json()).FormDigestValue;
  const post = async (u, body, headers) => must(await fetch(u, { method: 'POST', headers: { ...J, 'X-RequestDigest': digest, ...(headers || {}) }, body }));
  const JSON_BODY = { 'Content-Type': 'application/json;odata=nometadata' };
  const report = [];
  let failed = 0;

  /* 1. JSON 의 본문 → 첨부 파일 */
  const items = (await get(`${base}/items?$select=Id,Title,Solutions,AttachmentFiles/FileName&$expand=AttachmentFiles&$top=5000`)).value || [];
  for (const it of items) {
    const name = `${it.Id} ${it.Title}`;
    try {
      const files = (it.AttachmentFiles || []).map(f => f.FileName);
      const notes = [];
      let sols;
      try { sols = JSON.parse(it.Solutions || ''); } catch (e) { sols = undefined; }
      if (Array.isArray(sols) && sols.length === 1 && sols[0] && ('body' in sols[0] || 'file' in sols[0])) {
        const { body, file, ...rest } = sols[0];
        if (body && !files.some(f => /\.(md|txt)$/i.test(f))) {
          const fn = (String(rest.name || 'skill').replace(/["*:<>?/\\|#%']+/g, '_').trim() || 'skill') + '.md';
          await post(`${base}/items(${it.Id})/AttachmentFiles/add(FileName='${encodeURIComponent(fn)}')`, new Blob([body], { type: 'text/markdown' }));
          files.push(fn);
        }
        if (file && !files.some(f => f.toLowerCase() === String(file).toLowerCase())) { notes.push(`주의: '${file}' 파일이 첨부돼 있지 않아요. 직접 올려 주세요`); }
        await post(`${base}/items(${it.Id})`, JSON.stringify({ Solutions: JSON.stringify([rest]) }), { ...JSON_BODY, 'X-HTTP-Method': 'MERGE', 'IF-MATCH': '*' });
        notes.push('JSON 정리');
      } else if (Array.isArray(sols) && sols.length > 1) { notes.push('JSON 은 그대로 (솔루션이 여러 개)'); }
      report.push({ 대상: name, '첨부 파일': files.join(', ') || '없음', 결과: notes.join(' · ') || '바뀐 것 없음' });
    } catch (e) { failed++; report.push({ 대상: name, 결과: '실패 ' + e.message }); }
  }

  /* 2. 기본 보기에 '첨부 파일' 보여 주기 */
  try {
    const vf = `${base}/defaultview/viewfields`;
    const names = (await get(vf)).Items || [];
    if (names.indexOf('Attachments') < 0) {
      await post(`${vf}/addviewfield('Attachments')`);
      const at = names.indexOf('Solutions');
      if (at >= 0) { await post(`${vf}/moveviewfieldto`, JSON.stringify({ field: 'Attachments', index: at }), JSON_BODY); }
    }
    report.push({ 대상: '목록 보기', 결과: "'첨부 파일' 표시" });
  } catch (e) { report.push({ 대상: '목록 보기', 결과: '실패 ' + e.message }); }

  /* 3. 열 두 개 지우기 */
  const have = ((await get(`${base}/fields?$select=InternalName&$top=5000`)).value || []).map(f => f.InternalName);
  for (const [name, label] of [['CaseFileName', '파일 이름'], ['FilePreview', '미리보기 내용']]) {
    const row = { 대상: `'${label}' 열` };
    if (have.indexOf(name) < 0) { row.결과 = '없음'; }
    else if (failed) { row.결과 = '지우지 않음 (실패한 항목이 있어요)'; }
    else {
      try {
        await post(`${base}/fields/getbyinternalnameortitle('${name}')`, undefined, { 'X-HTTP-Method': 'DELETE', 'IF-MATCH': '*' });
        row.결과 = '지움';
      } catch (e) { row.결과 = '실패 ' + e.message; }
    }
    report.push(row);
  }
  console.table(report);
  console.log(report.some(r => /^실패/.test(r.결과)) ? '⚠ 실패한 줄이 있어요. 위 표를 확인하고 다시 실행해 주세요.' : '✅ 끝났어요. 목록을 새로 고침해서 확인해 보세요.');
})().catch(e => console.error('중간에 멈췄어요:', e.message));
