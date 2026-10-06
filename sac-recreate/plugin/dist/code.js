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
    return out.slice(0, 2);
  }
  function countRounded(spec) {
    var _a, _b;
    let n = ((_a = spec.cornerRadius) != null ? _a : 0) >= 4 ? 1 : 0;
    if (spec.corners && spec.corners.some((v) => v >= 4)) n = 1;
    for (const c of (_b = spec.children) != null ? _b : []) n += countRounded(c);
    return n;
  }
  var clone = (v) => JSON.parse(JSON.stringify(v));
  function apply(original, v) {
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
    (function walk(n) {
      var _a, _b, _c;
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
        for (const s of (_a = n.segments) != null ? _a : []) swap(s.fills);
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
    if (!paints2 && !corners)
      warnings.push("This variation found nothing to change on this frame.");
    spec.name = original.name + " \u2014 " + v.name;
    return { spec, changes, warnings };
  }

  // src/safe-space.ts
  var FORMATS = [
    { id: "hero-desktop", label: "HP Hero", w: 1440, h: 920 },
    { id: "social-1x1", label: "Paid social 1:1", w: 1080, h: 1080 },
    { id: "social-4x5", label: "Paid social 4:5", w: 1080, h: 1350 },
    { id: "social-9x16", label: "Paid social 9:16", w: 1080, h: 1920 },
    { id: "cplp-tile", label: "CPLP tile", w: 1440, h: 480 },
    { id: "email-hero", label: "Email hero", w: 1200, h: 800 }
  ];
  var THRESHOLD = {
    /** Luminance standard deviation above which a region is too busy for type,
     *  however light or dark it is. A detailed background defeats contrast. */
    sigma: 0.18,
    /** WCAG contrast below which type is not readable at all. */
    minContrast: 2.5,
    /** Below this it is readable but wants a designer's eye. */
    reviewContrast: 3.5
  };
  function cropFor(imgW, imgH, f, focus = { x: 0.5, y: 0.5 }) {
    const want = f.w / f.h, have = imgW / imgH;
    const w = want > have ? 1 : want / have;
    const h = want > have ? have / want : 1;
    const clamp = (v, max) => Math.max(0, Math.min(max, v));
    return { x: clamp(focus.x - w / 2, 1 - w), y: clamp(focus.y - h / 2, 1 - h), w, h };
  }
  var GRID = { cols: 8, rows: 8 };
  function cells(grid = GRID) {
    const out = [];
    for (let row = 0; row < grid.rows; row++) for (let col = 0; col < grid.cols; col++)
      out.push({
        col,
        row,
        x: col / grid.cols,
        y: row / grid.rows,
        w: 1 / grid.cols,
        h: 1 / grid.rows
      });
    return out;
  }
  var lum2 = (hex2) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex2.slice(i, i + 2), 16) / 255).map((c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  var ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  function judge(samples, ink, t = THRESHOLD) {
    const inkLum = lum2(ink);
    return samples.map((s) => {
      const contrast2 = ratio(inkLum, s.luminance);
      const verdict = s.sigma > t.sigma ? "busy" : contrast2 < t.minContrast ? "low" : contrast2 < t.reviewContrast ? "review" : "clear";
      return { col: s.col, row: s.row, luminance: s.luminance, sigma: s.sigma, contrast: contrast2, verdict };
    });
  }
  function regions(verdicts, grid = GRID, allow = ["clear"]) {
    const ok = new Set(verdicts.filter((v) => allow.includes(v.verdict)).map((v) => `${v.col},${v.row}`));
    const found = [];
    for (let r0 = 0; r0 < grid.rows; r0++) for (let c0 = 0; c0 < grid.cols; c0++) {
      if (!ok.has(`${c0},${r0}`)) continue;
      for (let r1 = r0; r1 < grid.rows; r1++) for (let c1 = c0; c1 < grid.cols; c1++) {
        let full = true;
        for (let r = r0; r <= r1 && full; r++) for (let c = c0; c <= c1; c++)
          if (!ok.has(`${c},${r}`)) {
            full = false;
            break;
          }
        if (!full) continue;
        found.push({
          x: c0 / grid.cols,
          y: r0 / grid.rows,
          w: (c1 - c0 + 1) / grid.cols,
          h: (r1 - r0 + 1) / grid.rows,
          cells: (c1 - c0 + 1) * (r1 - r0 + 1)
        });
      }
    }
    const inside = (a, b) => a.x >= b.x - 1e-9 && a.y >= b.y - 1e-9 && a.x + a.w <= b.x + b.w + 1e-9 && a.y + a.h <= b.y + b.h + 1e-9;
    return found.filter((a, i) => !found.some((b, j) => i !== j && inside(a, b) && b.cells > a.cells)).sort((a, b) => b.cells - a.cells).slice(0, 6);
  }

  // src/measure-render.ts
  var POOL = [
    { id: "gallery-3-3", key: "dc7a38fbf00669376a7c7f70732638ed8e71de48", focus: { x: 0.38, y: 0.57 } },
    { id: "gallery-35-7", key: "3a7c03c1c55d17b442f5df5aa21b478664918c27", focus: { x: 0.5, y: 0.62 } },
    { id: "gallery-113-2", key: "eb31f4f8a62e3491671e27b0bd6b5dabd74b0c16", focus: { x: 0.68, y: 0.6 } },
    { id: "gallery-113-3", key: "b372d99aef8c8b3b9d4aa0df08a24240eeb579e9", focus: { x: 0.33, y: 0.55 } },
    { id: "gallery-62-3", key: "f05ad6c969b4b941a6bb90a4be6e6e43b2371a7b", focus: { x: 0.5, y: 0.52 } },
    { id: "gallery-288-3", key: "cc9a695166648276b5b359e7b27af1aaf895a06f", focus: { x: 0.55, y: 0.55 } },
    { id: "gallery-288-9", key: "d0c0eebded4779cdf0881ce032f37a93b704b1d7", focus: { x: 0.5, y: 0.5 } },
    { id: "gallery-389-22", key: "32482b4f2300b8104954c9cabe449a3bc963fd91", focus: { x: 0.55, y: 0.6 } }
  ];
  var rgb3 = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
  var paint = (h, opacity = 1) => ({ type: "SOLID", color: rgb3(h), opacity });
  function hashOf(n) {
    let found = null;
    (function w(x) {
      if (found) return;
      if ("fills" in x && Array.isArray(x.fills)) {
        for (const f of x.fills)
          if (f.type === "IMAGE" && f.imageHash && f.visible !== false) {
            found = f.imageHash;
            return;
          }
      }
      if ("children" in x) x.children.forEach(w);
    })(n);
    return found;
  }
  async function measurePool(page, inks, ask, onProgress) {
    const notes = [];
    const measured = [];
    const ROW = 220, SCALE = 260;
    let y = 0;
    for (const img of POOL) {
      onProgress(`${img.id}\u2026`);
      let hash = null, size = null;
      try {
        const comp = await figma.importComponentByKeyAsync(img.key);
        hash = hashOf(comp);
        if (hash) size = await figma.getImageByHash(hash).getSizeAsync();
      } catch (e) {
        notes.push(`${img.id}: ${e instanceof Error ? e.message : String(e)}`);
      }
      if (!hash || !size) {
        notes.push(`${img.id}: no image reachable; skipped.`);
        continue;
      }
      let x = 0;
      for (const f of FORMATS) {
        const crop = cropFor(size.width, size.height, f, img.focus);
        const transform = [[crop.w, 0, crop.x], [0, crop.h, crop.y]];
        const thumbH = Math.round(SCALE * f.h / f.w);
        const tile = figma.createFrame();
        page.appendChild(tile);
        tile.name = `${img.id} \xB7 ${f.label}`;
        tile.resize(SCALE, thumbH);
        tile.x = x;
        tile.y = y;
        tile.clipsContent = true;
        tile.fills = [{ type: "IMAGE", scaleMode: "CROP", imageHash: hash, imageTransform: transform }];
        let png = null;
        try {
          png = await tile.exportAsync({ format: "PNG", constraint: { type: "WIDTH", value: 240 } });
        } catch (e) {
          notes.push(`${img.id} ${f.id}: export failed \u2014 ${e instanceof Error ? e.message : String(e)}`);
        }
        if (png) {
          const samples = await ask(png, f);
          const entry = {
            image: img.id,
            format: f.id,
            crop,
            verdicts: {},
            regions: {}
          };
          for (const ink of inks) {
            const v = judge(samples, ink);
            entry.verdicts[ink] = v;
            entry.regions[ink] = regions(v);
          }
          measured.push(entry);
          drawOverlay(tile, entry, inks[0]);
        }
        x += SCALE + 24;
      }
      y += Math.round(SCALE * 1920 / 1080) + ROW;
    }
    return { measured, notes };
  }
  function drawOverlay(tile, m, ink) {
    var _a, _b;
    const v = (_a = m.verdicts[ink]) != null ? _a : [];
    for (const cell of v) {
      if (cell.verdict === "clear") continue;
      const r = figma.createRectangle();
      tile.appendChild(r);
      r.name = `${cell.verdict} \u03C3${cell.sigma.toFixed(2)} ${cell.contrast.toFixed(1)}:1`;
      r.resize(tile.width / GRID.cols, tile.height / GRID.rows);
      r.x = cell.col * tile.width / GRID.cols;
      r.y = cell.row * tile.height / GRID.rows;
      r.fills = [paint(cell.verdict === "busy" ? "#C0392B" : cell.verdict === "low" ? "#8E44AD" : "#E67E22", 0.42)];
      r.strokes = [];
    }
    const best = ((_b = m.regions[ink]) != null ? _b : [])[0];
    if (best) {
      const o = figma.createRectangle();
      tile.appendChild(o);
      o.name = `largest clear region ${Math.round(best.w * 100)}x${Math.round(best.h * 100)}%`;
      o.resize(Math.max(1, best.w * tile.width), Math.max(1, best.h * tile.height));
      o.x = best.x * tile.width;
      o.y = best.y * tile.height;
      o.fills = [];
      o.strokes = [paint("#2ECC71")];
      o.strokeWeight = 3;
    }
  }

  // src/main.ts
  figma.showUI(__html__, { width: 480, height: 640, themeColors: true, title: "SAC Recreate" });
  var post = (m) => figma.ui.postMessage(m);
  var pending = /* @__PURE__ */ new Map();
  function topLevel(page) {
    return page.children.slice();
  }
  figma.ui.onmessage = async (msg) => {
    var _a, _b, _c, _d, _e;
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
      if (msg.type === "measure") {
        const inks = ["#FFFFFF", "#101010"];
        const page = figma.createPage();
        page.name = "IMAGE SAFE SPACE";
        await figma.setCurrentPageAsync(page);
        let ticket = 0;
        const ask = (png) => new Promise((resolve, reject) => {
          const id = "sample-" + ++ticket;
          pending.set(id, resolve);
          post({ type: "sample", id, png, grid: GRID, cells: cells() });
          setTimeout(() => {
            if (pending.delete(id)) reject(Error("sampling timed out"));
          }, 15e3);
        });
        const { measured, notes } = await measurePool(
          page,
          inks,
          ask,
          (message) => post({ type: "progress", message })
        );
        figma.viewport.scrollAndZoomIntoView(page.children);
        post({
          type: "measured",
          pageId: page.id,
          threshold: THRESHOLD,
          inks,
          count: measured.length,
          notes,
          rows: measured.map((m) => ({
            image: m.image,
            format: m.format,
            crop: m.crop,
            clear: Object.fromEntries(inks.map((k) => {
              var _a2;
              return [k, ((_a2 = m.verdicts[k]) != null ? _a2 : []).filter((v) => v.verdict === "clear").length];
            })),
            best: Object.fromEntries(inks.map((k) => {
              var _a2, _b2;
              return [k, (_b2 = ((_a2 = m.regions[k]) != null ? _a2 : [])[0]) != null ? _b2 : null];
            }))
          })),
          json: JSON.stringify(measured)
        });
        return;
      }
      if (msg.type === "sampled") {
        const fn = msg.id ? pending.get(msg.id) : void 0;
        if (fn && msg.id) {
          pending.delete(msg.id);
          fn((_d = msg.samples) != null ? _d : []);
        }
        return;
      }
      if (msg.type === "focus") {
        const n = await figma.getNodeByIdAsync((_e = msg.nodeId) != null ? _e : "");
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
