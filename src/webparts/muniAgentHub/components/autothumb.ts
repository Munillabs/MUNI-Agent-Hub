/* 결과 이미지 1번 → 카드 썸네일(가로 2:1) · 상세 화면 프로필(정사각형) 자동 편집
   (HTML 파일 첫 화면 캡처 · 이름 카드로 자동 프로필을 만드는 기능은 뺐어요) */

const W = 1280, H = 640;

function toPng(c: HTMLCanvasElement): Promise<{ data: ArrayBuffer; url: string; size: number }> {
  return new Promise((resolve, reject) => {
    c.toBlob(b => {
      if (!b) { reject(new Error('이미지를 만들지 못했어요')); return; }
      b.arrayBuffer().then(data => resolve({ data, url: URL.createObjectURL(b), size: b.size }), reject);
    }, 'image/png');
  });
}

/* ---------- 결과 이미지 1번 → 썸네일 · 프로필 자동 편집 ---------- */
export interface ICropped { ext: string; data: ArrayBuffer; url: string; name: string; size: number }

/** 이미지를 칸에 꽉 차게 잘라 그려요. 가로는 가운데, 세로는 위쪽 기준 (화면 캡처는 위쪽이 중요해서) */
function coverTop(img: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  g.drawImage(img, (w - dw) / 2, 0, dw, dh);
  return c;
}

/** 결과 이미지(주소)로 카드 썸네일(1280×640)과 프로필(600×600)을 만들어요 */
export async function thumbFromImage(src: string): Promise<{ thumb: ICropped; icon: ICropped }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => { const im = new Image(); im.onload = () => resolve(im); im.onerror = () => reject(new Error('img')); im.src = src; });
  const t = await toPng(coverTop(img, W, H));
  const i = await toPng(coverTop(img, 600, 600));
  return {
    thumb: { ext: 'png', data: t.data, url: t.url, size: t.size, name: '자동 썸네일(결과 이미지).png' },
    icon: { ext: 'png', data: i.data, url: i.url, size: i.size, name: '자동 프로필(결과 이미지).png' }
  };
}
