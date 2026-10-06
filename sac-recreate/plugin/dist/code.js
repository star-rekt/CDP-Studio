"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));

  // src/spec.ts
  var r3 = (n) => Math.round(n * 1e3) / 1e3;
  var hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  function paints(list) {
    if (!list || list === figma.mixed || !Array.isArray(list)) return void 0;
    return list.map((f) => {
      var _a, _b, _c, _d, _e;
      const base = {
        visible: f.visible !== false,
        opacity: r3((_a = f.opacity) != null ? _a : 1),
        blendMode: String((_b = f.blendMode) != null ? _b : "NORMAL")
      };
      if (f.type === "SOLID") return __spreadProps(__spreadValues({}, base), { type: "SOLID", color: hex(f.color) });
      if (f.type === "IMAGE") return __spreadProps(__spreadValues({}, base), {
        type: "IMAGE",
        scaleMode: f.scaleMode,
        imageHash: (_c = f.imageHash) != null ? _c : null,
        imageTransform: f.imageTransform ? f.imageTransform.map((r) => r.map(r3)) : null,
        scalingFactor: (_d = f.scalingFactor) != null ? _d : null,
        rotation: (_e = f.rotation) != null ? _e : 0
      });
      const g = f;
      return __spreadProps(__spreadValues({}, base), {
        type: f.type,
        gradientStops: g.gradientStops ? g.gradientStops.map((s) => {
          var _a2;
          return { position: r3(s.position), color: hex(s.color), a: r3((_a2 = s.color.a) != null ? _a2 : 1) };
        }) : void 0,
        gradientTransform: g.gradientTransform ? g.gradientTransform.map((r) => r.map(r3)) : null
      });
    });
  }
  function capture(n, parentBox) {
    var _a, _b, _c, _d;
    const b = n.absoluteBoundingBox;
    const o = {
      id: n.id,
      name: n.name,
      type: n.type,
      visible: n.visible,
      opacity: r3((_a = "opacity" in n ? n.opacity : 1) != null ? _a : 1),
      blendMode: String((_b = "blendMode" in n ? n.blendMode : "PASS_THROUGH") != null ? _b : "PASS_THROUGH"),
      rotation: r3((_c = "rotation" in n ? n.rotation : 0) != null ? _c : 0),
      x: b && parentBox ? r3(b.x - parentBox.x) : 0,
      y: b && parentBox ? r3(b.y - parentBox.y) : 0,
      w: b ? r3(b.width) : 0,
      h: b ? r3(b.height) : 0,
      iw: r3(("width" in n ? n.width : b ? b.width : 0) || 0),
      ih: r3(("height" in n ? n.height : b ? b.height : 0) || 0)
    };
    if ("relativeTransform" in n && n.relativeTransform)
      o.rt = n.relativeTransform.map((r) => r.map(r3));
    if ("fills" in n) o.fills = paints(n.fills);
    if ("strokes" in n && Array.isArray(n.strokes) && n.strokes.length) {
      o.strokes = paints(n.strokes);
      o.strokeWeight = typeof n.strokeWeight === "number" ? r3(n.strokeWeight) : null;
      o.strokeAlign = n.strokeAlign;
      if ("strokeCap" in n && typeof n.strokeCap === "string") o.strokeCap = n.strokeCap;
      if ("strokeJoin" in n && typeof n.strokeJoin === "string") o.strokeJoin = n.strokeJoin;
    }
    if ("cornerRadius" in n && typeof n.cornerRadius === "number" && n.cornerRadius)
      o.cornerRadius = r3(n.cornerRadius);
    if ("topLeftRadius" in n) {
      const c = n;
      const four = [r3(c.topLeftRadius), r3(c.topRightRadius), r3(c.bottomRightRadius), r3(c.bottomLeftRadius)];
      if (four.some((v) => v !== four[0])) o.corners = four;
    }
    if ("clipsContent" in n) o.clipsContent = n.clipsContent;
    if ("effects" in n && Array.isArray(n.effects) && n.effects.length)
      o.effects = n.effects.map((e) => JSON.parse(JSON.stringify(e)));
    if (n.type === "VECTOR" || n.type === "STAR" || n.type === "POLYGON" || n.type === "LINE" || n.type === "ELLIPSE" || n.type === "RECTANGLE" || n.type === "BOOLEAN_OPERATION") {
      try {
        const vp = n.vectorPaths;
        o.vectorPaths = vp ? vp.map((p) => ({ windingRule: p.windingRule, data: p.data })) : null;
      } catch (e) {
        o.vectorPaths = null;
      }
      if (n.type === "BOOLEAN_OPERATION") o.booleanOperation = n.booleanOperation;
      try {
        const net = n.vectorNetwork;
        if (net && net.vertices && net.vertices.length) o.vectorNetwork = JSON.parse(JSON.stringify(net));
      } catch (e) {
      }
    }
    if (n.type === "TEXT") {
      const t = n;
      o.characters = t.characters;
      o.textAlignHorizontal = t.textAlignHorizontal;
      o.textAlignVertical = t.textAlignVertical;
      o.textAutoResize = t.textAutoResize;
      o.paragraphSpacing = typeof t.paragraphSpacing === "number" ? t.paragraphSpacing : 0;
      if ("leadingTrim" in t) o.leadingTrim = String(t.leadingTrim);
      if ("textTruncation" in t) o.textTruncation = String(t.textTruncation);
      if ("maxLines" in t) o.maxLines = (_d = t.maxLines) != null ? _d : null;
      o.segments = t.getStyledTextSegments(
        ["fontName", "fontSize", "fills", "textCase", "textDecoration", "lineHeight", "letterSpacing"]
      ).map((s) => {
        var _a2;
        return {
          start: s.start,
          end: s.end,
          characters: s.characters,
          fontName: { family: s.fontName.family, style: s.fontName.style },
          fontSize: r3(s.fontSize),
          textCase: String(s.textCase),
          textDecoration: String(s.textDecoration),
          lineHeight: s.lineHeight.unit === "AUTO" ? { unit: "AUTO" } : { unit: s.lineHeight.unit, value: r3(s.lineHeight.value) },
          letterSpacing: { unit: s.letterSpacing.unit, value: r3(s.letterSpacing.value) },
          fills: (_a2 = paints(s.fills)) != null ? _a2 : []
        };
      });
    }
    if ("children" in n) o.children = n.children.map((c) => capture(c, b));
    return o;
  }
  function fontsIn(spec, into = /* @__PURE__ */ new Map()) {
    var _a, _b;
    for (const s of (_a = spec.segments) != null ? _a : []) into.set(s.fontName.family + "\0" + s.fontName.style, s.fontName);
    for (const c of (_b = spec.children) != null ? _b : []) fontsIn(c, into);
    return Array.from(into.values());
  }
  function countNodes(spec) {
    var _a;
    return 1 + ((_a = spec.children) != null ? _a : []).reduce((n, c) => n + countNodes(c), 0);
  }
  var GEOMETRY_TOLERANCE = 0.5;
  var GEOMETRY = /* @__PURE__ */ new Set(["x", "y", "w", "h", "iw", "ih", "cornerRadius", "strokeWeight", "fontSize", "rotation"]);
  function near(a, b) {
    return typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= GEOMETRY_TOLERANCE;
  }
  function same(field, a, b) {
    if (GEOMETRY.has(field) && near(a, b)) return true;
    return JSON.stringify(a) === JSON.stringify(b);
  }
  var FIELDS = [
    "type",
    "visible",
    "opacity",
    "blendMode",
    "rotation",
    "x",
    "y",
    "w",
    "h",
    "iw",
    "ih",
    "fills",
    "strokes",
    "strokeWeight",
    "strokeAlign",
    "cornerRadius",
    "corners",
    "clipsContent",
    "characters",
    "textAlignHorizontal",
    "textAlignVertical",
    "textAutoResize",
    "leadingTrim",
    "textTruncation",
    "maxLines"
  ];
  function vectorShape(spec) {
    if (!spec.vectorPaths) return void 0;
    return spec.vectorPaths.map((p) => p.windingRule).join(",");
  }
  function compare(original, rebuilt, path = "") {
    var _a, _b, _c, _d, _e;
    const here = path ? path + " / " + original.name : original.name;
    if (!rebuilt) return [{ path: here, field: "(whole node)", original: original.type, rebuilt: "MISSING" }];
    const out = [];
    for (const f of FIELDS) {
      const a = original[f];
      const b = rebuilt[f];
      if (a === void 0 && b === void 0) continue;
      if (!same(f, a, b)) out.push({ path: here, field: f, original: a, rebuilt: b });
    }
    const va = vectorShape(original), vb = vectorShape(rebuilt);
    if (va !== vb) out.push({ path: here, field: "vectorPaths", original: va, rebuilt: vb });
    const as = (_a = original.segments) != null ? _a : [], bs = (_b = rebuilt.segments) != null ? _b : [];
    if (as.length !== bs.length)
      out.push({ path: here, field: "segments.length", original: as.length, rebuilt: bs.length });
    else for (let i = 0; i < as.length; i++)
      for (const f of ["characters", "fontName", "fontSize", "textCase", "textDecoration", "lineHeight", "letterSpacing", "fills"])
        if (!same(f, as[i][f], bs[i][f]))
          out.push({ path: `${here} / segment ${i}`, field: f, original: as[i][f], rebuilt: bs[i][f] });
    const ac = (_c = original.children) != null ? _c : [], bc = (_d = rebuilt.children) != null ? _d : [];
    if (ac.length !== bc.length)
      out.push({ path: here, field: "children.length", original: ac.length, rebuilt: bc.length });
    for (let i = 0; i < ac.length; i++) out.push(...compare(ac[i], (_e = bc[i]) != null ? _e : null, here));
    return out;
  }

  // src/rebuild.ts
  var rgb = (hex2) => ({
    r: parseInt(hex2.slice(1, 3), 16) / 255,
    g: parseInt(hex2.slice(3, 5), 16) / 255,
    b: parseInt(hex2.slice(5, 7), 16) / 255
  });
  function toPaint(p) {
    var _a;
    const common2 = { visible: p.visible, opacity: p.opacity, blendMode: p.blendMode };
    if (p.type === "SOLID") return __spreadProps(__spreadValues({}, common2), { type: "SOLID", color: rgb(p.color) });
    if (p.type === "IMAGE") {
      const i = p;
      if (!i.imageHash) return null;
      return __spreadValues(__spreadValues(__spreadValues(__spreadProps(__spreadValues({}, common2), {
        type: "IMAGE",
        scaleMode: i.scaleMode,
        imageHash: i.imageHash
      }), i.scaleMode === "CROP" && i.imageTransform ? { imageTransform: i.imageTransform } : {}), i.scalingFactor ? { scalingFactor: i.scalingFactor } : {}), i.rotation ? { rotation: i.rotation } : {});
    }
    const g = p;
    if (!g.gradientStops) return null;
    return __spreadProps(__spreadValues({}, common2), {
      type: p.type,
      gradientStops: g.gradientStops.map((s) => ({ position: s.position, color: __spreadProps(__spreadValues({}, rgb(s.color)), { a: s.a }) })),
      gradientTransform: (_a = g.gradientTransform) != null ? _a : [[1, 0, 0], [0, 1, 0]]
    });
  }
  var paintsOf = (list) => (list != null ? list : []).map(toPaint).filter((p) => !!p);
  var iw = (spec) => typeof spec.iw === "number" ? spec.iw : spec.w;
  var ih = (spec) => typeof spec.ih === "number" ? spec.ih : spec.h;
  function place(n, spec, origin) {
    if (spec.rt && "relativeTransform" in n) {
      try {
        n.relativeTransform = [
          [spec.rt[0][0], spec.rt[0][1], origin.x + spec.rt[0][2]],
          [spec.rt[1][0], spec.rt[1][1], origin.y + spec.rt[1][2]]
        ];
        return;
      } catch (e) {
      }
    }
    const wantX = origin.x + spec.x, wantY = origin.y + spec.y;
    n.x = wantX;
    n.y = wantY;
    if (spec.rotation && "rotation" in n) n.rotation = spec.rotation;
    const b = n.absoluteBoundingBox;
    const parent = n.parent && "absoluteBoundingBox" in n.parent ? n.parent.absoluteBoundingBox : null;
    if (!b || !parent) return;
    n.x += wantX - (b.x - parent.x);
    n.y += wantY - (b.y - parent.y);
  }
  function common(n, spec) {
    n.name = spec.name;
    if (spec.visible === false) n.visible = false;
    if (spec.opacity !== 1 && "opacity" in n) n.opacity = spec.opacity;
    if (spec.blendMode && spec.blendMode !== "PASS_THROUGH" && spec.blendMode !== "NORMAL" && "blendMode" in n)
      n.blendMode = spec.blendMode;
    if ("fills" in n && spec.fills) n.fills = paintsOf(spec.fills);
    if ("strokes" in n && spec.strokes) {
      n.strokes = paintsOf(spec.strokes);
      if (typeof spec.strokeWeight === "number") n.strokeWeight = spec.strokeWeight;
      if (spec.strokeAlign) n.strokeAlign = spec.strokeAlign;
      if (spec.strokeCap && "strokeCap" in n) n.strokeCap = spec.strokeCap;
      if (spec.strokeJoin && "strokeJoin" in n) n.strokeJoin = spec.strokeJoin;
    } else if ("strokes" in n) n.strokes = [];
    if (spec.corners && "topLeftRadius" in n) {
      const c = n;
      [c.topLeftRadius, c.topRightRadius, c.bottomRightRadius, c.bottomLeftRadius] = spec.corners;
    } else if (spec.cornerRadius && "cornerRadius" in n) n.cornerRadius = spec.cornerRadius;
    if (spec.effects && "effects" in n) n.effects = spec.effects;
  }
  async function buildText(spec, issues, path) {
    var _a, _b, _c;
    const t = figma.createText();
    const first = (_a = spec.segments) == null ? void 0 : _a[0];
    if (first) t.fontName = first.fontName;
    t.characters = (_b = spec.characters) != null ? _b : "";
    if (spec.textAlignHorizontal) t.textAlignHorizontal = spec.textAlignHorizontal;
    if (spec.textAlignVertical) t.textAlignVertical = spec.textAlignVertical;
    if (typeof spec.paragraphSpacing === "number") t.paragraphSpacing = spec.paragraphSpacing;
    if (spec.leadingTrim && "leadingTrim" in t)
      try {
        t.leadingTrim = spec.leadingTrim;
      } catch (e) {
        issues.push({ path, what: "leadingTrim rejected: " + (e instanceof Error ? e.message : String(e)) });
      }
    if (spec.textTruncation && "textTruncation" in t)
      try {
        t.textTruncation = spec.textTruncation;
      } catch (e) {
      }
    if (typeof spec.maxLines === "number" && "maxLines" in t)
      try {
        t.maxLines = spec.maxLines;
      } catch (e) {
      }
    for (const s of (_c = spec.segments) != null ? _c : []) {
      const end = Math.min(s.end, t.characters.length);
      if (s.start >= end) continue;
      try {
        t.setRangeFontName(s.start, end, s.fontName);
        t.setRangeFontSize(s.start, end, s.fontSize);
        t.setRangeTextCase(s.start, end, s.textCase);
        t.setRangeTextDecoration(s.start, end, s.textDecoration);
        t.setRangeLineHeight(s.start, end, s.lineHeight);
        t.setRangeLetterSpacing(s.start, end, s.letterSpacing);
        if (s.fills.length) t.setRangeFills(s.start, end, paintsOf(s.fills));
      } catch (e) {
        issues.push({ path, what: `text range ${s.start}-${s.end}: ${e instanceof Error ? e.message : String(e)}` });
      }
    }
    if (spec.textAutoResize === "NONE" || spec.textAutoResize === "HEIGHT") {
      t.textAutoResize = spec.textAutoResize;
      try {
        t.resize(spec.w, spec.textAutoResize === "NONE" ? spec.h : t.height);
      } catch (e) {
      }
    } else t.textAutoResize = "WIDTH_AND_HEIGHT";
    return t;
  }
  async function rebuild(spec, parent, origin, issues, path = "") {
    var _a, _b, _c, _d, _e;
    const here = path ? path + " / " + spec.name : spec.name;
    if (spec.type === "GROUP") {
      const kids = [];
      for (const c of (_a = spec.children) != null ? _a : []) {
        const n2 = await rebuild(c, parent, origin, issues, here);
        if (n2) kids.push(n2);
      }
      if (kids.length === 0) return null;
      const g = figma.group(kids, parent);
      g.name = spec.name;
      if (spec.opacity !== 1) g.opacity = spec.opacity;
      if (spec.blendMode !== "PASS_THROUGH") g.blendMode = spec.blendMode;
      if (spec.effects) g.effects = spec.effects;
      if (spec.visible === false) g.visible = false;
      return g;
    }
    if (spec.type === "BOOLEAN_OPERATION") {
      const kids = [];
      for (const c of (_b = spec.children) != null ? _b : []) {
        const n2 = await rebuild(c, parent, origin, issues, here);
        if (n2) kids.push(n2);
      }
      if (!kids.length) return null;
      const op = (_c = spec.booleanOperation) != null ? _c : "UNION";
      const make = op === "SUBTRACT" ? figma.subtract : op === "INTERSECT" ? figma.intersect : op === "EXCLUDE" ? figma.exclude : figma.union;
      const b = make.call(figma, kids, parent);
      common(b, spec);
      return b;
    }
    let n;
    switch (spec.type) {
      case "FRAME":
      case "COMPONENT":
      case "INSTANCE": {
        const f = figma.createFrame();
        parent.appendChild(f);
        f.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec)));
        f.clipsContent = (_d = spec.clipsContent) != null ? _d : true;
        f.fills = spec.fills ? paintsOf(spec.fills) : [];
        common(f, spec);
        if (spec.type !== "FRAME") issues.push({ path: here, what: `rebuilt as a FRAME; the original is a ${spec.type}` });
        for (const c of (_e = spec.children) != null ? _e : []) await rebuild(c, f, { x: 0, y: 0 }, issues, here);
        n = f;
        break;
      }
      case "TEXT":
        n = await buildText(spec, issues, here);
        parent.appendChild(n);
        common(n, spec);
        break;
      case "LINE": {
        const l = figma.createLine();
        parent.appendChild(l);
        try {
          l.resize(Math.max(0.01, iw(spec)), 0);
        } catch (e) {
        }
        common(l, spec);
        if (spec.strokeCap) l.strokeCap = spec.strokeCap;
        n = l;
        break;
      }
      case "VECTOR":
      case "STAR":
      case "POLYGON": {
        const v = figma.createVector();
        parent.appendChild(v);
        let set = false;
        if (spec.vectorNetwork) {
          try {
            await v.setVectorNetworkAsync(spec.vectorNetwork);
            set = true;
          } catch (e) {
            issues.push({ path: here, what: "vector network rejected: " + (e instanceof Error ? e.message : String(e)) });
          }
        }
        if (!set && spec.vectorPaths && spec.vectorPaths.length) {
          try {
            v.vectorPaths = spec.vectorPaths;
          } catch (e) {
            issues.push({ path: here, what: "vector path rejected: " + (e instanceof Error ? e.message : String(e)) });
          }
        }
        try {
          v.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec)));
        } catch (e) {
        }
        common(v, spec);
        n = v;
        break;
      }
      case "ELLIPSE": {
        const e = figma.createEllipse();
        parent.appendChild(e);
        e.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec)));
        common(e, spec);
        n = e;
        break;
      }
      default: {
        const r = figma.createRectangle();
        parent.appendChild(r);
        r.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec)));
        common(r, spec);
        if (spec.type !== "RECTANGLE")
          issues.push({ path: here, what: `no rebuild for ${spec.type}; drawn as a rectangle` });
        n = r;
        break;
      }
    }
    place(n, spec, origin);
    return n;
  }
  async function rebuildFrame(spec, page, at) {
    var _a, _b;
    const issues = [];
    if (spec.type !== "FRAME" && spec.type !== "COMPONENT" && spec.type !== "INSTANCE") {
      const n = await rebuild(__spreadProps(__spreadValues({}, spec), { x: 0, y: 0 }), page, at, issues, "");
      if (!n) throw Error(`nothing could be rebuilt for ${spec.name} (${spec.type})`);
      return { node: n, issues };
    }
    const f = figma.createFrame();
    page.appendChild(f);
    f.name = spec.name;
    f.resize(Math.max(1, iw(spec)), Math.max(1, ih(spec)));
    f.x = at.x;
    f.y = at.y;
    f.clipsContent = (_a = spec.clipsContent) != null ? _a : true;
    f.fills = spec.fills ? paintsOf(spec.fills) : [];
    if (spec.effects) f.effects = spec.effects;
    for (const c of (_b = spec.children) != null ? _b : []) await rebuild(c, f, { x: 0, y: 0 }, issues, spec.name);
    return { node: f, issues };
  }

  // src/variations.ts
  function hidden(paints2, i) {
    return paints2.slice(i + 1).some((x) => {
      var _a;
      return x.visible && (x.type === "IMAGE" || x.type === "SOLID") && ((_a = x.opacity) != null ? _a : 1) >= 0.99;
    });
  }
  function palette(spec, out = /* @__PURE__ */ new Map()) {
    var _a, _b;
    const area = (spec.w || 0) * (spec.h || 0);
    const add = (list, onText) => {
      var _a2;
      const paints2 = list != null ? list : [];
      for (let i = 0; i < paints2.length; i++) {
        const f = paints2[i];
        if (f.type !== "SOLID" || !f.visible) continue;
        if (hidden(paints2, i)) continue;
        const hex2 = f.color;
        const u = (_a2 = out.get(hex2)) != null ? _a2 : { hex: hex2, paints: 0, area: 0, onText: 0 };
        u.paints++;
        u.area += area;
        if (onText) u.onText++;
        out.set(hex2, u);
      }
    };
    if (spec.type !== "TEXT") add(spec.fills, false);
    for (const s of (_a = spec.segments) != null ? _a : []) add(s.fills, true);
    for (const c of (_b = spec.children) != null ? _b : []) palette(c, out);
    return [...out.values()].sort((a, b) => b.area - a.area);
  }
  var NEUTRAL = /^#(FFFFFF|000000|F5EBDF|101010|333333|3B3E45|C4C4C4|E9E9E9|B3B3B3|676767|[0-9A-F]{2}\1\1)$/i;
  var rgb2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  var lum = (h) => {
    const [r, g, b] = rgb2(h).map((c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  var contrast = (a, b) => {
    const x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  function isAccent(h) {
    if (NEUTRAL.test(h)) return false;
    const [r, g, b] = rgb2(h);
    return Math.max(r, g, b) - Math.min(r, g, b) > 0.12;
  }
  function typeOn(spec, ground, found = /* @__PURE__ */ new Set()) {
    var _a, _b;
    const fills = spec.type === "TEXT" ? [] : (_a = spec.fills) != null ? _a : [];
    const here = fills.some((f) => f.type === "SOLID" && f.visible && f.color === ground);
    if (here) (function walk(n) {
      var _a2, _b2;
      for (const s of (_a2 = n.segments) != null ? _a2 : []) for (const f of s.fills)
        if (f.type === "SOLID" && f.visible) found.add(f.color);
      for (const c of (_b2 = n.children) != null ? _b2 : []) walk(c);
    })(spec);
    for (const c of (_b = spec.children) != null ? _b : []) typeOn(c, ground, found);
    return found;
  }
  function propose(spec, board = []) {
    var _a;
    const pal = palette(spec);
    const accents = pal.filter((u) => isAccent(u.hex));
    const targets = (board.length ? board : pal).filter((u) => isAccent(u.hex));
    const out = [];
    const from = accents[0];
    if (from) {
      const ink = [...typeOn(spec, from.hex)];
      const before = ink.length ? Math.min(...ink.map((i) => contrast(i, from.hex))) : Infinity;
      const ranked = targets.filter((u) => u.hex !== from.hex).map((u) => ({ u, after: ink.length ? Math.min(...ink.map((i) => contrast(i, u.hex))) : Infinity })).sort((a, b) => b.after - a.after || b.u.area - a.u.area);
      const pick = ranked[0];
      if (pick) {
        const cost = isFinite(before) && pick.after < before ? ` Type on it goes from ${before.toFixed(1)}:1 to ${pick.after.toFixed(1)}:1.` : "";
        out.push({
          id: "colour",
          name: "Accent recoloured",
          explains: `${from.hex} recoloured to ${pick.u.hex} \u2014 both already on this board (${from.paints} and ${pick.u.paints} paints). Nothing else changes.${cost}`,
          recolour: { [from.hex]: pick.u.hex }
        });
      }
    }
    const rounded = countRounded(spec);
    if (rounded > 0) out.push({
      id: "corners",
      name: "Hard-edged",
      explains: `${rounded} rounded corner${rounded === 1 ? "" : "s"} squared off. Colour, type and layout are untouched.`,
      corners: "sharp"
    });
    const idx = copyCluster(spec);
    if (idx.length && spec.w > 0) {
      const kids = (_a = spec.children) != null ? _a : [];
      const copy = bbox(idx.map((i) => kids[i]));
      const dx = spec.w - (copy.x + copy.w) - copy.x;
      const moved = __spreadProps(__spreadValues({}, copy), { x: copy.x + dx });
      const inside = moved.x >= -1 && moved.x + moved.w <= spec.w + 1;
      const others = kids.filter((_, i) => !idx.includes(i));
      const newlyOver = others.filter((o) => overlap(copy, o) < o.w * o.h * 0.02 && overlap(moved, o) >= o.w * o.h * 0.02);
      const bleed = others.filter((o) => coversFrame(o, spec)).length;
      if (Math.abs(dx) >= 8 && inside && !newlyOver.length) out.push({
        id: "mirror",
        name: "Composition mirrored",
        explains: `The copy moves ${Math.abs(Math.round(dx))}px to the ${dx < 0 ? "left" : "right"} and the imagery reflects with it` + (bleed ? `; the crop inside ${bleed} full-bleed photograph${bleed === 1 ? "" : "s"} pans to the opposite side so the subject moves too` : "") + `. ${idx.length} copy element${idx.length === 1 ? "" : "s"} move as one, so the lockup keeps its arrangement. Colour, type and size are untouched.`,
        mirrorCopy: true
      });
    }
    return out.slice(0, 3);
  }
  function copyCluster(spec) {
    var _a;
    const out = [];
    ((_a = spec.children) != null ? _a : []).forEach((c, i) => {
      let words = false;
      (function w(n) {
        var _a2, _b;
        if (n.type === "TEXT" && n.visible !== false && ((_a2 = n.characters) != null ? _a2 : "").trim()) words = true;
        for (const k of (_b = n.children) != null ? _b : []) w(k);
      })(c);
      if (words && c.visible !== false) out.push(i);
    });
    return out;
  }
  var bbox = (specs) => {
    const x0 = Math.min(...specs.map((s) => s.x)), y0 = Math.min(...specs.map((s) => s.y));
    const x1 = Math.max(...specs.map((s) => s.x + s.w)), y1 = Math.max(...specs.map((s) => s.y + s.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  var coversFrame = (n, frame) => n.w >= frame.w * 0.9 && n.h >= frame.h * 0.9;
  var overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  function countRounded(spec) {
    var _a, _b;
    let n = ((_a = spec.cornerRadius) != null ? _a : 0) >= 4 ? 1 : 0;
    if (spec.corners && spec.corners.some((v) => v >= 4)) n = 1;
    for (const c of (_b = spec.children) != null ? _b : []) n += countRounded(c);
    return n;
  }
  var clone = (v) => JSON.parse(JSON.stringify(v));
  function shiftX(spec, dx) {
    var _a;
    spec.x += dx;
    if (spec.rt) spec.rt[0][2] += dx;
    if (spec.type !== "FRAME" && spec.type !== "COMPONENT" && spec.type !== "INSTANCE")
      for (const c of (_a = spec.children) != null ? _a : []) shiftX(c, dx);
  }
  function panCrop(spec, deep = true) {
    var _a, _b;
    let n = 0;
    for (const f of (_a = spec.fills) != null ? _a : []) {
      if (f.type !== "IMAGE") continue;
      const img = f;
      if (img.scaleMode !== "CROP" || !img.imageTransform) continue;
      const m = img.imageTransform;
      const sw = m[0][0], tx = m[0][2];
      const to = Math.max(0, Math.min(1 - sw, 1 - sw - tx));
      if (Math.abs(to - tx) < 1e-3) continue;
      m[0][2] = Math.round(to * 1e3) / 1e3;
      n++;
    }
    if (deep) for (const c of (_b = spec.children) != null ? _b : []) n += panCrop(c);
    return n;
  }
  function flipAlign(spec) {
    var _a;
    let n = 0;
    if (spec.type === "TEXT") {
      if (spec.textAlignHorizontal === "LEFT") {
        spec.textAlignHorizontal = "RIGHT";
        n++;
      } else if (spec.textAlignHorizontal === "RIGHT") {
        spec.textAlignHorizontal = "LEFT";
        n++;
      }
    }
    for (const c of (_a = spec.children) != null ? _a : []) n += flipAlign(c);
    return n;
  }
  function apply(original, v) {
    var _a;
    const spec = clone(original);
    const changes = [];
    const warnings = [];
    let paints2 = 0, corners = 0, area = 0;
    if (v.recolour) for (const [from, to] of Object.entries(v.recolour)) {
      const over = typeOn(original, from);
      for (const ink of over) {
        const before = contrast(ink, from), after = contrast(ink, to);
        if (after < 3 && before >= 3) warnings.push(
          `${ink} type sits on ${from}; against ${to} its contrast falls from ${before.toFixed(1)}:1 to ${after.toFixed(1)}:1. Readable before, not after.`
        );
      }
    }
    if (v.mirrorCopy) {
      const idx = copyCluster(spec);
      const kids = (_a = spec.children) != null ? _a : [];
      if (!idx.length) warnings.push(
        "No top-level element on this frame carries type, so there is nothing to mirror."
      );
      else {
        const copy = bbox(idx.map((i) => kids[i]));
        const dx = spec.w - (copy.x + copy.w) - copy.x;
        for (const i of idx) shiftX(kids[i], dx);
        changes.push(`copy moved ${Math.abs(Math.round(dx))}px ${dx < 0 ? "left" : "right"}`);
        let flipped = 0;
        for (const i of idx) flipped += flipAlign(kids[i]);
        if (flipped) changes.push(`${flipped} text block${flipped === 1 ? "" : "s"} realigned`);
        let tiles = 0, panned = panCrop(spec, false);
        kids.forEach((k, i) => {
          if (idx.includes(i)) return;
          if (coversFrame(k, spec)) {
            panned += panCrop(k);
            return;
          }
          shiftX(k, spec.w - (k.x + k.w) - k.x);
          tiles++;
        });
        if (tiles) changes.push(`${tiles} image element${tiles === 1 ? "" : "s"} reflected`);
        if (panned) changes.push(`${panned} full-bleed crop${panned === 1 ? "" : "s"} panned`);
        if (!tiles && !panned) warnings.push(
          "The copy moved but no imagery followed it \u2014 nothing on this frame is a photograph that could. Check the type is not now sitting on the subject."
        );
      }
    }
    (function walk(n) {
      var _a2, _b, _c;
      if (v.recolour) {
        const swap = (list) => {
          const stack = list != null ? list : [];
          for (let i = 0; i < stack.length; i++) {
            const f = stack[i];
            if (f.type !== "SOLID" || !f.visible || hidden(stack, i)) continue;
            const c = f;
            const to = v.recolour[c.color];
            if (to) {
              c.color = to;
              paints2++;
              area += (n.w || 0) * (n.h || 0);
            }
          }
        };
        swap(n.fills);
        swap(n.strokes);
        for (const s of (_a2 = n.segments) != null ? _a2 : []) swap(s.fills);
      }
      if (v.corners === "sharp") {
        if (((_b = n.cornerRadius) != null ? _b : 0) >= 4) {
          n.cornerRadius = 0;
          corners++;
        }
        if (n.corners && n.corners.some((x) => x >= 4)) {
          n.corners = [0, 0, 0, 0];
          corners++;
        }
      }
      for (const c of (_c = n.children) != null ? _c : []) walk(c);
    })(spec);
    if (v.recolour) {
      const frame = (original.w || 1) * (original.h || 1);
      const pct = Math.round(Math.min(area / frame, 1) * 100);
      changes.push(`${paints2} visible paint${paints2 === 1 ? "" : "s"} recoloured, about ${pct}% of the frame`);
      if (paints2 && pct < 1) warnings.push(
        "The recoloured paints cover under 1% of the frame \u2014 this variation will be hard to see."
      );
    }
    if (v.corners) changes.push(`${corners} corner${corners === 1 ? "" : "s"} squared`);
    if (!paints2 && !corners && !v.mirrorCopy)
      warnings.push("This variation found nothing to change on this frame.");
    spec.name = original.name + " \u2014 " + v.name;
    return { spec, changes, warnings };
  }

  // src/main.ts
  figma.showUI(__html__, { width: 480, height: 640, themeColors: true, title: "SAC Recreate" });
  var post = (m) => figma.ui.postMessage(m);
  function topLevel(page) {
    return page.children.slice();
  }
  figma.ui.onmessage = async (msg) => {
    var _a, _b, _c, _d;
    try {
      if (msg.type === "scan") {
        const page = figma.currentPage;
        const found = [];
        for (const f of topLevel(page)) {
          const spec = capture(f, null);
          found.push({
            id: f.id,
            name: f.name.slice(0, 70),
            type: f.type,
            w: Math.round(f.width),
            h: Math.round(f.height),
            nodes: countNodes(spec)
          });
        }
        post({ type: "scanned", page: page.name, found });
        return;
      }
      if (msg.type === "rebuild") {
        const ids = (_a = msg.ids) != null ? _a : [];
        const withVariations = msg.variations !== false;
        if (!ids.length) {
          post({ type: "error", message: "Nothing selected." });
          return;
        }
        post({ type: "progress", message: "Reading the originals\u2026" });
        const specs = [];
        for (const id of ids) {
          const n = await figma.getNodeByIdAsync(id);
          if (n && "absoluteBoundingBox" in n) specs.push(capture(n, null));
        }
        const fonts = /* @__PURE__ */ new Map();
        for (const s of specs) for (const f of fontsIn(s)) fonts.set(f.family + "\0" + f.style, f);
        post({ type: "progress", message: `Loading ${fonts.size} font(s)\u2026` });
        const missing = [];
        for (const f of fonts.values()) {
          try {
            await figma.loadFontAsync(f);
          } catch (e) {
            missing.push(`${f.family} ${f.style}`);
          }
        }
        if (missing.length) throw Error(
          `These faces are used by the board and did not load: ${missing.join(", ")}. Having a font installed is not enough \u2014 the plugin has to load it, and that is what failed. Nothing has been drawn.`
        );
        const page = figma.createPage();
        page.name = "REBUILT \xB7 " + ((_c = (_b = specs[0]) == null ? void 0 : _b.name) != null ? _c : "board");
        await figma.setCurrentPageAsync(page);
        const board = /* @__PURE__ */ new Map();
        for (const s of specs) palette(s, board);
        const boardPalette = [...board.values()].sort((a, b) => b.area - a.area);
        const results = [];
        let y = 0;
        for (const spec of specs) {
          post({ type: "progress", message: `Rebuilding ${spec.name}\u2026` });
          const { node, issues } = await rebuildFrame(spec, page, { x: 0, y });
          const variants = [];
          if (withVariations) {
            let x = spec.w + 160;
            for (const v of propose(spec, boardPalette)) {
              post({ type: "progress", message: `${spec.name} \u2014 ${v.name}\u2026` });
              const { spec: varied, changes, warnings } = apply(spec, v);
              const built = await rebuildFrame(varied, page, { x, y });
              built.node.setSharedPluginData("sacRecreate", "variation", JSON.stringify({
                of: spec.id,
                variation: v.id,
                changes,
                warnings
              }));
              variants.push({ name: v.name, nodeId: built.node.id, explains: v.explains, changes, warnings });
              x += spec.w + 160;
            }
          }
          y += spec.h + 160;
          const after = capture(node, null);
          const diffs = compare(spec, after);
          node.setSharedPluginData("sacRecreate", "source", JSON.stringify({
            id: spec.id,
            name: spec.name,
            nodes: countNodes(spec),
            diffs: diffs.length
          }));
          results.push({
            name: spec.name,
            nodeId: node.id,
            sourceId: spec.id,
            nodes: countNodes(spec),
            rebuiltNodes: countNodes(after),
            issues: issues.map((i) => `${i.path}: ${i.what}`),
            diffs: diffs.slice(0, 60).map((d) => {
              var _a2, _b2;
              return {
                path: d.path,
                field: d.field,
                original: JSON.stringify((_a2 = d.original) != null ? _a2 : null).slice(0, 120),
                rebuilt: JSON.stringify((_b2 = d.rebuilt) != null ? _b2 : null).slice(0, 120)
              };
            }),
            diffCount: diffs.length,
            variants,
            palette: palette(spec).slice(0, 5).map((u) => u.hex)
          });
        }
        figma.viewport.scrollAndZoomIntoView(page.children);
        post({ type: "done", pageId: page.id, results });
        return;
      }
      if (msg.type === "focus") {
        const n = await figma.getNodeByIdAsync((_d = msg.nodeId) != null ? _d : "");
        if (n && "visible" in n) {
          let p = n;
          while (p && p.type !== "PAGE") p = p.parent;
          if (p && p.type === "PAGE" && p.id !== figma.currentPage.id) await figma.setCurrentPageAsync(p);
          figma.currentPage.selection = [n];
          figma.viewport.scrollAndZoomIntoView([n]);
        }
        return;
      }
    } catch (e) {
      post({ type: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };
})();
