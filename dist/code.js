function V(e) {
  return "fills" in e;
}
function L(e) {
  const t = [], n = (r) => {
    if (V(r) && t.push(r), "children" in r)
      for (const o of r.children) n(o);
  };
  return n(e), t;
}
function p(e) {
  return JSON.parse(JSON.stringify(e));
}
function T(e) {
  return e.some((t) => t.visible !== !1 && (t.type === "SOLID" || t.type === "GRADIENT_LINEAR"));
}
function k(e) {
  return e === figma.mixed ? [] : [...e];
}
function b(e) {
  const t = L(e);
  for (const n of t) {
    const r = k(n.fills);
    if (T(r))
      return {
        fills: p(r),
        strokes: p(k(n.strokes)),
        strokeWeight: typeof n.strokeWeight == "number" ? n.strokeWeight : 1,
        strokeAlign: n.strokeAlign
      };
  }
  for (const n of t) {
    const r = k(n.strokes);
    if (T(r))
      return {
        fills: [],
        strokes: p(r),
        strokeWeight: typeof n.strokeWeight == "number" ? n.strokeWeight : 1,
        strokeAlign: n.strokeAlign
      };
  }
  return null;
}
function _(e, t) {
  for (const n of L(e))
    t.fills.length > 0 && (n.fills = p(t.fills)), t.strokes.length > 0 && (n.strokes = p(t.strokes), n.strokeWeight = t.strokeWeight, n.strokeAlign = t.strokeAlign);
}
function w(e) {
  return String(e ?? "").trim().toLowerCase().replace(/[_\s]+/g, "-").replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
const c = "Icons", S = "icon", y = 24, g = 16;
function N(e) {
  return `${S}=${e}`;
}
function u(e) {
  const t = e.variantProperties?.[S];
  if (typeof t == "string") return t;
  const n = `${S}=`;
  return e.name.startsWith(n) ? e.name.slice(n.length) : e.name && e.name !== "null" ? e.name : null;
}
function q() {
  return figma.root.findAll(
    (t) => t.type === "COMPONENT_SET" && t.name === c
  )[0] ?? null;
}
function $() {
  return figma.root.findAll(
    (t) => t.type === "FRAME" && t.name === c
  )[0] ?? null;
}
function P(e) {
  e.layoutMode = "HORIZONTAL", e.layoutWrap = "WRAP", e.primaryAxisSizingMode = "AUTO", e.counterAxisSizingMode = "AUTO", e.itemSpacing = g, e.paddingLeft = g, e.paddingRight = g, e.paddingTop = g, e.paddingBottom = g;
}
function D(e) {
  for (const t of e) {
    const n = u(t);
    n && (t.name = N(n));
  }
}
function U() {
  const e = $(), t = e ? e.children.filter((s) => s.type === "COMPONENT") : [], n = figma.root.findAll(
    (s) => s.type === "COMPONENT" && s.name === c
  )[0], r = n ? n.children.filter((s) => s.type === "COMPONENT") : [], o = [...t, ...r];
  return D(o), o;
}
function z(e) {
  if (e.length === 0) return null;
  const t = $(), n = t?.parent ?? figma.currentPage, r = t ? n.children.indexOf(t) : n.children.length, o = figma.combineAsVariants(e, n, r);
  o.name = c, P(o), t?.remove();
  const s = figma.root.findAll(
    (i) => i.type === "COMPONENT" && i.name === c
  )[0];
  return s && s !== o && s.parent && s.remove(), o;
}
function E(e) {
  for (const t of figma.root.findAll())
    if (t.id !== e.id) {
      if (t.type === "COMPONENT" && t.name === c) {
        t.remove();
        continue;
      }
      t.type === "FRAME" && t.name === c && t.remove();
    }
}
function G() {
  const e = q();
  if (e)
    return P(e), E(e), e;
  const t = U();
  if (t.length === 0) return null;
  const n = z(t);
  return n && E(n), n;
}
function B(e, t) {
  if (!("resize" in e)) return;
  const n = e.width, r = e.height;
  if (n <= 0 || r <= 0) return;
  const o = Math.min(t / n, t / r);
  e.resize(n * o, r * o), e.x = (t - e.width) / 2, e.y = (t - e.height) / 2;
}
function A(e, t) {
  const n = figma.createNodeFromSvg(e), r = figma.createFrame();
  r.resize(y, y), r.clipsContent = !0, r.fills = [], r.appendChild(n), B(n, y);
  const o = figma.createComponentFromNode(r);
  return o.name = N(t), o.resize(y, y), o;
}
function J(e, t) {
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
    const i = u(o) ?? o.name, a = u(s) ?? s.name;
    return i.localeCompare(a, "en");
  })[0] ?? null;
}
function K(e, t) {
  const n = N(t);
  for (const r of e.children)
    if (r.type === "COMPONENT" && (r.name === n || u(r) === t))
      return r;
}
function Z(e) {
  [...e.children.filter(
    (r) => r.type === "COMPONENT"
  )].sort((r, o) => {
    const s = u(r) ?? r.name, i = u(o) ?? o.name;
    return s.localeCompare(i, "en");
  }).forEach((r, o) => {
    e.insertChild(o, r);
  });
}
async function H(e, t) {
  const n = `https://files.svgcdn.io/${encodeURIComponent(e)}/${encodeURIComponent(t)}.svg`, r = await fetch(n);
  if (!r.ok)
    throw new Error(`SVG fetch failed (${r.status})`);
  return r.text();
}
async function Y(e) {
  const { collectionId: t, slug: n, title: r, svgContent: o } = e, s = w(r) || w(n) || n || "icon", i = o ?? await H(t, n);
  let a = G(), f;
  if (a) {
    const d = R(a), I = d ? b(d) : null, l = K(a, s);
    if (l) {
      const m = R(a, l) ?? l, v = b(m) ?? I, M = A(i, s);
      v && _(M, v), J(l, M), l.name = N(s), f = l;
    } else {
      const m = A(i, s);
      I && _(m, I), a.appendChild(m), f = m;
    }
  } else {
    const d = A(i, s);
    a = figma.combineAsVariants([d], figma.currentPage), a.name = c, P(a), f = d;
  }
  return Z(a), E(a), figma.currentPage.selection = [f], figma.viewport.scrollAndZoomIntoView([a]), f;
}
const x = {
  success: "✅",
  error: "❌"
};
function j(e, t = 3e3) {
  figma.notify(`${e} ${x.success}`, { timeout: t });
}
function F(e, t = 5e3) {
  figma.notify(`${e} ${x.error}`, { error: !0, timeout: t });
}
const W = "iconbuddy_downloaded_libraries";
figma.showUI(__html__, { width: 420, height: 720 });
async function O() {
  const e = await figma.clientStorage.getAsync(W);
  return Array.isArray(e) ? e.filter((t) => typeof t == "string") : [];
}
async function C(e) {
  await figma.clientStorage.setAsync(W, e);
}
function h(e, t) {
  figma.ui.postMessage({
    type: "downloaded-libraries",
    requestId: e,
    keys: t
  });
}
figma.ui.onmessage = async (e) => {
  if (!e?.type) return;
  if (e.type === "get-downloaded-libraries" && e.requestId) {
    const i = await O();
    h(e.requestId, i);
    return;
  }
  if (e.type === "mark-downloaded-library" && e.requestId && e.key) {
    const i = await O(), a = [e.key, ...i.filter((f) => f !== e.key)];
    await C(a), h(e.requestId, a);
    return;
  }
  if (e.type === "unmark-downloaded-library" && e.requestId && e.key) {
    const i = (await O()).filter((a) => a !== e.key);
    await C(i), h(e.requestId, i);
    return;
  }
  if (e.type === "sync-downloaded-libraries" && e.requestId && Array.isArray(e.keys)) {
    const i = e.keys.filter((a) => typeof a == "string");
    await C(i), h(e.requestId, i);
    return;
  }
  if (e.type !== "insert-icon" || !e.payload) return;
  const { collectionId: t, slug: n, title: r, svgContent: o } = e.payload;
  if (!t || !n) {
    F("Missing icon data", 4e3);
    return;
  }
  const s = w(r || n) || n;
  try {
    await Y({
      collectionId: t,
      slug: n,
      title: r || n,
      svgContent: o
    }), j(`“${s}” added to Icons`);
  } catch (i) {
    const a = i instanceof Error ? i.message : String(i);
    console.error("insert-icon error", i), F(`Could not add icon: ${a}`);
  }
};
