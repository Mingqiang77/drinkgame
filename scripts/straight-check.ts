import { parseCombo } from '../src/shared/games/wuhuaguo';

const c = (r: number, s = 0) => ({ r, s });
const cases: { name: string; cards: ReturnType<typeof c>[] }[] = [
  { name: '3-4-5-6 (4 张顺子)', cards: [c(3), c(4), c(5), c(6)] },
  { name: '10-J-Q-K-A (5 张顺子)', cards: [c(10), c(11), c(12), c(13), c(14)] },
  { name: '3-4-5 (3 张，不应成立)', cards: [c(3), c(4), c(5)] },
  { name: 'QQQQ (炸弹)', cards: [c(12), c(12), c(12), c(12)] },
  { name: 'J-Q-K-A-2 (含 2，不应成立)', cards: [c(11), c(12), c(13), c(14), c(15)] },
];

for (const t of cases) {
  const combo = parseCombo(t.cards);
  console.log(`${t.name} -> ${combo ? `${combo.type} rank=${combo.rank} len=${combo.len}` : '不成立'}`);
}
