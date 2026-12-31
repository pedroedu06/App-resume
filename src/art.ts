import { Category } from './data';

// Illustrations share a 200x200 viewBox and take the colors of their category.
const SHAPES: Record<string, (a: string, b: string) => string> = {
  gym: (a, b) => `<g transform="rotate(-24 100 100)"><rect x="10" y="92" width="180" height="16" rx="8" fill="${b}"/><rect x="34" y="42" width="26" height="116" rx="9" fill="${a}"/><rect x="140" y="42" width="26" height="116" rx="9" fill="${a}"/><rect x="18" y="62" width="18" height="76" rx="7" fill="${a}"/><rect x="164" y="62" width="18" height="76" rx="7" fill="${a}"/><path d="M52 42v116M158 42v116" stroke="${b}" stroke-width="5"/></g>`,
  run: (a, b) => `<path d="M24 70q2-14 14-10 18 10 34-8 6-6 14 0l40 34q12 9 32 12 22 4 22 24v10H24q-8-32 0-62z" fill="${a}"/><path d="M20 132h160v10q0 12-14 12H34q-14 0-14-12z" fill="${b}"/><path d="M84 84l16-14M98 96l16-14M112 108l16-14" stroke="${b}" stroke-width="7" stroke-linecap="round"/>`,
  claude: (a, b) => `<circle cx="100" cy="100" r="76" fill="${a}"/><circle cx="100" cy="100" r="60" fill="${b}"/>${Array.from({ length: 12 }, (_, i) => `<rect x="97" y="46" width="6" height="12" fill="${a}" transform="rotate(${i * 30} 100 100)"/>`).join('')}<path d="M100 100V62M100 100l27 16" stroke="${a}" stroke-width="9" stroke-linecap="round"/>`,
  valorant: (a, b) => `<circle cx="100" cy="100" r="58" fill="none" stroke="${a}" stroke-width="13"/><path d="M100 14v56M100 130v56M14 100h56M130 100h56" stroke="${a}" stroke-width="13"/><circle cx="100" cy="100" r="9" fill="${b}"/>`,
  fortnite: (a, b) => `<path d="M100 100V166q0 16 16 16t16-16" fill="none" stroke="${b}" stroke-width="9" stroke-linecap="round"/><path d="M18 102a82 78 0 0 1 164 0q-14-14-27 0-14-14-28 0-13-14-27 0-14-14-27 0-14-14-28 0-13-14-27 0z" fill="${a}"/><path d="M100 24q-26 30-27 78M100 24q26 30 27 78M100 12v12" fill="none" stroke="${b}" stroke-width="5"/>`,
  games: (a, b) => `<path d="M56 56h88c30 0 44 54 40 84-3 24-26 22-40 2l-8-12H64l-8 12c-14 20-37 22-40-2-4-30 10-84 40-84z" fill="${a}"/><path d="M62 78v32M46 94h32" stroke="${b}" stroke-width="11" stroke-linecap="round"/><circle cx="131" cy="104" r="8" fill="${b}"/><circle cx="149" cy="84" r="8" fill="${b}"/>`,
};
const star = (a: string, b: string) => `<path d="M100 14l25 54 59 7-44 41 12 59-52-29-52 29 12-59-44-41 59-7z" fill="${a}"/><path d="M100 14l25 54 59 7-84 29z" fill="${b}" opacity="0.55"/>`;
const svg = (box: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`;

export const categoryArt = (c: Pick<Category, 'id' | 'ink' | 'pop'>) => svg('0 0 200 200', (SHAPES[c.id] ?? star)(c.ink, c.pop));

function firework(x: number, y: number, r: number, color: string, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = i % 2 ? 0.72 : 1, cx = Math.cos(a), sy = Math.sin(a);
    const p = (v: number) => v.toFixed(1);
    return `<path d="M${p(x + cx * r * 0.3)} ${p(y + sy * r * 0.3)}L${p(x + cx * r * k)} ${p(y + sy * r * k)}" stroke="${color}" stroke-width="${p(r / 15)}" stroke-linecap="round"/><circle cx="${p(x + cx * r * (k + 0.14))}" cy="${p(y + sy * r * (k + 0.14))}" r="${p(r / 19)}" fill="${color}"/>`;
  }).join('');
}
export const SKY = svg('0 0 400 220', firework(330, 60, 62, '#ff6a45', 18) + firework(30, 92, 40, '#2450e0', 14) + firework(196, 190, 28, '#8f1230', 12));
export const BURST = svg('0 0 400 400', firework(200, 200, 165, '#ff6a45', 24) + firework(200, 200, 88, '#8f1230', 16) + firework(70, 60, 50, '#2450e0', 12));
export const SMALL_BURST = svg('0 0 200 200', firework(100, 100, 85, '#ffd23f', 18));
export const ICON = firework(200, 200, 112, '#17110b', 12) + firework(200, 200, 58, '#e8431f', 8);
