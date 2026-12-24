// Original 16×16 item drawings for the preview. Returns null when there is no drawing for an item.
const Sprites = (() => {
  // outline, dark, mid, light
  const MATERIALS = {
    wooden: ['#3A2811', '#6B4E23', '#8F6B34', '#B48D50'], stone: ['#333333', '#6A6A6A', '#8C8C8C', '#B4B4B4'],
    copper: ['#5A2715', '#A34E31', '#D0704C', '#F2A07C'], iron: ['#3C3C3C', '#9A9A9A', '#D2D2D2', '#FFFFFF'],
    golden: ['#6A4307', '#C98A17', '#F5C93A', '#FFF6A0'], diamond: ['#0C4A46', '#1FA396', '#40DCCB', '#B9FFF5'],
    netherite: ['#1B1719', '#38333A', '#524A54', '#7B7079'], leather: ['#3F2010', '#7A4423', '#A05F35', '#C58455'],
    chainmail: ['#2C2C2E', '#5E5E63', '#88888E', '#BDBDC4'], turtle: ['#17401B', '#2D7A34', '#45A84C', '#83D685'],
    prismarine: ['#143F3D', '#2D7F78', '#4FB3A6', '#A3E6D8'], gray: ['#2D2D38', '#6E6E82', '#9A9AAE', '#CFCFDC'],
    purple: ['#33104F', '#6D2A9C', '#9445C9', '#D09BF2'],
  };
  const FIXED = { S: '#33210D', s: '#6E4B21', t: '#97703A', w: '#E6E6E6', r: '#C62F2F', k: '#232323' };
  const HANDLE = n => Array.from({ length: n }, (_, i) => '.'.repeat(n - i) + 'stS'); // diagonal, going down-left

  const GRIDS = {
    sword: ['............oooo', '...........ollmo', '..........ollmmo', '.........ollmmo.', '........ollmmo..',
      '.......ollmmo...', '......ollmmo....', '.oo..ollmmo.....', '.olooolmmo......', '..olmomoo.......',
      '...oloo.........', '..stoomoo.......', '.stS.oodmo......', 'stS....ooo......', 'SS..............'],
    pickaxe: ['................', '....oooooo......', '...ollllmmoo....', '....oooommmdss..', '........ommstS..',
      '.........sstmo..', '........stSomdo.', '.......stS.olmo.', '......stS..olmo.', '.....stS...olmo.',
      '....stS....olmo.', '...stS......omo.', '..stS.......omo.', '.stS.........o..', '.SS.............'],
    axe: ['................', '........ooo.....', '.......ollmo....', '......ollmmmss..', '.....olllmmstS..',
      '.....ollmmstSo..', '.....olmmstSmmo.', '......oostSmmdo.', '.......stS.ooo..', ...HANDLE(6), '.SS.............'],
    shovel: ['................', '..........oooo..', '.........ollmmo.', '.........olmmmo.', '.........ommmdo.',
      '........stomdo..', '.......stSooo...', ...HANDLE(6), '.SS.............'],
    hoe: ['................', '......ooooo.....', '.....ollmmmoss..', '......ooommdtS..', '.........omstdo.',
      '.........stSoo..', '........stS.....', ...HANDLE(7), '.SS.............'],
    spear: ['............ooo.', '...........ollo.', '..........ollmo.', '.........ollmdo.', '.........olmdo..',
      '........stooo...', ...HANDLE(7), '.SS.............'],
    helmet: ['', '', '', '....oooooooo....', '...ollllmmmmo...', '..ollmmmmmmmdo..', '..olmmmmmmmmdo..',
      '..olmmmmmmmmdo..', '..olmoooooomdo..', '..olmo....omdo..', '..olmo....omdo..', '..oooo....oooo..'],
    chestplate: ['', '..oooo....oooo..', '.ollmmo..ommmdo.', '.olmmmmoommmmdo.', '.olmmmmmmmmmmdo.', '.olmmmmmmmmmmdo.',
      '.oooolmmmmdoooo.', '....olmmmmdo....', '....olmmmmdo....', '....olmmmmdo....', '....olmmmmdo....', '....olmmmmdo....',
      '....oddddddo....', '....oooooooo....'],
    leggings: ['', '...oooooooooo...', '...ollmmmmmdo...', '...olmmmmmmdo...', '...olmmmmmmdo...', '...olmmoommdo...',
      '...olmo..omdo...', '...olmo..omdo...', '...olmo..omdo...', '...olmo..omdo...', '...olmo..omdo...', '...olmo..omdo...',
      '...oddo..oddo...', '...oooo..oooo...'],
    boots: ['', '', '', '..ooooo..ooooo..', '..olmdo..olmdo..', '..olmdo..olmdo..', '..olmdo..olmdo..', '..olmdo..olmdo..',
      '.oolmdo..olmdoo.', '.ollmdo..olmmdo.', '.oddddo..oddddo.', '.oooooo..oooooo.'],
    bow: ['', '.......SSSSSSS..', '.....SStttsssS..', '....SttsSSSSSw..', '...SttSS....w...', '..SttS.....w....', '..StS.....w.....',
      '.SttS....w......', '.StS....w.......', '.StS...w........', '.StS..w.........', '.SsS.w..........', '.SsSw...........', '.SSS............'],
    crossbow: ['', '..SSSSSSSSSS....', '.SttttttttttS...', '.StSSSSSSSSSw...', '.StSttS....w....', '.StSsttS..w.....', '.StS.SttSw......',
      '.StS..SttS......', '.StS..wSttS.....', '.StS.w..SttS....', '.StSw....SttS...', '..Sw......SttS..', '...........SttS.', '............SSS.'],
    trident: ['..........oo.oo.', '.........oloolo.', '........olo.olo.', '.......olo.olooo', '.......omooloolo', '........omlo.olo',
      '........omomolo.', '.......omdoomo..', '......omdo.oo...', '.....omdo.......', '....omdo........', '...omdo.........', '..omdo..........', '.omdo...........', '.ooo............'],
    mace: ['', '.......oooooo...', '......ollllmmo..', '......ollmmmdo..', '......olmmmmdo..', '......olmmmddo..', '......ommmdddo..',
      '.......oooooo...', '......stS.......', '.....stS........', '....stS.........', '...stS..........', '..ooS...........', '.olmo...........', '..oo............'],
    rod: ['', '.............SS.', '............stw.', '...........stSw.', '..........stS.w.', '.........stS..w.', '........stS...w.',
      '.......stS....w.', '......stS.....w.', '.....stS......w.', '....stS......kw.', '...stS.......kk.', '..stS...........', '.stS............', '.SS.............'],
    shield: ['', '...oooooooooo...', '...ottttttttoo..', '...otssssssso...', '...otssllssso...', '...otsllmmsso...', '...otsllmmsso...', '...otssmmssso...',
      '...otssssssso...', '...otssssssso...', '....otssssso....', '.....otssso.....', '......oooo......'],
    elytra: ['', '....oo....oo....', '...olmo..olmo...', '..olmmo..olmmo..', '..olmmoooolmmo..', '.olmmmdoodmmmmo.', '.olmmmdoodmmmmo.', '.olmmdo..odmmmo.',
      '.olmmdo..odmmmo.', '.olmdo....odmmo.', '.olmdo....odmmo.', '.oldo......odmo.', '..oo........oo..'],
    shears: ['', '...........oo...', '..........olmo..', '.........olmo...', '....oo..olmo....', '...olmoolmo.....', '....olmlmo......', '.....orroo......',
      '...rrrommmo.....', '..r..rroolmo....', '..r..r.r.oo.....', '...rr..r........'],
    book: ['', '', '....oooooooooo..', '...olmmmmmmmdo..', '..olmmmmmmmdwo..', '..olmmllmmmdwo..', '.olmmllmmmdwo...', '.olmmmmmmmdwo...', 'olmmmmmmmdwo....',
      'oddddddddwwo....', 'owwwwwwwwwo.....', '.ooooooooo......'],
  };
  const PALETTE_FOR = { trident: 'prismarine', mace: 'stone', shield: 'iron', elytra: 'gray', shears: 'iron', book: 'purple' };

  function draw(id) {
    const type = MC.itemType(id);
    const grid = GRIDS[type];
    if (!grid) return null;
    const material = PALETTE_FOR[type] || id.split('_')[0];
    const [o, d, m, l] = MATERIALS[material] || MATERIALS.iron;
    const colors = { ...FIXED, o, d, m, l };
    const canvas = Object.assign(document.createElement('canvas'), { width: 16, height: 16 });
    const ctx = canvas.getContext('2d');
    grid.forEach((row, y) => [...row].forEach((c, x) => {
      if (colors[c]) { ctx.fillStyle = colors[c]; ctx.fillRect(x, y, 1, 1); }
    }));
    return canvas.toDataURL();
  }

  // Night hills behind the tooltip: seeded, so it looks the same every visit.
  function landscape(canvas) {
    const W = (canvas.width = 140), H = (canvas.height = 110);
    const ctx = canvas.getContext('2d');
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    ['#1B2447', '#222E57', '#2C3B69', '#3A4D7C', '#4F668F'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 17, W, H); });
    for (let i = 0; i < 45; i++) { ctx.fillStyle = rand() > 0.6 ? '#FFFFFF' : '#8FA0CC'; ctx.fillRect(rand() * W | 0, rand() * 50 | 0, 1, 1); }
    ctx.fillStyle = '#E8ECF5'; ctx.fillRect(112, 9, 9, 9);
    ctx.fillStyle = '#C5CDDF'; ctx.fillRect(114, 11, 2, 2); ctx.fillRect(118, 14, 2, 2);
    const hill = (base, size, step, top, body) => {
      let y = base;
      for (let x = 0; x < W; x += step) {
        y = Math.max(base - size, Math.min(base + size, y + Math.round((rand() - 0.5) * 3) * 2));
        ctx.fillStyle = body; ctx.fillRect(x, y, step, H);
        ctx.fillStyle = top; ctx.fillRect(x, y, step, 2);
      }
    };
    hill(70, 10, 4, '#2F4A5E', '#28405A');
    hill(84, 7, 5, '#2C5A41', '#234534');
    hill(98, 4, 7, '#3C7A35', '#3B2C20');
  }

  return { draw, landscape };
})();
