// Turns the editor state into colored runs and a /give command. No DOM access in here.
const Command = (() => {
  const CHAT_LIMIT = 256;
  const BLOCK_LIMIT = 32500;
  const FORMATS = ['italic', 'bold', 'underlined', 'strikethrough', 'obfuscated'];
  const NAME_BY_HEX = Object.fromEntries(Object.entries(MC.COLORS).map(([n, h]) => [h, n]));

  // Split by what a reader sees as one letter, so emoji and accents stay whole.
  const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
  const letters = text => (segmenter ? Array.from(segmenter.segment(text), s => s.segment) : Array.from(text));

  function mix(stops, t) {
    if (stops.length === 1) return stops[0].toUpperCase();
    const pos = t * (stops.length - 1);
    const i = Math.min(Math.floor(pos), stops.length - 2);
    const f = pos - i;
    const channel = n => {
      const a = parseInt(stops[i].slice(n, n + 2), 16);
      const b = parseInt(stops[i + 1].slice(n, n + 2), 16);
      return Math.round(a + (b - a) * f).toString(16).padStart(2, '0');
    };
    return `#${channel(1)}${channel(3)}${channel(5)}`.toUpperCase();
  }

  // One color per letter; null means "leave the game's default color".
  function letterColors(line) {
    const chars = letters(line.text);
    switch (line.mode) {
      case 'solid': return chars.map(() => line.solid.toUpperCase());
      case 'gradient': return chars.map((_, i) => mix(line.stops, chars.length > 1 ? i / (chars.length - 1) : 0));
      case 'letters': return chars.map((_, i) => (line.letters[i] || line.letters.at(-1) || '#FFFFFF').toUpperCase());
      default: return chars.map(() => null);
    }
  }

  // Active formats per letter, e.g. [['bold'], ['bold', 'italic']]. Letters without their own
  // entry in `marks` use the line's formats.
  function letterFormats(line) {
    return letters(line.text).map((_, i) => FORMATS.filter(f => (line.marks?.[i] ? line.marks[i].includes(f) : line[f])));
  }

  const sameFormats = (a, b) => a.formats.join() === b.formats.join();

  // Neighbouring letters with the same color and formats share a run.
  function runs(line) {
    const colors = letterColors(line);
    const formats = letterFormats(line);
    const out = [];
    letters(line.text).forEach((text, i) => {
      const run = { text, color: colors[i], formats: formats[i] };
      const last = out.at(-1);
      if (last && last.color === run.color && sameFormats(last, run)) last.text += text;
      else out.push(run);
    });
    return out;
  }

  // A space only shows its formatting through lines drawn across it, or bold making it wider.
  // Otherwise it can join the run before it.
  function foldSpaces(list) {
    const look = run => ['bold', 'underlined', 'strikethrough'].filter(f => run.formats.includes(f)).join();
    const out = [];
    for (const run of list) {
      const last = out.at(-1);
      const invisible = last && run.text.trim() === '' && look(run) === look(last) && !/line|strike/.test(look(run));
      if (last && (invisible || (run.color === last.color && sameFormats(last, run)))) last.text += run.text;
      else out.push({ ...run });
    }
    return out;
  }

  function component(line, { short, json }) {
    const list = short ? foldSpaces(runs(line)) : runs(line);
    if (!list.length) list.push({ text: '', color: null, formats: FORMATS.filter(f => line[f]) });
    const key = k => (json ? `"${k}"` : k);
    const parts = list.map((run, i) => {
      const props = [`${key('text')}:${JSON.stringify(run.text)}`];
      if (run.color) {
        const value = line.mode === 'gradient' ? run.color : NAME_BY_HEX[run.color] || run.color;
        props.push(`${key('color')}:"${value}"`);
      }
      // Entries after the first inherit its formatting, so anything it turns on has to be
      // turned off again. The first inherits the game's own style, which is italic.
      const inherited = i === 0 ? ['italic'] : list[0].formats;
      for (const f of FORMATS) {
        const on = run.formats.includes(f);
        const spellOut = !short && (on || f === 'italic');
        if (spellOut || on !== inherited.includes(f)) props.push(`${key(f)}:${on}`);
      }
      return `{${props.join(',')}}`;
    });
    return parts.length === 1 ? parts[0] : `[${parts.join(',')}]`;
  }

  const activeEnchantments = state => MC.TOOLTIP_ORDER.filter(id => state.ench[id] > 0);
  const cleanItem = item => item.trim().toLowerCase().replace(/^minecraft:/, '').replace(/\s+/g, '_');

  function build(state, short = state.short) {
    const legacy = state.version === 'legacy';
    // 1.21.5 switched text from JSON inside a quoted string to plain SNBT.
    const text = line => {
      const c = component(line, { short, json: legacy });
      return legacy ? `'${c.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : c;
    };
    const item = cleanItem(state.item);
    const parts = [];
    if (state.name.text) parts.push(`custom_name=${text(state.name)}`);
    if (state.lore.length) parts.push(`lore=[${state.lore.map(text).join(',')}]`);
    if (state.rarity) parts.push(short ? `rarity=${state.rarity}` : `rarity="${state.rarity}"`);
    const ench = activeEnchantments(state);
    if (ench.length) {
      const key = item === 'enchanted_book' ? 'stored_enchantments' : 'enchantments';
      parts.push(`${key}={${ench.map(id => (short ? id : `"minecraft:${id}"`) + ':' + state.ench[id]).join(',')}}`);
    }
    const components = parts.length ? `[${parts.join(',')}]` : '';
    const count = short && state.count === 1 ? '' : ` ${state.count}`;
    return `/give ${state.target.trim()} ${item}${components}${count}`;
  }

  function problems(state) {
    const out = [];
    const item = cleanItem(state.item);
    if (!item) out.push('Choose an item.');
    else if (!/^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/.test(item)) out.push(`“${state.item}” isn’t a valid item ID. Use letters, numbers and underscores, like diamond_sword.`);
    const target = state.target.trim();
    if (!/^(@[pars](\[.*\])?|\w{1,16})$/.test(target)) out.push('“Give to” needs a player name or a selector: @p, @s, @a or @r.');
    if (!Number.isInteger(state.count) || state.count < 1) out.push('Amount has to be a whole number, 1 or more.');
    return out;
  }

  // Enchanting an item bumps its rarity. A book's stored enchantments don't count.
  function effectiveRarity(state) {
    const item = cleanItem(state.item);
    const base = state.rarity || MC.ITEM_RARITY[item] || 'common';
    if (item === 'enchanted_book' || !activeEnchantments(state).length) return base;
    return base === 'common' || base === 'uncommon' ? 'rare' : 'epic';
  }

  return { CHAT_LIMIT, BLOCK_LIMIT, FORMATS, letters, mix, letterColors, letterFormats, runs, build, problems, activeEnchantments, effectiveRarity, cleanItem };
})();
