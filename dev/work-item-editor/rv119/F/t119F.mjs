// 119F：房間牆的面名＝室內面／外側面；樑柱、料、地板天花照舊
// 執行（在 scratchpad）：node rv119/F/t119F.mjs（MOD 預設 mod87.mjs＝rebuild119 產物）
import { N, ok, done } from '../A/h119.mjs';
const { dtSolids, dtFaceName } = N;
const T = 150, W = 3600, D = 3000, H = 2600;
const site = [
  { id: 'f', name: '房間・地板', room: 1, size: [W + 2 * T, T, D + 2 * T], pos: [0, -T / 2, 0] },
  { id: 'c', name: '房間・天花樓板', room: 1, size: [W + 2 * T, T, D + 2 * T], pos: [0, H + T / 2, 0] },
  { id: 'L', name: '房間・左牆', room: 1, size: [T, H, D], pos: [-W / 2 - T / 2, H / 2, 0] },
  { id: 'R', name: '房間・右牆', room: 1, size: [T, H, D], pos: [W / 2 + T / 2, H / 2, 0] },
  { id: 'B', name: '房間・後牆', room: 1, size: [W + 2 * T, H, T], pos: [0, H / 2, -D / 2 - T / 2] },
  { id: 'F', name: '房間・前牆', room: 1, size: [W + 2 * T, H, T], pos: [0, H / 2, D / 2 + T / 2] },
  { id: 'beam', name: 'RC 樑', size: [W, 500, 300], pos: [0, 2350, -1350] },
];
const item = { assemblyItems: [{ instanceId: 'p', name: '料', length: 1000, h: 27, w: 33, pos: [0, 1000, 0], rot: [0, 0, 0] }], extraLayers: [], site };
const S = dtSolids(item, null), g = (id) => S.find(s => s.id === id);
ok(dtFaceName(g('L'), '+x') === '室內面' && dtFaceName(g('L'), '-x') === '外側面', '左牆：+x 朝室內', [dtFaceName(g('L'), '+x'), dtFaceName(g('L'), '-x')]);
ok(dtFaceName(g('R'), '-x') === '室內面' && dtFaceName(g('R'), '+x') === '外側面', '右牆：-x 朝室內');
ok(dtFaceName(g('B'), '+z') === '室內面' && dtFaceName(g('F'), '-z') === '室內面' && dtFaceName(g('F'), '+z') === '外側面', '前後牆');
ok(dtFaceName(g('L'), '+z') === '前面', '牆的端面照舊（不在牆厚方向的那一軸，房間中心在 z=0 且牆中心也在 0）', dtFaceName(g('L'), '+z'));
ok(dtFaceName(g('c'), '-y') === '底面' && dtFaceName(g('f'), '+y') === '頂面', '天花、地板照舊');
ok(dtFaceName(g('beam'), '+z') === '前面', '不是房間的樑照舊');
ok(dtFaceName(g('p'), '+y') === '頂面' && dtFaceName(g('p'), '+x') === '右面', '料照舊');
const noRoom = dtSolids({ ...item, site: site.map(x => ({ ...x, room: undefined })) }, null);
ok(dtFaceName(noRoom.find(s => s.id === 'L'), '+x') === '右面', '沒有 room 旗標＝照舊');
done('t119F');
