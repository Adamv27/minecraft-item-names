// Night hills behind the tooltip: seeded, so it looks the same every visit.
function drawLandscape(canvas) {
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
