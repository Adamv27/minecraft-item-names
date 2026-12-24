// A text box with a suggestion list underneath. Any text is allowed; the list only helps.
// options: [{ value, label, icon? }]. Choosing one fires a normal `input` event on the box.
function combobox(input, options, { emptyText }) {
  const list = document.createElement('ul');
  list.id = `${input.id}-list`;
  list.className = 'suggestions';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Suggestions');
  list.hidden = true;
  input.after(list);

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');

  let active = null;
  let choosing = false;

  const plain = s => s.toLowerCase().replace(/^minecraft:/, '').replace(/[_\s]+/g, ' ').trim();
  const items = options.map((option, i) => {
    const el = document.createElement('li');
    el.id = `${list.id}-${i}`;
    el.setAttribute('role', 'option');
    if (option.icon) {
      const img = new Image(32, 32);
      img.loading = 'lazy';
      img.alt = '';
      img.src = option.icon;
      el.append(img);
    }
    const label = document.createElement('span');
    label.textContent = option.label;
    const value = document.createElement('code');
    value.textContent = option.value;
    el.append(label, value);
    el.addEventListener('click', () => choose(option));
    return { option, el, id: plain(option.value), text: `${plain(option.value)} ${plain(option.label)}` };
  });
  const empty = document.createElement('li');
  empty.className = 'empty';
  empty.textContent = emptyText;

  // Every typed word has to appear. Best matches start with the text, then have a word starting with it.
  function matches(query) {
    const q = plain(query);
    if (!q) return items;
    const words = q.split(' ');
    const rank = item => (item.id === q ? 0 : item.id.startsWith(q) ? 1 : ` ${item.text}`.includes(` ${q}`) ? 2 : 3);
    return items.filter(item => words.every(w => item.text.includes(w))).sort((a, b) => rank(a) - rank(b));
  }

  function setActive(el) {
    active?.setAttribute('aria-selected', 'false');
    active = el;
    if (!el) return input.removeAttribute('aria-activedescendant');
    el.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', el.id);
    // Scroll the list only, never the page.
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight;
  }

  function open(query) {
    const found = matches(query);
    setActive(null);
    list.replaceChildren(...(found.length ? found.map(m => m.el) : [empty]));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    // Fit between the box and the bottom of the screen (or the on-screen keyboard).
    const bottom = window.visualViewport ? visualViewport.offsetTop + visualViewport.height : innerHeight;
    list.style.maxHeight = `${Math.max(150, Math.min(340, bottom - input.getBoundingClientRect().bottom - 12))}px`;
    list.scrollTop = 0;
    return found;
  }

  function openAll() {
    open('');
    const current = items.find(item => item.id === plain(input.value));
    if (current) {
      setActive(current.el);
      list.scrollTop = current.el.offsetTop;
    }
  }

  function close() {
    list.hidden = true;
    setActive(null);
    input.setAttribute('aria-expanded', 'false');
  }

  function choose(option) {
    choosing = true;
    input.value = option.value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    choosing = false;
    close();
  }

  input.addEventListener('input', () => {
    if (choosing) return;
    const found = open(input.value);
    if (input.value.trim() && found.length) setActive(found[0].el);
  });
  input.addEventListener('click', () => {
    if (!list.hidden) return;
    openAll();
    input.select(); // so typing starts a new search
  });
  input.addEventListener('blur', close);
  list.addEventListener('mousedown', e => e.preventDefault()); // keep focus in the box

  input.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) return openAll();
      const all = [...list.querySelectorAll('[role="option"]')];
      if (!all.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const from = active ? all.indexOf(active) : step > 0 ? -1 : 0;
      setActive(all[(from + step + all.length) % all.length]);
    } else if (e.key === 'Enter' && !list.hidden && active) {
      e.preventDefault();
      choose(items.find(item => item.el === active).option);
    } else if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      close();
    }
  });
}
