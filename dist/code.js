function x(e) {
  return "fills" in e;
}
function L(e) {
  const t = [], n = (r) => {
    if (x(r) && t.push(r), "children" in r)
      for (const o of r.children) n(o);
  };
  return n(e), t;
}
function h(e) {
  return JSON.parse(JSON.stringify(e));
}
function I(e) {
  return e.some((t) => t.visible !== !1 && (t.type === "SOLID" || t.type === "GRADIENT_LINEAR"));
}
function g(e) {
  return e === figma.mixed ? [] : [...e];
}
function b(e) {
  const t = L(e);
  for (const n of t) {
    const r = g(n.fills);
    if (I(r))
      return {
        fills: h(r),
        strokes: h(g(n.strokes))
      };
  }
  for (const n of t) {
    const r = g(n.strokes);
    if (I(r))
      return {
        fills: [],
        strokes: h(r)
      };
  }
  return null;
}
function _(e, t) {
  for (const n of L(e)) {
    const r = g(n.fills), o = g(n.strokes);
    t.fills.length > 0 && I(r) && (n.fills = h(t.fills)), t.strokes.length > 0 && I(o) && (n.strokes = h(t.strokes));
  }
}
function D(e, t) {
  if (t <= 0 || t === 1) return;
  const n = (r) => {
    if (x(r) && typeof r.strokeWeight == "number" && (r.strokeWeight = Math.max(0.25, r.strokeWeight * t)), "children" in r)
      for (const o of r.children) n(o);
  };
  n(e);
}
function k(e) {
  return String(e ?? "").trim().toLowerCase().replace(/[_\s]+/g, "-").replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
const a = "Icons", E = "icon", y = 24, p = 16;
function O(e) {
  return `${E}=${e}`;
}
function u(e) {
  const t = e.variantProperties?.[E];
  if (typeof t == "string") return t;
  const n = `${E}=`;
  return e.name.startsWith(n) ? e.name.slice(n.length) : e.name && e.name !== "null" ? e.name : null;
}
function W() {
  return figma.root.findAll(
    (t) => t.type === "COMPONENT_SET" && t.name === a
  )[0] ?? null;
}
function $() {
  return figma.root.findAll(
    (t) => t.type === "FRAME" && t.name === a
  )[0] ?? null;
}
function v(e) {
  e.layoutMode = "HORIZONTAL", e.layoutWrap = "WRAP", e.primaryAxisSizingMode = "AUTO", e.counterAxisSizingMode = "AUTO", e.itemSpacing = p, e.paddingLeft = p, e.paddingRight = p, e.paddingTop = p, e.paddingBottom = p;
}
function U(e) {
  for (const t of e) {
    const n = u(t);
    n && (t.name = O(n));
  }
}
function z() {
  const e = $(), t = e ? e.children.filter((s) => s.type === "COMPONENT") : [], n = figma.root.findAll(
    (s) => s.type === "COMPONENT" && s.name === a
  )[0], r = n ? n.children.filter((s) => s.type === "COMPONENT") : [], o = [...t, ...r];
  return U(o), o;
}
function G(e) {
  if (e.length === 0) return null;
  const t = $(), n = t?.parent ?? figma.currentPage, r = t ? n.children.indexOf(t) : n.children.length, o = figma.combineAsVariants(e, n, r);
  o.name = a, v(o), t?.remove();
  const s = figma.root.findAll(
    (i) => i.type === "COMPONENT" && i.name === a
  )[0];
  return s && s !== o && s.parent && s.remove(), o;
}
function P(e) {
  for (const t of figma.root.findAll())
    if (t.id !== e.id) {
      if (t.type === "COMPONENT" && t.name === a) {
        t.remove();
        continue;
      }
      t.type === "FRAME" && t.name === a && t.remove();
    }
}
function B() {
  const e = W();
  if (e)
    return v(e), P(e), e;
  const t = z();
  if (t.length === 0) return null;
  const n = G(t);
  return n && P(n), n;
}
function J(e, t) {
  if (!("resize" in e)) return;
  const n = e.width, r = e.height;
  if (n <= 0 || r <= 0) return;
  const o = Math.min(t / n, t / r);
  D(e, o), e.resize(n * o, r * o), e.x = (t - e.width) / 2, e.y = (t - e.height) / 2;
}
function C(e, t) {
  const n = figma.createNodeFromSvg(e), r = figma.createFrame();
  r.resize(y, y), r.clipsContent = !0, r.fills = [], r.appendChild(n), J(n, y);
  const o = figma.createComponentFromNode(r);
  return o.name = O(t), o.resize(y, y), o;
}
function K(e, t) {
  for (const n of [...e.children])
    n.remove();
  for (const n of [...t.children])
    e.appendChild(n.clone());
  e.resize(t.width, t.height), t.remove();
}
function R(e, t) {
  const n = e.children.filter(
    (o) => o.type === "COMPONENT" && o !== t
  );
  return n.length === 0 ? null : [...n].sort((o, s) => {
    const i = u(o) ?? o.name, c = u(s) ?? s.name;
    return i.localeCompare(c, "en");
  })[0] ?? null;
}
function Z(e, t) {
  const n = O(t);
  for (const r of e.children)
    if (r.type === "COMPONENT" && (r.name === n || u(r) === t))
      return r;
}
function H(e) {
  [...e.children.filter(
    (r) => r.type === "COMPONENT"
  )].sort((r, o) => {
    const s = u(r) ?? r.name, i = u(o) ?? o.name;
    return s.localeCompare(i, "en");
  }).forEach((r, o) => {
    e.insertChild(o, r);
  });
}
async function Y(e, t) {
  const n = `https://files.svgcdn.io/${encodeURIComponent(e)}/${encodeURIComponent(t)}.svg`, r = await fetch(n);
  if (!r.ok)
    throw new Error(`SVG fetch failed (${r.status})`);
  return r.text();
}
async function j(e) {
  const { collectionId: t, slug: n, title: r, svgContent: o } = e, s = k(n) || k(r) || n || "icon", i = o ?? await Y(t, n);
  let c = B(), f;
  if (c) {
    const d = R(c), w = d ? b(d) : null, l = Z(c, s);
    if (l) {
      const m = R(c, l) ?? l, M = b(m) ?? w, T = C(i, s);
      M && _(T, M), K(l, T), l.name = O(s), f = l;
    } else {
      const m = C(i, s);
      w && _(m, w), c.appendChild(m), f = m;
    }
  } else {
    const d = C(i, s);
    c = figma.combineAsVariants([d], figma.currentPage), c.name = a, v(c), f = d;
  }
  return H(c), P(c), figma.currentPage.selection = [f], figma.viewport.scrollAndZoomIntoView([c]), f;
}
const V = {
  success: "✅",
  error: "❌"
};
function Q(e, t = 3e3) {
  figma.notify(`${e} ${V.success}`, { timeout: t });
}
function F(e, t = 5e3) {
  figma.notify(`${e} ${V.error}`, { error: !0, timeout: t });
}
const q = "iconbuddy_downloaded_libraries";
figma.showUI(__html__, { width: 420, height: 720 });
async function A() {
  const e = await figma.clientStorage.getAsync(q);
  return Array.isArray(e) ? e.filter((t) => typeof t == "string") : [];
}
async function S(e) {
  await figma.clientStorage.setAsync(q, e);
}
function N(e, t) {
  figma.ui.postMessage({
    type: "downloaded-libraries",
    requestId: e,
    keys: t
  });
}
figma.ui.onmessage = async (e) => {
  if (!e?.type) return;
  if (e.type === "get-downloaded-libraries" && e.requestId) {
    const i = await A();
    N(e.requestId, i);
    return;
  }
  if (e.type === "mark-downloaded-library" && e.requestId && e.key) {
    const i = await A(), c = [e.key, ...i.filter((f) => f !== e.key)];
    await S(c), N(e.requestId, c);
    return;
  }
  if (e.type === "unmark-downloaded-library" && e.requestId && e.key) {
    const i = (await A()).filter((c) => c !== e.key);
    await S(i), N(e.requestId, i);
    return;
  }
  if (e.type === "sync-downloaded-libraries" && e.requestId && Array.isArray(e.keys)) {
    const i = e.keys.filter((c) => typeof c == "string");
    await S(i), N(e.requestId, i);
    return;
  }
  if (e.type !== "insert-icon" || !e.payload) return;
  const { collectionId: t, slug: n, title: r, svgContent: o } = e.payload;
  if (!t || !n) {
    F("Missing icon data", 4e3);
    return;
  }
  const s = k(r || n) || n;
  try {
    await j({
      collectionId: t,
      slug: n,
      title: r || n,
      svgContent: o
    }), Q(`“${s}” added to Icons`);
  } catch (i) {
    const c = i instanceof Error ? i.message : String(i);
    console.error("insert-icon error", i), F(`Could not add icon: ${c}`);
  }
};
