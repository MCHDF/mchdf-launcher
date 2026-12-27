// 화면 파일의 {{ 이름 }}, data-if, data-on-*, data-ref를 값과 이어 줘요. 바뀐 곳만 고쳐요.
const HOLE = /\{\{ ([\w.]+) \}\}/g;
const get = (v, path) => path.split('.').reduce((o, k) => o?.[k], v);
const fill = (text, v) => text.replace(HOLE, (_, k) => get(v, k) ?? '');

export function bind(root, current) {
  const parts = [], refs = [];
  const walk = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.data; let old;
      if (text.includes('{{')) parts.push((v) => { const now = fill(text, v); if (now !== old) node.data = old = now; });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
    if (node.localName === 'template' && node.dataset.if) {
      const key = node.dataset.if, anchor = document.createComment(key); let live = null;
      node.replaceWith(anchor);
      const drop = () => { live.off(); for (const n of live.nodes) n.remove(); live = null; };
      parts.push((v) => {
        if (get(v, key)) {
          if (live) return live.update(v);
          const copy = node.content.cloneNode(true), inner = bind(copy, current), nodes = [...copy.childNodes];
          live = { ...inner, nodes }; inner.update(v); anchor.after(copy); inner.on();
        } else if (live) drop();
      });
      refs.push({ on() {}, off() { if (live) drop(); } });
      return;
    }
    for (const { name, value } of [...(node.attributes ?? [])]) {
      if (name.startsWith('data-on-')) node.addEventListener(name.slice(8), (e) => current()[value]?.(e));
      else if (name === 'data-ref') refs.push({ on: () => current()[value]?.(node), off: () => current()[value]?.(null) });
      else if (value.includes('{{')) {
        const to = name.replace(/^data-bind-/, ''); let old;
        if (to !== name) node.removeAttribute(name);
        parts.push((v) => { const now = fill(value, v); if (now === old) return; old = now; if (to === 'value') node.value = now; else node.setAttribute(to, now); });
      }
    }
    for (const child of [...node.childNodes]) walk(child);
  };
  walk(root);
  return { update: (v) => parts.forEach((f) => f(v)), on: () => refs.forEach((r) => r.on()), off: () => refs.forEach((r) => r.off()) };
}
