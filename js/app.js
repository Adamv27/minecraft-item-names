// UI: editors write into `state`, then refresh() redraws the preview and command.
(() => {
  const STORAGE_KEY = 'item-name-forge';
  const $ = id => document.getElementById(id);

  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') el.className = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k in el && !k.startsWith('aria-')) el[k] = v;
      else el.setAttribute(k, v);
    }
    el.append(...children);
    return el;
  }

  // ---- State ---------------------------------------------------------------
  const newLine = props => ({
    text: '', mode: 'solid', solid: '#AAAAAA', stops: [...MC.GRADIENTS.Ember], letters: [],
    bold: false, italic: false, underlined: false, strikethrough: false, obfuscated: false,
    marks: [], // formats per letter; see Command.letterFormats
    ...props,
  });
  const defaults = () => ({
    item: 'diamond_sword', target: '@p', count: 1, rarity: 'epic', version: 'modern', short: false, showAll: false,
    name: newLine({ text: 'Sword', mode: 'gradient', solid: '#FFAA00', bold: true }),
    lore: [newLine({ text: 'A legendary blade', italic: true }), newLine({ text: 'Forged in the Nether', italic: true })],
    ench: { sharpness: 5, unbreaking: 3, mending: 1 },
  });

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !saved.name || !Array.isArray(saved.lore)) return defaults();
      const ench = Object.fromEntries(Object.entries(saved.ench || {}).filter(([id]) => Object.hasOwn(MC.ENCH_BY_ID, id)));
      return { ...defaults(), ...saved, name: newLine(saved.name), lore: saved.lore.map(newLine), ench };
    } catch { return defaults(); }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* private mode: just don't remember */ }
  }
  let state = load();

  // ---- Line editor -----------------------------------------------------------
  const FORMATS = [
    ['bold', 'B', 'Bold'], ['italic', 'I', 'Italic'], ['underlined', 'U', 'Underline'],
    ['strikethrough', 'S', 'Strikethrough'], ['obfuscated', '?!', 'Scrambled (obfuscated)'],
  ];
  const cssGradient = colors => (colors.length > 1 ? `linear-gradient(90deg, ${colors.join(', ')})` : colors[0]);

  function lineEditor(line, { label, placeholder, defaultLabel, defaultColor, collapsible, actions }) {
    const panel = h('div', { class: 'color-panel' });
    const selected = new Set(); // letter positions; empty means the whole line
    let chars = Command.letters(line.text);
    let syncPicker = null;
    const targets = () => (selected.size ? [...selected].sort((a, b) => a - b) : chars.map((_, i) => i));
    const changed = () => { updateChip(); updateTiles(); refresh(); };

    const chip = h('i');
    const updateChip = () => {
      const colors = Command.letterColors(line).filter(Boolean);
      chip.style.background = line.mode === 'gradient' ? cssGradient(line.stops)
        : line.mode === 'solid' ? line.solid : colors.length ? cssGradient(colors) : defaultColor();
    };

    const text = h('input', {
      type: 'text', value: line.text, placeholder, 'aria-label': label, autocomplete: 'off',
      oninput: () => { editText(); changed(); },
      onselect: () => selectFromText(),
      onkeyup: () => selectFromText(),
      onpointerup: () => setTimeout(selectFromText), // the browser collapses a selection after this event
    });

    // Keep every letter's color and formats attached to it when text is added or removed mid-line.
    function editText() {
      const before = chars;
      const after = Command.letters(text.value);
      const pastCaret = Command.letters(text.value.slice(text.selectionEnd)).length;
      const shortest = Math.min(before.length, after.length);
      let end = 0, start = 0;
      while (end < Math.min(shortest, pastCaret) && before.at(-1 - end) === after.at(-1 - end)) end++;
      while (start < shortest - end && before[start] === after[start]) start++;
      const added = after.length - end - start;
      const splice = (list, fallback) => {
        const like = list[start - 1] ?? list[before.length - end] ?? list[0] ?? fallback;
        list.splice(start, before.length - end - start, ...Array(added).fill(like));
        return list;
      };
      line.marks = splice(Command.letterFormats(line), Command.FORMATS.filter(f => line[f]));
      if (line.mode === 'letters') line.letters = splice(Command.letterColors(line), line.letters.at(-1) || '#FFFFFF');
      line.text = text.value;
      chars = after;
      selected.clear();
      drawTiles();
    }

    // Highlighting part of the text box selects the same letters.
    function selectFromText() {
      const at = offset => Command.letters(text.value.slice(0, offset)).length;
      selected.clear();
      for (let i = at(text.selectionStart); i < at(text.selectionEnd); i++) selected.add(i);
      updateTiles();
    }

    const formatButtons = FORMATS.map(([key, glyph, name]) => h('button', {
      type: 'button', class: `toggle f-${key}`, title: name, 'aria-label': name, 'data-format': key,
      onclick: () => {
        const marks = Command.letterFormats(line);
        const which = targets();
        const on = which.length ? !which.every(i => marks[i].includes(key)) : !line[key];
        which.forEach(i => { marks[i] = on ? [...marks[i], key] : marks[i].filter(f => f !== key); });
        line.marks = marks;
        if (which.length === chars.length) line[key] = on;
        changed();
      },
    }, glyph));
    const formats = h('div', { class: 'formats', role: 'group', 'aria-label': 'Text style' }, ...formatButtons);

    // Letter tiles: click or drag to choose which letters the style and color controls act on.
    let dragSelects = true;
    const setSelected = (tile, on) => {
      const i = Number(tile.dataset.i);
      if (selected.has(i) === on) return;
      if (on) selected.add(i); else selected.delete(i);
      updateTiles();
    };
    const tiles = h('div', {
      class: 'tiles mc', role: 'group', 'aria-label': 'Select letters',
      onpointerdown: e => {
        const tile = e.target.closest('.tile');
        if (!tile || e.button) return;
        dragSelects = !selected.has(Number(tile.dataset.i));
        setSelected(tile, dragSelects);
      },
      onpointermove: e => {
        if (!(e.buttons & 1)) return;
        const tile = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tile');
        if (tile && tiles.contains(tile)) setSelected(tile, dragSelects);
      },
      onclick: e => { // keyboard only; the pointer was handled above
        const tile = e.target.closest('.tile');
        if (tile && e.detail === 0) setSelected(tile, !selected.has(Number(tile.dataset.i)));
      },
    });
    const status = h('span', { class: 'hint' });
    const deselect = h('button', { type: 'button', class: 'btn small', onclick: () => { selected.clear(); updateTiles(); } }, 'Deselect');
    const strip = h('div', { class: 'strip' }, tiles, h('div', { class: 'strip-foot' }, status, deselect));

    function drawTiles() {
      tiles.replaceChildren(...chars.map((ch, i) => h('button', {
        type: 'button', class: 'tile', 'data-i': i, 'aria-label': `“${ch}”, letter ${i + 1}`,
      }, h('span', {}, ch === ' ' ? '\u00A0' : ch))));
      tiles.hidden = !chars.length;
    }
    function updateTiles() {
      const colors = Command.letterColors(line);
      const marks = Command.letterFormats(line);
      [...tiles.children].forEach((tile, i) => {
        const color = colors[i] || defaultColor();
        tile.setAttribute('aria-pressed', selected.has(i));
        tile.firstChild.className = marks[i].join(' ');
        tile.firstChild.style.cssText = `--c:${color};--s:${shadow(color)}`;
      });
      const which = targets();
      formatButtons.forEach(b => {
        const key = b.dataset.format;
        const count = which.filter(i => marks[i].includes(key)).length;
        b.setAttribute('aria-pressed', !which.length ? line[key] : count === which.length ? true : count ? 'mixed' : false);
      });
      status.textContent = !chars.length ? 'Type some text to style its letters.'
        : selected.size ? `${selected.size} of ${chars.length} letters selected`
        : 'Click or drag across letters to style only those.';
      deselect.hidden = !selected.size;
      syncPicker?.();
    }

    const modes = h('div', { class: 'modes', role: 'group', 'aria-label': 'Color type' });
    [['gradient', 'Gradient'], ['solid', 'One color'], ['letters', 'Per letter'], ['none', defaultLabel]].forEach(([mode, name]) => {
      modes.append(h('button', {
        type: 'button', class: 'toggle', 'data-mode': mode,
        onclick: () => {
          // Start hand-painting from whatever is on screen now.
          if (mode === 'letters' && line.mode !== 'letters') line.letters = Command.letterColors(line).map(c => c || defaultColor());
          line.mode = mode;
          drawPanel(); changed();
        },
      }, name));
    });

    // Swatches + picker + hex box, used for one color and for selected letters.
    function colorPicker(get, set) {
      const swatches = Object.entries(MC.COLORS).map(([name, hex]) => h('button', {
        type: 'button', class: 'swatch', style: `background:${hex}`, title: MC.titleCase(name), 'aria-label': MC.titleCase(name),
        onclick: () => pick(hex),
      }));
      const picker = h('input', { type: 'color', 'aria-label': 'Pick any color', oninput: () => pick(picker.value.toUpperCase()) });
      const hex = h('input', {
        type: 'text', class: 'hex', maxLength: 7, spellcheck: false, 'aria-label': 'Hex color',
        oninput: () => {
          const m = /^#?([0-9a-f]{6})$/i.exec(hex.value.trim());
          hex.setAttribute('aria-invalid', !m);
          if (m) pick(`#${m[1].toUpperCase()}`, true);
        },
        onblur: () => sync(),
      });
      function sync(typing) {
        picker.value = get().toLowerCase();
        if (!typing) { hex.value = get(); hex.setAttribute('aria-invalid', false); }
        swatches.forEach((s, i) => s.setAttribute('aria-pressed', Object.values(MC.COLORS)[i] === get()));
      }
      function pick(color, typing) { set(color); sync(typing); }
      sync();
      syncPicker = () => { if (document.activeElement !== hex) sync(); };
      return [h('div', { class: 'swatches' }, ...swatches), h('div', { class: 'row' }, picker, hex)];
    }

    function gradientPanel() {
      const bar = h('div', { class: 'bar', style: `background:${cssGradient(line.stops)}` });
      const stops = line.stops.map((c, i) => {
        const input = h('input', {
          type: 'color', value: c.toLowerCase(), 'aria-label': `Gradient color ${i + 1}`,
          oninput: () => { line.stops[i] = input.value.toUpperCase(); bar.style.background = cssGradient(line.stops); changed(); },
        });
        const wrap = h('div', { class: 'stop' }, input);
        if (line.stops.length > 2) {
          wrap.append(h('button', {
            type: 'button', class: 'btn', 'aria-label': `Remove color ${i + 1}`,
            onclick: () => { line.stops.splice(i, 1); drawPanel(); changed(); },
          }, '×'));
        }
        return wrap;
      });
      const controls = h('div', { class: 'row' }, ...stops,
        h('button', { type: 'button', class: 'btn', disabled: line.stops.length >= 10, onclick: () => { line.stops.push(line.stops.at(-1)); drawPanel(); changed(); } }, 'Add color'),
        h('button', { type: 'button', class: 'btn', onclick: () => { line.stops.reverse(); drawPanel(); changed(); } }, 'Reverse'));
      const presets = h('div', { class: 'row' }, ...Object.entries(MC.GRADIENTS).map(([name, colors]) => h('button', {
        type: 'button', class: 'btn small preset', onclick: () => { line.stops = [...colors]; drawPanel(); changed(); },
      }, h('i', { style: `background:${cssGradient(colors)}` }), name)));
      return [bar, controls, presets];
    }

    function lettersPanel() {
      return [
        h('p', { class: 'hint' }, 'Colors the selected letters, or all of them if none are selected.'),
        ...colorPicker(() => Command.letterColors(line)[targets()[0]] || '#FFFFFF', color => {
          line.letters = Command.letterColors(line);
          targets().forEach(i => { line.letters[i] = color; });
          changed();
        }),
      ];
    }

    function drawPanel() {
      modes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === line.mode));
      syncPicker = null;
      const body = line.mode === 'gradient' ? gradientPanel()
        : line.mode === 'letters' ? lettersPanel()
        : line.mode === 'solid' ? colorPicker(() => line.solid, c => { line.solid = c; changed(); }) : [];
      panel.replaceChildren(modes, ...body);
    }
    drawTiles(); drawPanel(); updateChip(); updateTiles();

    const tools = h('div', { class: 'row' }, formats);
    if (collapsible) {
      panel.hidden = strip.hidden = true;
      const toggle = h('button', {
        type: 'button', class: 'btn color-btn', 'aria-expanded': false,
        onclick: () => { panel.hidden = strip.hidden = !panel.hidden; toggle.setAttribute('aria-expanded', !panel.hidden); },
      }, chip, 'Letters & color');
      tools.append(toggle);
    }
    if (actions) tools.append(h('div', { class: 'push' }, ...actions));
    const root = h('div', { class: 'line' }, text, strip, tools, panel);
    root.sync = updateTiles;
    return root;
  }

  function drawName() {
    $('name-editor').replaceChildren(lineEditor(state.name, {
      label: 'Item name', placeholder: 'Leave empty to keep the normal name', defaultLabel: 'Rarity color',
      defaultColor: () => MC.RARITY_COLORS[Command.effectiveRarity(state)],
    }));
  }

  function drawLore() {
    $('lore-editor').replaceChildren(...state.lore.map((line, i) => lineEditor(line, {
      label: `Lore line ${i + 1}`, placeholder: 'Blank line', defaultLabel: 'Game default', collapsible: true,
      defaultColor: () => MC.COLORS.dark_purple,
      actions: [
        h('button', { type: 'button', class: 'btn', disabled: i === 0, 'aria-label': `Move line ${i + 1} up`, onclick: () => moveLore(i) }, '↑'),
        h('button', { type: 'button', class: 'btn', 'aria-label': `Remove line ${i + 1}`, onclick: () => { state.lore.splice(i, 1); drawLore(); refresh(); $('add-lore').focus(); } }, 'Remove'),
      ],
    })));
  }
  function moveLore(i) {
    [state.lore[i - 1], state.lore[i]] = [state.lore[i], state.lore[i - 1]];
    drawLore(); refresh();
    $('lore-editor').children[i - 1].querySelector('input').focus();
  }

  // ---- Enchantments ------------------------------------------------------------
  const enchRows = {};
  function buildEnchantments() {
    MC.ENCHANTMENTS.forEach(e => {
      const set = level => {
        if (level > 0) state.ench[e.id] = Math.min(255, Math.floor(level)); else delete state.ench[e.id];
        syncEnchantments(); refresh();
      };
      const box = h('input', { type: 'checkbox', onchange: () => set(box.checked ? e.max : 0) });
      const level = h('input', {
        type: 'number', min: 1, max: 255, 'aria-label': `${e.label} level`,
        oninput: () => { if (level.valueAsNumber >= 1) set(level.valueAsNumber); },
        onblur: () => syncEnchantments(),
      });
      const step = (d, name) => h('button', {
        type: 'button', class: 'btn', 'aria-label': `${name} ${e.label}`,
        onclick: () => set(Math.max(1, (state.ench[e.id] || 1) + d)),
      }, d > 0 ? '+' : '−');
      const row = h('li', { class: 'ench' }, h('label', { class: 'check' }, box, h('span', {}, e.label)),
        h('div', { class: 'stepper' }, step(-1, 'Lower'), level, step(1, 'Raise')));
      enchRows[e.id] = { row, box, level };
      $('ench-list').append(row);
    });
  }
  function syncEnchantments() {
    const type = MC.itemType(Command.cleanItem(state.item));
    const anyFit = MC.ENCHANTMENTS.some(e => MC.fits(e, type));
    $('show-all').closest('label').hidden = !anyFit || type === 'book';
    MC.ENCHANTMENTS.forEach(e => {
      const { row, box, level } = enchRows[e.id];
      const value = state.ench[e.id] || 0;
      row.hidden = !(state.showAll || !anyFit || value || MC.fits(e, type));
      row.classList.toggle('on', value > 0);
      box.checked = value > 0;
      if (value && level.valueAsNumber !== value) level.value = value;
    });

    const active = Command.activeEnchantments(state);
    const label = id => MC.ENCH_BY_ID[id].label;
    const notes = [];
    const clash = MC.conflicts(active);
    if (clash.length) notes.push(`${clash.map(p => p.map(label).join(' + ')).join(', ')} can’t be combined in survival, but /give allows it.`);
    if (active.some(id => state.ench[id] > 10)) notes.push('The game has no numerals above X, so higher levels show as raw text like the preview.');
    $('ench-note').textContent = notes.join(' ');
    $('ench-note').hidden = !notes.length;
  }

  // ---- Preview -------------------------------------------------------------------
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const shadow = hex => `#${[1, 3, 5].map(i => Math.floor(parseInt(hex.slice(i, i + 2), 16) / 4).toString(16).padStart(2, '0')).join('')}`;
  const styled = (text, color, formats = []) => {
    return h('span', { class: formats.join(' '), style: `--c:${color};--s:${shadow(color)}` }, text);
  };
  const styledLine = (line, fallback) => Command.runs(line).map(r => styled(r.text, r.color || fallback, r.formats));

  function enchantmentText(id) {
    const e = MC.ENCH_BY_ID[id], level = state.ench[id];
    if (level === 1 && e.max === 1) return e.label;
    return `${e.label} ${ROMAN[level] || `enchantment.level.${level}`}`;
  }

  const icons = new Set(MC.ITEMS);
  const iconPath = id => `assets/faithful/item/${id}.png`;
  function drawPreview() {
    const item = Command.cleanItem(state.item);
    const itemName = MC.titleCase(item.replace(/^.*:/, '')) || 'Item';
    const rarityColor = MC.RARITY_COLORS[Command.effectiveRarity(state)];
    const name = () => (state.name.text ? styledLine(state.name, rarityColor) : [styled(itemName, rarityColor)]);
    const ench = Command.activeEnchantments(state);

    const tip = $('tooltip');
    tip.replaceChildren(
      h('div', {}, ...name()),
      ...ench.map(id => h('div', {}, styled(enchantmentText(id), MC.ENCH_BY_ID[id].curse ? MC.COLORS.red : MC.COLORS.gray))),
      ...state.lore.map(l => h('div', {}, ...styledLine(l, MC.COLORS.dark_purple))),
    );
    tip.setAttribute('aria-label', `Tooltip: ${[state.name.text || itemName, ...ench.map(enchantmentText), ...state.lore.map(l => l.text)].join('. ')}`);

    const player = /^\w+$/.test(state.target.trim()) ? state.target.trim() : 'Steve';
    const bracket = t => styled(t, rarityColor, state.name.text ? ['italic'] : []);
    $('chat').replaceChildren(styled(`Gave ${state.count || 1} `, '#FFFFFF'), bracket('['), ...name(), bracket(']'), styled(` to ${player}`, '#FFFFFF'));

    const image = icons.has(item) && iconPath(item);
    const glint = ench.length > 0 || MC.ALWAYS_GLINT.has(item);
    const slot = $('slot');
    const key = `${item}|${glint}`;
    if (slot.dataset.key !== key) { // don't restart the glint animation on every keystroke
      slot.dataset.key = key;
      slot.replaceChildren(image ? h('div', { class: `sprite${glint ? ' glint' : ''}`, style: `--img:url(${new URL(image, document.baseURI)})` })
        : itemName.split(' ').map(w => w[0]).join('').slice(0, 3).toUpperCase());
    }
    fitTooltip();
  }

  // Use the largest pixel size that fits, like the game's GUI scale. Past that it scrolls.
  function fitTooltip() {
    const stage = document.querySelector('.stage');
    const room = document.querySelector('.tip-scroll');
    for (const px of window.innerWidth > 900 ? [3, 2.5, 2, 1.5] : [2, 1.5]) {
      stage.style.setProperty('--px', `${px}px`);
      if ($('tooltip').offsetWidth + 2 * px <= room.parentElement.clientWidth - room.offsetLeft) break;
    }
  }

  const SCRAMBLE = 'ABCDEFGHJKLMNOPQRSTUVWXYZabcdeghjkmnopqrsuvwxyz0123456789#$%&?';
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setInterval(() => document.querySelectorAll('.tip .obfuscated, .chat .obfuscated').forEach(el => {
      el.textContent = Array.from(el.textContent, c => (c === ' ' ? c : SCRAMBLE[Math.random() * SCRAMBLE.length | 0])).join('');
    }), 60);
  }

  // ---- Command ---------------------------------------------------------------------
  function drawCommand() {
    const command = Command.build(state);
    const length = command.length;
    $('command').textContent = command;
    $('length').textContent = `${length.toLocaleString()} characters`;

    const notes = [];
    const note = (bad, ...content) => notes.push(h('p', { class: bad ? 'note bad' : 'note' }, ...content));
    Command.problems(state).forEach(p => note(true, p));
    if (length > Command.BLOCK_LIMIT) note(true, `Too long even for a command block, which holds ${Command.BLOCK_LIMIT.toLocaleString()} characters.`);
    else if (length > Command.CHAT_LIMIT) {
      const shorter = state.short ? length : Command.build(state, true).length;
      if (shorter <= Command.CHAT_LIMIT) note(false, `Chat only takes ${Command.CHAT_LIMIT} characters. Turn on Shorten to get this down to ${shorter}, or use a command block.`);
      else {
        note(false, `Too long for chat, which takes ${Command.CHAT_LIMIT} characters. Paste it into a command block instead. To get one: `, h('code', {}, '/give @s command_block'));
        if (/^@s/.test(state.target.trim())) note(true, '@s doesn’t work in a command block. Use @p or a player name.');
      }
    }
    const box = $('command-notes');
    const next = h('div', {}, ...notes);
    if (box.innerHTML !== next.innerHTML) box.replaceChildren(...next.childNodes);
  }

  async function copy() {
    const button = $('copy');
    const command = $('command').textContent;
    let ok = true;
    try { await navigator.clipboard.writeText(command); } catch {
      getSelection().selectAllChildren($('command'));
      ok = document.execCommand('copy');
    }
    button.textContent = ok ? 'Copied' : 'Press Ctrl+C to copy';
    clearTimeout(copy.timer);
    copy.timer = setTimeout(() => { button.textContent = 'Copy command'; }, 1800);
  }

  function refresh() {
    drawPreview(); drawCommand(); save();
    // The name can use the rarity color, which other controls change.
    if (state.name.mode === 'none') $('name-editor').firstElementChild.sync();
  }

  // ---- Wiring ------------------------------------------------------------------------
  function drawAll() {
    for (const id of ['item', 'target', 'count', 'rarity', 'version']) $(id).value = state[id];
    $('short').checked = state.short;
    $('show-all').checked = state.showAll;
    drawName(); drawLore(); syncEnchantments(); refresh();
  }

  combobox($('item'), MC.ITEMS.map(id => ({ value: id, label: MC.titleCase(id), icon: iconPath(id) })), {
    emptyText: 'Not in the list, but any valid item ID works.',
  });
  combobox($('target'), [
    { value: '@p', label: 'Nearest player' }, { value: '@s', label: 'Yourself' },
    { value: '@a', label: 'Everyone' }, { value: '@r', label: 'Random player' },
  ], { emptyText: 'Any player name works.' });
  $('item').addEventListener('input', e => { state.item = e.target.value; syncEnchantments(); refresh(); });
  $('target').addEventListener('input', e => { state.target = e.target.value; refresh(); });
  $('count').addEventListener('input', e => { state.count = Number(e.target.value); refresh(); });
  $('rarity').addEventListener('change', e => { state.rarity = e.target.value; refresh(); });
  $('version').addEventListener('change', e => { state.version = e.target.value; refresh(); });
  $('short').addEventListener('change', e => { state.short = e.target.checked; refresh(); });
  $('show-all').addEventListener('change', e => { state.showAll = e.target.checked; syncEnchantments(); });
  $('show-all').addEventListener('change', save);
  $('clear-ench').addEventListener('click', () => { state.ench = {}; syncEnchantments(); refresh(); });
  $('add-lore').addEventListener('click', () => {
    const { text, letters, marks, ...style } = state.lore.at(-1) || { italic: true };
    state.lore.push(newLine(structuredClone(style)));
    drawLore(); refresh();
    $('lore-editor').lastElementChild.querySelector('input').focus();
  });
  $('copy').addEventListener('click', copy);
  $('reset').addEventListener('click', () => {
    if (confirm('Clear everything and go back to the example sword?')) { state = defaults(); drawAll(); }
  });
  window.addEventListener('resize', fitTooltip);
  document.fonts?.ready.then(fitTooltip);

  drawLandscape($('landscape'));
  buildEnchantments();
  drawAll();
})();
