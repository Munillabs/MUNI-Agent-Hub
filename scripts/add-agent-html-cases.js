/*
 * MUNIVERSE 데모 사례 2개 넣기 — Agent 1개 · HTML 1개 (새 사례 목록 HubCases용, 브라우저 콘솔용)
 *
 *   1. 제조 / B전자 품질경영팀 — Agent '주간 품질 보고 작성기'
 *   2. 공공·국제기관 / D공사 기획예산처 — HTML '파일럿 효과 측정 대시보드'
 *   지금 사례 폼의 칸에 맞춰 채웠어요: 한 줄 설명 · 소개(개요 · 활용 목적 · 활용 방식)
 *   · Agent 구성 정보(사용 대상 · 모델 · 실행 방식 · 지침 · 지식 원본 · 도구 · 예시 프롬프트) / HTML 내용(화면 구성).
 *   HTML 사례는 예시 데이터로 동작하는 원본 파일(pilot-effect-dashboard.html)도 첨부해요.
 *   담당자 = 실행한 사람.
 *
 * 쓰는 법: MUNIVERSE 사이트를 열고 F12 → Console 에 이 파일 전체를 붙여 넣고 Enter.
 * 같은 프로젝트 이름(Title)이 이미 있으면 건너뛰어요.
 */
(async () => {
  const LIST = 'HubCases';
  const CASES = [
    {
      "Title": "공장별 품질 검사 데이터 취합 및 주간 보고 작성",
      "Industry": "제조",
      "Client": "B전자",
      "Dept": "품질경영팀",
      "Period": "2026 2분기",
      "sol": {
        "kind": "agent",
        "name": "주간 품질 보고 작성기",
        "does": "공장별 검사 데이터로 주간 품질 보고 초안 작성",
        "desc": "공장 3곳의 검사 결과 파일을 읽어 주간 품질 보고 초안과 불량 원인 요약을 만드는 Agent예요. 담당자는 숫자와 결론만 확인해요.",
        "before": "매주 금요일 오후, 공장 3곳의 검사 엑셀을 모아 보고서 양식에 옮겨 적고 불량 원인 설명을 새로 씀",
        "after": "금요일 아침에 보고 초안이 Teams로 도착하고, 담당자는 숫자와 결론만 확인해 30분 안에 보고 완료",
        "use": "문서 작성",
        "who": [
          "품질경영팀 담당자",
          "공장 품질 책임자"
        ],
        "model": [
          "GPT-4.1"
        ],
        "run": [
          "자동 실행",
          "매주 금요일 오전 8시"
        ],
        "ins": "너는 B전자 품질경영팀의 주간 품질 보고 작성자야.\n- 이번 주(월~금) 공장 3곳의 검사 결과 파일만 근거로 써.\n- 순서: ① 요약 3줄 ② 공장별 불량률 표 ③ 목표(0.5%)를 넘은 라인 ④ 불량 원인 후보 ⑤ 다음 주 조치.\n- 불량률은 소수 둘째 자리까지 쓰고, 지난주 대비 증감을 ▲▼로 표시해.\n- 원인은 '추정'이라고 밝히고 근거(라인 · 공정 · 불량 유형)를 붙여.\n- 숫자를 지어내지 마. 빠진 데이터는 '자료 없음'으로 적어.",
        "data": [
          "품질경영팀 SharePoint > 검사 결과 (공장별 주간 엑셀)",
          "주간 품질 보고 양식 (Word)",
          "불량 유형 코드표",
          "지난 12주 품질 보고서"
        ],
        "tools": [
          "SharePoint 문서 읽기",
          "Excel 표 분석",
          "Word 문서 만들기",
          "Teams 메시지 보내기"
        ],
        "agents": [
          "불량 원인 분석 Agent"
        ],
        "skills": [
          "불량 유형 코드 분류 기준",
          "주간 보고 경영진 요약"
        ],
        "ex": [
          {
            "t": "데이터 취합 · 초안",
            "q": "지난주 공장 3곳의 품질 검사 결과 파일을 읽고, 주간 품질 보고 양식에 맞춰 초안을 써줘. 불량률이 목표(0.5%)를 넘은 라인은 따로 표시하고 원인 후보를 3개씩 적어줘."
          },
          {
            "t": "불량 원인 · 조치",
            "q": "목표 불량률을 넘은 라인마다 지난 8주 불량 유형 추이를 비교해서, 원인 후보를 공정 · 설비 · 자재 · 작업자 네 가지로 나눠 정리해줘. 후보마다 확인할 데이터와 담당 부서를 붙이고, 다음 주 조치를 우선순위대로 3개 제안해줘."
          },
          {
            "t": "경영진 요약 메일",
            "q": "확정된 주간 품질 보고서로 경영진에게 보낼 메일을 써줘. 첫 줄에 결론, 이어서 핵심 숫자 3개와 조치가 필요한 라인만 글머리표로 쓰고 5줄을 넘기지 마."
          }
        ]
      }
    },
    {
      "Title": "파일럿 4주 효과 측정 및 전사 확대 보고",
      "Industry": "공공·국제기관",
      "Client": "D공사",
      "Dept": "기획예산처",
      "Period": "2025 4분기",
      "sol": {
        "kind": "html",
        "name": "파일럿 효과 측정 대시보드",
        "does": "사전 · 사후 시간 기록과 설문으로 파일럿 효과 한눈에 보기",
        "desc": "시간 기록과 만족도 설문 CSV를 넣으면 시나리오별 절감 시간과 전사 확대 시 예상 효과를 보여 주는 HTML 도구예요. 브라우저에서 바로 열려요.",
        "before": "파일럿 참여자 300명의 시간 기록과 Forms 설문을 엑셀 피벗으로 따로 집계하느라 결과 정리에 이틀이 걸림",
        "after": "CSV 두 개를 끌어 넣자마자 결과 화면이 나오고, 그 화면을 그대로 전사 확대 결정 보고에 사용",
        "use": "데이터 분석",
        "parts": [
          "시나리오별 사전 · 사후 시간 막대",
          "부서별 절감 시간",
          "추천 의향(NPS) · 만족도 분포",
          "전사 확대 시 예상 효과 (보수적 65% 적용)",
          "참여자 의견 모음과 요약 문장"
        ]
      },
      "attachName": "pilot-effect-dashboard.html",
      "attach": "<!DOCTYPE html>\n<html lang=\"ko\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>파일럿 효과 측정 대시보드</title>\n<style>\nbody{margin:0;font-family:'Pretendard','Malgun Gothic',sans-serif;background:#f4f6f9;color:#1d2430}\nmain{max-width:1080px;margin:0 auto;padding:32px 24px}\nh1{font-size:24px;margin:0 0 4px}.sub{color:#6b7684;margin:0 0 24px;font-size:14px}\n.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.card{background:#fff;border:1px solid #dfe5ec;border-radius:12px;padding:20px}\n.card.wide{grid-column:1/-1}h2{font-size:16px;margin:0 0 14px}\n.row{display:grid;grid-template-columns:140px 1fr 70px;align-items:center;gap:10px;font-size:13px;margin:8px 0}\n.bar{height:10px;border-radius:5px;background:#e6ebf1;position:relative}.bar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px}\n.pre{background:#b8c2cf}.post{background:#2f6fde}.dept{background:#18a07a}.nps{background:#f0a020}\n.legend{font-size:12px;color:#6b7684;margin-bottom:6px}.legend b{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 4px 0 10px;vertical-align:-1px}\n.kpi{display:flex;gap:24px;flex-wrap:wrap}.kpi div{flex:1;min-width:150px}.kpi strong{display:block;font-size:26px;color:#2f6fde}.kpi span{font-size:13px;color:#6b7684}\nul{margin:0;padding-left:18px;font-size:14px;line-height:1.8}.sum{background:#eef4ff;border-radius:8px;padding:12px 14px;font-size:14px;margin-top:12px}\n.drop{border:2px dashed #c5cfdb;border-radius:12px;padding:16px;text-align:center;color:#6b7684;font-size:13px;margin-bottom:16px;background:#fff}\n</style></head><body><main>\n<h1>파일럿 효과 측정 대시보드</h1>\n<p class=\"sub\">D공사 기획예산처 · Copilot 파일럿 4주 (참여 300명) · 예시 데이터</p>\n<div class=\"drop\">시간 기록 CSV · 설문 결과 CSV를 여기에 끌어다 놓으세요 (지금은 예시 데이터로 보여요)</div>\n<div class=\"grid\">\n<section class=\"card wide\"><h2>시나리오별 사전 · 사후 시간 (건당 분)</h2>\n<div class=\"legend\"><b class=\"pre\"></b>사전<b class=\"post\"></b>사후</div><div id=\"scn\"></div></section>\n<section class=\"card\"><h2>부서별 주간 절감 시간</h2><div id=\"dept\"></div></section>\n<section class=\"card\"><h2>추천 의향(NPS) · 만족도</h2><div id=\"nps\"></div></section>\n<section class=\"card wide\"><h2>전사 확대 시 예상 효과 (보수적 65% 적용)</h2>\n<div class=\"kpi\"><div><strong id=\"k1\"></strong><span>대상 인원</span></div><div><strong id=\"k2\"></strong><span>연간 절감 시간</span></div><div><strong id=\"k3\"></strong><span>1인당 주간 절감</span></div></div></section>\n<section class=\"card wide\"><h2>참여자 의견</h2>\n<ul><li>회의록 정리가 회의 끝나고 5분이면 끝나요.</li><li>보고서 초안을 받아서 고치는 방식이 훨씬 편해요.</li><li>엑셀 수식 물어보는 시간이 거의 없어졌어요.</li><li>처음 1주는 프롬프트 쓰는 게 어려웠어요. 예시가 더 있으면 좋겠어요.</li></ul>\n<p class=\"sum\" id=\"sum\"></p></section>\n</div></main>\n<script>\nvar SCN=[['회의록 작성',45,18],['보고서 초안',120,50],['자료 요약',40,15],['엑셀 분석',60,30],['메일 회신',20,9]];\nvar DEPT=[['기획예산처',52],['인사처',38],['재무처',41],['사업본부',66]];\nvar NPS=[['추천 (9~10점)',58],['중립 (7~8점)',30],['비추천 (0~6점)',12]];\nfunction rows(id,data,max,cls,unit){document.getElementById(id).innerHTML=data.map(function(d){\n return '<div class=\"row\"><span>'+d[0]+'</span><div class=\"bar\"><i class=\"'+cls+'\" style=\"width:'+(d[1]/max*100)+'%\"></i></div><span>'+d[1]+unit+'</span></div>';}).join('');}\ndocument.getElementById('scn').innerHTML=SCN.map(function(d){return '<div class=\"row\"><span>'+d[0]+'</span><div><div class=\"bar\" style=\"margin-bottom:4px\"><i class=\"pre\" style=\"width:'+(d[1]/120*100)+'%\"></i></div><div class=\"bar\"><i class=\"post\" style=\"width:'+(d[2]/120*100)+'%\"></i></div></div><span>'+d[1]+' → '+d[2]+'</span></div>';}).join('');\nrows('dept',DEPT,70,'dept','시간');rows('nps',NPS,100,'nps','%');\nvar staff=2400,perWeek=2.6*0.65;\ndocument.getElementById('k1').textContent=staff.toLocaleString()+'명';\ndocument.getElementById('k2').textContent=Math.round(staff*perWeek*48).toLocaleString()+'시간';\ndocument.getElementById('k3').textContent=perWeek.toFixed(1)+'시간';\ndocument.getElementById('sum').textContent='파일럿 참여자는 주요 업무 시간이 평균 58% 줄었고, 58%가 동료에게 추천하겠다고 답했어요. 보수적으로 65%만 반영해도 전사 확대 시 연간 약 '+Math.round(staff*perWeek*48/10000)+'만 시간을 줄일 수 있어요.';\n</script></body></html>\n"
    }
  ];

  const web = (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl)
    || location.origin + (location.pathname.match(/^\/(sites|teams)\/[^/]+/) || [''])[0];
  const me = window._spPageContextInfo && window._spPageContextInfo.userId;
  const base = `${web}/_api/web/lists/getbytitle('${LIST.replace(/'/g, "''")}')`;
  const digest = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: { Accept: 'application/json;odata=nometadata' } })).json()).FormDigestValue;
  const have = new Set(((await (await fetch(base + '/items?$select=Title&$top=5000', { headers: { Accept: 'application/json;odata=nometadata' } })).json()).value || []).map(x => x.Title));
  const report = [];
  for (const c of CASES) {
    if (have.has(c.Title)) { report.push({ 사례: c.Title, 결과: '이미 있음 (건너뜀)' }); continue; }
    const item = { Title: c.Title, Industry: c.Industry, Client: c.Client, Dept: c.Dept, Period: c.Period, ContactId: me || null, Solutions: JSON.stringify([c.sol]) };
    const r = await fetch(base + '/items', {
      method: 'POST',
      headers: { Accept: 'application/json;odata=nometadata', 'Content-Type': 'application/json;odata=nometadata', 'X-RequestDigest': digest },
      body: JSON.stringify(item)
    });
    if (!r.ok) { report.push({ 사례: c.Title, 결과: '실패 ' + r.status + ' ' + (await r.text()).slice(0, 120) }); continue; }
    const id = (await r.json()).Id;
    let note = '';
    if (c.attach && c.attachName) {
      const up = await fetch(`${base}/items(${id})/AttachmentFiles/add(FileName='${encodeURIComponent(c.attachName)}')`, {
        method: 'POST', headers: { Accept: 'application/json;odata=nometadata', 'X-RequestDigest': digest },
        body: new Blob([c.attach], { type: 'text/html' })
      });
      note = up.ok ? ' · 원본 파일 첨부' : ' · 첨부 실패 ' + up.status;
    }
    report.push({ 사례: c.Title, 결과: '번호 ' + id + note });
  }
  console.table(report);
  console.log('✅ 끝났어요. MUNIVERSE의 Client Case에서 확인해 보세요.');
})().catch(e => console.error('중간에 멈췄어요:', e.message));
