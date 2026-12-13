function x(n) {
  return "fills" in n;
}
function R(n) {
  const e = [], t = (o) => {
    if (x(o) && e.push(o), "children" in o)
      for (const r of o.children) t(r);
  };
  return t(n), e;
}
function p(n) {
  return JSON.parse(JSON.stringify(n));
}
function v(n) {
  return n.some((e) => e.visible !== !1 && (e.type === "SOLID" || e.type === "GRADIENT_LINEAR"));
}
function C(n) {
  return n === figma.mixed ? [] : [...n];
}
function T(n) {
  const e = R(n);
  for (const t of e) {
    const o = C(t.fills);
    if (v(o))
      return {
        fills: p(o),
        strokes: p(C(t.strokes)),
        strokeWeight: typeof t.strokeWeight == "number" ? t.strokeWeight : 1,
        strokeAlign: t.strokeAlign
      };
  }
  for (const t of e) {
    const o = C(t.strokes);
    if (v(o))
      return {
        fills: [],
        strokes: p(o),
        strokeWeight: typeof t.strokeWeight == "number" ? t.strokeWeight : 1,
        strokeAlign: t.strokeAlign
      };
  }
  return null;
}
function M(n, e) {
  for (const t of R(n))
    e.fills.length > 0 && (t.fills = p(e.fills)), e.strokes.length > 0 && (t.strokes = p(e.strokes), t.strokeWeight = e.strokeWeight, t.strokeAlign = e.strokeAlign);
}
function I(n) {
  return String(n ?? "").trim().toLowerCase().replace(/[_\s]+/g, "-").replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
const f = "Icons", A = "icon", d = 24, h = 16;
function N(n) {
  return `${A}=${n}`;
}
function l(n) {
  const e = n.variantProperties?.[A];
  if (typeof e == "string") return e;
  const t = `${A}=`;
  return n.name.startsWith(t) ? n.name.slice(t.length) : n.name && n.name !== "null" ? n.name : null;
}
function W() {
  return figma.root.findAll(
    (e) => e.type === "COMPONENT_SET" && e.name === f
  )[0] ?? null;
}
function _() {
  return figma.root.findAll(
    (e) => e.type === "FRAME" && e.name === f
  )[0] ?? null;
}
function k(n) {
  n.layoutMode = "HORIZONTAL", n.layoutWrap = "WRAP", n.primaryAxisSizingMode = "AUTO", n.counterAxisSizingMode = "AUTO", n.itemSpacing = h, n.paddingLeft = h, n.paddingRight = h, n.paddingTop = h, n.paddingBottom = h;
}
function V(n) {
  for (const e of n) {
    const t = l(e);
    t && (e.name = N(t));
  }
}
function b() {
  const n = _(), e = n ? n.children.filter((i) => i.type === "COMPONENT") : [], t = figma.root.findAll(
    (i) => i.type === "COMPONENT" && i.name === f
  )[0], o = t ? t.children.filter((i) => i.type === "COMPONENT") : [], r = [...e, ...o];
  return V(r), r;
}
function L(n) {
  if (n.length === 0) return null;
  const e = _(), t = e?.parent ?? figma.currentPage, o = e ? t.children.indexOf(e) : t.children.length, r = figma.combineAsVariants(n, t, o);
  r.name = f, k(r), e?.remove();
  const i = figma.root.findAll(
    (s) => s.type === "COMPONENT" && s.name === f
  )[0];
  return i && i !== r && i.parent && i.remove(), r;
}
function S(n) {
  for (const e of figma.root.findAll())
    if (e.id !== n.id) {
      if (e.type === "COMPONENT" && e.name === f) {
        e.remove();
        continue;
      }
      e.type === "FRAME" && e.name === f && e.remove();
    }
}
function U() {
  const n = W();
  if (n)
    return k(n), S(n), n;
  const e = b();
  if (e.length === 0) return null;
  const t = L(e);
  return t && S(t), t;
}
function z(n, e) {
  if (!("resize" in n)) return;
  const t = n.width, o = n.height;
  if (t <= 0 || o <= 0) return;
  const r = Math.min(e / t, e / o);
  n.resize(t * r, o * r), n.x = (e - n.width) / 2, n.y = (e - n.height) / 2;
}
function O(n, e) {
  const t = figma.createNodeFromSvg(n), o = figma.createFrame();
  o.resize(d, d), o.clipsContent = !0, o.fills = [], o.appendChild(t), z(t, d);
  const r = figma.createComponentFromNode(o);
  return r.name = N(e), r.resize(d, d), r;
}
function G(n, e) {
  for (const t of [...n.children])
    t.remove();
  for (const t of [...e.children])
    n.appendChild(t.clone());
  n.resize(e.width, e.height), e.remove();
}
function w(n, e) {
  const t = n.children.filter(
    (r) => r.type === "COMPONENT" && r !== e
  );
  return t.length === 0 ? null : [...t].sort((r, i) => {
    const s = l(r) ?? r.name, c = l(i) ?? i.name;
    return s.localeCompare(c, "en");
  })[0] ?? null;
}
function D(n, e) {
  const t = N(e);
  for (const o of n.children)
    if (o.type === "COMPONENT" && (o.name === t || l(o) === e))
      return o;
}
function J(n) {
  [...n.children.filter(
    (o) => o.type === "COMPONENT"
  )].sort((o, r) => {
    const i = l(o) ?? o.name, s = l(r) ?? r.name;
    return i.localeCompare(s, "en");
  }).forEach((o, r) => {
    n.insertChild(r, o);
  });
}
async function Z(n, e) {
  const t = `https://files.svgcdn.io/${encodeURIComponent(n)}/${encodeURIComponent(e)}.svg`, o = await fetch(t);
  if (!o.ok)
    throw new Error(`SVG fetch failed (${o.status})`);
  return o.text();
}
async function B(n) {
  const { collectionId: e, slug: t, title: o, svgContent: r } = n, i = I(o) || I(t) || t || "icon", s = r ?? await Z(e, t);
  let c = U(), u;
  if (c) {
    const m = w(c), y = m ? T(m) : null, a = D(c, i);
    if (a) {
      const g = w(c, a) ?? a, P = T(g) ?? y, E = O(s, i);
      P && M(E, P), G(a, E), a.name = N(i), u = a;
    } else {
      const g = O(s, i);
      y && M(g, y), c.appendChild(g), u = g;
    }
  } else {
    const m = O(s, i);
    c = figma.combineAsVariants([m], figma.currentPage), c.name = f, k(c), u = m;
  }
  return J(c), S(c), figma.currentPage.selection = [u], figma.viewport.scrollAndZoomIntoView([c]), u;
}
const $ = {
  success: "✅",
  error: "❌"
};
function H(n, e = 3e3) {
  figma.notify(`${n} ${$.success}`, { timeout: e });
}
function F(n, e = 5e3) {
  figma.notify(`${n} ${$.error}`, { error: !0, timeout: e });
}
figma.showUI(__html__, { width: 420, height: 720 });
figma.ui.onmessage = async (n) => {
  if (!n || n.type !== "insert-icon" || !n.payload) return;
  const { collectionId: e, slug: t, title: o, svgContent: r } = n.payload;
  if (!e || !t) {
    F("Missing icon data", 4e3);
    return;
  }
  const i = I(o || t) || t;
  try {
    await B({
      collectionId: e,
      slug: t,
      title: o || t,
      svgContent: r
    }), H(`“${i}” added to Icons`);
  } catch (s) {
    const c = s instanceof Error ? s.message : String(s);
    console.error("insert-icon error", s), F(`Could not add icon: ${c}`);
  }
};
