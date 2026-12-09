/*
 * html2canvas 를 HTML 자동 썸네일용 문자열 모듈로 만들기 (한 번만 돌리면 돼요. html2canvas 버전을 바꿀 때 다시)
 *   npm i html2canvas@1.4.1 --no-save && node scripts/build-h2c-inline.js   (패키지는 생성할 때만 잠깐 필요해요)
 * 결과: src/webparts/muniAgentHub/components/h2cSource.ts
 * 왜: 썸네일은 올린 HTML 을 격리된 칸(sandbox, 스크립트 허용 · 사이트 접근 없음) 안에서 실행해 그 칸이 스스로 찍게 해요.
 *     그 칸 안에 넣을 캡처 코드를 외부 CDN 없이 Hub 패키지에 담아 보내려고 원본 코드를 문자열로 넣어 둬요.
 */
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'html2canvas', 'dist', 'html2canvas.min.js'), 'utf8')
  .replace(/<\/script/gi, '<\/script');
const out = '/* 자동 생성 파일 (scripts/build-h2c-inline.js). 고치지 마세요. html2canvas 1.4.1 (MIT) */\n'
  + '/* eslint-disable */\n'
  + 'export const H2C_SOURCE: string = ' + JSON.stringify(src) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'src', 'webparts', 'muniAgentHub', 'components', 'h2cSource.ts'), out);
console.log('완료: h2cSource.ts (' + Math.round(out.length / 1024) + ' KB)');
