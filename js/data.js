// Static game data: colors, items, enchantments. No DOM access in here.
const MC = (() => {
  const COLORS = {
    black: '#000000', dark_blue: '#0000AA', dark_green: '#00AA00', dark_aqua: '#00AAAA',
    dark_red: '#AA0000', dark_purple: '#AA00AA', gold: '#FFAA00', gray: '#AAAAAA',
    dark_gray: '#555555', blue: '#5555FF', green: '#55FF55', aqua: '#55FFFF',
    red: '#FF5555', light_purple: '#FF55FF', yellow: '#FFFF55', white: '#FFFFFF',
  };

  const RARITY_COLORS = {
    common: COLORS.white, uncommon: COLORS.yellow, rare: COLORS.aqua, epic: COLORS.light_purple,
  };
  // Only items whose built-in rarity isn't common; anything missing is treated as common.
  const ITEM_RARITY = { enchanted_book: 'uncommon', trident: 'rare', elytra: 'epic', mace: 'epic' };

  const GRADIENTS = {
    Ember: ['#FF5555', '#FFAA00', '#FFFF55'],
    Frost: ['#FFFFFF', '#7FE9FF', '#3F7BFF'],
    Ender: ['#1FD6A5', '#8A4DFF', '#FF6BE6'],
    Venom: ['#D8FF5A', '#3DBB3D', '#0E6E55'],
    Blood: ['#FF7A6B', '#C4122F', '#6B0420'],
    Gilded: ['#FFF3B0', '#F2B632', '#B5701B'],
    Rainbow: ['#FF5555', '#FFAA00', '#FFFF55', '#55FF55', '#55AAFF', '#C77DFF'],
  };

  // ---- Items -------------------------------------------------------------
  const tiers = ['wooden', 'stone', 'copper', 'iron', 'golden', 'diamond', 'netherite'];
  const armorTiers = ['leather', 'chainmail', 'copper', 'iron', 'golden', 'diamond', 'netherite'];
  const cross = (list, kinds) => kinds.flatMap(k => list.map(t => `${t}_${k}`));
  const ITEMS = [
    ...cross(tiers, ['sword', 'axe', 'pickaxe', 'shovel', 'hoe', 'spear']),
    ...cross(armorTiers, ['helmet', 'chestplate', 'leggings', 'boots']),
    'turtle_helmet', 'bow', 'crossbow', 'trident', 'mace', 'shield', 'elytra', 'fishing_rod',
    'shears', 'brush', 'flint_and_steel', 'carrot_on_a_stick', 'warped_fungus_on_a_stick',
    'enchanted_book', 'book', 'written_book', 'writable_book', 'paper', 'name_tag', 'stick',
    'blaze_rod', 'breeze_rod', 'bone', 'feather', 'arrow', 'spectral_arrow', 'totem_of_undying',
    'nether_star', 'ender_pearl', 'ender_eye', 'heart_of_the_sea', 'echo_shard', 'amethyst_shard',
    'diamond', 'emerald', 'gold_ingot', 'iron_ingot', 'copper_ingot', 'netherite_ingot',
    'netherite_scrap', 'gold_nugget', 'coal', 'redstone', 'lapis_lazuli', 'quartz', 'apple',
    'golden_apple', 'enchanted_golden_apple', 'golden_carrot', 'bread', 'cookie', 'cake', 'potion',
    'splash_potion', 'experience_bottle', 'honey_bottle', 'bucket', 'water_bucket', 'lava_bucket',
    'compass', 'recovery_compass', 'clock', 'spyglass', 'map', 'bundle', 'saddle', 'lead',
    'goat_horn', 'firework_rocket', 'wind_charge', 'snowball', 'egg', 'player_head', 'zombie_head',
    'skeleton_skull', 'wither_skeleton_skull', 'creeper_head', 'piglin_head', 'dragon_head',
    'carved_pumpkin', 'dragon_egg', 'beacon', 'conduit', 'tnt', 'chest', 'ender_chest',
    'shulker_box', 'crafting_table', 'anvil', 'enchanting_table', 'bell', 'lantern', 'torch',
    'diamond_block', 'gold_block', 'emerald_block', 'netherite_block', 'grass_block', 'obsidian',
    'command_block', 'barrier', 'light', 'debug_stick',
  ];

  const SUFFIX_TYPES = ['sword', 'pickaxe', 'axe', 'shovel', 'hoe', 'spear', 'helmet', 'chestplate', 'leggings', 'boots'];
  const EXACT_TYPES = {
    bow: 'bow', crossbow: 'crossbow', trident: 'trident', mace: 'mace', shield: 'shield',
    elytra: 'elytra', fishing_rod: 'rod', shears: 'shears', brush: 'misc', flint_and_steel: 'misc',
    carrot_on_a_stick: 'misc', warped_fungus_on_a_stick: 'misc', enchanted_book: 'book',
    carved_pumpkin: 'head',
  };
  function itemType(id) {
    if (Object.hasOwn(EXACT_TYPES, id)) return EXACT_TYPES[id];
    const suffix = SUFFIX_TYPES.find(s => id.endsWith('_' + s));
    if (suffix) return suffix;
    return /_(head|skull)$/.test(id) ? 'head' : 'other';
  }

  // ---- Enchantments --------------------------------------------------------
  const ARMOR = 'helmet chestplate leggings boots';
  const TOOLS = 'pickaxe axe shovel hoe';
  const BREAKABLE = `sword ${TOOLS} spear ${ARMOR} bow crossbow trident mace shield elytra rod shears misc`;
  // [id, highest survival level, item types, conflict group]
  const ENCHANTMENTS = [
    ['sharpness', 5, 'sword axe spear', 'damage'],
    ['smite', 5, 'sword axe spear mace', 'damage'],
    ['bane_of_arthropods', 5, 'sword axe spear mace', 'damage'],
    ['density', 5, 'mace', 'damage'],
    ['breach', 4, 'mace', 'damage'],
    ['impaling', 5, 'trident', 'damage'],
    ['sweeping_edge', 3, 'sword'],
    ['fire_aspect', 2, 'sword spear mace'],
    ['knockback', 2, 'sword spear'],
    ['looting', 3, 'sword spear'],
    ['lunge', 3, 'spear'],
    ['wind_burst', 3, 'mace'],
    ['efficiency', 5, `${TOOLS} shears`],
    ['fortune', 3, TOOLS, 'mining'],
    ['silk_touch', 1, TOOLS, 'mining'],
    ['protection', 4, ARMOR, 'protection'],
    ['fire_protection', 4, ARMOR, 'protection'],
    ['blast_protection', 4, ARMOR, 'protection'],
    ['projectile_protection', 4, ARMOR, 'protection'],
    ['thorns', 3, ARMOR],
    ['respiration', 3, 'helmet'],
    ['aqua_affinity', 1, 'helmet'],
    ['swift_sneak', 3, 'leggings'],
    ['feather_falling', 4, 'boots'],
    ['depth_strider', 3, 'boots', 'water'],
    ['frost_walker', 2, 'boots', 'water'],
    ['soul_speed', 3, 'boots'],
    ['power', 5, 'bow'],
    ['punch', 2, 'bow'],
    ['flame', 1, 'bow'],
    ['infinity', 1, 'bow', 'bow'],
    ['quick_charge', 3, 'crossbow'],
    ['multishot', 1, 'crossbow', 'crossbow'],
    ['piercing', 4, 'crossbow', 'crossbow'],
    ['loyalty', 3, 'trident'],
    ['channeling', 1, 'trident'],
    ['riptide', 3, 'trident'],
    ['luck_of_the_sea', 3, 'rod'],
    ['lure', 3, 'rod'],
    ['unbreaking', 3, BREAKABLE],
    ['mending', 1, BREAKABLE],
    ['binding_curse', 1, `${ARMOR} elytra head`],
    ['vanishing_curse', 1, `${BREAKABLE} head`],
  ].map(([id, max, types, group]) => ({
    id, max, group,
    types: new Set(types.split(' ')),
    curse: id.endsWith('_curse'),
    label: id.endsWith('_curse') ? `Curse of ${titleCase(id.replace('_curse', ''))}` : titleCase(id),
  }));
  const ENCH_BY_ID = Object.fromEntries(ENCHANTMENTS.map(e => [e.id, e]));

  // The game lists enchantments in this fixed order, whatever order the command uses.
  const TOOLTIP_ORDER = `binding_curse vanishing_curse riptide channeling wind_burst frost_walker lunge
    sharpness smite bane_of_arthropods impaling power density breach piercing sweeping_edge multishot
    fire_aspect flame knockback punch protection blast_protection fire_protection projectile_protection
    feather_falling fortune looting silk_touch luck_of_the_sea efficiency quick_charge lure respiration
    aqua_affinity soul_speed swift_sneak depth_strider thorns loyalty unbreaking infinity mending`.split(/\s+/);

  const conflictPairs = [['infinity', 'mending'], ['riptide', 'loyalty'], ['riptide', 'channeling']];
  function conflicts(ids) {
    const out = [];
    ids.forEach((a, i) => ids.slice(i + 1).forEach(b => {
      const sameGroup = ENCH_BY_ID[a].group && ENCH_BY_ID[a].group === ENCH_BY_ID[b].group;
      if (sameGroup || conflictPairs.some(p => p.includes(a) && p.includes(b))) out.push([a, b]);
    }));
    return out;
  }
  // Books accept everything.
  const fits = (ench, type) => type === 'book' || ench.types.has(type);

  function titleCase(id) {
    const small = new Set(['of', 'the', 'on', 'a', 'and']);
    return id.split('_').map((w, i) => (i && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
  }

  return { COLORS, RARITY_COLORS, ITEM_RARITY, GRADIENTS, ITEMS, itemType, ENCHANTMENTS, ENCH_BY_ID, TOOLTIP_ORDER, conflicts, fits, titleCase };
})();
