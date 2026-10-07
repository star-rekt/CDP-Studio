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

  // src/copy-zones.json
  var copy_zones_default = {
    schemaVersion: 1,
    status: "Generated from data/image-copy-classification.json. Reviewed by eye; see that file for how.",
    what: "Photographs in the published SAC library that can carry type, and where. The rect is on the SOURCE image, so a crop that cuts the band out does not have it.",
    zones: [
      {
        id: "gallery-113-2",
        key: "eb31f4f8a62e3491671e27b0bd6b5dabd74b0c16",
        rect: [
          0,
          0,
          0.6,
          0.5
        ],
        band: "left 60% and top",
        surface: "snow",
        note: "the strongest in the pool -- a large even pale field"
      },
      {
        id: "gallery-288-9",
        key: "d0c0eebded4779cdf0881ce032f37a93b704b1d7",
        rect: [
          0,
          0,
          0.5,
          0.4
        ],
        band: "top-left",
        surface: "blue sky",
        note: ""
      },
      {
        id: "climb-01",
        key: "33a796cb4e26f062ec271c38a91d6d4deabec364",
        rect: [
          0.55,
          0,
          0.45,
          1
        ],
        band: "right",
        surface: "hazy valley",
        note: "modest"
      },
      {
        id: "camp-01",
        key: "f5478ad356ccc6d28dfd2e4c5347c378b0383fd9",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "sky and lake",
        note: ""
      },
      {
        id: "camp-03",
        key: "6e2b3e4237986646da86dac6874e5f88f3d15799",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "cloudy sky",
        note: ""
      },
      {
        id: "hike-07",
        key: "49259e0bfd777466efdb4062932a27f2adb18db1",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "pale sky",
        note: ""
      },
      {
        id: "water-swim-01",
        key: "58696480bd37d60ee8eacb1f873ca4564d136245",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "sky and water",
        note: ""
      },
      {
        id: "landscape-01",
        key: "eff459223f3dea8740c82e02d63408875e117299",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top third",
        surface: "cloudy sky",
        note: ""
      },
      {
        id: "camp-02",
        key: "28eda8e306ac1da62cc3d33c3c543f9ed00d9df9",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "sunset sky",
        note: "bright sun in frame -- check by eye"
      },
      {
        id: "hike-01",
        key: "d125157533912b2bc2c5a59de1696de563c63faa",
        rect: [
          0,
          0,
          0.5,
          0.5
        ],
        band: "left and top",
        surface: "pale sky",
        note: ""
      },
      {
        id: "hike-02",
        key: "6be3a3735ee83ea03e03b3ad643bccc19a1e94ad",
        rect: [
          0,
          0,
          1,
          0.5
        ],
        band: "top half",
        surface: "blue sky with cloud",
        note: ""
      },
      {
        id: "hike-06",
        key: "af3f5cbeea0b98fb47850ca57129ac2e287c5937",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top third",
        surface: "pale sky",
        note: ""
      },
      {
        id: "product-gear-06",
        key: "ac2d8a1f3fbe901cf55fab1a1d501a22b1a8ec98",
        rect: [
          0.55,
          0,
          0.45,
          1
        ],
        band: "right",
        surface: "soft blurred sky",
        note: "modest"
      },
      {
        id: "water-swim-02",
        key: "2dafc92b047c91457ec8e3ec1a84a306c14e70e1",
        rect: [
          0.33,
          0,
          0.67,
          1
        ],
        band: "right two thirds",
        surface: "flat teal wall",
        note: "man-made flat colour -- better than any sky here"
      },
      {
        id: "camp-09",
        key: "50820e53f814cc247a5a569cda06f00d0e602b01",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top third",
        surface: "desert sky",
        note: ""
      },
      {
        id: "product-gear-07",
        key: "236fefcc33578676a9c06abea5d9905726e4a770",
        rect: [
          0,
          0,
          1,
          0.66
        ],
        band: "top two thirds",
        surface: "blue sky with cloud",
        note: ""
      },
      {
        id: "water-swim-04",
        key: "21d4b77bef5bec25e9b7d31e5ad2b5b61f019ca7",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "sky",
        note: ""
      },
      {
        id: "product-gear-03",
        key: "e59833290f9df59346231503ef03edf85515d037",
        rect: [
          0.55,
          0,
          0.45,
          1
        ],
        band: "right",
        surface: "soft sky and sea",
        note: ""
      },
      {
        id: "product-gear-08",
        key: "18c2873ad16ca9e7808645c47e94556653fcf1b1",
        rect: [
          0,
          0,
          0.35,
          1
        ],
        band: "left or right",
        surface: "flat teal and yellow wall",
        note: "man-made flat colour"
      },
      {
        id: "hike-04",
        key: "1724d8e7bdf25653b95976c948082fe0f5d20d15",
        rect: [
          0,
          0,
          1,
          0.5
        ],
        band: "top half",
        surface: "blue sky with cloud",
        note: ""
      },
      {
        id: "climb-03",
        key: "b6dcae228a4248b3f4fcd0bbb9e133c8cd6e5f7f",
        rect: [
          0.03,
          0.03,
          0.47,
          0.94
        ],
        band: "left half",
        surface: "sandstone face",
        note: "vast even sandstone; the climber sits lower-right, so the zone is the left half only"
      },
      {
        id: "water-swim-05",
        key: "6ba40c6f9f8c41e7a22fa1851b1e0f02b742408a",
        rect: [
          0,
          0,
          1,
          0.5
        ],
        band: "top and water",
        surface: "flat water and sky",
        note: ""
      },
      {
        id: "product-gear-05",
        key: "65fc93a61a925c8230a3add93bf0268f6fdc6b62",
        rect: [
          0.55,
          0,
          0.45,
          1
        ],
        band: "right",
        surface: "clean blue sky",
        note: ""
      },
      {
        id: "product-gear-12",
        key: "da1d208ff6c0fb0575c765e3f7d579738632a0fb",
        rect: [
          0,
          0,
          1,
          0.5
        ],
        band: "top half",
        surface: "cloudy sky",
        note: ""
      },
      {
        id: "general-04",
        key: "1bb8187966617ec8fc7ac5359b949046196b23ca",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "cloudy sky",
        note: ""
      },
      {
        id: "water-swim-07",
        key: "740444b27a23438ea0580329703b225356953598",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "flat ocean and sky",
        note: ""
      },
      {
        id: "brand-05",
        key: "0c31635a5ada117b117477a5bd73d7d8129ebc1c",
        rect: [
          0,
          0,
          0.5,
          0.4
        ],
        band: "top-left",
        surface: "pale sky",
        note: "modest"
      },
      {
        id: "brand-04",
        key: "2b92d7b65050e8981f285d54fc482d34a182f648",
        rect: [
          0,
          0,
          0.5,
          0.5
        ],
        band: "left and top",
        surface: "pale banded rock",
        note: "modest"
      },
      {
        id: "hike-11",
        key: "748541a38c0ca576bfb921c7481f1aa18878cbc0",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "grey sky",
        note: "modest"
      },
      {
        id: "general-10",
        key: "1340b9813259e37b024054a3ab83b92c152e0fa9",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "gradient sunset sky",
        note: "silhouette composition -- very even sky"
      },
      {
        id: "general-05",
        key: "9e4478ba48281d91c913a7b50e66626c0150db18",
        rect: [
          0,
          0,
          1,
          0.33
        ],
        band: "top",
        surface: "pale sky",
        note: ""
      }
    ]
  };

  // src/relocate.ts
  var ZONE_LIST = copy_zones_default.zones;
  var pursuitOf = (id) => id.replace(/(-\d+)+$/, "");
  var PURSUITS = (() => {
    var _a;
    const n = /* @__PURE__ */ new Map();
    for (const z of ZONE_LIST) n.set(pursuitOf(z.id), ((_a = n.get(pursuitOf(z.id))) != null ? _a : 0) + 1);
    return [...n.entries()].map(([id, count]) => ({
      id,
      count,
      label: id.split("-").join(" & ").replace(/^./, (c) => c.toUpperCase())
    })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  })();
  var SWAP = "SWAP:";
  var anchor = (centre) => centre < 0.4 ? 0 : centre > 0.6 ? 1 : 0.5;
  var MAX_COPY_SHARE = 0.55;
  function choose(seed, list) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    return list[(h >>> 0) % list.length];
  }
  var MIN_MOVE = 0.1;
  function cropFor(imgW, imgH, frameW, frameH) {
    const want = frameW / frameH, have = imgW / imgH;
    const w = want > have ? 1 : want / have;
    const h = want > have ? have / want : 1;
    const c = (v, m) => Math.max(0, Math.min(m, v));
    return { x: c(0.5 - w / 2, 1 - w), y: c(0.45 - h / 2, 1 - h), w, h };
  }
  function zoneInFrame(zone, crop) {
    const [zx, zy, zw, zh] = zone.rect;
    const x0 = Math.max(zx, crop.x), y0 = Math.max(zy, crop.y);
    const x1 = Math.min(zx + zw, crop.x + crop.w), y1 = Math.min(zy + zh, crop.y + crop.h);
    if (x1 - x0 <= 0 || y1 - y0 <= 0) return null;
    return {
      x: (x0 - crop.x) / crop.w,
      y: (y0 - crop.y) / crop.h,
      w: (x1 - x0) / crop.w,
      h: (y1 - y0) / crop.h
    };
  }
  function bleedPaint(spec) {
    var _a;
    for (const f of (_a = spec.fills) != null ? _a : [])
      if (f.type === "IMAGE" && f.visible) return f;
    return null;
  }
  function relocate(frameW, frameH, copy, imageSize, seed = "", exclude = [], pursuit = "") {
    const rejected = { cropped: 0, tooSmall: 0, noSize: 0, excluded: 0, otherPursuit: 0 };
    if (copy.w * copy.h > MAX_COPY_SHARE)
      return { best: null, considered: 0, rejected: __spreadProps(__spreadValues({}, rejected), { copyTooLarge: 1 }) };
    let best = null, considered = 0;
    const viable = [];
    for (const zone of ZONE_LIST) {
      if (pursuit && pursuitOf(zone.id) !== pursuit) {
        rejected.otherPursuit++;
        continue;
      }
      if (exclude.includes(zone.id)) {
        rejected.excluded++;
        continue;
      }
      const size = imageSize(zone.id);
      if (!size) {
        rejected.noSize++;
        continue;
      }
      const crop = cropFor(size.width, size.height, frameW, frameH);
      const inFrame = zoneInFrame(zone, crop);
      if (!inFrame) {
        rejected.cropped++;
        continue;
      }
      const margin = 0.02;
      if (inFrame.w < copy.w + margin * 2 || inFrame.h < copy.h + margin * 2) {
        rejected.tooSmall++;
        continue;
      }
      considered++;
      const anchorX = anchor(copy.x + copy.w / 2);
      const anchorY = anchor(copy.y + copy.h / 2);
      const room = {
        x: Math.max(0, inFrame.w - copy.w - margin * 2),
        y: Math.max(0, inFrame.h - copy.h - margin * 2)
      };
      const target = {
        x: inFrame.x + margin + room.x * anchorX,
        y: inFrame.y + margin + room.y * anchorY,
        w: copy.w,
        h: copy.h
      };
      const distance = Math.hypot(target.x - copy.x, target.y - copy.y);
      const transform = [[crop.w, 0, crop.x], [0, crop.h, crop.y]];
      viable.push({ zone, target, transform, inFrame, distance });
    }
    const moved = viable.filter((v) => v.distance >= MIN_MOVE).sort((a, b) => a.distance - b.distance);
    const pool = moved.slice(0, 6);
    if (pool.length) best = choose(seed, pool);
    return { best, considered, rejected };
  }

  // src/rebuild.ts
  var swapped = /* @__PURE__ */ new Map();
  async function resolveSwaps(spec) {
    const notes = [];
    const keys = /* @__PURE__ */ new Set();
    (function find(n) {
      var _a, _b;
      for (const f of (_a = n.fills) != null ? _a : [])
        if (f.type === "IMAGE") {
          const h = f.imageHash;
          if (h && h.startsWith(SWAP)) keys.add(h.slice(SWAP.length));
        }
      for (const c of (_b = n.children) != null ? _b : []) find(c);
    })(spec);
    for (const key of keys) {
      if (swapped.has(key)) continue;
      try {
        const comp = await figma.importComponentByKeyAsync(key);
        let hash = null;
        (function w(x) {
          if (hash) return;
          if ("fills" in x && Array.isArray(x.fills)) {
            for (const f of x.fills)
              if (f.type === "IMAGE" && f.imageHash && f.visible !== false) {
                hash = f.imageHash;
                return;
              }
          }
          if ("children" in x) x.children.forEach(w);
        })(comp);
        swapped.set(key, hash);
        if (!hash) notes.push("published image " + key.slice(0, 8) + " carries no image fill");
      } catch (e) {
        swapped.set(key, null);
        notes.push("could not reach published image " + key.slice(0, 8) + ": " + (e instanceof Error ? e.message : String(e)));
      }
    }
    return notes;
  }
  var rgb = (hex3) => ({
    r: parseInt(hex3.slice(1, 3), 16) / 255,
    g: parseInt(hex3.slice(3, 5), 16) / 255,
    b: parseInt(hex3.slice(5, 7), 16) / 255
  });
  function toPaint(p) {
    var _a;
    const common2 = { visible: p.visible, opacity: p.opacity, blendMode: p.blendMode };
    if (p.type === "SOLID") return __spreadProps(__spreadValues({}, common2), { type: "SOLID", color: rgb(p.color) });
    if (p.type === "IMAGE") {
      let i = p;
      if (!i.imageHash) return null;
      if (i.imageHash.startsWith(SWAP)) {
        const real = swapped.get(i.imageHash.slice(SWAP.length));
        if (!real) return null;
        i = __spreadProps(__spreadValues({}, i), { imageHash: real });
      }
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
        const hex3 = f.color;
        const u = (_a2 = out.get(hex3)) != null ? _a2 : { hex: hex3, paints: 0, area: 0, onText: 0 };
        u.paints++;
        u.area += area;
        if (onText) u.onText++;
        out.set(hex3, u);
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
    var _a, _b, _c, _d, _e;
    const paintsGround = (n) => {
      var _a2;
      return (n.type === "TEXT" ? [] : (_a2 = n.fills) != null ? _a2 : []).some((f) => f.type === "SOLID" && f.visible && f.color === ground);
    };
    const inkIn = (n) => {
      var _a2, _b2;
      for (const sg of (_a2 = n.segments) != null ? _a2 : []) for (const f of sg.fills)
        if (f.type === "SOLID" && f.visible) found.add(f.color);
      for (const c of (_b2 = n.children) != null ? _b2 : []) inkIn(c);
    };
    if (paintsGround(spec)) inkIn(spec);
    const kids = (_a = spec.children) != null ? _a : [];
    for (let i = 0; i < kids.length; i++) {
      if (kids[i].visible === false || !paintsGround(kids[i])) continue;
      for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i], b = kids[j];
        if (b.visible === false) continue;
        const over = b.x < a.x + ((_b = a.w) != null ? _b : 0) && b.x + ((_c = b.w) != null ? _c : 0) > a.x && b.y < a.y + ((_d = a.h) != null ? _d : 0) && b.y + ((_e = b.h) != null ? _e : 0) > a.y;
        if (over) inkIn(b);
      }
    }
    for (const c of kids) typeOn(c, ground, found);
    return found;
  }
  function propose(spec, board = [], imageSize = () => null, pursuit = "", notes = []) {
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
      const floor = Math.min(3, before);
      const safe = ranked.filter((r) => r.after >= floor);
      const pick = safe.length ? choose(spec.name + "/colour", safe) : ranked[0];
      if (pick) {
        const cost = isFinite(before) && pick.after < before ? ` Type on it goes from ${before.toFixed(1)}:1 to ${pick.after.toFixed(1)}:1.` : "";
        out.push({
          id: "colour",
          name: "Accent recoloured",
          explains: `${from.hex} recoloured to ${pick.u.hex} \u2014 both already on this board (${from.paints} and ${pick.u.paints} paints). Nothing else changes.${cost}` + (safe.length > 1 ? ` ${safe.length} of the campaign's colours held type at ${floor.toFixed(1)}:1 or better here; this frame takes one of them.` : ""),
          recolour: { [from.hex]: pick.u.hex }
        });
      }
    }
    const rounded = countRounded(spec);
    if (rounded > 0) {
      const style = choose(spec.name + "/corners", ["sharp", "round"]);
      out.push({
        id: "corners",
        name: style === "sharp" ? "Hard-edged" : "Fully rounded",
        explains: `${rounded} rounded corner${rounded === 1 ? "" : "s"} taken ${style === "sharp" ? "to zero" : "to a full pill"}. Only corners this board already rounded are touched, so no radius is invented. Colour, type and layout are untouched.`,
        corners: style
      });
    }
    const bleed = bleedPaint(spec);
    const idx = copyCluster(spec);
    if (!bleed && idx.length) notes.push("copy not moved: no photograph fills this frame.");
    if (bleed && !idx.length) notes.push("copy not moved: nothing on this frame carries type.");
    if (bleed && idx.length && spec.w > 0 && spec.h > 0) {
      const kids = (_a = spec.children) != null ? _a : [];
      const box = bbox(idx.map((i) => kids[i]));
      const copy = { x: box.x / spec.w, y: box.y / spec.h, w: box.w / spec.w, h: box.h / spec.h };
      const { best, considered, rejected } = relocate(spec.w, spec.h, copy, imageSize, spec.name, [], pursuit);
      if (!best) {
        const why = rejected.otherPursuit && considered === 0 ? `no ${pursuit} photograph has a copy zone that fits a block this size` : considered === 0 ? `none of the ${ZONE_LIST.length - rejected.otherPursuit} photographs has a copy zone big enough for a block ${Math.round(copy.w * 100)}% x ${Math.round(copy.h * 100)}% of the frame` : `${considered} photograph(s) could hold this copy, but the copy would move less than ${Math.round(MIN_MOVE * 100)}% of the frame \u2014 not enough to be worth showing`;
        notes.push(`copy not moved: ${why}.`);
      }
      if (best && best.distance > 0.08) out.push({
        id: "relocate",
        name: "Copy moved, photograph changed",
        explains: `The photograph becomes ${best.zone.id} \u2014 reviewed as able to carry type on its ${`${best.zone.band} (${best.zone.surface})`} \u2014 and the copy moves into that zone, ${Math.round(best.distance * 100)}% of the frame away. ${considered} of ${pursuit ? `${ZONE_LIST.length - rejected.otherPursuit} ${pursuit}` : ZONE_LIST.length} photographs could take this copy at this size; ${rejected.cropped} had their safe band cropped out and ${rejected.tooSmall} had one too small.`,
        relocate: best
      });
    }
    return out.slice(0, 3);
  }
  var LOCKUP_GAP = 0.15;
  function copyCluster(spec) {
    var _a;
    const kids = (_a = spec.children) != null ? _a : [];
    const withText = [];
    kids.forEach((c, i) => {
      let words = false;
      (function w(n) {
        var _a2, _b;
        if (n.type === "TEXT" && n.visible !== false && ((_a2 = n.characters) != null ? _a2 : "").trim()) words = true;
        for (const k of (_b = n.children) != null ? _b : []) w(k);
      })(c);
      if (words && c.visible !== false) withText.push(i);
    });
    if (withText.length < 2) return withText;
    const gx = LOCKUP_GAP * (spec.w || 1), gy = LOCKUP_GAP * (spec.h || 1);
    const near2 = (a, b) => {
      var _a2, _b, _c, _d;
      return a.x - gx < b.x + ((_a2 = b.w) != null ? _a2 : 0) && a.x + ((_b = a.w) != null ? _b : 0) + gx > b.x && a.y - gy < b.y + ((_c = b.h) != null ? _c : 0) && a.y + ((_d = a.h) != null ? _d : 0) + gy > b.y;
    };
    const groups = [];
    for (const i of withText) {
      const hit = groups.filter((g) => g.some((j) => near2(kids[i], kids[j])));
      if (!hit.length) {
        groups.push([i]);
        continue;
      }
      hit[0].push(i);
      for (const other of hit.slice(1)) {
        hit[0].push(...other);
        groups.splice(groups.indexOf(other), 1);
      }
    }
    const cover = (g) => {
      const b = bbox(g.map((i) => kids[i]));
      return b.w * b.h;
    };
    return groups.sort((a, b) => cover(b) - cover(a) || b.length - a.length)[0];
  }
  var bbox = (specs) => {
    const x0 = Math.min(...specs.map((s) => s.x)), y0 = Math.min(...specs.map((s) => s.y));
    const x1 = Math.max(...specs.map((s) => s.x + s.w)), y1 = Math.max(...specs.map((s) => s.y + s.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  function shift(spec, dx, dy) {
    var _a;
    spec.x += dx;
    spec.y += dy;
    if (spec.rt) {
      spec.rt[0][2] += dx;
      spec.rt[1][2] += dy;
    }
    if (spec.type !== "FRAME" && spec.type !== "COMPONENT" && spec.type !== "INSTANCE")
      for (const c of (_a = spec.children) != null ? _a : []) shift(c, dx, dy);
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
    var _a, _b;
    const spec = clone(original);
    const changes = [];
    const warnings = [];
    let paints2 = 0, corners2 = 0, area = 0;
    if (v.recolour) for (const [from, to] of Object.entries(v.recolour)) {
      const over = typeOn(original, from);
      for (const ink of over) {
        const before = contrast(ink, from), after = contrast(ink, to);
        if (after < 3 && before >= 3) warnings.push(
          `${ink} type sits on ${from}; against ${to} its contrast falls from ${before.toFixed(1)}:1 to ${after.toFixed(1)}:1. Readable before, not after.`
        );
      }
    }
    if (v.relocate) {
      const r = v.relocate;
      const idx = copyCluster(spec);
      const kids = (_a = spec.children) != null ? _a : [];
      if (!idx.length) warnings.push("Nothing on this frame carries type, so there is nothing to move.");
      else {
        let swapped2 = 0;
        for (const f of (_b = spec.fills) != null ? _b : []) {
          if (f.type !== "IMAGE" || !f.visible) continue;
          const img = f;
          img.imageHash = SWAP + r.zone.key;
          img.scaleMode = "CROP";
          img.imageTransform = r.transform;
          swapped2++;
        }
        if (!swapped2) warnings.push("No photograph on this frame to change.");
        const box = bbox(idx.map((i) => kids[i]));
        const dx = r.target.x * spec.w - box.x, dy = r.target.y * spec.h - box.y;
        for (const i of idx) shift(kids[i], dx, dy);
        changes.push(`photograph changed to ${r.zone.id}`);
        changes.push(`copy moved ${Math.round(Math.hypot(dx, dy))}px into its ${r.zone.band} copy zone`);
      }
    }
    (function walk(n) {
      var _a2, _b2, _c, _d, _e, _f, _g;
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
      if (v.corners) {
        const r = v.corners === "sharp" ? 0 : Math.min((_c = (_b2 = n.iw) != null ? _b2 : n.w) != null ? _c : 0, (_e = (_d = n.ih) != null ? _d : n.h) != null ? _e : 0) / 2;
        if (((_f = n.cornerRadius) != null ? _f : 0) >= 4) {
          n.cornerRadius = r;
          corners2++;
        }
        if (n.corners && n.corners.some((x) => x >= 4)) {
          n.corners = [r, r, r, r];
          corners2++;
        }
      }
      for (const c of (_g = n.children) != null ? _g : []) walk(c);
    })(spec);
    if (v.recolour) {
      const frame = (original.w || 1) * (original.h || 1);
      const pct = Math.round(Math.min(area / frame, 1) * 100);
      changes.push(`${paints2} visible paint${paints2 === 1 ? "" : "s"} recoloured, about ${pct}% of the frame`);
      if (paints2 && pct < 1) warnings.push(
        "The recoloured paints cover under 1% of the frame \u2014 this variation will be hard to see."
      );
    }
    if (v.corners) changes.push(`${corners2} corner${corners2 === 1 ? "" : "s"} ` + (v.corners === "sharp" ? "squared" : "rounded to a pill"));
    if (!paints2 && !corners2 && !v.relocate)
      warnings.push("This variation found nothing to change on this frame.");
    spec.name = original.name + " \u2014 " + v.name;
    return { spec, changes, warnings };
  }

  // src/references.json
  var references_default = { schemaVersion: 1, what: "Reference boards the plugin grounds a brief in. Measured from the published SAC campaign files; see scripts/embed-references.mjs for what was dropped and why.", source: "design-system/automation/plugin/src/campaign/dissections.json", boards: [{ campaign: "SC26_0060 Wk35-36 Bump", fileKey: "6Bw7kac1iMSRaZLlNnPCeZ", type: "bump", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1440, 920], phases: ["Launch", "Ends Today"], ground: { role: "texture", fill: "#F5EBDF" }, accent: { hue: "#F14222", roles: ["urgency"] }, signature: false, copy: { rect: [0.038, 0.064, 0.49, 0.344], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.072, stack: ["urgency #F14222", "offer ink", "code with grain", "CTA on dark plate"] }, elements: [{ role: "photo-tile", rect: [0.038, 0.473, 0.299, 0.485], radius: 13 }, { role: "photo-tile", rect: [0.359, 0.311, 0.288, 0.647], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.311, 0.297, 0.332], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.676, 0.297, 0.282], radius: 13 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "texture", fill: "#F5EBDF" }, accent: { hue: "#79AC41", roles: ["urgency", "code", "outline"] }, signature: true, copy: { rect: [0.04, 0.246, 0.62, 0.498], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.207 }, elements: [{ role: "photo-bleed", rect: [0.031, 0.028, 0.941, 0.945] }, { role: "photo-tile", rect: [0.426, 0.233, 0.529, 0.533] }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "texture", fill: "#F5EBDF" }, accent: { hue: "#79AC41", roles: ["urgency", "code", "outline"] }, signature: true, copy: { rect: [0.047, 0.34, 0.62, 0.399], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.166 }, elements: [{ role: "photo-bleed", rect: [0.041, 0.023, 0.916, 0.954] }, { role: "photo-tile", rect: [0.426, 0.32, 0.529, 0.427] }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "texture", fill: "#F5EBDF" }, accent: { hue: "#79AC41", roles: ["urgency", "code", "outline"] }, signature: true, copy: { rect: [0.036, 0.337, 0.871, 0.476], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.117 }, elements: [{ role: "photo-bleed", rect: [0.03, 0.113, 0.916, 0.642] }, { role: "photo-tile", rect: [0.414, 0.322, 0.529, 0.3] }] }, { format: "email-hero", size: [1200, 1395], ground: { role: "texture", fill: "#F5EBDF" }, accent: { hue: "#79AC41", roles: ["urgency", "code", "outline"] }, signature: true, copy: { rect: [0.066, 0.061, 0.5, 0.45], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.174 }, elements: [{ role: "photo-tile", rect: [0.426, 0.05, 0.515, 0.447] }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.238, 0.241, 0.523, 0.519], align: "centre", tone: "cream", register: "display", offerLines: 2, capHeight: 0.519 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "gt", size: [1414, 164], phases: ["Launch", "Ends Today"], ground: { role: "texture", fill: "#F5EBDF" }, signature: false, copy: { rect: [0.115, 0.383, 0.774, 0.246], align: "centre", tone: "ink", register: "sentence", offerLines: 1, capHeight: 0.246 }, elements: [] }, { format: "cb", size: [1414, 239], phases: ["Launch", "Ends Today"], ground: { role: "accent-field", fill: "#F14222" }, accent: { hue: "#F14222", roles: ["field"] }, signature: false, copy: { rect: [0.259, 0.169, 0.484, 0.491], align: "centre", tone: "cream", register: "sentence", offerLines: 1, capHeight: 0.491 }, elements: [] }, { format: "gt", size: [1414, 164], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.144, 0.216, 0.716, 0.581], align: "centre", tone: "ink", toneHex: "#121212", register: "display", offerLines: 2, capHeight: 0.581, rotation: 0, offerFontSize: 48, offerText: "Last Day For Extra 20% Off Fal" }, elements: [] }, { format: "cb", size: [1414, 239], ground: { role: "accent-field", fill: "#7EA63F" }, signature: false, copy: { rect: [0.209, 0.169, 0.584, 0.468], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 2, capHeight: 0.468, rotation: 0, offerFontSize: 50, offerText: "Last Day For Extra 20% Off Fal" }, elements: [{ role: "texture", rect: [0.431, 0.818, 0.013, 0.075], radius: 0 }, { role: "texture", rect: [0.494, 0.818, 0.013, 0.075], radius: 0 }, { role: "texture", rect: [0.556, 0.818, 0.013, 0.075], radius: 0 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.238, 0.241, 0.523, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women's\nClothing" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.353, 0.241, 0.295, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Camp\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.342, 0.241, 0.316, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Climb\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.36, 0.245, 0.282, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "Bike\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.36, 0.241, 0.282, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Ski\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.156, 0.241, 0.688, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Snowboard\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men's\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women's\nFootwear" }, elements: [] }, { format: "pdp-badging-mock", size: [1390, 189], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "pdp-badging-mock", size: [679, 1403], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.468], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.055, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.499], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [679, 1403], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.968], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.057], radius: 0 }, { role: "plate", rect: [0.044, 0.014, 0.923, 0.095], radius: 0 }, { role: "plate", rect: [0.044, 0.108, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.171, 0.923, 0.981], radius: 0 }, { role: "plate", rect: [0.044, 1.152, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.241, 0.923, 0.502], radius: 0 }, { role: "texture", rect: [0.044, 1.743, 0.923, 2.037], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "email-body", size: [1200, 7185], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 6e-3, 0.906, 0.984], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.034, rotation: 0, offerFontSize: 162, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.09], radius: 0 }, { role: "plate", rect: [0, 0.09, 1, 0.024], radius: 0 }, { role: "texture", rect: [0, 0.113, 1, 0.194], radius: 0 }, { role: "photo-tile", rect: [0, 0.113, 1, 0.194], radius: 0 }, { role: "plate", rect: [0.056, 0.193, 0.392, 0.017], radius: 30 }, { role: "plate", rect: [0.304, 0.279, 0.392, 0.017], radius: 30 }, { role: "photo-tile", rect: [0.426, 0.123, 0.515, 0.087], radius: 30 }, { role: "plate", rect: [0, 0.307, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.307, 0.999, 0.019], radius: 0 }, { role: "texture", rect: [0, 0.33, 1, 0.21], radius: 0 }, { role: "plate", rect: [0, 0.54, 1, 0.035], radius: 0 }, { role: "plate", rect: [0.333, 0.549, 0.334, 0.016], radius: 25 }, { role: "plate", rect: [0, 0.575, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.575, 0.999, 0.019], radius: 0 }] }, { format: "email-body", size: [1200, 5899], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 8e-3, 0.909, 0.981], align: "right", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.041, rotation: 0, offerFontSize: 162, offerText: "EXTRA 20% OFF" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.109], radius: 0 }, { role: "plate", rect: [0, 0.109, 1, 0.029], radius: 0 }, { role: "texture", rect: [0, 0.138, 1, 0.232], radius: 0 }, { role: "photo-tile", rect: [0, 0.128, 1, 0.255], radius: 0 }, { role: "plate", rect: [0.542, 0.222, 0.392, 0.02], radius: 30 }, { role: "photo-tile", rect: [0.066, 0.148, 0.418, 0.096], radius: 30 }, { role: "plate", rect: [0.304, 0.335, 0.392, 0.02], radius: 30 }, { role: "plate", rect: [0, 0.37, 1, 0.027], radius: 0 }, { role: "photo-tile", rect: [0, 0.37, 0.999, 0.024], radius: 0 }, { role: "texture", rect: [0, 0.397, 1, 0.256], radius: 0 }, { role: "plate", rect: [0, 0.653, 1, 0.042], radius: 0 }, { role: "plate", rect: [0.333, 0.665, 0.334, 0.019], radius: 25 }, { role: "plate", rect: [0, 0.695, 1, 0.024], radius: 0 }, { role: "photo-tile", rect: [0, 0.695, 0.999, 0.024], radius: 0 }] }, { format: "email-body", size: [1200, 6733], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 7e-3, 0.906, 0.983], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.033, rotation: 0, offerFontSize: 150, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.096], radius: 0 }, { role: "plate", rect: [0, 0.096, 1, 0.025], radius: 0 }, { role: "photo-tile", rect: [0, 0.121, 1, 0.227], radius: 0 }, { role: "photo-tile", rect: [0.058, 0.129, 0.884, 0.13], radius: 30 }, { role: "plate", rect: [0.304, 0.317, 0.392, 0.018], radius: 30 }, { role: "plate", rect: [0, 0.348, 1, 0.024], radius: 0 }, { role: "photo-tile", rect: [0, 0.348, 0.999, 0.021], radius: 0 }, { role: "texture", rect: [0, 0.371, 0.999, 0.325], radius: 0 }, { role: "photo-tile", rect: [0.03, 0.374, 0.939, 0.05], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.428, 0.939, 0.05], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.483, 0.939, 0.05], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.537, 0.939, 0.05], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.592, 0.939, 0.05], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.646, 0.939, 0.05], radius: 25 }] }, { format: "email-body", size: [1200, 6381], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 7e-3, 0.906, 0.982], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.038, rotation: 0, offerFontSize: 162, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.091], radius: 0 }, { role: "plate", rect: [0, 0.091, 1, 0.027], radius: 0 }, { role: "texture", rect: [0, 0.118, 1, 0.208], radius: 0 }, { role: "photo-tile", rect: [0, 0.118, 1, 0.208], radius: 0 }, { role: "plate", rect: [0.537, 0.294, 0.392, 0.019], radius: 30 }, { role: "plate", rect: [0, 0.326, 1, 0.025], radius: 0 }, { role: "photo-tile", rect: [0, 0.326, 0.999, 0.022], radius: 0 }, { role: "texture", rect: [0, 0.351, 1, 0.237], radius: 0 }, { role: "plate", rect: [0, 0.588, 1, 0.039], radius: 0 }, { role: "plate", rect: [0.333, 0.599, 0.334, 0.018], radius: 25 }, { role: "plate", rect: [0, 0.627, 1, 0.025], radius: 0 }, { role: "photo-tile", rect: [0, 0.627, 0.999, 0.022], radius: 0 }, { role: "texture", rect: [0, 0.652, 1, 0.237], radius: 0 }, { role: "plate", rect: [0, 0.889, 1, 0.039], radius: 0 }] }, { format: "email-body", size: [1200, 7229], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 6e-3, 0.906, 0.984], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.034, rotation: 0, offerFontSize: 167, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.089], radius: 0 }, { role: "plate", rect: [0, 0.089, 1, 0.024], radius: 0 }, { role: "photo-tile", rect: [0, 0.113, 0.999, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.045, 0.119, 0.909, 0.157], radius: 31 }, { role: "plate", rect: [0.064, 0.225, 0.402, 0.017], radius: 31 }, { role: "plate", rect: [0.299, 0.317, 0.402, 0.017], radius: 31 }, { role: "plate", rect: [0, 0.346, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.346, 0.999, 0.019], radius: 0 }, { role: "texture", rect: [0, 0.368, 1, 0.209], radius: 0 }, { role: "plate", rect: [0, 0.577, 1, 0.035], radius: 0 }, { role: "plate", rect: [0.333, 0.587, 0.334, 0.016], radius: 25 }, { role: "plate", rect: [0, 0.612, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.612, 0.999, 0.019], radius: 0 }, { role: "texture", rect: [0, 0.634, 0.999, 0.303], radius: 0 }] }, { format: "email-hero", size: [1200, 588], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 554], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 464], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 459], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 496], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.038, 0.064, 0.49, 0.344], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 97, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.038, 0.473, 0.299, 0.485], radius: 13 }, { role: "photo-tile", rect: [0.359, 0.311, 0.288, 0.647], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.311, 0.297, 0.332], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.676, 0.297, 0.282], radius: 13 }, { role: "plate", rect: [0.039, 0.326, 0.224, 0.104], radius: 13 }] }, { format: "hero-mobile", size: [375, 5435], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.043, 2e-3, 0.861, 0.993], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 3e-3, rotation: 0, offerFontSize: 25, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 6e-3], radius: 0 }, { role: "texture", rect: [0, 6e-3, 1, 0.012], radius: 0 }, { role: "plate", rect: [0, 0.018, 1, 0.01], radius: 0 }, { role: "plate", rect: [0.037, 0.019, 0.925, 7e-3], radius: 0 }, { role: "plate", rect: [0, 0.028, 1, 0.044], radius: 0 }, { role: "photo-tile", rect: [0, 0.028, 1, 0.012], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.041, 0.318, 0.031], radius: 2 }, { role: "photo-tile", rect: [0.341, 0.041, 0.318, 0.031], radius: 2 }, { role: "photo-tile", rect: [0.669, 0.041, 0.318, 0.031], radius: 2 }, { role: "plate", rect: [0.705, 0.032, 0.25, 4e-3], radius: 6 }, { role: "plate", rect: [0, 0.072, 1, 0.015], radius: 0 }, { role: "texture", rect: [0, 0.087, 1, 0.127], radius: 0 }, { role: "plate", rect: [0, 0.214, 1, 0.04], radius: 0 }, { role: "photo-tile", rect: [0.043, 0.222, 0.4, 0.028], radius: 0 }] }, { format: "hero-mobile", size: [375, 5412], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.043, 2e-3, 0.861, 0.992], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 3e-3, rotation: 0, offerFontSize: 25, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 6e-3], radius: 0 }, { role: "texture", rect: [0, 6e-3, 1, 0.012], radius: 0 }, { role: "plate", rect: [0, 0.018, 1, 0.01], radius: 0 }, { role: "plate", rect: [0.037, 0.019, 0.925, 7e-3], radius: 0 }, { role: "plate", rect: [0, 0.028, 1, 0.044], radius: 0 }, { role: "photo-tile", rect: [0, 0.028, 1, 0.012], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.041, 0.318, 0.031], radius: 2 }, { role: "photo-tile", rect: [0.341, 0.041, 0.318, 0.031], radius: 2 }, { role: "photo-tile", rect: [0.669, 0.041, 0.318, 0.031], radius: 2 }, { role: "plate", rect: [0.705, 0.032, 0.25, 4e-3], radius: 6 }, { role: "plate", rect: [0, 0.072, 1, 0.015], radius: 0 }, { role: "texture", rect: [0, 0.088, 1, 0.127], radius: 0 }, { role: "plate", rect: [0, 0.215, 1, 0.041], radius: 0 }, { role: "photo-tile", rect: [0.043, 0.223, 0.4, 0.028], radius: 0 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.038, 0.023, 0.934, 0.368], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 97, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.038, 0.473, 0.299, 0.485], radius: 13 }, { role: "photo-tile", rect: [0.359, 0.311, 0.288, 0.647], radius: 13 }, { role: "plate", rect: [0.039, 0.31, 0.224, 0.104], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.311, 0.297, 0.332], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.676, 0.297, 0.282], radius: 13 }, { role: "accent-field", rect: [0.728, -0.055, 0.322, 0.303], radius: 0 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.038, 0.017, 0.49, 0.374], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 97, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.038, 0.473, 0.299, 0.485], radius: 13 }, { role: "photo-tile", rect: [0.359, 0.311, 0.288, 0.647], radius: 13 }, { role: "plate", rect: [0.039, 0.31, 0.224, 0.104], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.311, 0.297, 0.332], radius: 13 }, { role: "photo-tile", rect: [0.668, 0.676, 0.297, 0.282], radius: 13 }, { role: "accent-field", rect: [-0.052, 0, 1.113, 0.063], radius: 0 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.035, 0.054, 0.49, 0.339], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 97, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.035, 0.475, 0.299, 0.485], radius: 13 }, { role: "photo-tile", rect: [0.36, 0.313, 0.288, 0.647], radius: 13 }, { role: "plate", rect: [0.036, 0.312, 0.224, 0.104], radius: 13 }, { role: "photo-tile", rect: [0.671, 0.313, 0.297, 0.325], radius: 13 }, { role: "photo-tile", rect: [0.671, 0.678, 0.297, 0.282], radius: 13 }, { role: "photo-tile", rect: [0.671, 0.045, 0.297, 0.228], radius: 13 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.054, 0.042, 0.855, 0.836], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.071, rotation: 0, offerFontSize: 95, offerText: "EXTRA 20% OFF" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.27], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.341, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.669, 0.287, 0.318, 0.696], radius: 6 }, { role: "plate", rect: [0.705, 0.086, 0.25, 0.098], radius: 22 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "texture", fill: "#F3D9A4" }, signature: false, copy: { rect: [0.054, 0.042, 0.856, 0.836], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.071, rotation: 0, offerFontSize: 95, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.27], radius: 6 }, { role: "photo-tile", rect: [0.012, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.341, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.669, 0.287, 0.318, 0.696], radius: 6 }, { role: "plate", rect: [0.705, 0.086, 0.25, 0.098], radius: 22 }] }, { format: "email-hero", size: [1200, 800], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.054, 0.042, 0.849, 0.187], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.071, rotation: 0, offerFontSize: 95, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.27], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.341, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.669, 0.287, 0.318, 0.696], radius: 6 }, { role: "plate", rect: [0.705, 0.086, 0.25, 0.098], radius: 22 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.054, 0.042, 0.849, 0.187], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.071, rotation: 0, offerFontSize: 95, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.27], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.341, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.669, 0.287, 0.318, 0.696], radius: 6 }, { role: "plate", rect: [0.705, 0.086, 0.25, 0.098], radius: 22 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.054, 0.042, 0.855, 0.836], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.071, rotation: 0, offerFontSize: 95, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.27], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.287, 0.318, 0.696], radius: 22 }, { role: "photo-tile", rect: [0.341, 0.287, 0.318, 0.696], radius: 22 }, { role: "photo-tile", rect: [0.669, 0.287, 0.318, 0.696], radius: 22 }, { role: "plate", rect: [0.705, 0.086, 0.25, 0.098], radius: 22 }] }, { format: "email-hero", size: [1200, 1322], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.082, 0.064, 0.848, 0.667], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.183, rotation: 0, offerFontSize: 162, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0.07, 0.659, 0.392, 0.091], radius: 30 }] }, { format: "email-hero", size: [1200, 1322], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.072, 0.078, 0.854, 0.842], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.183, rotation: 0, offerFontSize: 162, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0.537, 0.848, 0.392, 0.091], radius: 30 }] }, { format: "email-hero", size: [1200, 1322], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.027, 0.054, 0.49, 0.315], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 97, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.029, 0.438, 0.299, 0.516], radius: 13 }, { role: "photo-tile", rect: [0.358, 0.215, 0.288, 0.695], radius: 13 }, { role: "plate", rect: [0.029, 0.288, 0.224, 0.104], radius: 13 }, { role: "photo-tile", rect: [0.674, 0.143, 0.297, 0.489], radius: 13 }, { role: "photo-tile", rect: [0.674, 0.673, 0.297, 0.282], radius: 13 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.035, 0.054, 0.49, 0.339], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 97, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.035, 0.475, 0.299, 0.485], radius: 13 }, { role: "photo-tile", rect: [0.36, 0.313, 0.288, 0.647], radius: 13 }, { role: "plate", rect: [0.036, 0.312, 0.224, 0.104], radius: 13 }, { role: "photo-tile", rect: [0.671, 0.313, 0.297, 0.325], radius: 13 }, { role: "photo-tile", rect: [0.671, 0.678, 0.297, 0.282], radius: 13 }, { role: "texture", rect: [0.785, 0.633, 0.016, 0.04], radius: 0 }, { role: "texture", rect: [0.785, 0.96, 0.016, 0.04], radius: 0 }, { role: "photo-tile", rect: [0.59, 0.045, 0.377, 0.228], radius: 13 }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.027, 0.054, 0.49, 0.315], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 97, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.029, 0.438, 0.299, 0.516], radius: 13 }, { role: "photo-tile", rect: [0.358, 0.288, 0.288, 0.666], radius: 13 }, { role: "plate", rect: [0.029, 0.288, 0.224, 0.104], radius: 13 }, { role: "photo-tile", rect: [0.674, 0.288, 0.297, 0.345], radius: 13 }, { role: "photo-tile", rect: [0.574, 0.04, 0.397, 0.208], radius: 13 }, { role: "photo-tile", rect: [0.674, 0.673, 0.297, 0.282], radius: 13 }] }, { format: "hero-mobile", size: [375, 972], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.024, 0.01, 0.933, 5.55], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.018, rotation: 0, offerFontSize: 25, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.033], radius: 0 }, { role: "texture", rect: [0, 0.033, 1, 0.066], radius: 0 }, { role: "plate", rect: [0, 0.099, 1, 0.058], radius: 0 }, { role: "plate", rect: [0.037, 0.108, 0.925, 0.039], radius: 0 }, { role: "texture", rect: [0, 0.156, 1.001, 0.247], radius: 0 }, { role: "photo-tile", rect: [0, 0.156, 1.001, 0.067], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.227, 0.318, 0.172], radius: 3 }, { role: "photo-tile", rect: [0.341, 0.227, 0.318, 0.172], radius: 3 }, { role: "photo-tile", rect: [0.67, 0.227, 0.319, 0.172], radius: 3 }, { role: "plate", rect: [0.732, 0.177, 0.225, 0.026], radius: 3 }, { role: "plate", rect: [0, 0.403, 1, 0.085], radius: 0 }, { role: "texture", rect: [0, 0.489, 1, 0.708], radius: 0 }, { role: "texture", rect: [0, 1.196, 1, 0.226], radius: 0 }, { role: "photo-tile", rect: [0.043, 1.24, 0.4, 0.154], radius: 0 }] }, { format: "hero-mobile", size: [375, 972], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.03, 0.01, 0.928, 5.55], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.06, rotation: 0, offerFontSize: 39, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.033], radius: 0 }, { role: "texture", rect: [0, 0.033, 1, 0.066], radius: 0 }, { role: "plate", rect: [0, 0.099, 1, 0.058], radius: 0 }, { role: "plate", rect: [0.037, 0.108, 0.925, 0.039], radius: 0 }, { role: "photo-tile", rect: [0, 0.156, 1, 0.246], radius: 0 }, { role: "plate", rect: [0.027, 0.337, 0.25, 0.024], radius: 6 }, { role: "photo-tile", rect: [0.019, 0.163, 0.961, 0.233], radius: 8 }, { role: "plate", rect: [0, 0.403, 1, 0.085], radius: 0 }, { role: "texture", rect: [0, 0.488, 1, 0.708], radius: 0 }, { role: "texture", rect: [0, 1.196, 1, 0.226], radius: 0 }, { role: "photo-tile", rect: [0.043, 1.239, 0.4, 0.154], radius: 0 }, { role: "photo-tile", rect: [0.472, 1.239, 0.4, 0.154], radius: 0 }, { role: "photo-tile", rect: [0.901, 1.239, 0.4, 0.154], radius: 0 }, { role: "photo-tile", rect: [1.331, 1.239, 0.4, 0.154], radius: 0 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.238, 0.241, 0.523, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men's\nClothing" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.238, 0.241, 0.523, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women's\nClothing" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.353, 0.241, 0.295, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Camp\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.342, 0.241, 0.316, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Climb\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.36, 0.245, 0.282, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "Bike\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.36, 0.241, 0.282, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Ski\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.156, 0.241, 0.688, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Snowboard\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men's\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women's\nFootwear" }, elements: [] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1199, 2187], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.055, 0.011, 0.901, 0.966], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.026, rotation: 0, offerFontSize: 84, offerText: "MEN\u2019S APPAREL" }, elements: [{ role: "photo-tile", rect: [0.03, 8e-3, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.176, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.343, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.511, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.679, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.847, 0.94, 0.153], radius: 25 }] }, { format: "compact-mobile", size: [376, 113], ground: { role: "texture", fill: "#333333" }, copy: { rect: [0.27, 0.332, 0.456, 0.415], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.415, rotation: 0, offerFontSize: 50, offerText: "Shop All" }, elements: [] }, { format: "email-hero", size: [1200, 1369], ground: { role: "photo-bleed" }, copy: { rect: [0.121, 0.029, 0.842, 0.89], align: "right", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.177, rotation: 0, offerFontSize: 162, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0.542, 0.362, 0.392, 0.088], radius: 30 }, { role: "texture", rect: [0.087, 0.509, 0.13, 0.05], radius: 0 }, { role: "photo-tile", rect: [0.066, 0.045, 0.418, 0.414], radius: 30 }, { role: "plate", rect: [0.304, 0.85, 0.392, 0.088], radius: 30 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1526], ground: { role: "photo-bleed" }, copy: { rect: [0.069, 0.139, 0.861, 0.788], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.147, rotation: 0, offerFontSize: 150, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.058, 0.037, 0.884, 0.572], radius: 30 }, { role: "photo-tile", rect: [0.185, 0.115, 0.63, 0.416], radius: 30 }, { role: "texture", rect: [0.094, 0.633, 0.13, 0.045], radius: 0 }, { role: "plate", rect: [0.304, 0.864, 0.392, 0.079], radius: 30 }] }, { format: "email-body", size: [1199, 2187], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.055, 0.011, 0.901, 0.966], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.026, rotation: 0, offerFontSize: 84, offerText: "MEN\u2019S APPAREL" }, elements: [{ role: "photo-tile", rect: [0.03, 8e-3, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.176, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.343, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.511, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.679, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.847, 0.94, 0.153], radius: 25 }] }, { format: "compact-mobile", size: [376, 113], ground: { role: "texture", fill: "#333333" }, copy: { rect: [0.27, 0.332, 0.456, 0.415], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.415, rotation: 0, offerFontSize: 50, offerText: "Shop All" }, elements: [] }, { format: "email-hero", size: [1200, 1329], ground: { role: "photo-bleed" }, copy: { rect: [0.072, 0.077, 0.854, 0.838], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.182, rotation: 0, offerFontSize: 162, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0.537, 0.843, 0.392, 0.09], radius: 30 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1199, 1689], ground: { role: "photo-bleed" }, copy: { rect: [0.057, 0.183, 0.872, 0.75], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.147, rotation: 0, offerFontSize: 167, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.045, 0.028, 0.91, 0.671], radius: 31 }, { role: "plate", rect: [0.064, 0.479, 0.402, 0.073], radius: 31 }, { role: "plate", rect: [0.299, 0.875, 0.402, 0.073], radius: 31 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1199, 2187], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.055, 0.011, 0.901, 0.966], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.026, rotation: 0, offerFontSize: 84, offerText: "MEN\u2019S APPAREL" }, elements: [{ role: "photo-tile", rect: [0.03, 8e-3, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.176, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.343, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.511, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.679, 0.94, 0.153], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.847, 0.94, 0.153], radius: 25 }] }, { format: "compact-mobile", size: [375, 56], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.127, 0.382, 0.401, 0.24], align: "left", tone: "ink", toneHex: "#757575", register: "display", offerLines: 1, capHeight: 0.24, rotation: 0, offerFontSize: 14, offerText: "Search for great deals..." }, elements: [{ role: "texture", rect: [0.037, 0.152, 0.925, 0.679], radius: 0 }] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.356, 0.689, 0.468], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.217, rotation: 0, offerFontSize: 19, offerText: "Bargain Bin" }, elements: [] }, { format: "hero-mobile", size: [375, 688], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.144, 0.415, 0.697, 0.524], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 16, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.011, 0, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0, 0.493, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.5, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0.5, 0.493, 0.349], radius: 0 }] }, { format: "logo-strip", size: [359, 150], elements: [{ role: "photo-tile", rect: [0, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.448, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.897, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.345, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.794, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.242, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.691, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [3.139, 0, 0.418, 1], radius: 0 }] }, { format: "compact-mobile", size: [375, 57], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0, 0.528, 0.754], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 19, offerText: "Save By Category" }, elements: [] }, { format: "hero-mobile", size: [375, 1012], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.011, 0, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.245, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.245, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.49, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.49, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.735, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.735, 0.479, 0.237], radius: 0 }] }, { format: "compact-mobile", size: [375, 78], ground: { role: "accent-field", fill: "#5E8375" }, copy: { rect: [0.259, 0.256, 0.483, 0.487], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, rotation: 0, offerFontSize: 16, offerText: "Up To 70% Off Clearance" }, elements: [] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.313, 0.565, 0.518], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 19, offerText: "Season's Best Steals" }, elements: [] }, { format: "hero-mobile", size: [375, 1127], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.021, 0, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.328, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.657, 0.957, 0.319], radius: 0 }] }, { format: "compact-mobile", size: [375, 114], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.175, 0.915, 0.649], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 18, offerText: "Steep & Cheap: Sale Outdoor Ge" }, elements: [] }, { format: "hero-mobile", size: [375, 930], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0, 0.419, 0.97], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 15, offerText: "Women's Clothing" }, elements: [] }, { format: "hero-mobile", size: [375, 651], ground: { role: "texture", fill: "#F5F5F5" }, accent: { hue: "#72A022" }, copy: { rect: [0.053, 0.043, 0.847, 0.911], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.043, 0.035, 0.029], radius: 0 }, { role: "plate", rect: [0.053, 0.633, 0.627, 0.065], radius: 0 }, { role: "plate", rect: [0.68, 0.633, 0.267, 0.065], radius: 0 }] }, { format: "compact-mobile", size: [375, 205], accent: { hue: "#72A022" }, copy: { rect: [0.053, 0.137, 0.493, 0.746], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.137, 0.035, 0.093], radius: 0 }] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.292, 0.361, 0.371, 0.296], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 14, offerText: "About Steep & Cheap" }, elements: [] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.407, 0.361, 0.141, 0.296], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 14, offerText: "Support" }, elements: [] }, { format: "compact-mobile", size: [375, 113], copy: { rect: [0.108, 0.204, 0.784, 0.531], align: "left", tone: "ink", toneHex: "#555555", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 12, offerText: "\xA9 Steepandcheap.com \u2014 All Righ" }, elements: [] }, { format: "compact-mobile", size: [375, 56], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.127, 0.382, 0.401, 0.24], align: "left", tone: "ink", toneHex: "#757575", register: "display", offerLines: 1, capHeight: 0.24, rotation: 0, offerFontSize: 14, offerText: "Search for great deals..." }, elements: [{ role: "texture", rect: [0.037, 0.152, 0.925, 0.679], radius: 0 }] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.356, 0.689, 0.468], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.217, rotation: 0, offerFontSize: 19, offerText: "Bargain Bin" }, elements: [] }, { format: "hero-mobile", size: [375, 688], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.144, 0.415, 0.697, 0.524], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 16, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.011, 0, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0, 0.493, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.5, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0.5, 0.493, 0.349], radius: 0 }] }, { format: "logo-strip", size: [359, 150], elements: [{ role: "photo-tile", rect: [0, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.448, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.897, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.345, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.794, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.242, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.691, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [3.139, 0, 0.418, 1], radius: 0 }] }, { format: "compact-mobile", size: [375, 57], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0, 0.528, 0.754], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 19, offerText: "Save By Category" }, elements: [] }, { format: "hero-mobile", size: [375, 1012], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.011, 0, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.245, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.245, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.49, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.49, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.735, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.735, 0.479, 0.237], radius: 0 }] }, { format: "compact-mobile", size: [375, 78], ground: { role: "accent-field", fill: "#5E8375" }, copy: { rect: [0.259, 0.256, 0.483, 0.487], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, rotation: 0, offerFontSize: 16, offerText: "Up To 70% Off Clearance" }, elements: [] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.313, 0.565, 0.518], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 19, offerText: "Season's Best Steals" }, elements: [] }, { format: "hero-mobile", size: [375, 1127], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.021, 0, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.328, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.657, 0.957, 0.319], radius: 0 }] }, { format: "compact-mobile", size: [375, 114], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.175, 0.915, 0.649], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 18, offerText: "Steep & Cheap: Sale Outdoor Ge" }, elements: [] }, { format: "hero-mobile", size: [375, 930], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0, 0.419, 0.97], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 15, offerText: "Women's Clothing" }, elements: [] }, { format: "hero-mobile", size: [375, 651], ground: { role: "texture", fill: "#F5F5F5" }, accent: { hue: "#72A022" }, copy: { rect: [0.053, 0.043, 0.847, 0.911], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.043, 0.035, 0.029], radius: 0 }, { role: "plate", rect: [0.053, 0.633, 0.627, 0.065], radius: 0 }, { role: "plate", rect: [0.68, 0.633, 0.267, 0.065], radius: 0 }] }, { format: "compact-mobile", size: [375, 205], accent: { hue: "#72A022" }, copy: { rect: [0.053, 0.137, 0.493, 0.746], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.137, 0.035, 0.093], radius: 0 }] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.292, 0.361, 0.371, 0.296], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 14, offerText: "About Steep & Cheap" }, elements: [] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.407, 0.361, 0.141, 0.296], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, rotation: 0, offerFontSize: 14, offerText: "Support" }, elements: [] }, { format: "compact-mobile", size: [375, 113], copy: { rect: [0.108, 0.204, 0.784, 0.531], align: "left", tone: "ink", toneHex: "#555555", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 12, offerText: "\xA9 Steepandcheap.com \u2014 All Righ" }, elements: [] }, { format: "hero-desktop", size: [1400, 894], ground: { role: "photo-bleed" }, copy: { rect: [0.03, 0.244, 0.465, 0.567], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.244, rotation: 0, offerFontSize: 146, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0.027, 0.733, 0.25, 0.098], radius: 21 }, { role: "photo-tile", rect: [0.019, 0.028, 0.961, 0.944], radius: 29 }] }, { format: "text-banner", size: [1400, 109], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [1e-3, 0.341, 0.168, 0.451], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.207, rotation: 0, offerFontSize: 24, offerText: "Save By Category" }, elements: [] }, { format: "text-banner", size: [1400, 77], ground: { role: "accent-field", fill: "#5E8375" }, copy: { rect: [0.388, 0.397, 0.225, 0.247], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.247, rotation: 0, offerFontSize: 20, offerText: "Up To 70% Off Clearance" }, elements: [] }, { format: "text-banner", size: [1400, 72], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [1e-3, 0.432, 0.664, 0.173], align: "left", tone: "ink", toneHex: "#555555", register: "display", offerLines: 1, capHeight: 0.173, rotation: 0, offerFontSize: 13, offerText: "\xA9 Steepandcheap.com \u2014 All Righ" }, elements: [] }, { format: "hero-desktop", size: [1400, 894], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.054, 0.043, 0.849, 0.186], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.071, rotation: 0, offerFontSize: 93, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.27], radius: 0 }, { role: "photo-tile", rect: [0.012, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.341, 0.287, 0.318, 0.696], radius: 6 }, { role: "photo-tile", rect: [0.669, 0.287, 0.318, 0.696], radius: 6 }, { role: "plate", rect: [0.705, 0.086, 0.25, 0.098], radius: 21 }] }, { format: "text-banner", size: [1400, 109], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [1e-3, 0.341, 0.168, 0.451], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.207, rotation: 0, offerFontSize: 24, offerText: "Save By Category" }, elements: [] }, { format: "text-banner", size: [1400, 77], ground: { role: "accent-field", fill: "#5E8375" }, copy: { rect: [0.388, 0.397, 0.225, 0.247], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.247, rotation: 0, offerFontSize: 20, offerText: "Up To 70% Off Clearance" }, elements: [] }, { format: "text-banner", size: [1400, 72], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [1e-3, 0.432, 0.664, 0.173], align: "left", tone: "ink", toneHex: "#555555", register: "display", offerLines: 1, capHeight: 0.173, rotation: 0, offerFontSize: 13, offerText: "\xA9 Steepandcheap.com \u2014 All Righ" }, elements: [] }, { format: "compact-mobile", size: [375, 56], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.127, 0.382, 0.401, 0.24], align: "left", tone: "ink", toneHex: "#757575", register: "display", offerLines: 1, capHeight: 0.24, rotation: 0, offerFontSize: 14, offerText: "Search for great deals..." }, elements: [{ role: "texture", rect: [0.037, 0.152, 0.925, 0.679], radius: 0 }] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.356, 0.689, 0.468], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.217, rotation: 0, offerFontSize: 19, offerText: "Bargain Bin" }, elements: [] }, { format: "hero-mobile", size: [375, 688], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.146, 0.415, 0.693, 0.522], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 16, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.011, 0, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0, 0.493, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.5, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0.5, 0.493, 0.349], radius: 0 }] }, { format: "logo-strip", size: [359, 150], elements: [{ role: "photo-tile", rect: [0, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.448, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.897, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.345, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.794, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.242, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.691, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [3.139, 0, 0.418, 1], radius: 0 }] }, { format: "compact-mobile", size: [375, 57], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.045, 0.065, 0.523, 0.683], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.314, rotation: 0, offerFontSize: 19, offerText: "Save By Category" }, elements: [] }, { format: "hero-mobile", size: [375, 1012], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.011, 0, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.245, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.245, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.49, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.49, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.735, 0.479, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.511, 0.735, 0.479, 0.237], radius: 0 }] }, { format: "compact-mobile", size: [375, 78], ground: { role: "accent-field", fill: "#5E8375" }, copy: { rect: [0.262, 0.288, 0.478, 0.455], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.195, rotation: 0, offerFontSize: 16, offerText: "Up To 70% Off Clearance" }, elements: [] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.045, 0.353, 0.56, 0.473], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.168, rotation: 0, offerFontSize: 19, offerText: "Season's Best Steals" }, elements: [] }, { format: "hero-mobile", size: [375, 1127], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.021, 0, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.328, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.657, 0.957, 0.319], radius: 0 }] }, { format: "compact-mobile", size: [375, 114], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.045, 0.202, 0.811, 0.621], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 2, capHeight: 0.336, rotation: 0, offerFontSize: 18, offerText: "Steep & Cheap: Sale Outdoor Ge" }, elements: [] }, { format: "hero-mobile", size: [375, 930], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 2e-3, 0.415, 0.963], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.016, rotation: 0, offerFontSize: 15, offerText: "Women's Clothing" }, elements: [] }, { format: "hero-mobile", size: [375, 651], ground: { role: "texture", fill: "#F5F5F5" }, accent: { hue: "#72A022" }, copy: { rect: [0.054, 0.047, 0.843, 0.907], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.023, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.043, 0.035, 0.029], radius: 0 }, { role: "plate", rect: [0.053, 0.633, 0.627, 0.065], radius: 0 }, { role: "plate", rect: [0.68, 0.633, 0.267, 0.065], radius: 0 }] }, { format: "compact-mobile", size: [375, 205], accent: { hue: "#72A022" }, copy: { rect: [0.054, 0.149, 0.49, 0.73], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.074, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.137, 0.035, 0.093], radius: 0 }] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.292, 0.396, 0.368, 0.246], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.246, rotation: 0, offerFontSize: 14, offerText: "About Steep & Cheap" }, elements: [] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.408, 0.402, 0.137, 0.241], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.241, rotation: 0, offerFontSize: 14, offerText: "Support" }, elements: [] }, { format: "compact-mobile", size: [375, 113], copy: { rect: [0.109, 0.224, 0.782, 0.508], align: "left", tone: "ink", toneHex: "#555555", register: "sentence", offerLines: 1, capHeight: 0.102, rotation: 0, offerFontSize: 12, offerText: "\xA9 Steepandcheap.com \u2014 All Righ" }, elements: [] }, { format: "compact-mobile", size: [375, 56], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.127, 0.382, 0.401, 0.24], align: "left", tone: "ink", toneHex: "#757575", register: "display", offerLines: 1, capHeight: 0.24, rotation: 0, offerFontSize: 14, offerText: "Search for great deals..." }, elements: [{ role: "texture", rect: [0.037, 0.152, 0.925, 0.679], radius: 0 }] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 0.356, 0.689, 0.468], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.217, rotation: 0, offerFontSize: 19, offerText: "Bargain Bin" }, elements: [] }, { format: "hero-mobile", size: [375, 688], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.146, 0.415, 0.694, 0.522], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 16, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.011, 0, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0, 0.493, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.011, 0.5, 0.464, 0.349], radius: 0 }, { role: "photo-tile", rect: [0.496, 0.5, 0.493, 0.349], radius: 0 }] }, { format: "logo-strip", size: [359, 150], elements: [{ role: "photo-tile", rect: [0, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.448, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [0.897, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.345, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [1.794, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.242, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [2.691, 0, 0.418, 1], radius: 0 }, { role: "photo-tile", rect: [3.139, 0, 0.418, 1], radius: 0 }] }, { format: "compact-mobile", size: [375, 57], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.045, 0.065, 0.523, 0.683], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.314, rotation: 0, offerFontSize: 19, offerText: "Save By Category" }, elements: [] }, { format: "hero-mobile", size: [375, 989], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.021, 0, 0.464, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.515, 0, 0.464, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.246, 0.464, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.515, 0.246, 0.464, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.491, 0.464, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.515, 0.491, 0.464, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.737, 0.464, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.515, 0.737, 0.464, 0.235], radius: 0 }] }, { format: "compact-mobile", size: [375, 78], ground: { role: "accent-field", fill: "#5E8375" }, copy: { rect: [0.262, 0.288, 0.478, 0.455], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.195, rotation: 0, offerFontSize: 16, offerText: "Up To 70% Off Clearance" }, elements: [] }, { format: "compact-mobile", size: [375, 83], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.045, 0.353, 0.56, 0.473], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.168, rotation: 0, offerFontSize: 19, offerText: "Season's Best Steals" }, elements: [] }, { format: "hero-mobile", size: [375, 1127], ground: { role: "texture", fill: "#FFFFFF" }, elements: [{ role: "photo-tile", rect: [0.021, 0, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.328, 0.957, 0.319], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.657, 0.957, 0.319], radius: 0 }] }, { format: "compact-mobile", size: [375, 114], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.045, 0.202, 0.811, 0.621], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 2, capHeight: 0.336, rotation: 0, offerFontSize: 18, offerText: "Steep & Cheap: Sale Outdoor Ge" }, elements: [] }, { format: "hero-mobile", size: [375, 930], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.043, 2e-3, 0.415, 0.963], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.016, rotation: 0, offerFontSize: 15, offerText: "Women's Clothing" }, elements: [] }, { format: "hero-mobile", size: [375, 651], ground: { role: "texture", fill: "#F5F5F5" }, accent: { hue: "#72A022" }, copy: { rect: [0.054, 0.047, 0.843, 0.907], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.023, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.043, 0.035, 0.029], radius: 0 }, { role: "plate", rect: [0.053, 0.633, 0.627, 0.065], radius: 0 }, { role: "plate", rect: [0.68, 0.633, 0.267, 0.065], radius: 0 }] }, { format: "compact-mobile", size: [375, 205], accent: { hue: "#72A022" }, copy: { rect: [0.054, 0.149, 0.49, 0.73], align: "left", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.074, rotation: 0, offerFontSize: 16, offerText: "Need Expert Advice?" }, elements: [{ role: "accent-field", rect: [0.053, 0.137, 0.035, 0.093], radius: 0 }] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.292, 0.396, 0.368, 0.246], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.246, rotation: 0, offerFontSize: 14, offerText: "About Steep & Cheap" }, elements: [] }, { format: "compact-mobile", size: [375, 54], copy: { rect: [0.408, 0.402, 0.137, 0.241], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.241, rotation: 0, offerFontSize: 14, offerText: "Support" }, elements: [] }, { format: "compact-mobile", size: [375, 113], copy: { rect: [0.109, 0.224, 0.782, 0.508], align: "left", tone: "ink", toneHex: "#555555", register: "sentence", offerLines: 1, capHeight: 0.102, rotation: 0, offerFontSize: 12, offerText: "\xA9 Steepandcheap.com \u2014 All Righ" }, elements: [] }] }, { campaign: "SC26_0058 Wk33 Bump", fileKey: "EB6Jt7yWrWT3mY3NfxpDe0", type: "bump", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1440, 920], phases: ["Launch", "Ends Today"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA", "code plate"] }, signature: false, copy: { rect: [0.445, 0.261, 0.509, 0.621], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0, side: "right", stack: ["urgency cream", "offer cream", "code on an orange-outlined plate", "CTA on an orange plate"] }, elements: [{ role: "plate", rect: [0.627, 0.235, 0.316, 0.1], radius: 7.13 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["band", "code", "CTA"] }, signature: true, copy: { rect: [0.267, 0.514, 0.697, 0.452], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.23, rotation: 3, side: "right" }, elements: [{ role: "accent-field", rect: [0.057, 0.472, 0.885, 0.371], radius: 14.225 }, { role: "photo-tile", rect: [0.075, 0.486, 0.85, 0.343], radius: 12 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["band", "code", "CTA"] }, signature: true, copy: { rect: [0.264, 0.548, 0.699, 0.428], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.179, rotation: 3, side: "right" }, elements: [{ role: "accent-field", rect: [0.052, 0.516, 0.896, 0.289], radius: 14.473 }, { role: "photo-tile", rect: [0.07, 0.527, 0.86, 0.267], radius: 12 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["band", "code", "CTA"] }, signature: true, copy: { rect: [0.264, 0.509, 0.7, 0.254], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.128, rotation: 3, side: "right" }, elements: [{ role: "accent-field", rect: [0.051, 0.486, 0.898, 0.207], radius: 14.473 }, { role: "photo-tile", rect: [0.068, 0.494, 0.862, 0.191], radius: 12 }] }, { format: "email-hero", size: [1200, 826], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["band", "code", "CTA"] }, signature: true, copy: { rect: [0.344, 0.327, 0.573, 0.634], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.285, rotation: 3, side: "right" }, elements: [{ role: "accent-field", rect: [0.31, 0.275, 0.646, 0.451], radius: 14.271 }, { role: "photo-tile", rect: [0.325, 0.288, 0.616, 0.425], radius: 12 }] }, { format: "gt", size: [1414, 164], phases: ["Launch", "Ends Today"], ground: { role: "texture", fill: "#F5EBDF" }, signature: false, copy: { rect: [0.099, 0.383, 0.805, 0.246], align: "centre", tone: "ink", register: "sentence", offerLines: 1, capHeight: 0.246, rotation: 0 }, elements: [] }, { format: "cb", size: [1414, 239], phases: ["Launch", "Ends Today"], ground: { role: "accent-field", fill: "#F14222" }, accent: { hue: "#F14222", roles: ["field"] }, signature: false, copy: { rect: [0.259, 0.169, 0.484, 0.491], align: "centre", tone: "cream", register: "sentence", offerLines: 1, capHeight: 0.491, rotation: 0 }, elements: [] }, { format: "gt", size: [1414, 164], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.147, 0.216, 0.709, 0.581], align: "centre", tone: "ink", toneHex: "#121212", register: "display", offerLines: 2, capHeight: 0.581, rotation: 0, offerFontSize: 48, offerText: "Ends Today: Extra 20% Off Fall" }, elements: [] }, { format: "cb", size: [1414, 239], ground: { role: "accent-field", fill: "#7EA63F" }, signature: false, copy: { rect: [0.158, 0.169, 0.687, 0.491], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 2, capHeight: 0.491, rotation: 0, offerFontSize: 50, offerText: "Ends Today: Extra 20% Off Sele" }, elements: [{ role: "texture", rect: [0.431, 0.818, 0.013, 0.075], radius: 0 }, { role: "texture", rect: [0.494, 0.818, 0.013, 0.075], radius: 0 }, { role: "texture", rect: [0.556, 0.818, 0.013, 0.075], radius: 0 }] }, { format: "pdp-badging-mock", size: [1390, 189], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "pdp-badging-mock", size: [679, 1403], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.468], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.055, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.499], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [679, 1403], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.968], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.057], radius: 0 }, { role: "plate", rect: [0.044, 0.014, 0.923, 0.095], radius: 0 }, { role: "plate", rect: [0.044, 0.108, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.171, 0.923, 0.981], radius: 0 }, { role: "plate", rect: [0.044, 1.152, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.241, 0.923, 0.502], radius: 0 }, { role: "texture", rect: [0.044, 1.743, 0.923, 2.037], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.434, 0.261, 0.509, 0.621], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0, offerFontSize: 177, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.678, 0.804, 0.25, 0.098], radius: 22 }] }, { format: "email-body", size: [1200, 6460], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 7e-3, 0.906, 0.982], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.036, rotation: 0, offerFontSize: 140, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.09], radius: 0 }, { role: "plate", rect: [0, 0.09, 1, 0.026], radius: 0 }, { role: "photo-tile", rect: [0, 0.117, 1, 0.128], radius: 0 }, { role: "photo-tile", rect: [0.31, 0.152, 0.646, 0.058], radius: 0 }, { role: "photo-tile", rect: [0, 0.117, 1, 0.017], radius: 0 }, { role: "plate", rect: [0, 0.244, 1, 0.089], radius: 0 }, { role: "plate", rect: [0.304, 0.3, 0.392, 0.019], radius: 30 }, { role: "plate", rect: [0, 0.334, 1, 0.028], radius: 0 }, { role: "photo-tile", rect: [0, 0.334, 0.999, 0.028], radius: 0 }, { role: "texture", rect: [0, 0.362, 1, 0.234], radius: 0 }, { role: "plate", rect: [0, 0.596, 1, 0.039], radius: 0 }, { role: "plate", rect: [0.333, 0.606, 0.334, 0.017], radius: 25 }, { role: "plate", rect: [0, 0.634, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.634, 0.999, 0.022], radius: 0 }] }, { format: "email-hero", size: [1200, 824], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.344, 0.071, 0.573, 0.615], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 2, capHeight: 0.29, rotation: 0, offerFontSize: 133, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.327, 0.274, 0.622, 0.455], radius: 0 }, { role: "accent-field", rect: [0.327, 0.274, 0.622, 0.455], radius: 0 }, { role: "texture", rect: [0.877, 0.301, 0.033, 0.046], radius: 0 }, { role: "texture", rect: [0.078, 0.046, 0.13, 0.083], radius: 0 }] }, { format: "email-body", size: [1200, 6770], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 7e-3, 0.906, 0.983], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 2, capHeight: 0.042, rotation: 0, offerFontSize: 166, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.095], radius: 0 }, { role: "plate", rect: [0, 0.095, 1, 0.025], radius: 0 }, { role: "photo-tile", rect: [0, 0.12, 1, 0.166], radius: 0 }, { role: "photo-tile", rect: [0.114, 0.191, 0.771, 0.067], radius: 0 }, { role: "photo-tile", rect: [1e-3, 0.12, 0.999, 0.016], radius: 0 }, { role: "plate", rect: [0, 0.286, 1, 0.075], radius: 0 }, { role: "plate", rect: [0.304, 0.329, 0.392, 0.018], radius: 30 }, { role: "plate", rect: [0, 0.362, 1, 0.029], radius: 0 }, { role: "photo-tile", rect: [0, 0.362, 0.999, 0.029], radius: 0 }, { role: "texture", rect: [0, 0.391, 1, 0.223], radius: 0 }, { role: "plate", rect: [0, 0.614, 1, 0.037], radius: 0 }, { role: "plate", rect: [0.333, 0.624, 0.334, 0.017], radius: 25 }, { role: "plate", rect: [0, 0.651, 1, 0.021], radius: 0 }, { role: "photo-tile", rect: [0, 0.651, 0.999, 0.021], radius: 0 }] }, { format: "email-body", size: [1200, 6631], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.054, 7e-3, 0.907, 0.983], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.036, rotation: 0, offerFontSize: 134, offerText: "EXTRA 20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.097], radius: 0 }, { role: "plate", rect: [0, 0.097, 1, 0.026], radius: 0 }, { role: "photo-tile", rect: [0, 0.123, 1, 0.14], radius: 0 }, { role: "photo-tile", rect: [0.03, 0.161, 0.625, 0.057], radius: 0 }, { role: "photo-tile", rect: [0, 0.123, 1, 0.017], radius: 0 }, { role: "plate", rect: [0, 0.263, 1, 0.077], radius: 0 }, { role: "plate", rect: [0.304, 0.307, 0.392, 0.018], radius: 30 }, { role: "plate", rect: [0, 0.34, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0, 0.34, 0.999, 0.03], radius: 0 }, { role: "texture", rect: [0, 0.37, 1, 0.228], radius: 0 }, { role: "plate", rect: [0, 0.598, 1, 0.038], radius: 0 }, { role: "plate", rect: [0.333, 0.608, 0.334, 0.017], radius: 25 }, { role: "plate", rect: [0, 0.635, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0, 0.635, 0.999, 0.03], radius: 0 }] }, { format: "email-hero", size: [1200, 477], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 600], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 630], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.445, 0.261, 0.509, 0.621], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0, offerFontSize: 177, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.688, 0.804, 0.25, 0.098], radius: 22 }] }, { format: "hero-desktop", size: [1440, 920], accent: { hue: "#F14222" }, copy: { rect: [0.434, 0.261, 0.509, 0.621], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0, offerFontSize: 177, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.678, 0.804, 0.25, 0.098], radius: 22 }] }, { format: "email-hero", size: [1200, 826], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.344, 0.327, 0.573, 0.634], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.285, rotation: 0, offerFontSize: 140, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.31, 0.275, 0.646, 0.451], radius: 0 }, { role: "accent-field", rect: [0.31, 0.275, 0.646, 0.451], radius: 0 }, { role: "texture", rect: [0.888, 0.303, 0.034, 0.046], radius: 0 }, { role: "texture", rect: [0.078, 0.866, 0.13, 0.083], radius: 0 }, { role: "photo-tile", rect: [0, 5e-3, 1, 0.133], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 1761], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.145, 0.204, 0.234, 0.021], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.021, rotation: 0, offerFontSize: 39, offerText: "Past season styles" }, elements: [{ role: "texture", rect: [0.04, 0.03, 0.919, 0.941], radius: 0 }, { role: "texture", rect: [0.04, 0.03, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.52, 0.03, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.04, 0.35, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.52, 0.35, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.04, 0.671, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.52, 0.671, 0.439, 0.299], radius: 25 }] }, { format: "email-hero", size: [1200, 1125], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.158, 0.472, 0.771, 0.489], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 2, capHeight: 0.255, rotation: 0, offerFontSize: 166, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.114, 0.424, 0.771, 0.402], radius: 0 }, { role: "accent-field", rect: [0.114, 0.424, 0.771, 0.402], radius: 0 }, { role: "texture", rect: [0.801, 0.448, 0.041, 0.041], radius: 0 }, { role: "texture", rect: [0.065, 0.882, 0.145, 0.068], radius: 0 }, { role: "photo-tile", rect: [1e-3, 0, 0.999, 0.098], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 1761], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.145, 0.204, 0.234, 0.021], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.021, rotation: 0, offerFontSize: 39, offerText: "Past season styles" }, elements: [{ role: "texture", rect: [0.04, 0.03, 0.919, 0.941], radius: 0 }, { role: "texture", rect: [0.04, 0.03, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.52, 0.03, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.04, 0.35, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.52, 0.35, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.04, 0.671, 0.439, 0.299], radius: 25 }, { role: "texture", rect: [0.52, 0.671, 0.439, 0.299], radius: 25 }] }, { format: "email-hero", size: [1200, 929], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.066, 0.318, 0.863, 0.635], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 2, capHeight: 0.259, rotation: 0, offerFontSize: 134, offerText: "EXTRA 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.03, 0.27, 0.625, 0.406], radius: 0 }, { role: "accent-field", rect: [0.03, 0.27, 0.625, 0.406], radius: 0 }, { role: "texture", rect: [0.584, 0.294, 0.034, 0.041], radius: 0 }, { role: "texture", rect: [0.065, 0.858, 0.145, 0.082], radius: 0 }, { role: "photo-tile", rect: [0, 0, 1, 0.119], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }] }, { campaign: "SC26_0021 Flash Sale Apr 4", fileKey: "QKGwnY2Wywxvv5viQZcN7n", type: "flash-sale", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.349, 0.227, 0.599, 0.65], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.141, rotation: 0, side: "right" }, elements: [] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#D79503", roles: ["decorative marks"] }, signature: true, copy: { rect: [0.184, 0.394, 0.792, 0.568], align: "centre", tone: "cream", register: "display", offerLines: 1, capHeight: 0.118, rotation: 0 }, elements: [] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#D79503", roles: ["decorative marks"] }, signature: true, copy: { rect: [0.165, 0.341, 0.811, 0.628], align: "centre", tone: "cream", register: "display", offerLines: 1, capHeight: 0.094, rotation: 0 }, elements: [] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#D79503", roles: ["decorative marks"] }, signature: true, copy: { rect: [0.078, 0.189, 0.87, 0.236], align: "centre", tone: "cream", register: "display", offerLines: 1, capHeight: 0.069, rotation: 0 }, elements: [] }, { format: "logo-strip", size: [768, 1028], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "logo-strip", size: [1080, 978], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "logo-strip", size: [1080, 717], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.347, 0.404, 0.306, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "3 Days Only: Up To 70% Off Sit" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.141, 0.198, 0.717, 0.647], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "3 Days Only: Up To 70% Off Sit" }, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.349, 0.404, 0.302, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Up To 70% Off Site" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.149, 0.198, 0.703, 0.647], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Up To 70% Off Site" }, elements: [] }, { format: "email-body", size: [1200, 5397], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.08, 0.014, 0.848, 0.956], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.02, rotation: 0, offerFontSize: 161, offerText: "70 % OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.191], radius: 0 }, { role: "plate", rect: [0.304, 0.153, 0.392, 0.022], radius: 30 }, { role: "photo-tile", rect: [0, 0.191, 1, 0.023], radius: 0 }, { role: "plate", rect: [0, 0.487, 1, 0.035], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.531, 0.362, 0.082], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.531, 0.362, 0.082], radius: 0 }, { role: "plate", rect: [0, 0.714, 1, 0.05], radius: 0 }, { role: "plate", rect: [0.311, 0.723, 0.378, 0.022], radius: 30 }, { role: "texture", rect: [0, 0.791, 1, 0.107], radius: 0 }, { role: "photo-tile", rect: [0.034, 0.898, 0.932, 0.092], radius: 23 }, { role: "texture", rect: [0, 0.89, 1, 0.107], radius: 0 }, { role: "plate", rect: [0, 0.764, 1, 0.035], radius: 0 }, { role: "texture", rect: [0, 0.214, 1, 0.273], radius: 0 }, { role: "plate", rect: [0.053, 0.252, 0.893, 0.032], radius: 25 }] }, { format: "email-body", size: [1200, 4096], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.08, 0.02, 0.848, 0.944], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.031, rotation: 0, offerFontSize: 186, offerText: "70 % OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.316], radius: 0 }, { role: "plate", rect: [0.304, 0.119, 0.392, 0.029], radius: 30 }, { role: "photo-tile", rect: [0, 0.285, 1, 0.031], radius: 0 }, { role: "plate", rect: [0, 0.316, 1, 0.057], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.385, 0.362, 0.108], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.385, 0.362, 0.108], radius: 0 }, { role: "plate", rect: [0, 0.626, 1, 0.066], radius: 0 }, { role: "plate", rect: [0.311, 0.638, 0.378, 0.029], radius: 30 }, { role: "texture", rect: [0, 0.728, 1, 0.141], radius: 0 }, { role: "photo-tile", rect: [0.034, 0.869, 0.932, 0.121], radius: 23 }, { role: "texture", rect: [0, 0.859, 1, 0.141], radius: 0 }, { role: "plate", rect: [0, 0.692, 1, 0.046], radius: 0 }] }, { format: "email-body", size: [1200, 3391], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.08, 0.053, 0.848, 0.904], align: "left", tone: "cream", toneHex: "#F5EBDF", register: "display", offerLines: 1, capHeight: 0.035, rotation: 0, offerFontSize: 175, offerText: "70 % OFF" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.615], radius: 0 }, { role: "photo-tile", rect: [-0.017, 0, 1.2, 0.686], radius: 0 }, { role: "photo-tile", rect: [0.124, 0.14, 0.751, 0.265], radius: 25 }, { role: "photo-tile", rect: [0.083, -0.014, 0.834, 0.557], radius: 25 }, { role: "photo-tile", rect: [0.15, 0.17, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.265, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.312, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.36, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.217, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.407, 0.702, 0.04], radius: 20 }, { role: "plate", rect: [0.273, 0.525, 0.455, 0.035], radius: 30 }, { role: "photo-tile", rect: [0, 0.578, 1, 0.037], radius: 0 }, { role: "texture", rect: [0, 0.671, 1, 0.171], radius: 0 }, { role: "photo-tile", rect: [0.034, 0.842, 0.932, 0.146], radius: 23 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.364, 0.227, 0.584, 0.65], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.141, rotation: 0, offerFontSize: 186, offerText: "70 % OFF" }, elements: [{ role: "plate", rect: [0.655, 0.786, 0.294, 0.115], radius: 26 }, { role: "texture", rect: [0.487, 0.339, 0.022, 0.076], radius: 0 }, { role: "texture", rect: [0.927, 0.339, 0.022, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.641, 0.21, 0.308, 0.087], radius: 0 }] }, { format: "email-hero", size: [1200, 1029], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.647, 0.835, 0.223, 0.058], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.058, rotation: 0, offerFontSize: 64, offerText: "Shop Now" }, elements: [{ role: "plate", rect: [0.562, 0.801, 0.392, 0.117], radius: 30 }] }, { format: "email-hero", size: [1200, 1029], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.183, 0.071, 0.595, 0.823], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.107, rotation: 0, offerFontSize: 161, offerText: "70 % OFF" }, elements: [{ role: "plate", rect: [0.304, 0.801, 0.392, 0.117], radius: 30 }, { role: "texture", rect: [0.264, 0.155, 0.023, 0.058], radius: 0 }, { role: "texture", rect: [0.714, 0.155, 0.023, 0.058], radius: 0 }, { role: "photo-tile", rect: [0.343, 0.057, 0.315, 0.066], radius: 0 }] }, { format: "compact-mobile", size: [378, 68], ground: { role: "photo-bleed" }, copy: { rect: [0.074, 0.204, 0.853, 0.594], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.594, rotation: 0, offerFontSize: 57, offerText: "3 DAYS ONLY" }, elements: [] }, { format: "email-hero", size: [1200, 1475], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.236, 0.048, 0.527, 0.872], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.065, rotation: 0, offerFontSize: 104, offerText: "Top Categories" }, elements: [{ role: "accent-field", rect: [0.053, 0.139, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.876, 0.182, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.417, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.081, 0.435, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.876, 0.46, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.556, 0.893, 0.117], radius: 25 }, { role: "photo-tile", rect: [0.081, 0.574, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.876, 0.599, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.695, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.08, 0.713, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.875, 0.738, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.278, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.875, 0.321, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.834, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.08, 0.852, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.875, 0.877, 0.023, 0.031], radius: 0 }] }, { format: "email-hero", size: [1200, 1295], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.143, 0.063, 0.686, 0.386], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.098, rotation: 0, offerFontSize: 186, offerText: "70 % OFF" }, elements: [{ role: "plate", rect: [0.304, 0.376, 0.392, 0.093], radius: 30 }, { role: "texture", rect: [0.228, 0.141, 0.026, 0.053], radius: 0 }, { role: "texture", rect: [0.746, 0.141, 0.026, 0.053], radius: 0 }, { role: "photo-tile", rect: [0.322, 0.051, 0.363, 0.061], radius: 0 }, { role: "photo-tile", rect: [0, 0.903, 1, 0.097], radius: 0 }, { role: "texture", rect: [0.12, 0.928, 0.124, 0.054], radius: 0 }] }, { format: "email-body", size: [1200, 2087], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.176, 0.086, 0.646, 0.813], align: "left", tone: "cream", toneHex: "#F5EBDF", register: "display", offerLines: 1, capHeight: 0.057, rotation: 0, offerFontSize: 175, offerText: "70 % OFF" }, elements: [{ role: "photo-tile", rect: [0.124, 0.228, 0.751, 0.43], radius: 25 }, { role: "photo-tile", rect: [0.083, -0.023, 0.834, 0.906], radius: 25 }, { role: "texture", rect: [0.196, 0.128, 0.61, 0.111], radius: 0 }, { role: "photo-tile", rect: [0.15, 0.276, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.43, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.507, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.585, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.353, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.662, 0.702, 0.065], radius: 20 }, { role: "plate", rect: [0.273, 0.853, 0.455, 0.057], radius: 30 }, { role: "photo-tile", rect: [0, 0.94, 1, 0.06], radius: 0 }, { role: "texture", rect: [0.037, 0.963, 0.247, 0.016], radius: 0 }] }] }, { campaign: "SC26_0051 Bump August", fileKey: "6n6Jyw7cQcN5nh49i1GDDK", type: "bump", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA", "code plate"] }, signature: false, copy: { rect: [0.065, 0.165, 0.899, 0.796], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 8 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA", "code plate"] }, signature: false, copy: { rect: [0.268, 0.484, 0.7, 0.535], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.143, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 7.4 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA", "code plate"] }, signature: false, copy: { rect: [0.096, 0.521, 0.815, 0.5], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.134, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 8.6 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA", "code plate"] }, signature: false, copy: { rect: [0.08, 0.423, 0.848, 0.366], align: "left", tone: "cream", register: "display", offerLines: 1, capHeight: 0.098, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 8.9 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.065, 0.166, 0.895, 0.796], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0, offerFontSize: 174, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.695, 0.709, 0.25, 0.098], radius: 22 }] }, { format: "pdp-badging-mock", size: [1193, 152], ground: { role: "texture", fill: "#000000" }, signature: false, elements: [] }, { format: "compact-mobile", size: [379, 152], ground: { role: "texture", fill: "#000000" }, signature: false, elements: [] }, { format: "email-body", size: [1200, 7113], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 7e-3, 0.906, 0.984], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.042, rotation: 0, offerFontSize: 409, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.091], radius: 0 }, { role: "plate", rect: [0, 0.091, 1, 0.024], radius: 0 }, { role: "photo-tile", rect: [0, 0.114, 1, 0.145], radius: 0 }, { role: "plate", rect: [0.304, 0.198, 0.392, 0.017], radius: 30 }, { role: "photo-tile", rect: [0, 0.117, 1, 0.147], radius: 0 }, { role: "plate", rect: [0, 0.259, 1, 0.072], radius: 0 }, { role: "plate", rect: [0.304, 0.3, 0.392, 0.017], radius: 30 }, { role: "plate", rect: [0, 0.331, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.331, 0.999, 0.02], radius: 0 }, { role: "texture", rect: [0, 0.353, 1, 0.212], radius: 0 }, { role: "plate", rect: [0, 0.566, 1, 0.035], radius: 0 }, { role: "plate", rect: [0.333, 0.575, 0.334, 0.016], radius: 25 }, { role: "plate", rect: [0, 0.601, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.601, 0.999, 0.02], radius: 0 }] }, { format: "email-body", size: [1200, 7788], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 6e-3, 0.906, 0.985], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.026, rotation: 0, offerFontSize: 237, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.083], radius: 0 }, { role: "plate", rect: [0, 0.083, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.105, 0.999, 0.236], radius: 0 }, { role: "plate", rect: [0.304, 0.294, 0.392, 0.015], radius: 30 }, { role: "texture", rect: [0.269, 0.32, 0.123, 8e-3], radius: 0 }, { role: "texture", rect: [0.672, 0.321, 0.128, 6e-3], radius: 0 }, { role: "plate", rect: [0, 0.341, 1, 0.02], radius: 0 }, { role: "photo-tile", rect: [0, 0.341, 0.999, 0.018], radius: 0 }, { role: "texture", rect: [0, 0.361, 1, 0.194], radius: 0 }, { role: "plate", rect: [0, 0.555, 1, 0.032], radius: 0 }, { role: "plate", rect: [0.333, 0.564, 0.334, 0.015], radius: 25 }, { role: "plate", rect: [0, 0.587, 1, 0.02], radius: 0 }, { role: "photo-tile", rect: [0, 0.587, 0.999, 0.018], radius: 0 }, { role: "texture", rect: [0, 0.608, 1, 0.333], radius: 0 }] }, { format: "email-body", size: [1200, 5251], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 9e-3, 0.906, 0.978], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.059, rotation: 0, offerFontSize: 426, offerText: "20" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.123], radius: 0 }, { role: "plate", rect: [0, 0.123, 1, 0.032], radius: 0 }, { role: "photo-tile", rect: [0, 0.155, 1, 0.021], radius: 0 }, { role: "photo-tile", rect: [0, 0.176, 1, 0.273], radius: 0 }, { role: "plate", rect: [0.07, 0.382, 0.859, 0.024], radius: 30 }, { role: "plate", rect: [0.07, 0.412, 0.859, 0.024], radius: 30 }, { role: "plate", rect: [0, 0.449, 1, 0.097], radius: 0 }, { role: "plate", rect: [0.304, 0.505, 0.392, 0.023], radius: 30 }, { role: "plate", rect: [0, 0.547, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0, 0.547, 0.999, 0.027], radius: 0 }, { role: "texture", rect: [0, 0.577, 1, 0.288], radius: 0 }, { role: "plate", rect: [0, 0.865, 1, 0.048], radius: 0 }, { role: "plate", rect: [0.333, 0.878, 0.334, 0.022], radius: 25 }, { role: "plate", rect: [0, 0.912, 1, 0.088], radius: 0 }] }, { format: "email-body", size: [1200, 4685], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.01, 0.906, 0.976], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.064, rotation: 0, offerFontSize: 409, offerText: "20" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.137], radius: 0 }, { role: "plate", rect: [0, 0.137, 1, 0.036], radius: 0 }, { role: "photo-tile", rect: [0, 0.174, 1, 0.209], radius: 0 }, { role: "plate", rect: [0.304, 0.322, 0.392, 0.026], radius: 30 }, { role: "plate", rect: [0.173, 0.174, 0.655, 0.02] }, { role: "texture", rect: [0, 0.383, 1, 0.109], radius: 0 }, { role: "plate", rect: [0.304, 0.445, 0.392, 0.026], radius: 30 }, { role: "plate", rect: [0, 0.492, 1, 0.034], radius: 0 }, { role: "photo-tile", rect: [0, 0.492, 0.999, 0.03], radius: 0 }, { role: "texture", rect: [0, 0.526, 1, 0.322], radius: 0 }, { role: "plate", rect: [0, 0.848, 1, 0.053], radius: 0 }, { role: "plate", rect: [0.333, 0.863, 0.334, 0.024], radius: 25 }, { role: "plate", rect: [0, 0.902, 1, 0.098], radius: 0 }, { role: "texture", rect: [0.822, 0.911, 0.05, 0.013], radius: 0 }] }, { format: "email-body", size: [1200, 4742], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.01, 0.906, 0.976], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.063, rotation: 0, offerFontSize: 409, offerText: "20" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.136], radius: 0 }, { role: "plate", rect: [0, 0.136, 1, 0.036], radius: 0 }, { role: "photo-tile", rect: [0, 0.172, 1, 0.232], radius: 0 }, { role: "plate", rect: [0.304, 0.312, 0.392, 0.025], radius: 30 }, { role: "photo-tile", rect: [0, 0.191, 1, 0.221], radius: 0 }, { role: "plate", rect: [0.225, 0.172, 0.55, 0.02] }, { role: "plate", rect: [0, 0.404, 1, 0.094], radius: 0 }, { role: "plate", rect: [0.304, 0.452, 0.392, 0.025], radius: 30 }, { role: "plate", rect: [0, 0.498, 1, 0.034], radius: 0 }, { role: "photo-tile", rect: [0, 0.498, 0.999, 0.03], radius: 0 }, { role: "texture", rect: [0, 0.532, 1, 0.318], radius: 0 }, { role: "plate", rect: [0, 0.85, 1, 0.053], radius: 0 }, { role: "plate", rect: [0.333, 0.865, 0.334, 0.024], radius: 25 }, { role: "plate", rect: [0, 0.903, 1, 0.097], radius: 0 }] }, { format: "email-hero", size: [1200, 484], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 403], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1037], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.234, 0.114, 0.521, 0.755], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.27, rotation: 0, offerFontSize: 384, offerText: "20" }, elements: [{ role: "photo-tile", rect: [0.03, 0.034, 0.939, 0.933], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.037, 0.939, 0.933], radius: 25 }, { role: "plate", rect: [0.304, 0.576, 0.392, 0.116], radius: 30 }] }, { format: "email-hero", size: [1200, 1030], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.217, 0.086, 0.555, 0.585], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.289, rotation: 0, offerFontSize: 409, offerText: "20" }, elements: [{ role: "plate", rect: [0.304, 0.578, 0.392, 0.117], radius: 30 }, { role: "photo-bleed", rect: [0, 0.017, 1, 1.017], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 2219], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.056, 0.09, 0.427, 0.87], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.026, rotation: 0, offerFontSize: 84, offerText: "CLOTHING" }, elements: [{ role: "photo-tile", rect: [0.031, 8e-3, 0.939, 0.151], radius: 25 }, { role: "texture", rect: [0.906, 0.113, 0.032, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.173, 0.939, 0.151], radius: 25 }, { role: "texture", rect: [0.906, 0.278, 0.032, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.338, 0.939, 0.151], radius: 25 }, { role: "texture", rect: [0.906, 0.44, 0.032, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.502, 0.939, 0.151], radius: 25 }, { role: "texture", rect: [0.906, 0.605, 0.032, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.667, 0.939, 0.151], radius: 25 }, { role: "texture", rect: [0.906, 0.77, 0.032, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.832, 0.939, 0.151], radius: 25 }, { role: "texture", rect: [0.906, 0.935, 0.032, 0.028], radius: 0 }] }, { format: "email-body", size: [1199, 1841], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.096, 0.433, 0.815, 0.422], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.109, rotation: 0, offerFontSize: 237, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.304, 0.802, 0.392, 0.065], radius: 30 }, { role: "texture", rect: [0.27, 0.91, 0.124, 0.035], radius: 0 }, { role: "texture", rect: [0.438, 0.914, 0.189, 0.026], radius: 0 }, { role: "texture", rect: [0.673, 0.915, 0.128, 0.024], radius: 0 }, { role: "texture", rect: [0.847, 0.908, 0.011, 7e-3], radius: 0 }, { role: "texture", rect: [0.894, 0.908, 9e-3, 7e-3], radius: 0 }, { role: "texture", rect: [0.908, 0.908, 9e-3, 7e-3], radius: 0 }, { role: "texture", rect: [0.921, 0.908, 0.011, 7e-3], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 2594], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.07, 0.1, 0.643, 0.877], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 84, offerText: "CLOTHING" }, elements: [{ role: "photo-tile", rect: [0.03, 7e-3, 0.939, 0.185], radius: 25 }, { role: "photo-tile", rect: [-2e-3, 0.095, 0.398, 0.023] }, { role: "photo-tile", rect: [0.03, 0.603, 0.939, 0.185], radius: 25 }, { role: "photo-tile", rect: [-2e-3, 0.69, 0.398, 0.023] }, { role: "photo-tile", rect: [0.03, 0.801, 0.939, 0.185], radius: 25 }, { role: "photo-tile", rect: [-2e-3, 0.889, 0.398, 0.023] }, { role: "texture", rect: [0.03, 0.206, 0.939, 0.185], radius: 25 }, { role: "photo-tile", rect: [0.03, 0.205, 0.939, 0.185], radius: 25 }, { role: "photo-tile", rect: [-2e-3, 0.293, 0.398, 0.023] }, { role: "photo-tile", rect: [0.03, 0.404, 0.939, 0.185], radius: 25 }, { role: "photo-tile", rect: [-2e-3, 0.492, 0.398, 0.023] }] }, { format: "email-hero", size: [1200, 1436], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.205, 0.019, 0.579, 0.907], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.216, rotation: 0, offerFontSize: 426, offerText: "20" }, elements: [{ role: "plate", rect: [0.07, 0.753, 0.859, 0.088], radius: 30 }, { role: "texture", rect: [0.88, 0.785, 0.017, 0.023], radius: 0 }, { role: "plate", rect: [0.07, 0.861, 0.859, 0.088], radius: 30 }, { role: "texture", rect: [0.09, 0.875, 0.112, 0.062], radius: 18 }, { role: "texture", rect: [0.88, 0.894, 0.017, 0.023], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 980], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.202, 0.017, 0.595, 0.79], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.304, rotation: 0, offerFontSize: 409, offerText: "20" }, elements: [{ role: "plate", rect: [0.304, 0.709, 0.392, 0.122], radius: 30 }, { role: "plate", rect: [0.173, 0, 0.655, 0.097] }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1102], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.217, 0.015, 0.555, 0.678], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.27, rotation: 0, offerFontSize: 409, offerText: "20" }, elements: [{ role: "plate", rect: [0.304, 0.606, 0.392, 0.109], radius: 30 }, { role: "photo-tile", rect: [0, 0.082, 1, 0.951], radius: 0 }, { role: "plate", rect: [0.225, 0, 0.55, 0.086] }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }] }, { campaign: "SC26_0049 Bump SUNNY20", fileKey: "rqMxssueYqWrXrksTN4Ie1", type: "bump", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer outline", "CTA"] }, signature: false, copy: { rect: [0.054, 0.216, 0.891, 0.742], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.274, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["offer outline"] }, signature: false, copy: { rect: [0.223, 0.187, 0.556, 0.33], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.249, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["offer outline"] }, signature: false, copy: { rect: [0.045, 0.175, 0.911, 0.339], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.199, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["offer outline"] }, signature: false, copy: { rect: [0.045, 0.208, 0.911, 0.251], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.151, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.012, 0.216, 0.979, 0.764], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.274, rotation: 0, offerFontSize: 341, offerText: "20" }, elements: [{ role: "plate", rect: [0.129, 0.663, 0.294, 0.115], radius: 26 }, { role: "plate", rect: [0, 0.928, 1, 0.072], radius: 0 }] }, { format: "email-body", size: [1200, 6915], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.01, 0.906, 0.98], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.047, rotation: 0, offerFontSize: 443, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.023], radius: 0 }, { role: "photo-tile", rect: [0, 0.023, 1, 0.222], radius: 0 }, { role: "plate", rect: [0.282, 0.128, 0.435, 0.019], radius: 33 }, { role: "plate", rect: [0, 0.245, 1, 0.029], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.25, 0.958, 0.02], radius: 0 }, { role: "texture", rect: [0, 0.274, 1, 0.218], radius: 0 }, { role: "plate", rect: [0, 0.493, 1, 0.036], radius: 0 }, { role: "plate", rect: [0.333, 0.503, 0.334, 0.016], radius: 25 }, { role: "plate", rect: [0, 0.529, 1, 0.029], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.533, 0.958, 0.02], radius: 0 }, { role: "texture", rect: [0, 0.558, 1, 0.376], radius: 0 }, { role: "photo-tile", rect: [0.04, 0.683, 0.439, 0.119], radius: 25 }, { role: "photo-tile", rect: [0.52, 0.683, 0.439, 0.119], radius: 25 }, { role: "photo-tile", rect: [0.04, 0.808, 0.439, 0.119], radius: 25 }] }, { format: "email-body", size: [1200, 4143], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.012, 0.017, 0.979, 0.967], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.051, rotation: 0, offerFontSize: 288, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.039], radius: 0 }, { role: "photo-tile", rect: [0, 0.039, 1, 0.185], radius: 0 }, { role: "plate", rect: [0.146, 0.161, 0.294, 0.021], radius: 22 }, { role: "plate", rect: [0, 0.21, 1, 0.013], radius: 0 }, { role: "plate", rect: [0, 0.224, 1, 0.048], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.231, 0.958, 0.034], radius: 0 }, { role: "texture", rect: [0, 0.272, 1, 0.556], radius: 0 }, { role: "plate", rect: [0, 0.828, 1, 0.06], radius: 0 }, { role: "plate", rect: [0.333, 0.845, 0.334, 0.027], radius: 25 }, { role: "texture", rect: [0, 0.889, 1, 0.111], radius: 0 }, { role: "texture", rect: [0.822, 0.9, 0.05, 0.014], radius: 0 }, { role: "texture", rect: [0.889, 0.9, 0.05, 0.014], radius: 0 }] }, { format: "email-body", size: [1200, 5336], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.023, 0.013, 0.955, 0.974], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.039, rotation: 0, offerFontSize: 288, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0, 0.03, 1, 0.15], radius: 0 }, { role: "plate", rect: [0, 0.17, 1, 0.01], radius: 0 }, { role: "plate", rect: [0, 0.03, 1, 0.01], radius: 0 }, { role: "plate", rect: [0.146, 0.129, 0.294, 0.017], radius: 22 }, { role: "plate", rect: [0, 0.18, 1, 0.037], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.186, 0.958, 0.026], radius: 0 }, { role: "texture", rect: [0, 0.218, 1, 0.283], radius: 0 }, { role: "plate", rect: [0, 0.501, 1, 0.047], radius: 0 }, { role: "plate", rect: [0.333, 0.514, 0.334, 0.021], radius: 25 }, { role: "plate", rect: [0, 0.548, 1, 0.037], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.553, 0.958, 0.026], radius: 0 }, { role: "texture", rect: [0, 0.585, 1, 0.329], radius: 0 }, { role: "photo-tile", rect: [0.052, 0.585, 0.432, 0.102], radius: 0 }] }, { format: "text-banner", size: [1418, 65], ground: { role: "accent-field", fill: "#F14222" }, copy: { rect: [0.012, 0.28, 0.979, 0.443], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.443, rotation: 0, offerFontSize: 42, offerText: "ENDS TODAY" }, elements: [] }, { format: "email-hero", size: [1200, 1537], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.069, 0.047, 0.859, 0.495], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 443, offerText: "20" }, elements: [{ role: "plate", rect: [0.282, 0.473, 0.435, 0.087], radius: 33 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 2597], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.084, 0.024, 0.844, 0.935], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.021, rotation: 0, offerFontSize: 58, offerText: "Camp & Hike" }, elements: [{ role: "photo-tile", rect: [0.04, 0.333, 0.439, 0.317], radius: 25 }, { role: "plate", rect: [0.147, 0.605, 0.226, 0.027], radius: 17 }, { role: "accent-field", rect: [0.139, 0.39, 0.242, 0.024], radius: 21 }, { role: "photo-tile", rect: [0.09, 0.437, 0.341, 0.157], radius: 0 }, { role: "photo-tile", rect: [0.52, 0.333, 0.439, 0.317], radius: 25 }, { role: "photo-tile", rect: [0.593, 0.442, 0.291, 0.134], radius: 0 }, { role: "plate", rect: [0.627, 0.605, 0.226, 0.027], radius: 17 }, { role: "photo-tile", rect: [0.04, 0.666, 0.439, 0.317], radius: 25 }, { role: "plate", rect: [0.147, 0.938, 0.226, 0.027], radius: 17 }, { role: "accent-field", rect: [0.139, 0.723, 0.242, 0.024], radius: 21 }, { role: "photo-tile", rect: [0.101, 0.767, 0.33, 0.152], radius: 0 }, { role: "photo-tile", rect: [0.52, 0.666, 0.439, 0.317], radius: 25 }, { role: "plate", rect: [0.627, 0.938, 0.226, 0.027], radius: 17 }, { role: "photo-tile", rect: [0.578, 0.788, 0.325, 0.101], radius: 0 }, { role: "photo-tile", rect: [0.04, 0, 0.439, 0.317], radius: 25 }, { role: "photo-tile", rect: [0.111, 0.114, 0.299, 0.138], radius: 0 }, { role: "plate", rect: [0.147, 0.272, 0.226, 0.027], radius: 17 }, { role: "accent-field", rect: [0.139, 0.057, 0.242, 0.024], radius: 21 }, { role: "photo-tile", rect: [0.52, 0, 0.439, 0.317], radius: 25 }, { role: "plate", rect: [0.627, 0.272, 0.226, 0.027], radius: 17 }, { role: "photo-tile", rect: [0.591, 0.114, 0.299, 0.138], radius: 0 }] }, { format: "email-hero", size: [1200, 767], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.012, 0.217, 0.979, 0.763], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.274, rotation: 0, offerFontSize: 288, offerText: "20" }, elements: [{ role: "plate", rect: [0.146, 0.663, 0.294, 0.115], radius: 22 }, { role: "plate", rect: [0, 0.928, 1, 0.072], radius: 0 }] }, { format: "email-body", size: [1200, 2305], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.227, 0.725, 0.773], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 9e-3, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 7e-3, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 7e-3, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.351, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.351, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.696, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.696, 0.396, 0.206], radius: 0 }] }, { format: "email-hero", size: [1200, 802], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.023, 0.022, 0.955, 0.958], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.262, rotation: 0, offerFontSize: 288, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0.931, 1, 0.069], radius: 0 }, { role: "plate", rect: [0, 0, 1, 0.069], radius: 0 }, { role: "plate", rect: [0.146, 0.658, 0.294, 0.11], radius: 22 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 1753], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.21, 0.243, 0.57, 0.669], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.016, rotation: 0, offerFontSize: 30, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.052, 0, 0.432, 0.311], radius: 0 }, { role: "texture", rect: [0.16, 0.087, 0.215, 0.102], radius: 0 }, { role: "plate", rect: [0.16, 0.23, 0.206, 0.039], radius: 15 }, { role: "photo-tile", rect: [0.052, 0.326, 0.432, 0.311], radius: 0 }, { role: "plate", rect: [0.16, 0.556, 0.206, 0.039], radius: 15 }, { role: "texture", rect: [0.132, 0.423, 0.271, 0.082], radius: 0 }, { role: "photo-tile", rect: [0.052, 0.653, 0.432, 0.311], radius: 0 }, { role: "texture", rect: [0.098, 0.78, 0.34, 0.042], radius: 0 }, { role: "plate", rect: [0.16, 0.883, 0.206, 0.039], radius: 15 }, { role: "photo-tile", rect: [0.516, 0, 0.432, 0.311], radius: 0 }, { role: "texture", rect: [0.607, 0.102, 0.25, 0.094], radius: 0 }, { role: "plate", rect: [0.624, 0.23, 0.206, 0.039], radius: 15 }, { role: "photo-tile", rect: [0.516, 0.326, 0.432, 0.311], radius: 0 }, { role: "texture", rect: [0.615, 0.403, 0.233, 0.122], radius: 0 }, { role: "plate", rect: [0.624, 0.556, 0.206, 0.039], radius: 15 }, { role: "photo-tile", rect: [0.516, 0.653, 0.432, 0.311], radius: 0 }, { role: "plate", rect: [0.624, 0.883, 0.206, 0.039], radius: 15 }, { role: "texture", rect: [0.571, 0.784, 0.322, 0.033], radius: 0 }] }] }, { campaign: "SC26_0038 Wk20 Bump CAMPFIRE20", fileKey: "KTT9L7vtH7mLULJN8ZMNPW", type: "bump", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.089, 0.26, 0.46, 0.606], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.323, rotation: 0, side: "left" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.219, 0.197, 0.684, 0.779], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.247, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.141, 0.211, 0.762, 0.751], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.253, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.135, 0.219, 0.769, 0.559], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.181, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }] }, { campaign: "SC26_0034 Wk17-18 Bump SUMMER20", fileKey: "PLM9RJQarq8Js0LBWWL2p1", type: "bump", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.472, 0.211, 0.46, 0.614], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.323, rotation: 0, side: "right" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.261, 0.182, 0.642, 0.794], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.216, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.226, 0.161, 0.677, 0.811], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.198, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.162, 0.215, 0.742, 0.315], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.168, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }] }, { campaign: "SC26_0026 Wk13-14 Bump TRAILTEC", fileKey: "wk6QrjZ0ysgEJZy0cjnYcZ", type: "bump", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: true, copy: { rect: [0.531, 0.179, 0.434, 0.676], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.307, rotation: 0, side: "right" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }, { role: "accent-field", rect: [0.467, 0.192, 0.533, 0.645] }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: true, copy: { rect: [0.253, 0.074, 0.513, 0.429], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.232, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }, { role: "accent-field", rect: [0.358, 0.839, 0.284, 0.161] }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: true, copy: { rect: [0.219, 0.085, 0.584, 0.391], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.212, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }, { role: "accent-field", rect: [0.358, 0.867, 0.284, 0.133] }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.156, 0.157, 0.711, 0.334], align: "left", tone: "cream", register: "display", offerLines: 3, capHeight: 0.181, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.389, 0.404, 0.223, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Extra 20% Off Select Styles" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.24, 0.198, 0.523, 0.647], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Extra 20% Off Select Styles" }, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.353, 0.404, 0.294, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra 20% Off Sele" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.114, 0.198, 0.775, 0.647], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra 20% Off Sele" }, elements: [] }, { format: "email-body", size: [1200, 3871], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.018, 0.906, 0.965], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.049, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.041], radius: 0 }, { role: "photo-tile", rect: [0, 0.041, 1, 0.31], radius: 0 }, { role: "plate", rect: [0.304, 0.303, 0.392, 0.031], radius: 30 }, { role: "texture", rect: [0, 0.351, 1, 0.53], radius: 0 }, { role: "plate", rect: [0.311, 0.838, 0.378, 0.031], radius: 30 }, { role: "texture", rect: [0, 0.881, 1, 0.119], radius: 0 }, { role: "texture", rect: [0.822, 0.893, 0.05, 0.015], radius: 0 }, { role: "texture", rect: [0.889, 0.893, 0.05, 0.015], radius: 0 }] }, { format: "email-body", size: [1200, 5108], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.014, 0.906, 0.973], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.037, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.031], radius: 0 }, { role: "photo-tile", rect: [0, 0.016, 1, 0.486], radius: 0 }, { role: "photo-tile", rect: [0.164, 0.041, 0.672, 0.019], radius: 0 }, { role: "plate", rect: [0.304, 0.161, 0.392, 0.023], radius: 30 }, { role: "plate", rect: [0.053, 0.289, 0.893, 0.034], radius: 25 }, { role: "plate", rect: [0.053, 0.369, 0.893, 0.034], radius: 25 }, { role: "plate", rect: [0.053, 0.409, 0.893, 0.034], radius: 25 }, { role: "plate", rect: [0.053, 0.449, 0.893, 0.034], radius: 25 }, { role: "plate", rect: [0.053, 0.329, 0.893, 0.034], radius: 25 }, { role: "texture", rect: [0, 0.503, 1, 0.407], radius: 0 }, { role: "plate", rect: [0.311, 0.872, 0.378, 0.023], radius: 30 }, { role: "plate", rect: [0, 0.91, 1, 0.09], radius: 0 }, { role: "texture", rect: [0.822, 0.919, 0.05, 0.012], radius: 0 }, { role: "texture", rect: [0.889, 0.919, 0.05, 0.012], radius: 0 }] }, { format: "email-body", size: [1200, 5961], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.012, 0.906, 0.977], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.032, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.027], radius: 0 }, { role: "photo-tile", rect: [0, 0.027, 1, 0.235], radius: 0 }, { role: "photo-tile", rect: [0.276, 0.038, 0.45, 0.017], radius: 0 }, { role: "plate", rect: [0.304, 0.229, 0.392, 0.02], radius: 30 }, { role: "photo-tile", rect: [0, 0.262, 1, 0.025], radius: 0 }, { role: "texture", rect: [0, 0.287, 1, 0.336], radius: 0 }, { role: "plate", rect: [0.302, 0.6, 0.397, 0.019], radius: 25 }, { role: "texture", rect: [0, 0.623, 1, 0.132], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.632, 0.396, 0.119], radius: 20 }, { role: "photo-tile", rect: [0.146, 0.652, 0.271, 0.01], radius: 0 }, { role: "photo-tile", rect: [0.144, 0.669, 0.275, 0.056], radius: 0 }, { role: "plate", rect: [0.183, 0.731, 0.196, 0.012], radius: 15 }, { role: "photo-tile", rect: [0.521, 0.632, 0.396, 0.119], radius: 20 }, { role: "photo-tile", rect: [0.583, 0.652, 0.271, 0.01], radius: 0 }] }, { format: "email-body", size: [1200, 4988], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.014, 0.906, 0.973], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.035, rotation: 0, offerFontSize: 208, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.032], radius: 0 }, { role: "photo-tile", rect: [0, 0.032, 1, 0.269], radius: 0 }, { role: "plate", rect: [0.304, 0.261, 0.392, 0.024], radius: 30 }, { role: "plate", rect: [0, 0.301, 1, 0.028], radius: 0 }, { role: "texture", rect: [0, 0.329, 1, 0.158], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.339, 0.396, 0.143], radius: 20 }, { role: "photo-tile", rect: [0.146, 0.363, 0.271, 0.012], radius: 0 }, { role: "photo-tile", rect: [0.144, 0.383, 0.275, 0.066], radius: 0 }, { role: "plate", rect: [0.183, 0.458, 0.196, 0.014], radius: 15 }, { role: "photo-tile", rect: [0.521, 0.339, 0.396, 0.143], radius: 20 }, { role: "photo-tile", rect: [0.583, 0.363, 0.271, 0.012], radius: 0 }, { role: "photo-tile", rect: [0.581, 0.383, 0.275, 0.066], radius: 0 }, { role: "plate", rect: [0.621, 0.458, 0.196, 0.014], radius: 15 }, { role: "texture", rect: [0, 0.486, 1, 0.163], radius: 0 }] }, { format: "email-body", size: [1200, 5934], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.012, 0.911, 0.977], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.037, rotation: 0, offerFontSize: 258, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.027], radius: 0 }, { role: "photo-tile", rect: [0, 0.027, 1, 0.16], radius: 0 }, { role: "plate", rect: [0.558, 0.151, 0.392, 0.02], radius: 30 }, { role: "accent-field", rect: [0.471, 0.04, 0.588, 0.014], radius: 31 }, { role: "texture", rect: [0, 0.187, 1, 0.338], radius: 0 }, { role: "plate", rect: [0.311, 0.494, 0.378, 0.02], radius: 30 }, { role: "plate", rect: [0, 0.525, 1, 0.092], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.534, 0.833, 0.078], radius: 20 }, { role: "photo-tile", rect: [0.125, 0.542, 0.333, 0.061], radius: 20 }, { role: "plate", rect: [0, 0.617, 1, 0.089], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.623, 0.833, 0.078], radius: 20 }, { role: "photo-tile", rect: [0.525, 0.631, 0.333, 0.061], radius: 20 }, { role: "plate", rect: [0, 0.706, 1, 0.089], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.712, 0.833, 0.078], radius: 20 }] }, { format: "text-banner-mobile", size: [380, 95], ground: { role: "accent-field", fill: "#F14222" }, copy: { rect: [0.211, 0.298, 0.583, 0.495], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.495, rotation: 0, offerFontSize: 50, offerText: "Shop Now" }, elements: [] }, { format: "text-banner", size: [1400, 76], copy: { rect: [0.018, 0.401, 0.888, 0.2], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.154, rotation: 0, offerFontSize: 16, offerText: "New Steals" }, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#425E6F" }, copy: { rect: [0.531, 0.179, 0.434, 0.676], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.307, rotation: 0, offerFontSize: 329, offerText: "20" }, elements: [{ role: "accent-field", rect: [0.541, 0.307, 0.412, 0.415], radius: 0 }, { role: "plate", rect: [0.607, 0.772, 0.268, 0.105], radius: 23 }, { role: "photo-tile", rect: [0.508, 0.149, 0.464, 0.102], radius: 0 }] }, { format: "text-banner-mobile", size: [380, 95], ground: { role: "accent-field", fill: "#F14222" }, copy: { rect: [0.211, 0.298, 0.583, 0.495], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.495, rotation: 0, offerFontSize: 50, offerText: "Shop Now" }, elements: [] }, { format: "text-banner", size: [1400, 87], copy: { rect: [1e-3, 0.119, 0.243, 0.707], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.303, rotation: 0, offerFontSize: 28, offerText: "Save By Category" }, elements: [] }, { format: "text-banner", size: [1400, 97], copy: { rect: [1e-3, 0.101, 0.201, 0.629], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.212, rotation: 0, offerFontSize: 28, offerText: "Season\u2019s Best Steals" }, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.12, 0.05, 0.765, 0.873], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.157, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.304, 0.843, 0.392, 0.1], radius: 30 }] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, copy: { rect: [0.12, 0.05, 0.765, 0.346], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.157, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [] }, { format: "email-body", size: [1200, 2050], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.138, 0.045, 0.725, 0.914], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.041, rotation: 0, offerFontSize: 90, offerText: "Your Top Picks" }, elements: [{ role: "photo-tile", rect: [0.083, 0.141, 0.396, 0.232], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.141, 0.396, 0.232], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.529, 0.396, 0.232], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.529, 0.396, 0.232], radius: 0 }, { role: "plate", rect: [0.311, 0.919, 0.378, 0.059], radius: 30 }] }, { format: "email-body", size: [1200, 2408], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.12, 0.032, 0.765, 0.901], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.078, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [{ role: "photo-tile", rect: [0.164, 0.021, 0.672, 0.041], radius: 0 }, { role: "plate", rect: [0.304, 0.276, 0.392, 0.05], radius: 30 }, { role: "plate", rect: [0.053, 0.546, 0.893, 0.072], radius: 25 }, { role: "plate", rect: [0.053, 0.716, 0.893, 0.072], radius: 25 }, { role: "plate", rect: [0.053, 0.801, 0.893, 0.072], radius: 25 }, { role: "plate", rect: [0.053, 0.887, 0.893, 0.072], radius: 25 }, { role: "plate", rect: [0.053, 0.631, 0.893, 0.072], radius: 25 }] }, { format: "email-body", size: [1200, 2484], ground: { role: "photo-bleed" }, copy: { rect: [0.12, 0.106, 0.765, 0.17], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.076, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [] }, { format: "email-body", size: [1200, 2079], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.138, 0.058, 0.725, 0.888], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.041, rotation: 0, offerFontSize: 90, offerText: "Your Top Sale Picks" }, elements: [{ role: "photo-tile", rect: [0.083, 0.139, 0.396, 0.228], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.139, 0.396, 0.228], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.521, 0.396, 0.228], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.521, 0.396, 0.228], radius: 0 }, { role: "plate", rect: [0.311, 0.906, 0.378, 0.058], radius: 30 }] }, { format: "email-hero", size: [1200, 1401], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.12, 0.065, 0.765, 0.864], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.135, rotation: 0, offerFontSize: 222, offerText: "20% OFF" }, elements: [{ role: "photo-tile", rect: [0.276, 0.047, 0.45, 0.071], radius: 0 }, { role: "plate", rect: [0.304, 0.861, 0.392, 0.086], radius: 30 }] }, { format: "logo-strip", size: [1200, 151], ground: { role: "photo-bleed" }, copy: { rect: [0.28, 0.698, 0.109, 0.124], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.124, rotation: 0, offerFontSize: 20, offerText: "Past season styles" }, elements: [{ role: "texture", rect: [0.044, 0.294, 0.117, 0.409], radius: 0 }, { role: "texture", rect: [0.513, 0.245, 0.091, 0.502], radius: 0 }, { role: "texture", rect: [0.833, 0.233, 0.012, 0.102], radius: 0 }, { role: "texture", rect: [0.885, 0.233, 0.011, 0.102], radius: 0 }, { role: "texture", rect: [0.902, 0.233, 0.01, 0.102], radius: 0 }, { role: "texture", rect: [0.916, 0.233, 0.012, 0.102], radius: 0 }] }, { format: "email-body", size: [1200, 2005], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.138, 0.036, 0.725, 0.936], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.042, rotation: 0, offerFontSize: 90, offerText: "Your Top Picks" }, elements: [{ role: "photo-tile", rect: [0.083, 0.134, 0.396, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.134, 0.396, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.531, 0.396, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.531, 0.396, 0.237], radius: 0 }, { role: "plate", rect: [0.302, 0.93, 0.397, 0.056], radius: 25 }] }, { format: "email-hero", size: [1200, 786], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.166, 0.124, 0.694, 0.757], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.056, rotation: 0, offerFontSize: 47, offerText: "Men\u2019s Apparel" }, elements: [{ role: "photo-tile", rect: [0.083, 0.064, 0.396, 0.905], radius: 20 }, { role: "photo-tile", rect: [0.146, 0.218, 0.271, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.144, 0.345, 0.275, 0.421], radius: 0 }, { role: "plate", rect: [0.183, 0.817, 0.196, 0.088], radius: 15 }, { role: "photo-tile", rect: [0.521, 0.064, 0.396, 0.905], radius: 20 }, { role: "photo-tile", rect: [0.583, 0.218, 0.271, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.581, 0.345, 0.275, 0.421], radius: 0 }, { role: "plate", rect: [0.621, 0.817, 0.196, 0.088], radius: 15 }] }, { format: "email-hero", size: [1200, 811], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.178, 0.09, 0.647, 0.734], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 47, offerText: "Camp Gear" }, elements: [{ role: "photo-tile", rect: [0.083, 0.031, 0.396, 0.877], radius: 20 }, { role: "photo-tile", rect: [0.146, 0.18, 0.271, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.144, 0.303, 0.275, 0.408], radius: 0 }, { role: "plate", rect: [0.183, 0.761, 0.196, 0.085], radius: 15 }, { role: "photo-tile", rect: [0.521, 0.031, 0.396, 0.877], radius: 20 }, { role: "photo-tile", rect: [0.583, 0.18, 0.271, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.581, 0.303, 0.275, 0.408], radius: 0 }, { role: "plate", rect: [0.621, 0.761, 0.196, 0.085], radius: 15 }] }, { format: "email-hero", size: [1200, 1340], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.146, 0.511, 0.714, 0.412], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.131, rotation: 0, offerFontSize: 208, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.304, 0.851, 0.392, 0.09], radius: 30 }] }, { format: "email-hero", size: [1200, 786], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.177, 0.124, 0.673, 0.757], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.043, rotation: 0, offerFontSize: 47, offerText: "Men\u2019s Fleece" }, elements: [{ role: "photo-tile", rect: [0.083, 0.064, 0.396, 0.905], radius: 20 }, { role: "photo-tile", rect: [0.146, 0.218, 0.271, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.144, 0.345, 0.275, 0.421], radius: 0 }, { role: "plate", rect: [0.183, 0.817, 0.196, 0.088], radius: 15 }, { role: "photo-tile", rect: [0.521, 0.064, 0.396, 0.905], radius: 20 }, { role: "photo-tile", rect: [0.583, 0.218, 0.271, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.581, 0.345, 0.275, 0.421], radius: 0 }, { role: "plate", rect: [0.621, 0.817, 0.196, 0.088], radius: 15 }] }, { format: "email-hero", size: [1200, 811], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.178, 0.09, 0.647, 0.734], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.054, rotation: 0, offerFontSize: 47, offerText: "Bike Apparel" }, elements: [{ role: "photo-tile", rect: [0.083, 0.031, 0.396, 0.877], radius: 20 }, { role: "photo-tile", rect: [0.146, 0.18, 0.271, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.144, 0.303, 0.275, 0.408], radius: 0 }, { role: "plate", rect: [0.183, 0.761, 0.196, 0.085], radius: 15 }, { role: "photo-tile", rect: [0.521, 0.031, 0.396, 0.877], radius: 20 }, { role: "photo-tile", rect: [0.583, 0.18, 0.271, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.581, 0.303, 0.275, 0.408], radius: 0 }, { role: "plate", rect: [0.621, 0.761, 0.196, 0.085], radius: 15 }] }, { format: "email-hero", size: [1200, 585], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.603, 0.303, 0.21, 0.435], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.04, rotation: 0, offerFontSize: 34, offerText: "Extra 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.083, 0.128, 0.833, 0.786], radius: 20 }, { role: "photo-tile", rect: [0.125, 0.214, 0.333, 0.615], radius: 20 }, { role: "photo-tile", rect: [0.571, 0.273, 0.271, 0.103], radius: 0 }, { role: "plate", rect: [0.608, 0.652, 0.196, 0.118], radius: 15 }] }, { format: "email-hero", size: [1200, 585], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.173, 0.23, 0.21, 0.497], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.04, rotation: 0, offerFontSize: 34, offerText: "Extra 20% OFF" }, elements: [{ role: "photo-tile", rect: [0.083, 0.085, 0.833, 0.786], radius: 20 }, { role: "photo-tile", rect: [0.142, 0.199, 0.271, 0.103], radius: 0 }, { role: "texture", rect: [0.165, 0.37, 0.224, 0.202], radius: 0 }, { role: "plate", rect: [0.179, 0.64, 0.196, 0.118], radius: 15 }, { role: "photo-tile", rect: [0.525, 0.171, 0.333, 0.615], radius: 20 }] }, { format: "email-hero", size: [1200, 951], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.5, 0.105, 0.466, 0.772], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.23, rotation: 0, offerFontSize: 258, offerText: "20" }, elements: [{ role: "plate", rect: [0.558, 0.776, 0.392, 0.126], radius: 30 }, { role: "accent-field", rect: [0.471, 0.083, 0.588, 0.088], radius: 31 }] }, { format: "email-body", size: [1200, 2005], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.138, 0.054, 0.725, 0.896], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.042, rotation: 0, offerFontSize: 90, offerText: "Your Top Deals" }, elements: [{ role: "photo-tile", rect: [0.083, 0.113, 0.396, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.113, 0.396, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.51, 0.396, 0.237], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.51, 0.396, 0.237], radius: 0 }, { role: "plate", rect: [0.311, 0.909, 0.378, 0.06], radius: 30 }] }, { format: "email-hero", size: [1200, 545], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.57, 0.233, 0.271, 0.561], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.207, rotation: 0, offerFontSize: 70, offerText: "WoMen\u2019s Apparel" }, elements: [{ role: "photo-tile", rect: [0.083, 0.092, 0.833, 0.844], radius: 20 }, { role: "photo-tile", rect: [0.125, 0.183, 0.333, 0.661], radius: 20 }, { role: "photo-tile", rect: [0.571, 0.2, 0.271, 0.11], radius: 0 }, { role: "plate", rect: [0.608, 0.701, 0.196, 0.127], radius: 15 }] }, { format: "email-hero", size: [1200, 530], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.143, 0.211, 0.267, 0.577], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.229, rotation: 0, offerFontSize: 75, offerText: "Men\u2019s Apparel" }, elements: [{ role: "photo-tile", rect: [0.083, 0.066, 0.833, 0.868], radius: 20 }, { role: "photo-tile", rect: [0.142, 0.177, 0.271, 0.113], radius: 0 }, { role: "plate", rect: [0.179, 0.692, 0.196, 0.13], radius: 15 }, { role: "photo-tile", rect: [0.525, 0.16, 0.333, 0.679], radius: 20 }] }, { format: "email-hero", size: [1200, 530], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.603, 0.211, 0.21, 0.577], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.221, rotation: 0, offerFontSize: 72, offerText: "Camp\nGear" }, elements: [{ role: "photo-tile", rect: [0.083, 0.066, 0.833, 0.868], radius: 20 }, { role: "photo-tile", rect: [0.125, 0.16, 0.333, 0.679], radius: 20 }, { role: "photo-tile", rect: [0.571, 0.177, 0.271, 0.113], radius: 0 }, { role: "plate", rect: [0.608, 0.692, 0.196, 0.13], radius: 15 }] }, { format: "email-hero", size: [1200, 570], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.173, 0.196, 0.21, 0.536], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.213, rotation: 0, offerFontSize: 75, offerText: "Bike\nGear" }, elements: [{ role: "photo-tile", rect: [0.083, 0.061, 0.833, 0.807], radius: 20 }, { role: "photo-tile", rect: [0.142, 0.165, 0.271, 0.105], radius: 0 }, { role: "plate", rect: [0.179, 0.644, 0.196, 0.121], radius: 15 }, { role: "photo-tile", rect: [0.525, 0.149, 0.333, 0.632], radius: 20 }] }] }, { campaign: "SC26_0047 Winter in July Flash Sale", fileKey: "VdmoALUj2YfzfYRuBOJO61", type: "flash-sale", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: false, copy: { rect: [0.349, 0.226, 0.599, 0.543], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.141, rotation: 0, side: "right" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#D79503", roles: ["decorative marks"] }, signature: true, copy: { rect: [0.175, 0.25, 0.784, 0.712], align: "centre", tone: "cream", register: "display", offerLines: 1, capHeight: 0.118, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#D79503", roles: ["decorative marks"] }, signature: true, copy: { rect: [0.165, 0.206, 0.786, 0.763], align: "centre", tone: "cream", register: "display", offerLines: 1, capHeight: 0.094, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#D79503", roles: ["decorative marks"] }, signature: false, copy: { rect: [0.077, 0.22, 0.873, 0.185], align: "centre", tone: "cream", register: "display", offerLines: 1, capHeight: 0.069, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "accent-field", fill: "#F14222" }, accent: { hue: "#F14222", roles: ["field"] }, signature: false, copy: { rect: [0.391, 0.387, 0.218, 0.226], align: "centre", tone: "cream", register: "display", offerLines: 2, capHeight: 0.226, rotation: 0 }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.156, 0.241, 0.688, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Snowboard\nBindings" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.125, 0.387, 0.752, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Snowboards" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.134, 0.387, 0.737, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s Fleece" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.17, 0.241, 0.664, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s\nOuterwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.035, 0.387, 0.926, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s Fleece" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.17, 0.241, 0.664, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s\nOuterwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.124, 0.241, 0.759, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s Winter\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.201, 0.241, 0.599, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Ski Boots & Bindings" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.025, 0.241, 0.949, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s Winter\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.156, 0.241, 0.688, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Snowboard\nBoots" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.254, 0.387, 0.492, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Goggles" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.249, 0.239, 0.502, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Beanies\n& Gloves" }, elements: [] }, { format: "pdp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.455], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.056, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.075, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.486], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "pdp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.455], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.056, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.075, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.486], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 2.374, 3.967], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.057], radius: 0 }, { role: "plate", rect: [0.044, 0.012, 0.923, 0.094], radius: 0 }, { role: "plate", rect: [0.044, 0.106, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.17, 0.923, 0.981], radius: 0 }, { role: "plate", rect: [0.044, 1.151, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.24, 0.923, 0.501], radius: 0 }, { role: "texture", rect: [0.044, 1.742, 0.923, 2.038], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.967], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.057], radius: 0 }, { role: "plate", rect: [0.044, 0.012, 0.923, 0.094], radius: 0 }, { role: "plate", rect: [0.044, 0.106, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.17, 0.923, 0.981], radius: 0 }, { role: "plate", rect: [0.044, 1.151, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.24, 0.923, 0.501], radius: 0 }, { role: "texture", rect: [0.044, 1.742, 0.923, 2.038], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "pdp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "plp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.364, 0.226, 0.584, 0.543], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.141, rotation: 0, offerFontSize: 189, offerText: "75 % OFF" }, elements: [{ role: "photo-bleed", rect: [-0.849, -0.527, 1.916, 2.001], radius: 0 }, { role: "plate", rect: [0.655, 0.677, 0.294, 0.115], radius: 26 }, { role: "texture", rect: [0.487, 0.339, 0.022, 0.076], radius: 0 }, { role: "texture", rect: [0.927, 0.339, 0.022, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.641, 0.208, 0.308, 0.087], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.195, 0.25, 0.764, 0.712], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.118, rotation: 0, offerFontSize: 186, offerText: "75 % OFF" }, elements: [{ role: "photo-tile", rect: [0, 0.895, 1, 0.105], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.097, 0.22, 0.852, 0.185], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.069, rotation: 0, offerFontSize: 195, offerText: "75 % OFF" }, elements: [{ role: "texture", rect: [0.485, 0.157, 0.015, 0.01], radius: 0 }, { role: "texture", rect: [0.501, 0.159, 0.012, 8e-3], radius: 0 }, { role: "texture", rect: [0.525, 0.155, 0.014, 0.011], radius: 0 }, { role: "texture", rect: [0.55, 0.159, 0.013, 8e-3], radius: 0 }, { role: "texture", rect: [0.563, 0.159, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.579, 0.159, 0.015, 7e-3], radius: 0 }, { role: "texture", rect: [0.603, 0.159, 0.01, 7e-3], radius: 0 }, { role: "texture", rect: [0.613, 0.159, 0.014, 0.011], radius: 0 }, { role: "texture", rect: [0.513, 0.159, 0.011, 8e-3], radius: 0 }, { role: "texture", rect: [0.538, 0.159, 0.011, 8e-3], radius: 0 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.391, 0.387, 0.218, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Skis" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.156, 0.241, 0.688, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Snowboard\nBindings" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.125, 0.387, 0.752, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Snowboards" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.134, 0.387, 0.737, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s Fleece" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.17, 0.241, 0.664, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s\nOuterwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.035, 0.387, 0.926, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s Fleece" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.17, 0.241, 0.664, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s\nOuterwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.124, 0.241, 0.759, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s Winter\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.201, 0.241, 0.599, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Ski Boots & Bindings" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.025, 0.241, 0.949, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s Winter\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.156, 0.241, 0.688, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Snowboard\nBoots" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.254, 0.387, 0.492, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Goggles" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.249, 0.239, 0.502, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Beanies\n& Gloves" }, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.364, 0.227, 0.584, 0.65], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.141, rotation: 0, offerFontSize: 186, offerText: "70 % OFF" }, elements: [{ role: "plate", rect: [0.655, 0.786, 0.294, 0.115], radius: 26 }, { role: "texture", rect: [0.487, 0.339, 0.022, 0.076], radius: 0 }, { role: "texture", rect: [0.927, 0.339, 0.022, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.641, 0.21, 0.308, 0.087], radius: 0 }] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.347, 0.404, 0.306, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "3 Days Only: Up To 70% Off Sit" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.141, 0.198, 0.717, 0.647], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "3 Days Only: Up To 70% Off Sit" }, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.349, 0.404, 0.302, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Up To 70% Off Site" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.149, 0.198, 0.703, 0.647], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Up To 70% Off Site" }, elements: [] }, { format: "logo-strip", size: [768, 1028], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "logo-strip", size: [1080, 978], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "logo-strip", size: [1080, 717], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "email-body", size: [1200, 5397], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.08, 0.014, 0.848, 0.956], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.02, rotation: 0, offerFontSize: 161, offerText: "70 % OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.191], radius: 0 }, { role: "plate", rect: [0.304, 0.153, 0.392, 0.022], radius: 30 }, { role: "photo-tile", rect: [0, 0.191, 1, 0.023], radius: 0 }, { role: "plate", rect: [0, 0.487, 1, 0.035], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.531, 0.362, 0.082], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.531, 0.362, 0.082], radius: 0 }, { role: "plate", rect: [0, 0.714, 1, 0.05], radius: 0 }, { role: "plate", rect: [0.311, 0.723, 0.378, 0.022], radius: 30 }, { role: "texture", rect: [0, 0.791, 1, 0.107], radius: 0 }, { role: "photo-tile", rect: [0.034, 0.898, 0.932, 0.092], radius: 23 }, { role: "texture", rect: [0, 0.89, 1, 0.107], radius: 0 }, { role: "plate", rect: [0, 0.764, 1, 0.035], radius: 0 }, { role: "texture", rect: [0, 0.214, 1, 0.273], radius: 0 }, { role: "plate", rect: [0.053, 0.252, 0.893, 0.032], radius: 25 }] }, { format: "email-body", size: [1200, 4096], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.08, 0.02, 0.848, 0.944], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.031, rotation: 0, offerFontSize: 186, offerText: "70 % OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.316], radius: 0 }, { role: "plate", rect: [0.304, 0.119, 0.392, 0.029], radius: 30 }, { role: "photo-tile", rect: [0, 0.285, 1, 0.031], radius: 0 }, { role: "plate", rect: [0, 0.316, 1, 0.057], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.385, 0.362, 0.108], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.385, 0.362, 0.108], radius: 0 }, { role: "plate", rect: [0, 0.626, 1, 0.066], radius: 0 }, { role: "plate", rect: [0.311, 0.638, 0.378, 0.029], radius: 30 }, { role: "texture", rect: [0, 0.728, 1, 0.141], radius: 0 }, { role: "photo-tile", rect: [0.034, 0.869, 0.932, 0.121], radius: 23 }, { role: "texture", rect: [0, 0.859, 1, 0.141], radius: 0 }, { role: "plate", rect: [0, 0.692, 1, 0.046], radius: 0 }] }, { format: "email-body", size: [1200, 3391], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.08, 0.053, 0.848, 0.904], align: "left", tone: "cream", toneHex: "#F5EBDF", register: "display", offerLines: 1, capHeight: 0.035, rotation: 0, offerFontSize: 175, offerText: "70 % OFF" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.615], radius: 0 }, { role: "photo-tile", rect: [-0.017, 0, 1.2, 0.686], radius: 0 }, { role: "photo-tile", rect: [0.124, 0.14, 0.751, 0.265], radius: 25 }, { role: "photo-tile", rect: [0.083, -0.014, 0.834, 0.557], radius: 25 }, { role: "photo-tile", rect: [0.15, 0.17, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.265, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.312, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.36, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.217, 0.702, 0.04], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.407, 0.702, 0.04], radius: 20 }, { role: "plate", rect: [0.273, 0.525, 0.455, 0.035], radius: 30 }, { role: "photo-tile", rect: [0, 0.578, 1, 0.037], radius: 0 }, { role: "texture", rect: [0, 0.671, 1, 0.171], radius: 0 }, { role: "photo-tile", rect: [0.034, 0.842, 0.932, 0.146], radius: 23 }] }, { format: "email-hero", size: [1200, 1700], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1029], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.183, 0.071, 0.595, 0.823], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.107, rotation: 0, offerFontSize: 161, offerText: "70 % OFF" }, elements: [{ role: "plate", rect: [0.304, 0.801, 0.392, 0.117], radius: 30 }, { role: "texture", rect: [0.264, 0.156, 0.023, 0.058], radius: 0 }, { role: "texture", rect: [0.714, 0.156, 0.023, 0.058], radius: 0 }, { role: "photo-tile", rect: [0.343, 0.057, 0.315, 0.066], radius: 0 }] }, { format: "compact-mobile", size: [378, 68], ground: { role: "photo-bleed" }, copy: { rect: [0.074, 0.204, 0.853, 0.594], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.594, rotation: 0, offerFontSize: 57, offerText: "3 DAYS ONLY" }, elements: [] }, { format: "email-hero", size: [1200, 1475], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.236, 0.048, 0.527, 0.872], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.065, rotation: 0, offerFontSize: 104, offerText: "Top Categories" }, elements: [{ role: "accent-field", rect: [0.053, 0.139, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.876, 0.182, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.417, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.081, 0.435, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.876, 0.46, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.556, 0.893, 0.117], radius: 25 }, { role: "photo-tile", rect: [0.081, 0.574, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.876, 0.599, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.695, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.08, 0.713, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.875, 0.738, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.278, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.875, 0.321, 0.023, 0.031], radius: 0 }, { role: "accent-field", rect: [0.053, 0.834, 0.893, 0.117], radius: 25 }, { role: "texture", rect: [0.08, 0.852, 0.154, 0.083], radius: 25 }, { role: "texture", rect: [0.875, 0.877, 0.023, 0.031], radius: 0 }] }, { format: "email-hero", size: [1200, 1295], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.143, 0.063, 0.686, 0.386], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.098, rotation: 0, offerFontSize: 186, offerText: "70 % OFF" }, elements: [{ role: "plate", rect: [0.304, 0.376, 0.392, 0.093], radius: 30 }, { role: "texture", rect: [0.227, 0.141, 0.026, 0.053], radius: 0 }, { role: "texture", rect: [0.746, 0.141, 0.026, 0.053], radius: 0 }, { role: "photo-tile", rect: [0.322, 0.051, 0.363, 0.061], radius: 0 }, { role: "photo-tile", rect: [0, 0.903, 1, 0.097], radius: 0 }, { role: "texture", rect: [0.12, 0.928, 0.124, 0.054], radius: 0 }] }, { format: "email-body", size: [1200, 2087], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.176, 0.086, 0.646, 0.813], align: "left", tone: "cream", toneHex: "#F5EBDF", register: "display", offerLines: 1, capHeight: 0.057, rotation: 0, offerFontSize: 175, offerText: "70 % OFF" }, elements: [{ role: "photo-tile", rect: [0.124, 0.228, 0.751, 0.43], radius: 25 }, { role: "photo-tile", rect: [0.083, -0.023, 0.834, 0.906], radius: 25 }, { role: "texture", rect: [0.196, 0.128, 0.61, 0.111], radius: 0 }, { role: "photo-tile", rect: [0.15, 0.276, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.43, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.507, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.585, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.353, 0.702, 0.065], radius: 20 }, { role: "photo-tile", rect: [0.15, 0.662, 0.702, 0.065], radius: 20 }, { role: "plate", rect: [0.273, 0.853, 0.455, 0.057], radius: 30 }, { role: "photo-tile", rect: [0, 0.94, 1, 0.06], radius: 0 }, { role: "texture", rect: [0.037, 0.963, 0.247, 0.016], radius: 0 }] }] }, { campaign: "SC26_0027 Memorial Day Sale", fileKey: "gOhu9frAjOIQhkTU2sKFKW", type: "named-sale", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["code plate outline"] }, signature: true, copy: { rect: [0.031, 0.593, 0.75, 0.363], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.116, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 9 }, { role: "accent-field", rect: [0.583, 0.683, 0.238, 0.199], radius: 9 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["code plate outline"] }, signature: true, copy: { rect: [0.053, 0.652, 0.904, 0.311], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.089, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 10.1 }, { role: "accent-field", rect: [0.564, 0.699, 0.436, 0.218], radius: 10.1 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["code plate outline"] }, signature: true, copy: { rect: [0.053, 0.705, 0.904, 0.249], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.071, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 10.1 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["code plate outline"] }, signature: true, copy: { rect: [0.053, 0.677, 0.904, 0.175], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.05, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 10.1 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "texture", fill: "#F5EBDF" }, signature: false, copy: { rect: [0.238, 0.241, 0.523, 0.519], align: "centre", tone: "cream", register: "display", offerLines: 2, capHeight: 0.519, rotation: 0 }, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#0F1811" }, signature: false, copy: { rect: [0.031, 0.013, 0.956, 0.942], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.116, rotation: 0, offerFontSize: 111, offerText: "MEMORIAL DAY SALE" }, elements: [{ role: "accent-field", rect: [0.623, 0.745, 0.159, 0.074], radius: 0 }, { role: "accent-field", rect: [0.736, 0.884, 0.219, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.035, 0.566, 0.364, 0.128], radius: 9 }, { role: "texture", rect: [0.284, 0.891, 0.02, 0.051], radius: 0 }, { role: "texture", rect: [0.75, 0.892, 0.08, 0.055], radius: 0 }, { role: "texture", rect: [0.635, 0.872, 9e-3, 0.02], radius: 0 }, { role: "texture", rect: [0.61, 0.879, 0.013, 0.021], radius: 0 }, { role: "texture", rect: [0.626, 0.873, 8e-3, 0.021], radius: 0 }, { role: "texture", rect: [0.671, 0.878, 0.013, 0.023], radius: 0 }, { role: "texture", rect: [0.66, 0.874, 0.01, 0.021], radius: 0 }, { role: "texture", rect: [0.647, 0.872, 0.011, 0.02], radius: 0 }, { role: "texture", rect: [0.606, 0.903, 0.077, 0.063], radius: 0 }, { role: "texture", rect: [0.429, 0.894, 0.113, 0.051], radius: 0 }, { role: "photo-tile", rect: [0.64, -0.069, 0.431, 0.392], radius: 7 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#281605" }, signature: false, copy: { rect: [0.014, 0, 0.961, 1], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0, offerFontSize: 174, offerText: "20% OFF" }, elements: [{ role: "accent-field", rect: [0.581, 0.391, 0.379, 0.136], radius: 26 }, { role: "accent-field", rect: [0.606, 0.721, 0.349, 0.049], radius: 9 }, { role: "accent-field", rect: [0.466, 0.553, 0.493, 0.139], radius: 26 }, { role: "plate", rect: [0.705, 0.841, 0.25, 0.098], radius: 22 }, { role: "photo-tile", rect: [-8e-3, -0.082, 0.052, 1.101], radius: 7 }, { role: "texture", rect: [0.684, 0.272, 0.278, 0.079], radius: 0 }, { role: "photo-tile", rect: [0.663, 0.266, 0.319, 0.093], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [4e-3, 0.062, 0.992, 0.918], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.225, rotation: 0, offerFontSize: 298, offerText: "70" }, elements: [{ role: "photo-tile", rect: [0.269, 0.064, 0.022, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.709, 0.064, 0.022, 0.076], radius: 0 }, { role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }, { role: "plate", rect: [0.383, 0.783, 0.25, 0.098], radius: 22 }, { role: "photo-tile", rect: [-0.025, 0.932, 1.066, 0.082], radius: 7 }] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.356, 0.404, 0.289, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Extra 20% Off Select Styles" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.24, 0.198, 0.523, 0.624], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Extra 20% Off Select Styles" }, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.321, 0.404, 0.359, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra 20% Off Sele" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.114, 0.198, 0.775, 0.624], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra 20% Off Sele" }, elements: [] }, { format: "email-body", size: [1200, 5267], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.048, 7e-3, 0.913, 0.98], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.064, rotation: 0, offerFontSize: 399, offerText: "60 " }, elements: [{ role: "plate", rect: [0, 0, 1, 0.024], radius: 0 }, { role: "texture", rect: [0.213, -0.023, 0.866, 0.117], radius: 0 }, { role: "texture", rect: [0.463, 0.026, 0.531, 0.068], radius: 0 }, { role: "texture", rect: [0.488, 0.028, 0.477, 0.066], radius: 0 }, { role: "texture", rect: [0.67, -0.02, 0.409, 0.085], radius: 0 }, { role: "texture", rect: [0.654, -0.021, 0.425, 0.088], radius: 0 }, { role: "texture", rect: [0.2, -0.047, 0.316, 0.141], radius: 0 }, { role: "texture", rect: [-0.128, -0.03, 0.388, 0.124], radius: 0 }, { role: "texture", rect: [-0.128, -0.032, 0.401, 0.126], radius: 0 }, { role: "texture", rect: [-0.029, -0.047, 0.331, 0.141], radius: 0 }, { role: "texture", rect: [0.417, 0.025, 0.662, 0.07], radius: 0 }, { role: "texture", rect: [0.646, 0.029, 0.307, 0.065], radius: 0 }, { role: "texture", rect: [-0.02, -0.047, 0.521, 0.049], radius: 0 }, { role: "texture", rect: [0.536, -0.047, 0.543, 0.061], radius: 0 }] }, { format: "email-body", size: [1200, 5994], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#79AC41" }, signature: false, copy: { rect: [0.049, 0.012, 0.912, 0.977], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.035, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "plate", rect: [0, 0, 1, 0.027], radius: 0 }, { role: "photo-tile", rect: [0, 0.028, 1, 0.128], radius: 0 }, { role: "accent-field", rect: [0.623, 0.124, 0.159, 9e-3], radius: 0 }, { role: "photo-tile", rect: [0.053, 0.104, 0.441, 0.02], radius: 9 }, { role: "plate", rect: [0, 0.158, 1, 0.085], radius: 0 }, { role: "plate", rect: [0.304, 0.207, 0.392, 0.02], radius: 30 }, { role: "plate", rect: [0, 0.245, 1, 0.033], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.25, 0.958, 0.023], radius: 0 }, { role: "texture", rect: [0, 0.28, 1, 0.252], radius: 0 }, { role: "plate", rect: [0, 0.534, 1, 0.042], radius: 0 }, { role: "plate", rect: [0.333, 0.545, 0.334, 0.019], radius: 25 }, { role: "plate", rect: [0, 0.577, 1, 0.033], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.582, 0.958, 0.023], radius: 0 }, { role: "plate", rect: [0, 0.612, 1, 0.088], radius: 0 }] }, { format: "email-body", size: [1200, 6844], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.048, 6e-3, 0.933, 0.984], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.018, rotation: 0, offerFontSize: 132, offerText: "DAY DEALS" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.018], radius: 0 }, { role: "texture", rect: [0.213, -0.018, 0.866, 0.09], radius: 0 }, { role: "texture", rect: [0.463, 0.02, 0.531, 0.052], radius: 0 }, { role: "texture", rect: [0.488, 0.021, 0.477, 0.051], radius: 0 }, { role: "texture", rect: [0.67, -0.015, 0.409, 0.065], radius: 0 }, { role: "texture", rect: [0.654, -0.016, 0.425, 0.068], radius: 0 }, { role: "texture", rect: [0.2, -0.036, 0.316, 0.109], radius: 0 }, { role: "texture", rect: [-0.128, -0.023, 0.388, 0.096], radius: 0 }, { role: "texture", rect: [-0.128, -0.024, 0.401, 0.097], radius: 0 }, { role: "texture", rect: [-0.029, -0.036, 0.331, 0.109], radius: 0 }, { role: "texture", rect: [0.417, 0.019, 0.662, 0.054], radius: 0 }, { role: "texture", rect: [0.646, 0.023, 0.307, 0.05], radius: 0 }, { role: "texture", rect: [-0.02, -0.036, 0.521, 0.037], radius: 0 }, { role: "texture", rect: [0.536, -0.036, 0.543, 0.047], radius: 0 }] }, { format: "email-body", size: [1200, 5031], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.048, 8e-3, 0.913, 0.979], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.075, rotation: 0, offerFontSize: 379, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.025], radius: 0 }, { role: "texture", rect: [0.213, -0.025, 0.866, 0.123], radius: 0 }, { role: "texture", rect: [0.463, 0.027, 0.531, 0.071], radius: 0 }, { role: "texture", rect: [0.488, 0.029, 0.477, 0.069], radius: 0 }, { role: "texture", rect: [0.67, -0.021, 0.409, 0.089], radius: 0 }, { role: "texture", rect: [0.654, -0.022, 0.425, 0.093], radius: 0 }, { role: "texture", rect: [0.2, -0.049, 0.316, 0.148], radius: 0 }, { role: "texture", rect: [-0.128, -0.032, 0.388, 0.13], radius: 0 }, { role: "texture", rect: [-0.128, -0.033, 0.401, 0.132], radius: 0 }, { role: "texture", rect: [-0.029, -0.049, 0.331, 0.148], radius: 0 }, { role: "texture", rect: [0.417, 0.026, 0.662, 0.073], radius: 0 }, { role: "texture", rect: [0.646, 0.031, 0.307, 0.068], radius: 0 }, { role: "texture", rect: [-0.02, -0.049, 0.521, 0.051], radius: 0 }, { role: "texture", rect: [0.536, -0.049, 0.543, 0.064], radius: 0 }] }, { format: "email-body", size: [1200, 5659], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#041506" }, signature: false, copy: { rect: [0.055, 0.012, 0.906, 0.976], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.034, rotation: 0, offerFontSize: 229, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.028], radius: 0 }, { role: "accent-field", rect: [0, 0.028, 1, 0.422], radius: 0 }, { role: "photo-tile", rect: [0, 0.028, 1, 0.417], radius: 0 }, { role: "plate", rect: [0.053, 0.265, 0.894, 0.031], radius: 25 }, { role: "plate", rect: [0.053, 0.301, 0.894, 0.031], radius: 25 }, { role: "plate", rect: [0.053, 0.338, 0.894, 0.031], radius: 25 }, { role: "plate", rect: [0.053, 0.374, 0.894, 0.031], radius: 25 }, { role: "texture", rect: [0.286, 0.041, 0.431, 0.017], radius: 0 }, { role: "photo-tile", rect: [0.254, 0.04, 0.494, 0.02], radius: 0 }, { role: "plate", rect: [0.171, 0.415, 0.659, 0.021], radius: 30 }, { role: "plate", rect: [0, 0.45, 1, 0.035], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.456, 0.958, 0.025], radius: 0 }, { role: "texture", rect: [0, 0.486, 1, 0.267], radius: 0 }, { role: "plate", rect: [0, 0.752, 1, 0.044], radius: 0 }] }, { format: "email-body", size: [1200, 6776], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.01, 0.906, 0.98], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.072, rotation: 0, offerFontSize: 487, offerText: "20" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.024], radius: 0 }, { role: "photo-tile", rect: [0, 0.025, 1, 0.25], radius: 0 }, { role: "plate", rect: [0.28, 0.12, 0.44, 0.018], radius: 30 }, { role: "plate", rect: [0, 0.277, 1, 0.058], radius: 0 }, { role: "plate", rect: [0.304, 0.31, 0.392, 0.018], radius: 30 }, { role: "plate", rect: [0, 0.336, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.341, 0.958, 0.021], radius: 0 }, { role: "texture", rect: [0, 0.367, 1, 0.223], radius: 0 }, { role: "plate", rect: [0, 0.592, 1, 0.037], radius: 0 }, { role: "plate", rect: [0.333, 0.602, 0.334, 0.017], radius: 25 }, { role: "photo-tile", rect: [0.021, 0.592, 0.958, 0.021], radius: 0 }, { role: "plate", rect: [0, 0.63, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.635, 0.958, 0.021], radius: 0 }, { role: "plate", rect: [0, 0.661, 1, 0.076], radius: 0 }] }, { format: "email-body", size: [1200, 5288], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.029, 0.013, 0.932, 0.974], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.034, rotation: 0, offerFontSize: 213, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0, 0.03, 1, 0.285], radius: 0 }, { role: "plate", rect: [0.28, 0.275, 0.44, 0.023], radius: 30 }, { role: "photo-tile", rect: [-0.061, 0.013, 0.508, 0.068], radius: 7 }, { role: "plate", rect: [0, 0.315, 1, 0.097], radius: 0 }, { role: "plate", rect: [0.304, 0.37, 0.392, 0.023], radius: 30 }, { role: "plate", rect: [0, 0.412, 1, 0.038], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.417, 0.958, 0.026], radius: 0 }, { role: "texture", rect: [0, 0.45, 1, 0.286], radius: 0 }, { role: "plate", rect: [0, 0.735, 1, 0.047], radius: 0 }, { role: "plate", rect: [0.333, 0.748, 0.334, 0.021], radius: 25 }, { role: "texture", rect: [0, 0.782, 1, 0.13], radius: 0 }, { role: "plate", rect: [0.5, 0.876, 0.501, 0.037], radius: 0 }, { role: "plate", rect: [0.513, 0.878, 0.442, 0.021], radius: 25 }] }, { format: "email-body", size: [1200, 7084], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0, 0.01, 1, 0.981], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.045, rotation: 0, offerFontSize: 461, offerText: "70" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.023], radius: 0 }, { role: "photo-tile", rect: [-0.344, 0.021, 1.688, 0.014], radius: 9 }, { role: "photo-tile", rect: [0, 0.035, 1, 0.338], radius: 0 }, { role: "plate", rect: [0.053, 0.22, 0.894, 0.024], radius: 25 }, { role: "plate", rect: [0.053, 0.249, 0.894, 0.024], radius: 25 }, { role: "plate", rect: [0.053, 0.278, 0.894, 0.024], radius: 25 }, { role: "plate", rect: [0.053, 0.307, 0.894, 0.024], radius: 25 }, { role: "plate", rect: [0.273, 0.341, 0.455, 0.017], radius: 30 }, { role: "plate", rect: [0, 0.372, 1, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.377, 0.958, 0.02], radius: 0 }, { role: "texture", rect: [0, 0.401, 1, 0.213], radius: 0 }, { role: "plate", rect: [0, 0.614, 1, 0.035], radius: 0 }, { role: "plate", rect: [0.333, 0.623, 0.334, 0.016], radius: 25 }, { role: "plate", rect: [0, 0.649, 1, 0.028], radius: 0 }] }, { format: "email-body", size: [1200, 4957], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.026, 8e-3, 0.954, 0.979], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.041, rotation: 0, offerFontSize: 216, offerText: "SALE" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.025], radius: 0 }, { role: "texture", rect: [0.213, -0.025, 0.866, 0.125], radius: 0 }, { role: "texture", rect: [0.463, 0.028, 0.531, 0.072], radius: 0 }, { role: "texture", rect: [0.488, 0.029, 0.477, 0.07], radius: 0 }, { role: "texture", rect: [0.67, -0.021, 0.409, 0.09], radius: 0 }, { role: "texture", rect: [0.654, -0.022, 0.425, 0.094], radius: 0 }, { role: "texture", rect: [0.2, -0.05, 0.316, 0.15], radius: 0 }, { role: "texture", rect: [-0.128, -0.032, 0.388, 0.132], radius: 0 }, { role: "texture", rect: [-0.128, -0.034, 0.401, 0.134], radius: 0 }, { role: "texture", rect: [-0.029, -0.05, 0.331, 0.15], radius: 0 }, { role: "texture", rect: [0.417, 0.026, 0.662, 0.074], radius: 0 }, { role: "texture", rect: [0.646, 0.031, 0.307, 0.069], radius: 0 }, { role: "texture", rect: [-0.02, -0.05, 0.521, 0.052], radius: 0 }, { role: "texture", rect: [0.536, -0.05, 0.543, 0.065], radius: 0 }] }, { format: "email-body", size: [1200, 5997], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14221" }, signature: false, copy: { rect: [0.048, 7e-3, 0.913, 0.982], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.049, rotation: 0, offerFontSize: 311, offerText: "SALE" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.021], radius: 0 }, { role: "texture", rect: [0.213, -0.021, 0.866, 0.103], radius: 0 }, { role: "texture", rect: [0.463, 0.023, 0.531, 0.06], radius: 0 }, { role: "texture", rect: [0.488, 0.024, 0.477, 0.058], radius: 0 }, { role: "texture", rect: [0.67, -0.017, 0.409, 0.074], radius: 0 }, { role: "texture", rect: [0.654, -0.019, 0.425, 0.078], radius: 0 }, { role: "texture", rect: [0.2, -0.041, 0.316, 0.124], radius: 0 }, { role: "texture", rect: [-0.128, -0.027, 0.388, 0.109], radius: 0 }, { role: "texture", rect: [-0.128, -0.028, 0.401, 0.111], radius: 0 }, { role: "texture", rect: [-0.029, -0.041, 0.331, 0.124], radius: 0 }, { role: "texture", rect: [0.417, 0.022, 0.662, 0.061], radius: 0 }, { role: "texture", rect: [0.646, 0.026, 0.307, 0.057], radius: 0 }, { role: "texture", rect: [-0.02, -0.041, 0.521, 0.043], radius: 0 }, { role: "texture", rect: [0.536, -0.041, 0.543, 0.054], radius: 0 }] }, { format: "email-body", size: [1200, 6302], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#79AC41" }, signature: false, copy: { rect: [0.048, 6e-3, 0.95, 0.983], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.038, rotation: 0, offerFontSize: 254, offerText: "SALE" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.02], radius: 0 }, { role: "texture", rect: [0.213, -0.02, 0.866, 0.098], radius: 0 }, { role: "texture", rect: [0.463, 0.022, 0.531, 0.057], radius: 0 }, { role: "texture", rect: [0.488, 0.023, 0.477, 0.055], radius: 0 }, { role: "texture", rect: [0.67, -0.016, 0.409, 0.071], radius: 0 }, { role: "texture", rect: [0.655, -0.018, 0.425, 0.074], radius: 0 }, { role: "texture", rect: [0.201, -0.039, 0.316, 0.118], radius: 0 }, { role: "texture", rect: [-0.127, -0.025, 0.388, 0.104], radius: 0 }, { role: "texture", rect: [-0.127, -0.027, 0.401, 0.105], radius: 0 }, { role: "texture", rect: [-0.029, -0.039, 0.331, 0.118], radius: 0 }, { role: "texture", rect: [0.417, 0.02, 0.662, 0.058], radius: 0 }, { role: "texture", rect: [0.647, 0.025, 0.307, 0.054], radius: 0 }, { role: "texture", rect: [-0.02, -0.039, 0.521, 0.041], radius: 0 }, { role: "texture", rect: [0.536, -0.039, 0.543, 0.051], radius: 0 }] }, { format: "email-body", size: [1200, 5920], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 0.012, 0.906, 0.977], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.046, rotation: 0, offerFontSize: 400, offerText: "70" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.027], radius: 0 }, { role: "photo-tile", rect: [0, 0.027, 1, 0.222], radius: 0 }, { role: "texture", rect: [0.226, 0.037, 0.544, 0.013], radius: 0 }, { role: "photo-tile", rect: [-0.292, 0.044, 1.584, 0.205], radius: 0 }, { role: "plate", rect: [0.315, 0.204, 0.397, 0.02], radius: 29 }, { role: "plate", rect: [0, 0.249, 1, 0.034], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.254, 0.958, 0.024], radius: 0 }, { role: "texture", rect: [0, 0.283, 1, 0.255], radius: 0 }, { role: "plate", rect: [0, 0.538, 1, 0.042], radius: 0 }, { role: "plate", rect: [0.333, 0.549, 0.334, 0.019], radius: 25 }, { role: "plate", rect: [0, 0.58, 1, 0.034], radius: 0 }, { role: "photo-tile", rect: [0.021, 0.585, 0.958, 0.024], radius: 0 }, { role: "plate", rect: [0, 0.614, 1, 0.089], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.618, 0.833, 0.08], radius: 22 }] }, { format: "email-body", size: [1200, 6097], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.037, 6e-3, 0.94, 0.983], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.026, rotation: 0, offerFontSize: 189, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.02], radius: 0 }, { role: "texture", rect: [0.213, -0.02, 0.866, 0.102], radius: 0 }, { role: "texture", rect: [0.463, 0.023, 0.531, 0.059], radius: 0 }, { role: "texture", rect: [0.488, 0.024, 0.477, 0.057], radius: 0 }, { role: "texture", rect: [0.67, -0.017, 0.409, 0.073], radius: 0 }, { role: "texture", rect: [0.654, -0.018, 0.425, 0.076], radius: 0 }, { role: "texture", rect: [0.2, -0.041, 0.316, 0.122], radius: 0 }, { role: "texture", rect: [-0.128, -0.026, 0.388, 0.107], radius: 0 }, { role: "texture", rect: [-0.128, -0.027, 0.401, 0.109], radius: 0 }, { role: "texture", rect: [-0.029, -0.041, 0.331, 0.122], radius: 0 }, { role: "texture", rect: [0.417, 0.021, 0.662, 0.06], radius: 0 }, { role: "texture", rect: [0.646, 0.025, 0.307, 0.056], radius: 0 }, { role: "texture", rect: [-0.02, -0.041, 0.521, 0.042], radius: 0 }, { role: "texture", rect: [0.536, -0.041, 0.543, 0.053], radius: 0 }] }, { format: "email-body", size: [1200, 6869], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.022, 6e-3, 0.961, 0.985], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.019, rotation: 0, offerFontSize: 187, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.018], radius: 0 }, { role: "texture", rect: [0.213, -0.018, 0.866, 0.09], radius: 0 }, { role: "texture", rect: [0.463, 0.02, 0.531, 0.052], radius: 0 }, { role: "texture", rect: [0.488, 0.021, 0.477, 0.051], radius: 0 }, { role: "texture", rect: [0.67, -0.015, 0.409, 0.065], radius: 0 }, { role: "texture", rect: [0.654, -0.016, 0.425, 0.068], radius: 0 }, { role: "texture", rect: [0.2, -0.036, 0.316, 0.108], radius: 0 }, { role: "texture", rect: [-0.128, -0.023, 0.388, 0.095], radius: 0 }, { role: "texture", rect: [-0.128, -0.024, 0.401, 0.096], radius: 0 }, { role: "texture", rect: [-0.029, -0.036, 0.331, 0.108], radius: 0 }, { role: "texture", rect: [0.417, 0.019, 0.662, 0.053], radius: 0 }, { role: "texture", rect: [0.646, 0.023, 0.307, 0.05], radius: 0 }, { role: "texture", rect: [-0.02, -0.036, 0.521, 0.037], radius: 0 }, { role: "texture", rect: [0.536, -0.036, 0.543, 0.047], radius: 0 }] }, { format: "email-body", size: [1200, 6561], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#79AC42" }, signature: false, copy: { rect: [0.048, 6e-3, 0.913, 0.984], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.056, rotation: 0, offerFontSize: 436, offerText: "60 " }, elements: [{ role: "plate", rect: [0, 0, 1, 0.019], radius: 0 }, { role: "texture", rect: [0.213, -0.019, 0.866, 0.094], radius: 0 }, { role: "texture", rect: [0.463, 0.021, 0.531, 0.055], radius: 0 }, { role: "texture", rect: [0.488, 0.022, 0.477, 0.053], radius: 0 }, { role: "texture", rect: [0.67, -0.016, 0.409, 0.068], radius: 0 }, { role: "texture", rect: [0.654, -0.017, 0.425, 0.071], radius: 0 }, { role: "texture", rect: [0.2, -0.038, 0.316, 0.113], radius: 0 }, { role: "texture", rect: [-0.128, -0.024, 0.388, 0.1], radius: 0 }, { role: "texture", rect: [-0.128, -0.026, 0.401, 0.101], radius: 0 }, { role: "texture", rect: [-0.029, -0.038, 0.331, 0.113], radius: 0 }, { role: "texture", rect: [0.417, 0.02, 0.662, 0.056], radius: 0 }, { role: "texture", rect: [0.646, 0.024, 0.307, 0.052], radius: 0 }, { role: "texture", rect: [-0.02, -0.038, 0.521, 0.039], radius: 0 }, { role: "texture", rect: [0.536, -0.038, 0.543, 0.049], radius: 0 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.243, 0.241, 0.512, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "WOMen\u2019s\nApparel" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "MEN\u2019s\nFOOTWEAR" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "WOMEN\u2019s\nFOOTWEAR" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.354, 0.241, 0.295, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Camp\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.342, 0.241, 0.316, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "CLIMB\nGear" }, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.031, 0.012, 0.957, 0.944], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.116, rotation: 0, offerFontSize: 111, offerText: "MEMORIAL DAY SALE" }, elements: [{ role: "accent-field", rect: [0.623, 0.745, 0.159, 0.074], radius: 0 }, { role: "accent-field", rect: [0.736, 0.884, 0.219, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.035, 0.566, 0.364, 0.128], radius: 9 }, { role: "texture", rect: [0.284, 0.891, 0.02, 0.051], radius: 0 }, { role: "texture", rect: [0.75, 0.892, 0.08, 0.055], radius: 0 }, { role: "texture", rect: [0.635, 0.872, 9e-3, 0.02], radius: 0 }, { role: "texture", rect: [0.61, 0.879, 0.013, 0.021], radius: 0 }, { role: "texture", rect: [0.626, 0.873, 8e-3, 0.021], radius: 0 }, { role: "texture", rect: [0.671, 0.878, 0.013, 0.023], radius: 0 }, { role: "texture", rect: [0.66, 0.874, 0.01, 0.021], radius: 0 }, { role: "texture", rect: [0.647, 0.872, 0.011, 0.02], radius: 0 }, { role: "texture", rect: [0.606, 0.903, 0.077, 0.063], radius: 0 }, { role: "texture", rect: [0.429, 0.894, 0.113, 0.051], radius: 0 }, { role: "texture", rect: [0.644, -0.055, 0.423, 0.367], radius: 0 }] }, { format: "compact-mobile", size: [374, 46], copy: { rect: [1e-3, -0.031, 0.721, 1.304], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 1.304, rotation: 0, offerFontSize: 64, offerText: "Shop Now" }, elements: [{ role: "texture", rect: [0.925, 0, 0.075, 1], radius: 0 }] }, { format: "compact-mobile", size: [374, 46], copy: { rect: [1e-3, -0.031, 0.721, 1.304], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 1.304, rotation: 0, offerFontSize: 64, offerText: "Shop Now" }, elements: [{ role: "texture", rect: [0.925, 0, 0.075, 1], radius: 0 }] }, { format: "email-body", size: [1200, 1872], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.176, 0.54, 0.657, 0.437], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.181, rotation: 0, offerFontSize: 399, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.169, 0.526, 0.661, 0.056], radius: 10 }, { role: "photo-tile", rect: [0, 0.892, 1, 0.042], radius: 7 }, { role: "photo-tile", rect: [0, 0.92, 1, 0.08], radius: 0 }, { role: "plate", rect: [0.304, 0.787, 0.392, 0.064], radius: 30 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 767], ground: { role: "photo-bleed" }, accent: { hue: "#0F1811" }, copy: { rect: [0.049, 0.626, 0.908, 0.296], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.14, rotation: 0, offerFontSize: 113, offerText: "MEMORIAL DAY SALE" }, elements: [{ role: "accent-field", rect: [0.623, 0.745, 0.159, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.053, 0.595, 0.441, 0.155], radius: 9 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }, { role: "photo-tile", rect: [-0.03, 0.14, 0.38, 0.869], radius: 0 }, { role: "photo-tile", rect: [0.098, 0.285, 0.349, 0.797], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "photo-tile", rect: [0.068, 0.048, 0.444, 0.857], radius: 0 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }, { role: "photo-tile", rect: [-0.05, 0.016, 0.384, 0.878], radius: 0 }, { role: "photo-tile", rect: [0.148, 0.29, 0.276, 0.63], radius: 0 }] }, { format: "email-hero", size: [1200, 918], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.423, 0.256, 0.558, 0.644], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.136, rotation: 0, offerFontSize: 132, offerText: "DAY DEALS" }, elements: [{ role: "texture", rect: [0.435, 0.231, 0.525, 0.382], radius: 0 }, { role: "photo-tile", rect: [0.428, 0.223, 0.538, 0.158], radius: 11 }, { role: "plate", rect: [0.488, 0.795, 0.44, 0.131], radius: 30 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 2266], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.22, 0.029, 0.559, 0.932], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.167, rotation: 0, offerFontSize: 379, offerText: "20" }, elements: [{ role: "plate", rect: [0.053, 0.539, 0.894, 0.076], radius: 25 }, { role: "plate", rect: [0.053, 0.63, 0.894, 0.076], radius: 25 }, { role: "plate", rect: [0.053, 0.72, 0.894, 0.076], radius: 25 }, { role: "plate", rect: [0.053, 0.811, 0.894, 0.076], radius: 25 }, { role: "photo-tile", rect: [0.209, 0.028, 0.581, 0.192], radius: 8 }, { role: "plate", rect: [0.17, 0.918, 0.659, 0.053], radius: 30 }] }, { format: "email-body", size: [1200, 2266], accent: { hue: "#F14222" }, copy: { rect: [0.22, 0.029, 0.559, 0.831], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.167, rotation: 0, offerFontSize: 379, offerText: "20" }, elements: [{ role: "plate", rect: [0.053, 0.539, 0.894, 0.076], radius: 25 }, { role: "texture", rect: [0.081, 0.551, 0.154, 0.054], radius: 25 }, { role: "plate", rect: [0.053, 0.63, 0.894, 0.076], radius: 25 }, { role: "texture", rect: [0.081, 0.641, 0.154, 0.054], radius: 25 }, { role: "plate", rect: [0.053, 0.72, 0.894, 0.076], radius: 25 }, { role: "texture", rect: [0.081, 0.732, 0.154, 0.054], radius: 25 }, { role: "plate", rect: [0.053, 0.811, 0.894, 0.076], radius: 25 }, { role: "texture", rect: [0.081, 0.822, 0.154, 0.054], radius: 25 }, { role: "photo-tile", rect: [0.209, 0.028, 0.581, 0.192], radius: 8 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 2388], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.109, 0.083, 0.786, 0.873], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.081, rotation: 0, offerFontSize: 229, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.053, 0.561, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.572, 0.154, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.647, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.658, 0.154, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.733, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.744, 0.154, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.819, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.83, 0.154, 0.051], radius: 25 }, { role: "texture", rect: [0.286, 0.03, 0.431, 0.039], radius: 0 }, { role: "photo-tile", rect: [0.254, 0.027, 0.494, 0.046], radius: 0 }, { role: "plate", rect: [0.171, 0.916, 0.659, 0.05], radius: 30 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1694], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.141, 0.031, 0.719, 0.407], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.287, rotation: 0, offerFontSize: 487, offerText: "20" }, elements: [{ role: "plate", rect: [0.28, 0.381, 0.44, 0.071], radius: 30 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 515], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.132, 0.299, 0.74, 0.368], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.289, rotation: 0, offerFontSize: 175, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.067, 0, 0.417, 0.922], radius: 22 }, { role: "photo-tile", rect: [0.517, 0, 0.417, 0.922], radius: 22 }] }, { format: "email-hero", size: [1200, 515], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.132, 0.299, 0.739, 0.368], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.289, rotation: 0, offerFontSize: 175, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.067, 0, 0.417, 0.922], radius: 22 }, { role: "photo-tile", rect: [0.517, 0, 0.417, 0.922], radius: 22 }] }, { format: "email-hero", size: [1200, 515], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.132, 0.299, 0.739, 0.368], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.289, rotation: 0, offerFontSize: 175, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.517, 0, 0.417, 0.922], radius: 22 }, { role: "photo-tile", rect: [0.067, 0, 0.417, 0.922], radius: 22 }] }, { format: "email-hero", size: [1200, 1506], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.029, 6e-3, 0.84, 0.915], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.12, rotation: 0, offerFontSize: 213, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0.28, 0.858, 0.44, 0.08], radius: 30 }, { role: "photo-tile", rect: [-0.061, -0.06, 0.508, 0.237], radius: 7 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-body", size: [1200, 2392], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.101, 0.041, 0.791, 0.906], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.132, rotation: 0, offerFontSize: 461, offerText: "70" }, elements: [{ role: "photo-tile", rect: [0.08, 0.042, 0.04, 0.045], radius: 0 }, { role: "photo-tile", rect: [0.883, 0.042, 0.04, 0.045], radius: 0 }, { role: "plate", rect: [0.053, 0.548, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.559, 0.154, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.634, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.645, 0.154, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.719, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.73, 0.154, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.805, 0.894, 0.072], radius: 25 }, { role: "texture", rect: [0.08, 0.816, 0.154, 0.051], radius: 25 }, { role: "plate", rect: [0.273, 0.908, 0.455, 0.05], radius: 30 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.106, 0.381, 0.35, 0.12], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.586, 0.252, 0.267, 0.381], radius: 0 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "texture", rect: [0.136, 0.291, 0.292, 0.305], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.611, 0.251, 0.216, 0.381], radius: 0 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.107, 0.28, 0.35, 0.325], radius: 0 }] }, { format: "email-hero", size: [1200, 826], ground: { role: "photo-bleed" }, copy: { rect: [0.026, 0.012, 0.954, 0.953], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.248, rotation: 0, offerFontSize: 216, offerText: "SALE" }, elements: [{ role: "texture", rect: [0.509, 0.278, 0.475, 0.481], radius: 0 }, { role: "photo-tile", rect: [0.547, 0.268, 0.413, 0.135], radius: 9 }, { role: "texture", rect: [0.039, 0.876, 0.102, 0.065], radius: 0 }, { role: "texture", rect: [0.398, 0.856, 0.012, 0.023], radius: 0 }, { role: "texture", rect: [0.366, 0.864, 0.017, 0.024], radius: 0 }, { role: "texture", rect: [0.386, 0.857, 0.01, 0.024], radius: 0 }, { role: "texture", rect: [0.444, 0.862, 0.017, 0.027], radius: 0 }, { role: "texture", rect: [0.43, 0.858, 0.013, 0.025], radius: 0 }, { role: "texture", rect: [0.413, 0.855, 0.014, 0.024], radius: 0 }, { role: "texture", rect: [0.362, 0.891, 0.098, 0.074], radius: 0 }, { role: "texture", rect: [0.531, 0.878, 0.142, 0.06], radius: 0 }, { role: "photo-tile", rect: [-0.061, -0.109, 0.508, 0.433], radius: 7 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.106, 0.381, 0.35, 0.12], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.586, 0.252, 0.267, 0.381], radius: 0 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "texture", rect: [0.136, 0.291, 0.292, 0.305], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.611, 0.251, 0.216, 0.381], radius: 0 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.107, 0.28, 0.35, 0.325], radius: 0 }] }, { format: "email-hero", size: [1200, 1367], ground: { role: "photo-bleed" }, accent: { hue: "#F14221" }, copy: { rect: [0.181, 0.067, 0.646, 0.889], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.216, rotation: 0, offerFontSize: 311, offerText: "SALE" }, elements: [{ role: "plate", rect: [0.304, 0.47, 0.392, 0.088], radius: 30 }, { role: "texture", rect: [0.078, 0.909, 0.143, 0.036], radius: 0 }, { role: "texture", rect: [0.67, 0.907, 0.102, 0.039], radius: 0 }, { role: "texture", rect: [0.86, 0.894, 0.012, 0.014], radius: 0 }, { role: "texture", rect: [0.827, 0.899, 0.017, 0.015], radius: 0 }, { role: "texture", rect: [0.847, 0.895, 0.01, 0.015], radius: 0 }, { role: "texture", rect: [0.905, 0.898, 0.017, 0.017], radius: 0 }, { role: "texture", rect: [0.891, 0.895, 0.013, 0.015], radius: 0 }, { role: "texture", rect: [0.874, 0.894, 0.014, 0.015], radius: 0 }, { role: "texture", rect: [0.823, 0.915, 0.098, 0.045], radius: 0 }, { role: "photo-tile", rect: [0.203, 0.042, 0.595, 0.117], radius: 12 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.611, 0.251, 0.216, 0.381], radius: 0 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.107, 0.28, 0.35, 0.325], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.106, 0.381, 0.35, 0.12], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.149, 0.076, 0.703, 0.74], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.052, rotation: 0, offerFontSize: 40, offerText: "Up to 70% OFF" }, elements: [{ role: "photo-tile", rect: [0.517, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.517, 0.038, 0.404, 0.122], radius: 0 }, { role: "plate", rect: [0.621, 0.724, 0.196, 0.123], radius: 14 }, { role: "texture", rect: [0.586, 0.252, 0.267, 0.381], radius: 0 }, { role: "photo-tile", rect: [0.079, 0.038, 0.404, 0.952], radius: 20 }, { role: "plate", rect: [0.079, 0.038, 0.404, 0.122], radius: 0 }, { role: "texture", rect: [0.136, 0.291, 0.292, 0.305], radius: 0 }, { role: "plate", rect: [0.183, 0.724, 0.196, 0.123], radius: 14 }] }, { format: "email-hero", size: [1200, 1061], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41" }, copy: { rect: [0.048, 0.245, 0.95, 0.731], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 254, offerText: "SALE" }, elements: [{ role: "photo-tile", rect: [0.488, 0.22, 0.487, 0.124], radius: 10 }, { role: "plate", rect: [0.535, 0.711, 0.392, 0.113], radius: 30 }, { role: "photo-tile", rect: [0, 0.913, 1, 0.087], radius: 0 }, { role: "texture", rect: [0, 0.913, 1, 0.087], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }, { role: "photo-tile", rect: [-0.05, 0.015, 0.384, 0.878], radius: 0 }, { role: "photo-tile", rect: [0.148, 0.29, 0.276, 0.63], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "photo-tile", rect: [0.083, 0.08, 0.411, 0.793], radius: 0 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }, { role: "photo-tile", rect: [-0.03, 0.14, 0.38, 0.869], radius: 0 }, { role: "photo-tile", rect: [0.098, 0.285, 0.349, 0.797], radius: 0 }] }, { format: "email-hero", size: [1200, 1314], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.152, 0.052, 0.687, 0.819], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.208, rotation: 0, offerFontSize: 400, offerText: "70" }, elements: [{ role: "texture", rect: [0.226, 0.046, 0.544, 0.058], radius: 0 }, { role: "photo-tile", rect: [0.134, 0.135, 0.035, 0.07], radius: 0 }, { role: "photo-tile", rect: [0.831, 0.135, 0.035, 0.07], radius: 0 }, { role: "photo-tile", rect: [-0.292, 0.075, 1.584, 0.924], radius: 0 }, { role: "plate", rect: [0.315, 0.799, 0.397, 0.091], radius: 29 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.5, 0.2, 0.375, 0.575], align: "centre", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.368, rotation: 0, offerFontSize: 228, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "photo-tile", rect: [0.125, 0.134, 0.337, 0.731], radius: 18 }, { role: "photo-tile", rect: [3e-3, 0.025, 0.636, 0.97], radius: 0 }, { role: "plate", rect: [0.594, 0.69, 0.184, 0.107], radius: 14 }, { role: "plate", rect: [0.594, 0.69, 0.184, 0.107], radius: 14 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.5, 0.2, 0.375, 0.575], align: "centre", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.368, rotation: 0, offerFontSize: 228, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "photo-tile", rect: [0.125, 0.134, 0.337, 0.731], radius: 18 }, { role: "plate", rect: [0.594, 0.69, 0.184, 0.107], radius: 14 }, { role: "plate", rect: [0.594, 0.69, 0.184, 0.107], radius: 14 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.5, 0.2, 0.375, 0.575], align: "centre", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.368, rotation: 0, offerFontSize: 228, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "photo-tile", rect: [0.125, 0.134, 0.337, 0.731], radius: 18 }, { role: "plate", rect: [0.594, 0.69, 0.184, 0.107], radius: 14 }, { role: "plate", rect: [0.594, 0.69, 0.184, 0.107], radius: 14 }] }, { format: "email-hero", size: [1200, 886], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.037, 0.027, 0.94, 0.828], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.181, rotation: 0, offerFontSize: 189, offerText: "20% OFF" }, elements: [{ role: "photo-bleed", rect: [-0.342, -0.779, 2.077, 1.874], radius: 0 }, { role: "plate", rect: [0.454, 0.747, 0.392, 0.135], radius: 30 }, { role: "photo-tile", rect: [-0.035, -0.038, 1.091, 0.15], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 515], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.132, 0.299, 0.74, 0.368], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.289, rotation: 0, offerFontSize: 175, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.067, 0, 0.417, 0.922], radius: 22 }, { role: "photo-tile", rect: [0.517, 0, 0.417, 0.922], radius: 22 }] }, { format: "email-hero", size: [1200, 515], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.132, 0.299, 0.739, 0.368], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.289, rotation: 0, offerFontSize: 175, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.067, 0, 0.417, 0.922], radius: 22 }, { role: "photo-tile", rect: [0.517, 0, 0.417, 0.922], radius: 22 }] }, { format: "email-hero", size: [1200, 515], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.132, 0.299, 0.739, 0.368], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.289, rotation: 0, offerFontSize: 175, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.517, 0, 0.417, 0.922], radius: 22 }, { role: "photo-tile", rect: [0.067, 0, 0.417, 0.922], radius: 22 }] }, { format: "email-body", size: [1200, 2204], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.022, 0.011, 0.961, 0.925], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.058, rotation: 0, offerFontSize: 187, offerText: "20% OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.042], radius: 0 }, { role: "texture", rect: [0, 0, 1, 0.042], radius: 0 }, { role: "plate", rect: [0.053, 0.599, 0.894, 0.078], radius: 25 }, { role: "texture", rect: [0.08, 0.611, 0.154, 0.055], radius: 25 }, { role: "plate", rect: [0.053, 0.692, 0.894, 0.078], radius: 25 }, { role: "texture", rect: [0.08, 0.704, 0.154, 0.055], radius: 25 }, { role: "plate", rect: [0.053, 0.785, 0.894, 0.078], radius: 25 }, { role: "texture", rect: [0.08, 0.797, 0.154, 0.055], radius: 25 }, { role: "plate", rect: [0.053, 0.878, 0.894, 0.078], radius: 25 }, { role: "texture", rect: [0.08, 0.89, 0.154, 0.055], radius: 25 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 1320], ground: { role: "photo-bleed" }, accent: { hue: "#79AC42" }, copy: { rect: [0.061, 0.014, 0.88, 0.472], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.28, rotation: 0, offerFontSize: 436, offerText: "60 " }, elements: [{ role: "plate", rect: [0.304, 0.414, 0.392, 0.091], radius: 30 }, { role: "photo-tile", rect: [0, -3e-3, 1, 0.07], radius: 0 }, { role: "texture", rect: [0, -3e-3, 1, 0.07], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }, { role: "photo-tile", rect: [-0.03, 0.14, 0.38, 0.869], radius: 0 }, { role: "photo-tile", rect: [0.098, 0.285, 0.349, 0.797], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }, { role: "photo-tile", rect: [-0.05, 0.015, 0.384, 0.878], radius: 0 }, { role: "photo-tile", rect: [0.148, 0.29, 0.276, 0.63], radius: 0 }] }, { format: "email-hero", size: [1200, 525], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.466, 0.172, 0.409, 0.627], align: "centre", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.401, rotation: 0, offerFontSize: 249, offerText: "60 " }, elements: [{ role: "photo-tile", rect: [0.083, 0.048, 0.833, 0.905], radius: 22 }, { role: "photo-tile", rect: [0.083, 0.08, 0.411, 0.793], radius: 0 }, { role: "plate", rect: [0.563, 0.707, 0.2, 0.115], radius: 15 }] }, { format: "compact-mobile", size: [374, 46], copy: { rect: [1e-3, -0.031, 0.721, 1.304], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 1.304, rotation: 0, offerFontSize: 64, offerText: "Shop Now" }, elements: [{ role: "texture", rect: [0.925, 0, 0.075, 1], radius: 0 }] }] }, { campaign: "SC26_0054 LDS Campaign", fileKey: "cUrNT2nmxaSzaxT2vj6qKP", type: "named-sale", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#FFFFFF", roles: ["CTA"] }, signature: true, copy: { rect: [0.046, 0.069, 0.894, 0.653], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.191, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.68], radius: 0 }, { role: "photo-tile", rect: [0.745, 0.416, 0.159, 0.584] }, { role: "photo-tile", rect: [0.645, 0.383, 0.203, 0.617] }, { role: "photo-tile", rect: [0.736, 0.432, 0.264, 0.568] }, { role: "photo-tile", rect: [0.539, 0.64, 0.19, 0.36] }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["sale name"] }, signature: true, copy: { rect: [0.165, 0.067, 0.7, 0.523], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.247, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 28.9 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["sale name"] }, signature: true, copy: { rect: [0.088, 0.095, 0.845, 0.505], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.238, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 34.9 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["sale name"] }, signature: true, copy: { rect: [0.093, 0.123, 0.835, 0.351], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.166, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 34.5 }] }, { format: "email-hero", size: [1200, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["code plate"] }, signature: true, copy: { rect: [0.107, 0.09, 0.783, 0.5], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.269, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 0.5], radius: 32.1 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "accent-field", fill: "#F14222" }, accent: { hue: "#F14222", roles: ["field"] }, signature: false, copy: { rect: [0.264, 0.241, 0.472, 0.515], align: "centre", tone: "cream", register: "display", offerLines: 2, capHeight: 0.515, rotation: 0 }, elements: [] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.165, 0.067, 0.7, 0.523], align: "left", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.247, rotation: 0, offerFontSize: 360, offerText: "Labor" }, elements: [{ role: "photo-tile", rect: [0.262, 0.046, 0.491, 0.098], radius: 29 }, { role: "photo-bleed", rect: [0, 2e-3, 1, 1], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.053, 0.215, 0.885, 0.942], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.069, rotation: 0, offerFontSize: 101, offerText: "20% OFF" }, elements: [{ role: "texture", rect: [0, -0.213, 1, 1.25], radius: 0 }, { role: "photo-tile", rect: [0.05, 0.142, 0.9, 0.821], radius: 21 }, { role: "plate", rect: [0.282, 1.082, 0.435, 0.111], radius: 30 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.088, 0.095, 0.845, 0.505], align: "left", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.238, rotation: 0, offerFontSize: 435, offerText: "Labor" }, elements: [{ role: "photo-tile", rect: [0.205, 0.075, 0.592, 0.094], radius: 35 }, { role: "photo-bleed", rect: [-2e-3, 0, 1, 1], radius: 0 }, { role: "texture", rect: [0.488, 0.939, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.502, 0.942, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.938, 0.012, 0.014], radius: 0 }, { role: "texture", rect: [0.544, 0.942, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.556, 0.942, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.569, 0.942, 0.013, 9e-3], radius: 0 }, { role: "texture", rect: [0.599, 0.942, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.513, 0.942, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.534, 0.942, 9e-3, 9e-3], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.072, 0.226, 0.854, 0.87], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.065, rotation: 0, offerFontSize: 118, offerText: "20% OFF" }, elements: [{ role: "texture", rect: [0.488, 0.127, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.501, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.125, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.543, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.555, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.568, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.597, 0.13, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.512, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.533, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "accent-field", rect: [0, -0.164, 1, 1.422], radius: 0 }, { role: "photo-tile", rect: [0.07, 0.154, 0.86, 0.804], radius: 25 }, { role: "photo-tile", rect: [-0.01, 0.192, 0.987, 0.776], radius: 0 }, { role: "plate", rect: [0.282, 1.036, 0.435, 0.089], radius: 30 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.093, 0.123, 0.835, 0.351], align: "left", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.166, rotation: 0, offerFontSize: 429, offerText: "Labor" }, elements: [{ role: "photo-bleed", rect: [-1e-3, 0, 1, 1], radius: 0 }, { role: "photo-tile", rect: [0.207, 0.109, 0.585, 0.066], radius: 34 }, { role: "texture", rect: [0.487, 0.876, 0.014, 9e-3], radius: 0 }, { role: "texture", rect: [0.502, 0.878, 0.012, 7e-3], radius: 0 }, { role: "texture", rect: [0.525, 0.875, 0.014, 0.011], radius: 0 }, { role: "texture", rect: [0.55, 0.878, 0.012, 7e-3], radius: 0 }, { role: "texture", rect: [0.563, 0.878, 0.014, 7e-3], radius: 0 }, { role: "texture", rect: [0.578, 0.878, 0.014, 7e-3], radius: 0 }, { role: "texture", rect: [0.601, 0.878, 9e-3, 7e-3], radius: 0 }, { role: "texture", rect: [0.611, 0.879, 0.014, 0.01], radius: 0 }, { role: "texture", rect: [0.514, 0.878, 0.011, 7e-3], radius: 0 }, { role: "texture", rect: [0.539, 0.878, 0.011, 7e-3], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.059, 0.268, 0.881, 0.625], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.047, rotation: 0, offerFontSize: 121, offerText: "20% OFF" }, elements: [{ role: "accent-field", rect: [0, 0, 1, 1], radius: 0 }, { role: "photo-tile", rect: [0.057, 0.216, 0.885, 0.582], radius: 26 }, { role: "photo-tile", rect: [-0.025, 0.243, 1.017, 0.562], radius: 0 }, { role: "plate", rect: [0.282, 0.844, 0.435, 0.063], radius: 30 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.241, 0.798, 0.213], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.11, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.712, -0.814, 2.278, 2.709], radius: 0 }, { role: "photo-bleed", rect: [-0.712, -0.814, 2.278, 2.709], radius: 0 }, { role: "photo-tile", rect: [0.572, -0.043, 0.647, 0.833], radius: 0 }, { role: "photo-tile", rect: [-0.334, 0.029, 0.921, 1.14], radius: 0 }, { role: "texture", rect: [0.489, 0.141, 0.011, 0.013], radius: 0 }, { role: "texture", rect: [0.519, 0.139, 0.01, 0.015], radius: 0 }, { role: "texture", rect: [0.538, 0.144, 9e-3, 0.01], radius: 0 }, { role: "texture", rect: [0.548, 0.144, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.559, 0.144, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.585, 0.144, 0.01, 0.014], radius: 0 }, { role: "photo-tile", rect: [0.227, 0.591, 0.399, 0.399], radius: 0 }, { role: "photo-tile", rect: [0.714, 0.525, 0.301, 0.694], radius: 0 }, { role: "photo-tile", rect: [0.519, 0.506, 0.432, 0.863], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.239, 0.798, 0.171], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.088, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.72, -0.595, 2.301, 2.189], radius: 0 }, { role: "photo-bleed", rect: [-0.72, -0.595, 2.301, 2.189], radius: 0 }, { role: "photo-tile", rect: [0.494, -0.041, 0.735, 0.757], radius: 0 }, { role: "texture", rect: [0.488, 0.127, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.501, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.125, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.543, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.555, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.568, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.597, 0.13, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.512, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.533, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "photo-bleed", rect: [-0.428, 0.022, 1.103, 1.093], radius: 0 }, { role: "photo-tile", rect: [0.054, 0.559, 0.514, 0.412], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.404, 0.798, 0.12], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.062, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.712, -0.127, 2.278, 1.524], radius: 0 }, { role: "photo-bleed", rect: [-0.712, -0.127, 2.278, 1.524], radius: 0 }, { role: "photo-tile", rect: [0.513, -0.036, 0.485, 0.273], radius: 0 }, { role: "photo-tile", rect: [0.339, 0.134, 1.019, 0.738], radius: 0 }, { role: "photo-tile", rect: [-0.048, -0.065, 0.383, 0.399], radius: 0 }, { role: "photo-tile", rect: [-0.484, 0.198, 1.254, 0.874], radius: 0 }, { role: "photo-tile", rect: [0.615, 0.633, 0.428, 0.506], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.588, 0.522, 0.622], radius: 0 }, { role: "texture", rect: [0.485, 0.284, 0.017, 0.011], radius: 0 }, { role: "texture", rect: [0.502, 0.286, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.529, 0.282, 0.016, 0.012], radius: 0 }, { role: "texture", rect: [0.557, 0.286, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.571, 0.286, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.588, 0.286, 0.016, 8e-3], radius: 0 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.243, 0.241, 0.512, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "WOMen\u2019s\nApparel" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.36, 0.245, 0.282, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "Bike Gear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.333, 0.387, 0.332, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Tents" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.248, 0.241, 0.504, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Sleeping Bags" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.342, 0.241, 0.316, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "CLIMB\nGear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.282, 0.241, 0.436, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Camp Kitchen" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.208, 0.387, 0.59, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Backpacks" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "MEN\u2019s\nFOOTWEAR" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "WOMEN\u2019s\nFOOTWEAR" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.363, 0.404, 0.275, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Extra 20% Off Select Styles" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.24, 0.198, 0.523, 0.624], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Extra 20% Off Select Styles" }, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.328, 0.404, 0.346, 0.21], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.21, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra 20% Off Sele" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.114, 0.198, 0.775, 0.624], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.227, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra 20% Off Sele" }, elements: [] }, { format: "pdp-badging-mock", size: [1193, 152], ground: { role: "texture", fill: "#000000" }, signature: false, elements: [] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.057, 0.08, 0.883, 0.668], align: "centre", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.19, rotation: 0, offerFontSize: 236, offerText: "Labor Day Sale" }, elements: [{ role: "photo-tile", rect: [-0.32, -0.034, 1.483, 0.717], radius: 0 }, { role: "plate", rect: [0.054, 0.429, 0.25, 0.098], radius: 22 }, { role: "photo-tile", rect: [0.728, 0.37, 0.165, 0.713], radius: 0 }, { role: "photo-tile", rect: [0.59, 0.378, 0.248, 0.762], radius: 0 }, { role: "photo-tile", rect: [0.794, 0.623, 0.181, 0.35], radius: 0 }, { role: "photo-tile", rect: [0.464, 0.419, 0.2, 0.399], radius: 0 }] }, { format: "email-body", size: [1200, 6413], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.044, 7e-3, 0.917, 0.982], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.023, rotation: 0, offerFontSize: 200, offerText: "Labor Day Sale" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.091], radius: 0 }, { role: "plate", rect: [0, 0.091, 1, 0.027], radius: 0 }, { role: "photo-tile", rect: [0, 0.117, 1, 0.262], radius: 0 }, { role: "photo-tile", rect: [-0.235, 0.105, 1.235, 0.137], radius: 0 }, { role: "plate", rect: [0.043, 0.181, 0.392, 0.019], radius: 30 }, { role: "plate", rect: [0.304, 0.348, 0.392, 0.019], radius: 30 }, { role: "photo-tile", rect: [0.82, 0.184, 0.232, 0.123], radius: 0 }, { role: "photo-tile", rect: [0.663, 0.178, 0.303, 0.13], radius: 0 }, { role: "photo-tile", rect: [0.397, 0.193, 0.282, 0.097], radius: 0 }, { role: "photo-tile", rect: [0.557, 0.231, 0.263, 0.061], radius: 0 }, { role: "photo-tile", rect: [-0.102, 0.205, 0.734, 0.091], radius: 0 }, { role: "photo-tile", rect: [-0.044, 0.244, 0.326, 0.061], radius: 0 }, { role: "plate", rect: [0, 0.38, 1, 0.025], radius: 0 }, { role: "photo-tile", rect: [0, 0.38, 0.999, 0.022], radius: 0 }] }, { format: "email-body", size: [1200, 7600], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 6e-3, 0.906, 0.985], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 134, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.085], radius: 0 }, { role: "photo-tile", rect: [0, 0.085, 1, 0.014], radius: 0 }, { role: "plate", rect: [0, 0.099, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.122, 1, 0.228], radius: 0 }, { role: "photo-tile", rect: [0, 0.122, 1, 0.228], radius: 0 }, { role: "photo-tile", rect: [0.058, 0.131, 0.885, 0.163], radius: 28 }, { role: "plate", rect: [0.304, 0.306, 0.392, 0.016], radius: 30 }, { role: "plate", rect: [0, 0.349, 1, 0.076], radius: 0 }, { role: "plate", rect: [0.304, 0.396, 0.392, 0.016], radius: 30 }, { role: "plate", rect: [0, 0.42, 0.999, 0.031], radius: 0 }, { role: "texture", rect: [0, 0.451, 1, 0.199], radius: 0 }, { role: "plate", rect: [0, 0.65, 1, 0.033], radius: 0 }, { role: "plate", rect: [0.343, 0.659, 0.313, 0.015], radius: 25 }, { role: "texture", rect: [0, 0.683, 1, 0.228], radius: 0 }] }, { format: "email-body", size: [1200, 2269], accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.059, 0.055, 0.881, 0.907], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.044, rotation: 0, offerFontSize: 134, offerText: "20% OFF" }, elements: [{ role: "texture", rect: [0, 0.763, 1, 0.254], radius: 0 }, { role: "plate", rect: [0.304, 0.92, 0.392, 0.053], radius: 30 }, { role: "photo-tile", rect: [0, 0, 1, 0.763], radius: 0 }, { role: "photo-tile", rect: [0, 0, 1, 0.763], radius: 0 }, { role: "accent-field", rect: [0, 0, 1, 0.763], radius: 0 }, { role: "plate", rect: [0.304, 0.68, 0.392, 0.053], radius: 30 }, { role: "photo-tile", rect: [0.058, 0.092, 0.885, 0.547], radius: 28 }, { role: "texture", rect: [0.35, 0.032, 0.122, 0.03], radius: 0 }, { role: "texture", rect: [0.822, 0.098, 0.012, 6e-3], radius: 0 }] }, { format: "email-body", size: [1200, 5638], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.045, 8e-3, 0.916, 0.98], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.055, rotation: 0, offerFontSize: 200, offerText: "NEW S TYLES ADDED" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.103], radius: 0 }, { role: "photo-tile", rect: [0, 0.103, 1, 0.02], radius: 0 }, { role: "plate", rect: [0, 0.123, 1, 0.03], radius: 0 }, { role: "photo-tile", rect: [0, 0.153, 1, 0.265], radius: 0 }, { role: "photo-tile", rect: [-1.388, 0.076, 2.753, 0.242], radius: 0 }, { role: "photo-tile", rect: [0.224, 0.231, 0.455, 0.097], radius: 0 }, { role: "photo-tile", rect: [0.6, 0.2, 0.481, 0.102], radius: 0 }, { role: "photo-tile", rect: [-0.115, 0.225, 0.536, 0.114], radius: 0 }, { role: "photo-tile", rect: [0.483, 0.253, 0.382, 0.081], radius: 0 }, { role: "photo-tile", rect: [-0.077, 0.264, 0.371, 0.079], radius: 0 }, { role: "photo-tile", rect: [-1.237, 0.252, 3.259, 0.258], radius: 0 }, { role: "plate", rect: [0.567, 0.378, 0.392, 0.021], radius: 30 }, { role: "texture", rect: [0, 0.418, 1, 0.226], radius: 0 }, { role: "plate", rect: [0, 0.644, 1, 0.044], radius: 0 }] }, { format: "email-body", size: [1200, 1840], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.158, 0.035, 0.686, 0.043], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.043, rotation: 0, offerFontSize: 85, offerText: "New Styles, Top Brands" }, elements: [{ role: "texture", rect: [0.041, 0.099, 0.919, 0.901], radius: 0 }, { role: "texture", rect: [0.041, 0.099, 0.439, 0.286], radius: 25 }, { role: "texture", rect: [0.521, 0.099, 0.439, 0.286], radius: 25 }, { role: "texture", rect: [0.041, 0.407, 0.439, 0.286], radius: 25 }, { role: "texture", rect: [0.521, 0.407, 0.439, 0.286], radius: 25 }, { role: "texture", rect: [0.041, 0.714, 0.439, 0.286], radius: 25 }, { role: "texture", rect: [0.521, 0.714, 0.439, 0.286], radius: 25 }] }, { format: "email-body", size: [1200, 6382], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 7e-3, 0.906, 0.982], align: "left", tone: "ink", toneHex: "#F14222", register: "sentence", offerLines: 1, capHeight: 0.016, rotation: 0, offerFontSize: 134, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.091], radius: 0 }, { role: "plate", rect: [0, 0.091, 1, 0.027], radius: 0 }, { role: "photo-tile", rect: [0, 0.118, 1, 0.257], radius: 0 }, { role: "photo-tile", rect: [0.058, 0.129, 0.885, 0.195], radius: 28 }, { role: "photo-tile", rect: [-0.025, 0.139, 0.994, 0.188], radius: 0 }, { role: "plate", rect: [0.304, 0.338, 0.392, 0.019], radius: 30 }, { role: "plate", rect: [0, 0.368, 0.999, 0.037], radius: 0 }, { role: "texture", rect: [0, 0.405, 1, 0.237], radius: 0 }, { role: "plate", rect: [0, 0.642, 1, 0.039], radius: 0 }, { role: "plate", rect: [0.343, 0.652, 0.313, 0.018], radius: 25 }, { role: "texture", rect: [0, 0.681, 1, 0.247], radius: 0 }, { role: "texture", rect: [0.046, 0.689, 0.908, 0.227], radius: 32 }, { role: "photo-tile", rect: [0.046, 0.689, 0.908, 0.265], radius: 0 }, { role: "plate", rect: [0, 0.928, 1, 0.072], radius: 0 }] }, { format: "email-body", size: [1200, 6602], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 7e-3, 0.906, 0.983], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.015, rotation: 0, offerFontSize: 134, offerText: "20% OFF" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.098], radius: 0 }, { role: "plate", rect: [0, 0.098, 1, 0.026], radius: 0 }, { role: "photo-tile", rect: [0, 0.123, 1, 0.242], radius: 0 }, { role: "photo-tile", rect: [0, 0.123, 1, 0.249], radius: 0 }, { role: "accent-field", rect: [0, 0.123, 1, 0.249], radius: 0 }, { role: "photo-tile", rect: [0.058, 0.134, 0.885, 0.188], radius: 28 }, { role: "photo-tile", rect: [-0.025, 0.143, 0.994, 0.182], radius: 0 }, { role: "plate", rect: [0.304, 0.336, 0.392, 0.018], radius: 30 }, { role: "plate", rect: [0, 0.365, 0.999, 0.036], radius: 0 }, { role: "texture", rect: [0, 0.401, 1, 0.229], radius: 0 }, { role: "plate", rect: [0, 0.629, 1, 0.038], radius: 0 }, { role: "plate", rect: [0.333, 0.64, 0.334, 0.017], radius: 25 }, { role: "texture", rect: [0, 0.667, 1, 0.263], radius: 0 }, { role: "photo-tile", rect: [0.043, 0.695, 0.44, 0.071], radius: 28 }] }, { format: "email-body", size: [1200, 4945], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 9e-3, 0.906, 0.977], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.01, rotation: 0, offerFontSize: 70, offerText: "Sender Name" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.13], radius: 0 }, { role: "plate", rect: [0, 0.13, 1, 0.034], radius: 0 }, { role: "photo-tile", rect: [0, 0.165, 1, 0.339], radius: 0 }, { role: "plate", rect: [0, 0.503, 0.999, 0.048], radius: 0 }, { role: "texture", rect: [0, 0.551, 1, 0.305], radius: 0 }, { role: "plate", rect: [0, 0.856, 1, 0.051], radius: 0 }, { role: "plate", rect: [0.333, 0.87, 0.334, 0.023], radius: 25 }, { role: "plate", rect: [0, 0.907, 1, 0.093], radius: 0 }, { role: "texture", rect: [0.822, 0.916, 0.05, 0.012], radius: 0 }, { role: "texture", rect: [0.889, 0.916, 0.05, 0.012], radius: 0 }] }, { format: "email-body", size: [1200, 7990], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.048, 6e-3, 0.914, 0.986], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.046, rotation: 0, offerFontSize: 235, offerText: "BRAN DS IN DEMAN  D" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.073], radius: 0 }, { role: "photo-tile", rect: [0, 0.073, 1, 0.014], radius: 0 }, { role: "photo-tile", rect: [0, 0.087, 1, 0.014], radius: 0 }, { role: "plate", rect: [0, 0.101, 1, 0.021], radius: 0 }, { role: "photo-tile", rect: [0, 0.122, 1, 0.383], radius: 0 }, { role: "photo-tile", rect: [0.255, 0.134, 0.49, 0.015], radius: 32 }, { role: "photo-tile", rect: [0.055, 0.294, 0.428, 0.055], radius: 28 }, { role: "photo-tile", rect: [0.517, 0.294, 0.428, 0.055], radius: 28 }, { role: "photo-tile", rect: [0.055, 0.353, 0.428, 0.055], radius: 28 }, { role: "photo-tile", rect: [0.517, 0.353, 0.428, 0.055], radius: 28 }, { role: "photo-tile", rect: [0.055, 0.413, 0.428, 0.055], radius: 28 }, { role: "photo-tile", rect: [0.517, 0.413, 0.428, 0.055], radius: 28 }, { role: "plate", rect: [0.208, 0.479, 0.584, 0.014], radius: 25 }, { role: "plate", rect: [0, 0.505, 1, 0.02], radius: 0 }] }, { format: "email-body", size: [1200, 5068], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 9e-3, 0.906, 0.978], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.034, rotation: 0, offerFontSize: 235, offerText: "BES TSELLERS" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.127], radius: 0 }, { role: "photo-tile", rect: [0, 0.127, 1, 0.022], radius: 0 }, { role: "plate", rect: [0, 0.149, 1, 0.034], radius: 0 }, { role: "photo-tile", rect: [0, 0.182, 1, 0.247], radius: 0 }, { role: "texture", rect: [0.07, 0.255, 0.874, 0.032], radius: 0 }, { role: "texture", rect: [0.168, 0.228, 0.663, 0.02], radius: 0 }, { role: "photo-tile", rect: [0.255, 0.199, 0.49, 0.023], radius: 32 }, { role: "photo-tile", rect: [0, 0.193, 1, 0.254], radius: 0 }, { role: "plate", rect: [0.304, 0.379, 0.392, 0.024], radius: 30 }, { role: "texture", rect: [0, 0.43, 1, 0.101], radius: 0 }, { role: "plate", rect: [0.304, 0.487, 0.392, 0.024], radius: 30 }, { role: "plate", rect: [0, 0.53, 1, 0.031], radius: 0 }, { role: "photo-tile", rect: [0, 0.53, 0.999, 0.028], radius: 0 }, { role: "texture", rect: [0, 0.562, 1, 0.298], radius: 0 }] }, { format: "email-body", size: [1200, 4517], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 0.01, 0.906, 0.975], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.011, rotation: 0, offerFontSize: 70, offerText: "Sender Name" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.143], radius: 0 }, { role: "photo-tile", rect: [0, 0.143, 1, 0.024], radius: 0 }, { role: "plate", rect: [0, 0.167, 1, 0.038], radius: 0 }, { role: "photo-tile", rect: [0, 0.205, 1, 0.234], radius: 0 }, { role: "plate", rect: [0, 0.438, 1, 0.07], radius: 0 }, { role: "photo-tile", rect: [0, 0.508, 0.999, 0.031], radius: 0 }, { role: "texture", rect: [0, 0.508, 1, 0.334], radius: 0 }, { role: "plate", rect: [0, 0.843, 1, 0.055], radius: 0 }, { role: "plate", rect: [0.333, 0.858, 0.334, 0.025], radius: 25 }, { role: "texture", rect: [0, 0.898, 1, 0.102], radius: 0 }, { role: "texture", rect: [0.822, 0.908, 0.05, 0.013], radius: 0 }, { role: "texture", rect: [0.889, 0.908, 0.05, 0.013], radius: 0 }] }, { format: "email-body", size: [1200, 5398], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.055, 9e-3, 0.906, 0.979], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.055, rotation: 0, offerFontSize: 400, offerText: "Labor" }, elements: [{ role: "texture", rect: [0, 0, 1, 0.119], radius: 0 }, { role: "plate", rect: [0, 0.119, 1, 0.031], radius: 0 }, { role: "photo-tile", rect: [0, 0.151, 0.999, 0.302], radius: 0 }, { role: "photo-tile", rect: [0, 0.15, 0.999, 0.302], radius: 0 }, { role: "plate", rect: [0.304, 0.395, 0.392, 0.022], radius: 30 }, { role: "photo-tile", rect: [0, 0.151, 0.999, 0.02], radius: 0 }, { role: "texture", rect: [0, 0.452, 1, 0.107], radius: 0 }, { role: "plate", rect: [0.304, 0.518, 0.392, 0.022], radius: 30 }, { role: "plate", rect: [0, 0.559, 1, 0.029], radius: 0 }, { role: "photo-tile", rect: [0, 0.559, 0.999, 0.026], radius: 0 }, { role: "texture", rect: [0, 0.589, 1, 0.28], radius: 0 }, { role: "plate", rect: [0, 0.868, 1, 0.046], radius: 0 }, { role: "plate", rect: [0.333, 0.881, 0.334, 0.021], radius: 25 }, { role: "plate", rect: [0, 0.915, 1, 0.085], radius: 0 }] }, { format: "email-body", size: [1201, 6147], signature: false, copy: { rect: [0.059, 6e-3, 0.864, 0.971], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.048, rotation: 0, offerFontSize: 400, offerText: "Labor" }, elements: [{ role: "photo-tile", rect: [0, 0, 0.999, 0.018], radius: 0 }, { role: "plate", rect: [0, 0.018, 0.999, 0.028], radius: 0 }, { role: "plate", rect: [0, 0.643, 0.999, 0.041], radius: 0 }, { role: "plate", rect: [0.301, 0.654, 0.396, 0.018], radius: 25 }, { role: "plate", rect: [1e-3, 0.952, 0.999, 0.041], radius: 0 }, { role: "plate", rect: [0.302, 0.963, 0.396, 0.018], radius: 25 }, { role: "texture", rect: [0, 0.397, 0.999, 0.246], radius: 0 }, { role: "texture", rect: [1e-3, 0.707, 0.999, 0.246], radius: 0 }, { role: "plate", rect: [0, 0.376, 0.999, 0.026], radius: 0 }, { role: "photo-tile", rect: [0, 0.372, 0.998, 0.023], radius: 0 }, { role: "photo-tile", rect: [1e-3, 0.684, 0.998, 0.023], radius: 0 }, { role: "plate", rect: [1e-3, 0.288, 0.999, 0.083], radius: 0 }, { role: "plate", rect: [0.305, 0.336, 0.391, 0.02], radius: 30 }, { role: "photo-tile", rect: [1e-3, 0.046, 0.998, 0.243], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.053, 0.215, 0.885, 0.942], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.069, rotation: 0, offerFontSize: 101, offerText: "20% OFF" }, elements: [{ role: "texture", rect: [0, -0.213, 1, 1.25], radius: 0 }, { role: "photo-tile", rect: [0.05, 0.142, 0.9, 0.821], radius: 21 }, { role: "plate", rect: [0.282, 1.082, 0.435, 0.111], radius: 30 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.072, 0.226, 0.854, 0.87], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.065, rotation: 0, offerFontSize: 118, offerText: "20% OFF" }, elements: [{ role: "texture", rect: [0.488, 0.127, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.501, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.125, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.543, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.555, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.568, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.597, 0.13, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.512, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.533, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "accent-field", rect: [0, -0.164, 1, 1.422], radius: 0 }, { role: "photo-tile", rect: [0.07, 0.154, 0.86, 0.804], radius: 25 }, { role: "photo-tile", rect: [-0.01, 0.192, 0.987, 0.776], radius: 0 }, { role: "plate", rect: [0.282, 1.036, 0.435, 0.089], radius: 30 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.059, 0.268, 0.881, 0.625], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.047, rotation: 0, offerFontSize: 121, offerText: "20% OFF" }, elements: [{ role: "accent-field", rect: [0, 0, 1, 1], radius: 0 }, { role: "photo-tile", rect: [0.057, 0.216, 0.885, 0.582], radius: 26 }, { role: "photo-tile", rect: [-0.025, 0.243, 1.017, 0.562], radius: 0 }, { role: "plate", rect: [0.282, 0.844, 0.435, 0.063], radius: 30 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.241, 0.798, 0.213], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.11, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.712, -0.814, 2.278, 2.709], radius: 0 }, { role: "photo-bleed", rect: [-0.712, -0.814, 2.278, 2.709], radius: 0 }, { role: "photo-tile", rect: [0.572, -0.043, 0.647, 0.833], radius: 0 }, { role: "photo-tile", rect: [-0.334, 0.029, 0.921, 1.14], radius: 0 }, { role: "texture", rect: [0.489, 0.141, 0.011, 0.013], radius: 0 }, { role: "texture", rect: [0.519, 0.139, 0.01, 0.015], radius: 0 }, { role: "texture", rect: [0.538, 0.144, 9e-3, 0.01], radius: 0 }, { role: "texture", rect: [0.548, 0.144, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.559, 0.144, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.585, 0.144, 0.01, 0.014], radius: 0 }, { role: "photo-tile", rect: [0.227, 0.591, 0.399, 0.399], radius: 0 }, { role: "photo-tile", rect: [0.714, 0.525, 0.301, 0.694], radius: 0 }, { role: "photo-tile", rect: [0.519, 0.506, 0.432, 0.863], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.239, 0.798, 0.171], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.088, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.72, -0.595, 2.301, 2.189], radius: 0 }, { role: "photo-bleed", rect: [-0.72, -0.595, 2.301, 2.189], radius: 0 }, { role: "photo-tile", rect: [0.494, -0.041, 0.735, 0.757], radius: 0 }, { role: "texture", rect: [0.488, 0.127, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.501, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.125, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.543, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.555, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.568, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.597, 0.13, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.512, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.533, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "photo-bleed", rect: [-0.428, 0.022, 1.103, 1.093], radius: 0 }, { role: "photo-tile", rect: [0.054, 0.559, 0.514, 0.412], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.404, 0.798, 0.12], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.062, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.712, -0.127, 2.278, 1.524], radius: 0 }, { role: "photo-bleed", rect: [-0.712, -0.127, 2.278, 1.524], radius: 0 }, { role: "photo-tile", rect: [0.513, -0.036, 0.485, 0.273], radius: 0 }, { role: "photo-tile", rect: [0.339, 0.134, 1.019, 0.738], radius: 0 }, { role: "photo-tile", rect: [-0.048, -0.065, 0.383, 0.399], radius: 0 }, { role: "photo-tile", rect: [-0.484, 0.198, 1.254, 0.874], radius: 0 }, { role: "photo-tile", rect: [0.615, 0.633, 0.428, 0.506], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.588, 0.522, 0.622], radius: 0 }, { role: "texture", rect: [0.485, 0.284, 0.017, 0.011], radius: 0 }, { role: "texture", rect: [0.502, 0.286, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.529, 0.282, 0.016, 0.012], radius: 0 }, { role: "texture", rect: [0.557, 0.286, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.571, 0.286, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.588, 0.286, 0.016, 8e-3], radius: 0 }] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.544, 0.089, 0.435, 0.843], align: "right", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.237, rotation: 0, offerFontSize: 134, offerText: "SUMMER\nPRICE DROPS" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }, { role: "photo-tile", rect: [0.487, -0.043, 0.562, 1.086], radius: 0 }, { role: "plate", rect: [0.683, 0.495, 0.294, 0.115], radius: 26 }, { role: "texture", rect: [0.873, 0.733, 0.098, 0.067], radius: 0 }, { role: "texture", rect: [0.72, 0.74, 0.117, 0.053], radius: 0 }, { role: "texture", rect: [0.601, 0.731, 8e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.637, 0.731, 7e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.658, 0.731, 8e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.523, 0.865, 0.136, 0.045], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.017, 0.046, 0.962, 0.886], align: "right", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.237, rotation: 0, offerFontSize: 134, offerText: "SUMMER\nPRICE DROPS" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }, { role: "photo-tile", rect: [0.487, -0.043, 0.562, 1.086], radius: 0 }, { role: "plate", rect: [0.683, 0.495, 0.294, 0.115], radius: 26 }, { role: "texture", rect: [0.873, 0.733, 0.098, 0.067], radius: 0 }, { role: "texture", rect: [0.72, 0.74, 0.117, 0.053], radius: 0 }, { role: "texture", rect: [0.601, 0.731, 8e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.637, 0.731, 7e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.658, 0.731, 8e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.523, 0.865, 0.136, 0.045], radius: 0 }, { role: "photo-tile", rect: [-0.446, -0.671, 0.718, 1.28], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.065, 0.068, 0.793, 0.841], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.17, rotation: 0, offerFontSize: 208, offerText: "Labor Day Sale" }, elements: [{ role: "photo-tile", rect: [-0.245, -0.152, 1.334, 0.646], radius: 0 }, { role: "photo-tile", rect: [0.697, 0.329, 0.205, 0.645], radius: 0 }, { role: "photo-tile", rect: [0.603, 0.389, 0.189, 0.736], radius: 0 }, { role: "photo-tile", rect: [0.416, 0.364, 0.269, 0.421], radius: 0 }, { role: "photo-tile", rect: [0.771, 0.351, 0.332, 0.647], radius: 0 }, { role: "photo-tile", rect: [0.149, 0.364, 0.165, 0.509], radius: 0 }, { role: "photo-tile", rect: [0.314, 0.311, 0.186, 0.66], radius: 0 }, { role: "photo-tile", rect: [-0.148, 0.457, 0.564, 0.601], radius: 0 }, { role: "plate", rect: [0.065, 0.818, 0.294, 0.115], radius: 26 }, { role: "photo-tile", rect: [0.48, 0.721, 0.141, 0.309], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.046, 0.068, 0.793, 0.404], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.17, rotation: 0, offerFontSize: 208, offerText: "Labor Day Sale" }, elements: [{ role: "photo-tile", rect: [-0.245, 0.011, 1.334, 0.646], radius: 0 }, { role: "plate", rect: [0.046, 0.394, 0.25, 0.098], radius: 22 }, { role: "photo-tile", rect: [0.774, 0.427, 0.147, 0.655], radius: 0 }, { role: "photo-tile", rect: [0.674, 0.394, 0.192, 0.691], radius: 0 }, { role: "photo-tile", rect: [0.757, 0.3, 0.386, 0.723], radius: 0 }, { role: "photo-tile", rect: [0.556, 0.645, 0.179, 0.515], radius: 0 }, { role: "photo-tile", rect: [0.508, 0.5, 0.167, 0.323], radius: 0 }, { role: "photo-tile", rect: [0.359, 0.338, 0.184, 0.685], radius: 0 }, { role: "photo-tile", rect: [-0.057, 0.5, 0.514, 0.533], radius: 0 }, { role: "photo-tile", rect: [-0.028, 0.729, 0.228, 0.358], radius: 0 }] }, { format: "text-banner-mobile", size: [398, 57], signature: false, copy: { rect: [0, -0.023, 0.993, 1.042], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 1.042, rotation: 0, offerFontSize: 87, offerText: "70 % OFF" }, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.025, 0.03, 0.954, 0.903], align: "right", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.237, rotation: 0, offerFontSize: 134, offerText: "SUMMER\nPRICE DROPS" }, elements: [{ role: "photo-tile", rect: [-0.446, -0.671, 0.718, 1.28], radius: 0 }, { role: "photo-tile", rect: [0.489, -0.043, 0.562, 1.086], radius: 0 }, { role: "plate", rect: [0.683, 0.495, 0.294, 0.115], radius: 26 }, { role: "texture", rect: [0.873, 0.733, 0.098, 0.067], radius: 0 }, { role: "texture", rect: [0.72, 0.74, 0.117, 0.053], radius: 0 }, { role: "texture", rect: [0.601, 0.731, 8e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.637, 0.731, 7e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.658, 0.731, 8e-3, 0.014], radius: 0 }, { role: "texture", rect: [0.523, 0.865, 0.136, 0.045], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.132, 0.057, 0.805, 0.36], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.208, rotation: 0, offerFontSize: 175, offerText: "SUMMER\nPRICE DROPS" }, elements: [{ role: "photo-tile", rect: [-0.084, -0.187, 1.133, 0.664], radius: 122 }, { role: "texture", rect: [0.489, 0.956, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.502, 0.958, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.954, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.544, 0.958, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.555, 0.958, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.568, 0.958, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.598, 0.959, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.513, 0.958, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.534, 0.958, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.412, 0.386, 0.121, 0.043], radius: 0 }, { role: "texture", rect: [0.223, 0.39, 0.145, 0.034], radius: 0 }, { role: "texture", rect: [0.077, 0.385, 0.01, 9e-3], radius: 0 }, { role: "texture", rect: [0.147, 0.385, 0.01, 9e-3], radius: 0 }] }, { format: "email-hero", size: [1200, 1505], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41" }, signature: false, copy: { rect: [0.053, 0.045, 0.894, 0.91], align: "left", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.099, rotation: 0, offerFontSize: 217, offerText: "DEALS" }, elements: [{ role: "plate", rect: [0.044, 0.037, 0.911, 0.034], radius: 0 }, { role: "texture", rect: [0.044, 0.037, 0.911, 0.034], radius: 0 }, { role: "plate", rect: [0.913, 0.072, 0.042, 0.856], radius: 0 }, { role: "texture", rect: [0.913, 0.072, 0.042, 0.856], radius: 0 }, { role: "plate", rect: [0.044, 0.928, 0.911, 0.034], radius: 0 }, { role: "texture", rect: [0.044, 0.928, 0.911, 0.034], radius: 0 }, { role: "plate", rect: [0.044, 0.072, 0.042, 0.856], radius: 0 }, { role: "texture", rect: [0.044, 0.072, 0.042, 0.856], radius: 0 }, { role: "plate", rect: [0.304, 0.809, 0.392, 0.08], radius: 30 }] }, { format: "email-hero", size: [1200, 716], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.127, 0.221, 0.749, 0.569], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.569, rotation: 0, offerFontSize: 251, offerText: "NEW ARRIVALS" }, elements: [{ role: "photo-tile", rect: [0.028, 0.05, 0.943, 0.899], radius: 25 }] }, { format: "email-hero", size: [1200, 1157], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41" }, signature: false, copy: { rect: [0.023, 0.345, 0.847, 0.472], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 2, capHeight: 0.306, rotation: 0, offerFontSize: 167, offerText: "Upgrade Your Adventure" }, elements: [{ role: "photo-tile", rect: [0.165, 0.018, 0.505, 0.295], radius: 0 }, { role: "texture", rect: [0.152, 8e-3, 0.524, 0.315], radius: 0 }, { role: "texture", rect: [0.673, -0.122, 0.349, 0.478], radius: 0 }, { role: "plate", rect: [0.058, 0.735, 0.392, 0.104], radius: 30 }, { role: "photo-tile", rect: [0.669, 0.626, 0.359, 0.329], radius: 0 }, { role: "texture", rect: [0.652, 0.609, 0.393, 0.362], radius: 0 }] }, { format: "email-body", size: [1200, 2115], ground: { role: "photo-bleed" }, accent: { hue: "#F14829" }, signature: false, copy: { rect: [0.283, 0.91, 0.435, 0.028], align: "centre", tone: "cream", toneHex: "#F5EBDF", register: "sentence", offerLines: 1, capHeight: 0.028, rotation: 0, offerFontSize: 64, offerText: "Shop All Top Brands" }, elements: [{ role: "plate", rect: [0.198, 0.894, 0.604, 0.057], radius: 30 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.035, 0.013, 0.952, 0.942], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.312, rotation: 0, offerFontSize: 182, offerText: "Labor\nDay Sale" }, elements: [{ role: "photo-tile", rect: [-0.071, -0.345, 0.551, 1.519], radius: 9 }, { role: "photo-tile", rect: [-0.039, 0.202, 0.413, 0.146], radius: 8 }, { role: "accent-field", rect: [0.284, 0.891, 0.02, 0.051], radius: 0 }, { role: "photo-tile", rect: [0.64, -0.07, 0.431, 0.392], radius: 7 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.046, 0.079, 0.889, 0.667], align: "centre", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.19, rotation: 0, offerFontSize: 233, offerText: "Labor Day Sale" }, elements: [{ role: "photo-tile", rect: [-0.32, -0.034, 1.483, 0.717], radius: 0 }, { role: "plate", rect: [0.046, 0.427, 0.25, 0.098], radius: 22 }, { role: "photo-tile", rect: [0.728, 0.37, 0.165, 0.713], radius: 0 }, { role: "photo-tile", rect: [0.585, 0.353, 0.26, 0.765], radius: 0 }, { role: "photo-tile", rect: [0.799, 0.599, 0.181, 0.35], radius: 0 }, { role: "photo-tile", rect: [0.47, 0.425, 0.202, 0.405], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.035, 0.236, 0.4, 0.697], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.312, rotation: 0, offerFontSize: 182, offerText: "Labor\nDay Sale" }, elements: [{ role: "photo-tile", rect: [-0.066, -0.294, 0.551, 1.519], radius: 9 }, { role: "texture", rect: [0.284, 0.869, 0.02, 0.051], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.035, 0.013, 0.952, 0.942], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.312, rotation: 0, offerFontSize: 182, offerText: "Labor\nDay Sale" }, elements: [{ role: "photo-tile", rect: [-0.071, -0.345, 0.551, 1.519], radius: 9 }, { role: "photo-tile", rect: [-0.039, 0.202, 0.413, 0.146], radius: 8 }, { role: "accent-field", rect: [0.284, 0.891, 0.02, 0.051], radius: 0 }, { role: "texture", rect: [0.778, 0.894, 0.075, 0.051], radius: 0 }, { role: "texture", rect: [0.672, 0.876, 8e-3, 0.018], radius: 0 }, { role: "texture", rect: [0.648, 0.882, 0.012, 0.019], radius: 0 }, { role: "texture", rect: [0.663, 0.877, 7e-3, 0.019], radius: 0 }, { role: "texture", rect: [0.705, 0.881, 0.012, 0.022], radius: 0 }, { role: "texture", rect: [0.695, 0.878, 9e-3, 0.02], radius: 0 }, { role: "texture", rect: [0.683, 0.875, 0.01, 0.019], radius: 0 }, { role: "texture", rect: [0.645, 0.904, 0.072, 0.059], radius: 0 }, { role: "texture", rect: [0.48, 0.896, 0.104, 0.047], radius: 0 }, { role: "photo-tile", rect: [0.64, -0.07, 0.431, 0.392], radius: 7 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.241, 0.798, 0.213], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.11, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.712, -0.814, 2.278, 2.709], radius: 0 }, { role: "photo-tile", rect: [0.572, -0.043, 0.647, 0.833], radius: 0 }, { role: "photo-tile", rect: [-0.334, 0.029, 0.921, 1.14], radius: 0 }, { role: "texture", rect: [0.489, 0.141, 0.011, 0.013], radius: 0 }, { role: "texture", rect: [0.519, 0.139, 0.01, 0.015], radius: 0 }, { role: "texture", rect: [0.538, 0.144, 9e-3, 0.01], radius: 0 }, { role: "texture", rect: [0.548, 0.144, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.559, 0.144, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.585, 0.144, 0.01, 0.014], radius: 0 }, { role: "photo-tile", rect: [0.227, 0.591, 0.399, 0.399], radius: 0 }, { role: "photo-tile", rect: [0.714, 0.525, 0.301, 0.694], radius: 0 }, { role: "photo-tile", rect: [0.519, 0.506, 0.432, 0.863], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.239, 0.798, 0.171], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.088, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.72, -0.595, 2.301, 2.189], radius: 0 }, { role: "photo-tile", rect: [0.494, -0.041, 0.735, 0.757], radius: 0 }, { role: "texture", rect: [0.488, 0.127, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.501, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.125, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.543, 0.129, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.555, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.568, 0.129, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.597, 0.13, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.512, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.533, 0.129, 9e-3, 9e-3], radius: 0 }, { role: "photo-bleed", rect: [-0.428, 0.022, 1.103, 1.093], radius: 0 }, { role: "photo-tile", rect: [0.054, 0.559, 0.514, 0.412], radius: 0 }, { role: "photo-tile", rect: [0.675, 0.512, 0.388, 0.715], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.1, 0.404, 0.798, 0.12], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.062, rotation: 0, offerFontSize: 160, offerText: "Labor Day Sale" }, elements: [{ role: "photo-bleed", rect: [-0.712, -0.09, 2.278, 1.524], radius: 0 }, { role: "photo-tile", rect: [0.513, -0.036, 0.485, 0.273], radius: 0 }, { role: "photo-tile", rect: [0.339, 0.134, 1.019, 0.738], radius: 0 }, { role: "photo-tile", rect: [-0.048, -0.065, 0.383, 0.399], radius: 0 }, { role: "photo-tile", rect: [-0.484, 0.198, 1.254, 0.874], radius: 0 }, { role: "photo-tile", rect: [0.615, 0.633, 0.428, 0.506], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.588, 0.522, 0.622], radius: 0 }, { role: "texture", rect: [0.485, 0.284, 0.017, 0.011], radius: 0 }, { role: "texture", rect: [0.502, 0.286, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.529, 0.282, 0.016, 0.012], radius: 0 }, { role: "texture", rect: [0.557, 0.286, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.571, 0.286, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.588, 0.286, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.605, 0.284, 0.01, 0.01], radius: 0 }] }, { format: "email-hero", size: [1200, 1056], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.056, 0.082, 0.486, 0.811], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.272, rotation: 0, offerFontSize: 395, offerText: "SALE" }, elements: [{ role: "texture", rect: [0, 0, 0.608, 1], radius: 0 }, { role: "plate", rect: [0.101, 0.802, 0.392, 0.114], radius: 30 }, { role: "photo-tile", rect: [0.051, 0.057, 0.49, 0.111], radius: 32 }] }, { format: "email-hero", size: [1200, 1056], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.056, 0.082, 0.486, 0.811], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.272, rotation: 0, offerFontSize: 395, offerText: "SALE" }, elements: [{ role: "texture", rect: [0, 0, 0.608, 1], radius: 0 }, { role: "plate", rect: [0.101, 0.802, 0.392, 0.114], radius: 30 }, { role: "photo-tile", rect: [0.051, 0.057, 0.49, 0.111], radius: 32 }, { role: "photo-tile", rect: [0.592, 0.564, 0.435, 0.494], radius: 0 }, { role: "photo-tile", rect: [0.58, 1.358, 0.488, 0.555], radius: 0 }, { role: "photo-tile", rect: [0.648, 1.039, 0.324, 0.368], radius: 0 }, { role: "photo-tile", rect: [0.592, 4e-3, 0.435, 0.496], radius: 0 }, { role: "photo-tile", rect: [0.693, -0.708, 0.234, 0.667], radius: 0 }] }, { format: "email-hero", size: [1200, 1674], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.059, 0.027, 0.881, 0.916], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.06, rotation: 0, offerFontSize: 134, offerText: "20% OFF" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1.028], radius: 0 }, { role: "accent-field", rect: [0, 0, 1, 1.028], radius: 0 }, { role: "photo-tile", rect: [0.058, 0.09, 0.885, 0.742], radius: 28 }, { role: "photo-tile", rect: [-0.025, 0.127, 1.017, 0.718], radius: 0 }, { role: "accent-field", rect: [0.058, 0.138, 0.439, 0.093] }, { role: "accent-field", rect: [0.755, 0.268, 0.237, 0.093], radius: 28 }, { role: "accent-field", rect: [-0.025, 0.541, 0.348, 0.093], radius: 28 }, { role: "accent-field", rect: [0.518, 0.784, 0.452, 0.06], radius: 28 }, { role: "accent-field", rect: [-0.025, 0.608, 0.468, 0.093], radius: 28 }, { role: "accent-field", rect: [0.032, 0.685, 0.378, 0.065], radius: 28 }, { role: "accent-field", rect: [0.057, 0.525, 0.026, 0.016], radius: 0 }, { role: "accent-field", rect: [0.921, 0.249, 0.022, 0.019], radius: 0 }, { role: "accent-field", rect: [0.917, 0.361, 0.027, 0.016], radius: 0 }, { role: "accent-field", rect: [0.058, 0.231, 0.022, 0.019], radius: 0 }] }, { format: "email-hero", size: [1200, 1674], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.059, 0.026, 0.881, 0.917], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.06, rotation: 0, offerFontSize: 134, offerText: "20% OFF" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1.028], radius: 0 }, { role: "accent-field", rect: [0, 0, 1, 1.028], radius: 0 }, { role: "photo-tile", rect: [0.058, 0.09, 0.885, 0.742], radius: 28 }, { role: "photo-tile", rect: [-0.025, 0.127, 1.017, 0.718], radius: 0 }, { role: "accent-field", rect: [0.058, 0.138, 0.439, 0.093] }, { role: "accent-field", rect: [0.755, 0.268, 0.237, 0.093], radius: 28 }, { role: "accent-field", rect: [-0.025, 0.541, 0.348, 0.093], radius: 28 }, { role: "accent-field", rect: [0.518, 0.784, 0.452, 0.06], radius: 28 }, { role: "accent-field", rect: [-0.025, 0.608, 0.468, 0.093], radius: 28 }, { role: "accent-field", rect: [0.032, 0.685, 0.378, 0.065], radius: 28 }, { role: "accent-field", rect: [0.057, 0.525, 0.026, 0.016], radius: 0 }, { role: "accent-field", rect: [0.921, 0.249, 0.022, 0.019], radius: 0 }, { role: "accent-field", rect: [0.917, 0.361, 0.027, 0.016], radius: 0 }, { role: "accent-field", rect: [0.058, 0.231, 0.022, 0.019], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.093, 0.123, 0.835, 0.351], align: "left", tone: "cream", toneHex: "#8CB2DF", register: "display", offerLines: 1, capHeight: 0.166, rotation: 0, offerFontSize: 429, offerText: "Labor" }, elements: [{ role: "photo-bleed", rect: [-1e-3, 0, 1, 1], radius: 0 }, { role: "photo-tile", rect: [0.207, 0.109, 0.585, 0.066], radius: 34 }, { role: "texture", rect: [0.531, 0.815, 0.017, 0.011], radius: 0 }, { role: "texture", rect: [0.549, 0.818, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.575, 0.814, 0.016, 0.012], radius: 0 }, { role: "texture", rect: [0.603, 0.818, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.618, 0.818, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.635, 0.818, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.651, 0.816, 0.01, 0.01], radius: 0 }, { role: "texture", rect: [0.661, 0.818, 0.011, 8e-3], radius: 0 }, { role: "texture", rect: [0.673, 0.818, 0.015, 0.012], radius: 0 }, { role: "texture", rect: [0.563, 0.818, 0.012, 8e-3], radius: 0 }, { role: "texture", rect: [0.59, 0.818, 0.012, 8e-3], radius: 0 }] }] }, { campaign: "SC26_0055 Labor Day Weekend Flash Sale", fileKey: "pGBW5tUUjZEXtvBbAeH2qm", type: "flash-sale", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#FFFFFF", roles: ["CTA"] }, signature: true, copy: { rect: [0.036, 0.16, 0.675, 0.658], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.184, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0.014, 0, 0.533, 1], radius: 0 }, { role: "photo-tile", rect: [0, 0, 0.525, 1], radius: 0 }, { role: "photo-tile", rect: [0, 0, 0.503, 1], radius: 0 }] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: true, copy: { rect: [0.137, 0.08, 0.633, 0.333], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.125, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.695], radius: 0 }, { role: "photo-tile", rect: [0, 0.54, 0.672, 0.46] }, { role: "photo-tile", rect: [0.333, 0.456, 0.43, 0.431] }, { role: "photo-tile", rect: [0.71, 0.429, 0.29, 0.571] }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: true, copy: { rect: [0.113, 0.056, 0.681, 0.287], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.108, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.617], radius: 0 }, { role: "photo-tile", rect: [0.597, 0.37, 0.403, 0.63] }, { role: "photo-tile", rect: [0.484, 0.371, 0.367, 0.629] }, { role: "photo-tile", rect: [0, 0.475, 0.787, 0.513] }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["CTA"] }, signature: true, copy: { rect: [0.081, 0.089, 0.688, 0.669], align: "left", tone: "cream", register: "display", offerLines: 2, capHeight: 0.076, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.502], radius: 0 }, { role: "photo-tile", rect: [0.588, 0.317, 0.412, 0.544] }, { role: "photo-tile", rect: [0.47, 0.313, 0.403, 0.552] }, { role: "photo-tile", rect: [0.039, 0.37, 0.409, 0.307] }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.263, 0.241, 0.472, 0.515], align: "centre", tone: "cream", register: "display", offerLines: 2, capHeight: 0.515, rotation: 0 }, elements: [{ role: "photo-bleed", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "gt", size: [704, 164], ground: { role: "texture", fill: "#F5EBDF" }, signature: false, copy: { rect: [0.1, 0.383, 0.8, 0.246], align: "centre", tone: "ink", register: "sentence", offerLines: 1, capHeight: 0.246, rotation: 0 }, elements: [] }, { format: "hero-desktop", size: [1440, 920], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.038, 0.116, 0.361, 0.746], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.184, rotation: 0, offerFontSize: 252, offerText: "75" }, elements: [{ role: "photo-tile", rect: [0.041, -1.104, 0.5, 2.53], radius: 0 }, { role: "photo-tile", rect: [0.021, -1.104, 0.5, 2.53], radius: 0 }, { role: "photo-tile", rect: [0, -1.104, 0.5, 2.53], radius: 0 }, { role: "plate", rect: [0.093, 0.784, 0.25, 0.098], radius: 22 }, { role: "accent-field", rect: [0.111, 0.636, 0.01, 0.03], radius: 0 }, { role: "texture", rect: [0.11, 0.63, 0.01, 0.035], radius: 0 }, { role: "accent-field", rect: [0.31, 0.648, 0.011, 0.045], radius: 0 }, { role: "texture", rect: [0.309, 0.648, 0.013, 0.045], radius: 0 }] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.188, 0.387, 0.627, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Climb Gear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.242, 0.241, 0.512, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s\nApparel" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.2, 0.387, 0.603, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Camp Gear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.234, 0.387, 0.54, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Bike gear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.208, 0.387, 0.59, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Backpacks" }, elements: [] }, { format: "pdp-badging-mock", size: [1747, 222], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "pdp-badging-mock", size: [679, 1403], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.468], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.055, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.499], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [679, 1403], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.946], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.035], radius: 0 }, { role: "plate", rect: [0.044, 0.014, 0.923, 0.095], radius: 0 }, { role: "plate", rect: [0.044, 0.108, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.171, 0.923, 0.959], radius: 0 }, { role: "plate", rect: [0.044, 1.13, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.219, 0.923, 0.502], radius: 0 }, { role: "texture", rect: [0.044, 1.721, 0.923, 2.037], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "email-body", size: [1200, 7718], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.049, 6e-3, 0.912, 0.985], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.01, rotation: 0, offerFontSize: 85, offerText: "Top Brands" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.091], radius: 0 }, { role: "plate", rect: [0, 0.091, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.113, 1, 0.211], radius: 0 }, { role: "plate", rect: [0.304, 0.209, 0.392, 0.016], radius: 30 }, { role: "photo-tile", rect: [0.599, 0.185, 0.066, 0.015], radius: 0 }, { role: "photo-tile", rect: [0.3, 0.185, 0.074, 0.015], radius: 0 }, { role: "plate", rect: [0, 0.324, 1, 0.075], radius: 0 }, { role: "plate", rect: [0.304, 0.37, 0.392, 0.016], radius: 30 }, { role: "plate", rect: [0, 0.399, 1, 0.021], radius: 0 }, { role: "photo-tile", rect: [0, 0.399, 0.999, 0.018], radius: 0 }, { role: "texture", rect: [0, 0.42, 1, 0.202], radius: 0 }, { role: "photo-tile", rect: [0.023, 0.421, 0.466, 0.064], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.421, 0.466, 0.064], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.488, 0.466, 0.064], radius: 23 }] }, { format: "email-body", size: [1200, 1800], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.049, 0.041, 0.773, 0.945], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.031, rotation: 0, offerFontSize: 84, offerText: "APPAREL" }, elements: [{ role: "photo-tile", rect: [0.031, 7e-3, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.209, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.612, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.411, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.814, 0.939, 0.186], radius: 25 }] }, { format: "email-body", size: [1200, 1800], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.054, 0.012, 0.906, 0.959], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.031, rotation: 0, offerFontSize: 84, offerText: "APPAREL" }, elements: [{ role: "photo-tile", rect: [0.031, 7e-3, 0.939, 0.186], radius: 25 }, { role: "texture", rect: [0.906, 0.137, 0.032, 0.035], radius: 0 }, { role: "accent-field", rect: [0.718, -0.016, 0.31, 0.126], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.209, 0.939, 0.186], radius: 25 }, { role: "texture", rect: [0.906, 0.336, 0.032, 0.035], radius: 0 }, { role: "accent-field", rect: [0.718, 0.186, 0.31, 0.126], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.612, 0.939, 0.186], radius: 25 }, { role: "texture", rect: [0.897, 0.739, 0.032, 0.035], radius: 0 }, { role: "accent-field", rect: [0.709, 0.589, 0.31, 0.126], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.411, 0.939, 0.186], radius: 25 }, { role: "texture", rect: [0.906, 0.537, 0.032, 0.035], radius: 0 }, { role: "accent-field", rect: [0.718, 0.387, 0.31, 0.126], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.814, 0.939, 0.186], radius: 25 }, { role: "texture", rect: [0.897, 0.941, 0.032, 0.035], radius: 0 }] }, { format: "email-hero", size: [1200, 1604], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.144, 0.035, 0.713, 0.906], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.017, rotation: 0, offerFontSize: 40, offerText: "UP TO XX% OFF" }, elements: [{ role: "photo-tile", rect: [0.023, 5e-3, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 5e-3, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.332, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.332, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.658, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.658, 0.466, 0.309], radius: 23 }] }, { format: "email-hero", size: [1200, 1604], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.144, 0.035, 0.713, 0.906], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.017, rotation: 0, offerFontSize: 40, offerText: "UP TO XX% OFF" }, elements: [{ role: "photo-tile", rect: [0.023, 5e-3, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 5e-3, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.332, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.332, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.658, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.658, 0.466, 0.309], radius: 23 }] }, { format: "email-body", size: [1200, 8258], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.049, 6e-3, 0.936, 0.986], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.021, rotation: 0, offerFontSize: 240, offerText: "FLASH SALE" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.078], radius: 0 }, { role: "plate", rect: [0, 0.078, 1, 0.021], radius: 0 }, { role: "photo-tile", rect: [0, 0.099, 1, 0.188], radius: 0 }, { role: "photo-tile", rect: [-0.873, 0.068, 3.31, 0.149], radius: 0 }, { role: "photo-tile", rect: [-0.873, 0.064, 3.31, 0.149], radius: 0 }, { role: "photo-tile", rect: [-0.873, 0.06, 3.31, 0.149], radius: 0 }, { role: "photo-tile", rect: [0.603, 0.173, 0.437, 0.134], radius: 0 }, { role: "photo-tile", rect: [0.49, 0.173, 0.343, 0.135], radius: 0 }, { role: "photo-tile", rect: [-0.167, 0.19, 0.938, 0.09], radius: 0 }, { role: "photo-tile", rect: [1e-3, 0.232, 0.4, 0.058], radius: 0 }, { role: "plate", rect: [0.081, 0.171, 0.392, 0.015], radius: 30 }, { role: "texture", rect: [0.237, 0.148, 0.017, 5e-3], radius: 0 }, { role: "texture", rect: [0.638, 0.15, 0.021, 8e-3], radius: 0 }, { role: "texture", rect: [0.639, 0.09, 0.399, 0.041], radius: 0 }] }, { format: "email-body", size: [1200, 7030], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#3A1912" }, signature: false, copy: { rect: [0.041, 7e-3, 0.92, 0.984], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.025, rotation: 0, offerFontSize: 240, offerText: "FLASH SALE" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.092], radius: 0 }, { role: "plate", rect: [0, 0.092, 1, 0.024], radius: 0 }, { role: "photo-tile", rect: [0, 0.116, 1, 0.193], radius: 0 }, { role: "accent-field", rect: [0.236, 0.167, 0.565, 0.049], radius: 0 }, { role: "photo-tile", rect: [0, 0.127, 0.475, 0.015] }, { role: "plate", rect: [0.04, 0.23, 0.392, 0.017], radius: 30 }, { role: "plate", rect: [0, 0.309, 1, 0.073], radius: 0 }, { role: "plate", rect: [0.304, 0.35, 0.392, 0.017], radius: 30 }, { role: "plate", rect: [0, 0.381, 1, 0.023], radius: 0 }, { role: "photo-tile", rect: [0, 0.381, 0.999, 0.02], radius: 0 }, { role: "texture", rect: [0, 0.404, 1, 0.222], radius: 0 }, { role: "photo-tile", rect: [0.023, 0.405, 0.466, 0.071], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.405, 0.466, 0.071], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.48, 0.466, 0.071], radius: 23 }] }, { format: "email-body", size: [1200, 8103], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#E84021" }, signature: false, copy: { rect: [0.049, 6e-3, 0.94, 0.986], align: "centre", tone: "ink", toneHex: "#E84021", register: "display", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 240, offerText: "FLASH SALE" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.079], radius: 0 }, { role: "plate", rect: [0, 0.079, 1, 0.021], radius: 0 }, { role: "photo-tile", rect: [0, 0.1, 1, 0.172], radius: 0 }, { role: "photo-tile", rect: [-0.873, 0.069, 3.31, 0.152], radius: 0 }, { role: "photo-tile", rect: [-0.873, 0.065, 3.31, 0.152], radius: 0 }, { role: "photo-tile", rect: [-0.873, 0.061, 3.31, 0.152], radius: 0 }, { role: "plate", rect: [0.081, 0.174, 0.392, 0.015], radius: 30 }, { role: "accent-field", rect: [0.237, 0.151, 0.017, 5e-3], radius: 0 }, { role: "accent-field", rect: [0.638, 0.153, 0.021, 8e-3], radius: 0 }, { role: "accent-field", rect: [0.639, 0.092, 0.399, 0.042], radius: 0 }, { role: "photo-tile", rect: [0.455, 0.154, 0.656, 0.097], radius: 0 }, { role: "photo-tile", rect: [-0.058, 0.187, 0.518, 0.077], radius: 0 }, { role: "photo-tile", rect: [0.076, 0.232, 0.418, 0.062], radius: 0 }, { role: "photo-tile", rect: [0.302, 0.211, 0.447, 0.066], radius: 0 }] }, { format: "email-body", size: [1200, 1842], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.054, 0.012, 0.906, 0.938], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.03, rotation: 0, offerFontSize: 84, offerText: "APPAREL" }, elements: [{ role: "photo-tile", rect: [0.031, 7e-3, 0.939, 0.182], radius: 25 }, { role: "texture", rect: [0.906, 0.134, 0.032, 0.034], radius: 0 }, { role: "accent-field", rect: [0.718, -0.016, 0.31, 0.123], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.204, 0.939, 0.182], radius: 25 }, { role: "texture", rect: [0.906, 0.328, 0.032, 0.034], radius: 0 }, { role: "accent-field", rect: [0.718, 0.181, 0.31, 0.123], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.598, 0.939, 0.182], radius: 25 }, { role: "texture", rect: [0.897, 0.722, 0.032, 0.034], radius: 0 }, { role: "accent-field", rect: [0.709, 0.575, 0.31, 0.123], radius: 0 }, { role: "photo-tile", rect: [0.031, 0.401, 0.939, 0.182], radius: 25 }, { role: "texture", rect: [0.906, 0.525, 0.032, 0.034], radius: 0 }, { role: "accent-field", rect: [0.718, 0.378, 0.31, 0.123], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.795, 0.939, 0.182], radius: 25 }, { role: "texture", rect: [0.897, 0.919, 0.032, 0.034], radius: 0 }] }, { format: "email-body", size: [1200, 7249], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.055, 6e-3, 0.906, 0.984], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.028, rotation: 0, offerFontSize: 300, offerText: "75" }, elements: [{ role: "plate", rect: [0, 0, 1, 0.08], radius: 0 }, { role: "plate", rect: [0, 0.08, 1, 0.023], radius: 0 }, { role: "photo-tile", rect: [0, 0.104, 1, 0.226], radius: 0 }, { role: "plate", rect: [0.305, 0.208, 0.392, 0.017], radius: 30 }, { role: "photo-tile", rect: [0.287, 0.104, 0.428, 0.01] }, { role: "plate", rect: [0, 0.33, 1, 0.07], radius: 0 }, { role: "plate", rect: [0.304, 0.37, 0.392, 0.017], radius: 30 }, { role: "plate", rect: [0, 0.4, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.4, 0.999, 0.019], radius: 0 }, { role: "texture", rect: [0, 0.422, 1, 0.208], radius: 0 }, { role: "plate", rect: [0, 0.63, 1, 0.034], radius: 0 }, { role: "plate", rect: [0.343, 0.64, 0.313, 0.016], radius: 25 }, { role: "plate", rect: [0, 0.665, 1, 0.022], radius: 0 }, { role: "photo-tile", rect: [0, 0.665, 0.999, 0.019], radius: 0 }] }, { format: "email-hero", size: [1200, 1604], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, copy: { rect: [0.144, 0.035, 0.713, 0.906], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.017, rotation: 0, offerFontSize: 40, offerText: "UP TO XX% OFF" }, elements: [{ role: "photo-tile", rect: [0.023, 5e-3, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 5e-3, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.332, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.332, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.658, 0.466, 0.309], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.658, 0.466, 0.309], radius: 23 }] }, { format: "logo-strip", size: [131, 58], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 593], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 577], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 500], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 575], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 476], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "compact-mobile", size: [377, 176], signature: false, elements: [{ role: "texture", rect: [0, 0, 1, 1], radius: 0 }] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1200], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "paid-social-1x1", size: [1080, 1080], ground: { role: "photo-bleed" }, signature: false, elements: [{ role: "texture", rect: [0.145, 0.527, 0.011, 0.013], radius: 0 }, { role: "texture", rect: [0.174, 0.525, 0.01, 0.015], radius: 0 }, { role: "texture", rect: [0.193, 0.53, 9e-3, 0.01], radius: 0 }, { role: "texture", rect: [0.203, 0.53, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.215, 0.53, 0.011, 0.01], radius: 0 }, { role: "texture", rect: [0.24, 0.531, 0.01, 0.014], radius: 0 }, { role: "photo-tile", rect: [0.361, 0.659, 0.121, 0.105], radius: 0 }, { role: "photo-tile", rect: [0.566, 0.859, 0.062, 0.08], radius: 0 }, { role: "photo-tile", rect: [0.566, 0.859, 0.062, 0.08], radius: 0 }, { role: "photo-tile", rect: [0.815, 0.859, 0.055, 0.081], radius: 0 }, { role: "photo-tile", rect: [0.815, 0.859, 0.055, 0.081], radius: 0 }, { role: "photo-tile", rect: [0.062, 0.859, 0.062, 0.08], radius: 0 }, { role: "photo-tile", rect: [0.062, 0.859, 0.062, 0.08], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], ground: { role: "photo-bleed" }, signature: false, elements: [{ role: "texture", rect: [0.488, 0.113, 0.013, 0.012], radius: 0 }, { role: "texture", rect: [0.502, 0.115, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.522, 0.111, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.544, 0.115, 0.011, 9e-3], radius: 0 }, { role: "texture", rect: [0.555, 0.115, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.568, 0.115, 0.012, 9e-3], radius: 0 }, { role: "texture", rect: [0.597, 0.115, 0.012, 0.013], radius: 0 }, { role: "texture", rect: [0.513, 0.115, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.534, 0.115, 9e-3, 9e-3], radius: 0 }, { role: "photo-tile", rect: [0.587, 0.209, 0.117, 0.081], radius: 0 }, { role: "photo-tile", rect: [0.311, 0.453, 0.073, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.311, 0.453, 0.073, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.603, 0.453, 0.065, 0.076], radius: 0 }, { role: "photo-tile", rect: [0.603, 0.453, 0.065, 0.076], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41" }, signature: false, copy: { rect: [0.398, 0.533, 0.195, 0.023], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.023, rotation: 0, offerFontSize: 47, offerText: "Shop Now" }, elements: [{ role: "texture", rect: [0.485, 0.146, 0.017, 0.011], radius: 0 }, { role: "texture", rect: [0.502, 0.148, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.529, 0.144, 0.016, 0.012], radius: 0 }, { role: "texture", rect: [0.557, 0.148, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.571, 0.148, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.588, 0.148, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.605, 0.146, 0.01, 0.01], radius: 0 }, { role: "texture", rect: [0.615, 0.148, 0.011, 8e-3], radius: 0 }, { role: "texture", rect: [0.626, 0.148, 0.015, 0.012], radius: 0 }, { role: "texture", rect: [0.516, 0.148, 0.012, 8e-3], radius: 0 }, { role: "texture", rect: [0.544, 0.148, 0.012, 8e-3], radius: 0 }, { role: "plate", rect: [0.328, 0.519, 0.335, 0.047], radius: 22 }, { role: "photo-tile", rect: [0.592, 0.23, 0.133, 0.065], radius: 0 }, { role: "photo-tile", rect: [0.611, 0.425, 0.074, 0.061], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41" }, signature: false, copy: { rect: [0.398, 0.533, 0.195, 0.023], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.023, rotation: 0, offerFontSize: 47, offerText: "Shop Now" }, elements: [{ role: "texture", rect: [0.485, 0.146, 0.017, 0.011], radius: 0 }, { role: "texture", rect: [0.502, 0.148, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.529, 0.144, 0.016, 0.012], radius: 0 }, { role: "texture", rect: [0.557, 0.148, 0.014, 8e-3], radius: 0 }, { role: "texture", rect: [0.571, 0.148, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.588, 0.148, 0.016, 8e-3], radius: 0 }, { role: "texture", rect: [0.605, 0.146, 0.01, 0.01], radius: 0 }, { role: "texture", rect: [0.615, 0.148, 0.011, 8e-3], radius: 0 }, { role: "texture", rect: [0.626, 0.148, 0.015, 0.012], radius: 0 }, { role: "texture", rect: [0.516, 0.148, 0.012, 8e-3], radius: 0 }, { role: "texture", rect: [0.544, 0.148, 0.012, 8e-3], radius: 0 }, { role: "plate", rect: [0.328, 0.519, 0.335, 0.047], radius: 22 }, { role: "photo-tile", rect: [0.592, 0.23, 0.133, 0.065], radius: 0 }, { role: "photo-tile", rect: [0.694, 0.425, 0.078, 0.061], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "email-hero", size: [1200, 1012], ground: { role: "photo-bleed" }, signature: false, elements: [{ role: "texture", rect: [0, -0.35, 1, 1.35], radius: 0 }, { role: "texture", rect: [0, 0.551, 1, 0.449], radius: 0 }, { role: "texture", rect: [0.41, 0.612, 0.59, 0.346], radius: 0 }, { role: "texture", rect: [0.414, 0.612, 0.108, 0.1], radius: 0 }, { role: "texture", rect: [0.422, 0.612, 0.035, 0.039], radius: 0 }, { role: "texture", rect: [0.891, 0.639, 0.091, 0.073], radius: 0 }, { role: "texture", rect: [0.932, 0.639, 0.05, 0.048], radius: 0 }, { role: "texture", rect: [0.941, 0.646, 0.026, 0.022], radius: 0 }, { role: "texture", rect: [0.932, 0.657, 0.035, 0.03], radius: 0 }, { role: "texture", rect: [0.911, 0.68, 0.033, 0.023], radius: 0 }, { role: "texture", rect: [0.891, 0.663, 0.027, 0.027], radius: 0 }, { role: "texture", rect: [0.546, 0.677, 0.066, 0.011], radius: 0 }, { role: "texture", rect: [0.973, 0.641, 0.027, 0.025], radius: 0 }, { role: "texture", rect: [0.953, 0.678, 0.01, 0.019], radius: 0 }] }, { format: "email-hero", size: [1200, 1453], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, elements: [{ role: "photo-tile", rect: [0.024, 0.014, 0.298, 0.312], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.343, 0.298, 0.312], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.672, 0.298, 0.312], radius: 0 }] }, { format: "email-hero", size: [1200, 1453], ground: { role: "texture", fill: "#FFFFFF" }, signature: false, elements: [{ role: "photo-tile", rect: [0.024, 0.014, 0.298, 0.312], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.343, 0.298, 0.312], radius: 0 }, { role: "photo-tile", rect: [0.022, 0.672, 0.298, 0.312], radius: 0 }] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, signature: false, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.263, 0.241, 0.472, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "MEn\u2019s Apparel" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.188, 0.387, 0.627, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Climb Gear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.242, 0.241, 0.512, 0.515], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.515, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s\nApparel" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Men\u2019s\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.2, 0.387, 0.603, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Camp Gear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.206, 0.241, 0.595, 0.519], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.519, rotation: 0, offerFontSize: 158, offerText: "Women\u2019s\nFootwear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.234, 0.387, 0.54, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Bike gear" }, elements: [] }, { format: "cplp-tile", size: [1440, 480], ground: { role: "photo-bleed" }, copy: { rect: [0.208, 0.387, 0.59, 0.226], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.226, rotation: 0, offerFontSize: 158, offerText: "Backpacks" }, elements: [] }, { format: "email-body", size: [1200, 2204], accent: { hue: "#F14222" }, copy: { rect: [0.103, 0.01, 0.823, 0.934], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.027, rotation: 0, offerFontSize: 64, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.739], radius: 0 }, { role: "plate", rect: [0.304, 0.336, 0.392, 0.054], radius: 30 }, { role: "photo-tile", rect: [0.583, 0.081, 0.12, 0.057], radius: 0 }, { role: "photo-tile", rect: [0.599, 0.251, 0.066, 0.053], radius: 0 }, { role: "photo-tile", rect: [0.599, 0.251, 0.067, 0.053], radius: 0 }, { role: "photo-tile", rect: [0.3, 0.251, 0.074, 0.053], radius: 0 }, { role: "photo-tile", rect: [0.3, 0.251, 0.075, 0.053], radius: 0 }, { role: "photo-tile", rect: [0.318, 0, 0.363, 0.033] }, { role: "texture", rect: [0, 0.739, 1, 0.261], radius: 0 }, { role: "plate", rect: [0.304, 0.9, 0.392, 0.054], radius: 30 }] }, { format: "email-hero", size: [1200, 1628], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.351, 0.014, 0.575, 0.941], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.037, rotation: 0, offerFontSize: 64, offerText: "Shop Now" }, elements: [{ role: "plate", rect: [0.304, 0.455, 0.392, 0.074], radius: 30 }, { role: "photo-tile", rect: [0.687, 0.256, 0.063, 0.071], radius: 0 }, { role: "photo-tile", rect: [0.625, 0.256, 0.066, 0.071], radius: 0 }, { role: "photo-tile", rect: [0.559, 0.254, 0.059, 0.073], radius: 0 }, { role: "photo-tile", rect: [0.462, 0.255, 0.061, 0.072], radius: 0 }, { role: "photo-tile", rect: [0.39, 0.254, 0.062, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.322, 0.256, 0.058, 0.071], radius: 0 }, { role: "photo-tile", rect: [0.241, 0.256, 0.074, 0.071], radius: 0 }, { role: "photo-tile", rect: [0.674, 0.339, 0.07, 0.071], radius: 0 }, { role: "photo-tile", rect: [0.541, 0.338, 0.051, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.441, 0.339, 0.063, 0.073], radius: 0 }, { role: "photo-tile", rect: [0.379, 0.338, 0.051, 0.074], radius: 0 }, { role: "photo-tile", rect: [0.241, 0.339, 0.049, 0.072], radius: 0 }, { role: "photo-tile", rect: [0.439, 0.11, 0.124, 0.122], radius: 0 }, { role: "photo-tile", rect: [0.291, 0.11, 0.128, 0.12], radius: 0 }, { role: "photo-tile", rect: [0.583, 0.109, 0.12, 0.077], radius: 0 }, { role: "photo-tile", rect: [0.672, 0.197, 0.033, 0.032], radius: 0 }, { role: "photo-tile", rect: [0.634, 0.197, 0.033, 0.032], radius: 0 }, { role: "photo-tile", rect: [0.582, 0.197, 0.046, 0.034], radius: 0 }, { role: "photo-tile", rect: [0.528, 0.066, 0.039, 0.029], radius: 0 }, { role: "photo-tile", rect: [0.498, 0.067, 0.03, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.459, 0.067, 0.029, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.42, 0.067, 0.03, 0.028], radius: 0 }, { role: "photo-tile", rect: [0.599, 0.339, 0.066, 0.072], radius: 0 }, { role: "photo-tile", rect: [0.599, 0.339, 0.067, 0.072], radius: 0 }, { role: "texture", rect: [0.621, 0.357, 0.021, 0.034], radius: 0 }, { role: "photo-tile", rect: [0.3, 0.339, 0.074, 0.071], radius: 0 }, { role: "photo-tile", rect: [0.3, 0.339, 0.075, 0.071], radius: 0 }, { role: "photo-tile", rect: [0.318, 0, 0.363, 0.044] }, { role: "texture", rect: [0.534, 0.921, 0.142, 0.046], radius: 0 }, { role: "texture", rect: [0.296, 0.916, 0.131, 0.058], radius: 0 }, { role: "texture", rect: [0.073, 0.915, 0.117, 0.059], radius: 0 }] }, { format: "email-hero", size: [1200, 1560], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.192, 0.267, 0.618, 0.694], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 37, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.023, 5e-3, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 5e-3, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.341, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.341, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.677, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.677, 0.466, 0.318], radius: 23 }] }, { format: "compact-mobile", size: [376, 113], ground: { role: "texture", fill: "#333333" }, copy: { rect: [0.27, 0.332, 0.456, 0.415], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.415, rotation: 0, offerFontSize: 50, offerText: "Shop All" }, elements: [] }, { format: "email-body", size: [1200, 1800], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.049, 0.041, 0.773, 0.945], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.031, rotation: 0, offerFontSize: 84, offerText: "APPAREL" }, elements: [{ role: "photo-tile", rect: [0.031, 7e-3, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.209, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.612, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.411, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.814, 0.939, 0.186], radius: 25 }] }, { format: "email-hero", size: [1200, 1549], ground: { role: "photo-bleed" }, copy: { rect: [0.081, 8e-3, 0.904, 0.438], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.113, rotation: 0, offerFontSize: 240, offerText: "FLASH SALE" }, elements: [{ role: "photo-tile", rect: [-0.873, -0.164, 3.31, 0.793], radius: 0 }, { role: "photo-tile", rect: [-0.873, -0.185, 3.31, 0.793], radius: 0 }, { role: "photo-tile", rect: [-0.873, -0.206, 3.31, 0.793], radius: 0 }, { role: "photo-tile", rect: [0.603, 0.395, 0.437, 0.714], radius: 0 }, { role: "photo-tile", rect: [0.49, 0.395, 0.343, 0.72], radius: 0 }, { role: "photo-tile", rect: [-0.167, 0.487, 0.938, 0.481], radius: 0 }, { role: "photo-tile", rect: [1e-3, 0.711, 0.4, 0.311], radius: 0 }, { role: "plate", rect: [0.081, 0.384, 0.392, 0.077], radius: 30 }, { role: "texture", rect: [0.237, 0.264, 0.017, 0.026], radius: 0 }, { role: "texture", rect: [0.638, 0.276, 0.021, 0.041], radius: 0 }, { role: "texture", rect: [0.639, -0.044, 0.399, 0.218], radius: 0 }] }, { format: "email-body", size: [1200, 2305], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.227, 0.725, 0.773], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 9e-3, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 7e-3, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 7e-3, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.351, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.351, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.696, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.696, 0.396, 0.206], radius: 0 }] }, { format: "email-body", size: [1200, 1800], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.049, 0.041, 0.773, 0.945], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.031, rotation: 0, offerFontSize: 84, offerText: "APPAREL" }, elements: [{ role: "photo-tile", rect: [0.031, 7e-3, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.209, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.612, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.411, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.814, 0.939, 0.186], radius: 25 }] }, { format: "email-hero", size: [1200, 1356], ground: { role: "photo-bleed" }, accent: { hue: "#3A1912" }, copy: { rect: [0.041, 0.076, 0.885, 0.874], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.129, rotation: 0, offerFontSize: 240, offerText: "FLASH SALE" }, elements: [{ role: "accent-field", rect: [0.236, 0.264, 0.565, 0.255], radius: 0 }, { role: "photo-tile", rect: [0, 0.06, 0.475, 0.075] }, { role: "plate", rect: [0.04, 0.592, 0.392, 0.088], radius: 30 }, { role: "texture", rect: [0.534, 0.91, 0.142, 0.055], radius: 0 }, { role: "texture", rect: [0.296, 0.903, 0.131, 0.069], radius: 0 }, { role: "texture", rect: [0.073, 0.902, 0.117, 0.071], radius: 0 }] }, { format: "email-hero", size: [1200, 1560], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.192, 0.267, 0.618, 0.694], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 37, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.023, 5e-3, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 5e-3, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.341, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.341, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.677, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.677, 0.466, 0.318], radius: 23 }] }, { format: "compact-mobile", size: [376, 113], ground: { role: "texture", fill: "#333333" }, copy: { rect: [0.27, 0.332, 0.456, 0.415], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.415, rotation: 0, offerFontSize: 50, offerText: "Shop All" }, elements: [] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "compact-mobile", size: [376, 113], ground: { role: "texture", fill: "#333333" }, copy: { rect: [0.27, 0.332, 0.456, 0.415], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.415, rotation: 0, offerFontSize: 50, offerText: "Shop All" }, elements: [] }, { format: "email-hero", size: [1200, 1394], ground: { role: "photo-bleed" }, accent: { hue: "#E84021" }, copy: { rect: [0.081, 6e-3, 0.908, 0.489], align: "centre", tone: "ink", toneHex: "#E84021", register: "display", offerLines: 1, capHeight: 0.125, rotation: 0, offerFontSize: 240, offerText: "FLASH SALE" }, elements: [{ role: "photo-tile", rect: [-0.873, -0.182, 3.31, 0.881], radius: 0 }, { role: "photo-tile", rect: [-0.873, -0.206, 3.31, 0.881], radius: 0 }, { role: "photo-tile", rect: [-0.873, -0.229, 3.31, 0.881], radius: 0 }, { role: "plate", rect: [0.081, 0.427, 0.392, 0.086], radius: 30 }, { role: "accent-field", rect: [0.237, 0.293, 0.017, 0.028], radius: 0 }, { role: "accent-field", rect: [0.638, 0.307, 0.021, 0.046], radius: 0 }, { role: "accent-field", rect: [0.639, -0.049, 0.399, 0.242], radius: 0 }, { role: "texture", rect: [0.549, 0.426, 0.562, 0.255], radius: 0 }, { role: "texture", rect: [0.561, 0.426, 0.404, 0.127], radius: 0 }, { role: "texture", rect: [0.576, 0.438, 0.058, 0.026], radius: 0 }, { role: "texture", rect: [0.578, 0.44, 0.051, 0.023], radius: 0 }, { role: "texture", rect: [0.587, 0.443, 0.017, 0.01], radius: 0 }, { role: "texture", rect: [0.59, 0.464, 0.011, 7e-3], radius: 0 }, { role: "texture", rect: [0.576, 0.463, 0.013, 7e-3], radius: 0 }, { role: "texture", rect: [0.562, 0.504, 0.087, 0.108], radius: 0 }, { role: "texture", rect: [0.562, 0.504, 0.039, 0.108], radius: 0 }, { role: "texture", rect: [0.598, 0.561, 0.015, 0.012], radius: 0 }, { role: "texture", rect: [0.942, 0.51, 0.168, 0.114], radius: 0 }, { role: "texture", rect: [0.942, 0.51, 0.168, 0.066], radius: 0 }, { role: "texture", rect: [1.015, 0.562, 0.095, 0.013], radius: 0 }, { role: "texture", rect: [1.062, 0.568, 0.042, 8e-3], radius: 0 }, { role: "texture", rect: [0.942, 0.533, 0.093, 0.04], radius: 0 }, { role: "texture", rect: [0.947, 0.51, 0.018, 0.028], radius: 0 }, { role: "texture", rect: [0.955, 0.51, 0.01, 0.028], radius: 0 }, { role: "texture", rect: [1.039, 0.573, 0.04, 0.032], radius: 0 }, { role: "texture", rect: [1.011, 0.568, 0.052, 0.056], radius: 0 }, { role: "texture", rect: [1.026, 0.577, 0.019, 0.037], radius: 0 }, { role: "texture", rect: [1.01, 0.594, 0.023, 8e-3], radius: 0 }, { role: "texture", rect: [0.637, 0.532, 0.092, 0.041], radius: 0 }, { role: "texture", rect: [0.637, 0.534, 0.018, 0.022], radius: 0 }, { role: "texture", rect: [0.729, 0.53, 0.084, 0.042], radius: 0 }, { role: "texture", rect: [0.743, 0.553, 0.069, 0.019], radius: 0 }, { role: "texture", rect: [0.808, 0.528, 0.083, 0.041], radius: 0 }, { role: "texture", rect: [0.56, 0.597, 0.102, 0.042], radius: 0 }, { role: "texture", rect: [0.56, 0.602, 0.013, 0.033], radius: 0 }, { role: "texture", rect: [0.553, 0.628, 0.096, 0.023], radius: 0 }, { role: "texture", rect: [0.556, 0.636, 0.026, 0.011], radius: 0 }, { role: "texture", rect: [0.993, 0.631, 0.037, 0.016], radius: 0 }, { role: "texture", rect: [0.569, 0.655, 0.02, 0.025], radius: 0 }, { role: "texture", rect: [0.569, 0.664, 0.013, 0.015], radius: 0 }, { role: "texture", rect: [0.785, 0.641, 0.031, 9e-3], radius: 0 }, { role: "texture", rect: [0.951, 0.546, 0.01, 0.028], radius: 0 }, { role: "texture", rect: [1.002, 0.62, 0.033, 0.014], radius: 0 }, { role: "texture", rect: [0.949, 0.615, 0.055, 9e-3], radius: 0 }, { role: "texture", rect: [0.958, 0.556, 0.041, 0.057], radius: 0 }, { role: "texture", rect: [0.933, 0.551, 0.019, 0.023], radius: 0 }, { role: "texture", rect: [0.938, 0.551, 0.019, 0.022], radius: 0 }, { role: "texture", rect: [0.549, 0.639, 9e-3, 9e-3], radius: 0 }, { role: "texture", rect: [0.711, 0.532, 0.018, 0.02], radius: 0 }, { role: "texture", rect: [0.816, 0.602, 0.013, 0.027], radius: 0 }, { role: "texture", rect: [0.554, 0.655, 0.011, 0.014], radius: 0 }, { role: "texture", rect: [0.783, 0.629, 0.032, 0.01], radius: 0 }, { role: "texture", rect: [0.783, 0.63, 0.012, 8e-3], radius: 0 }, { role: "texture", rect: [0.901, 0.605, 0.013, 0.021], radius: 0 }, { role: "texture", rect: [0.577, 0.643, 0.213, 0.116], radius: 0 }, { role: "texture", rect: [0.69, 0.643, 0.096, 0.059], radius: 0 }, { role: "texture", rect: [0.709, 0.643, 0.076, 0.043], radius: 0 }, { role: "texture", rect: [0.749, 0.643, 0.036, 0.019], radius: 0 }, { role: "texture", rect: [0.577, 0.667, 0.165, 0.088], radius: 0 }, { role: "texture", rect: [0.598, 0.703, 0.08, 0.047], radius: 0 }] }, { format: "email-body", size: [1200, 2305], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.227, 0.725, 0.773], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 9e-3, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 7e-3, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 7e-3, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.351, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.351, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.696, 0.396, 0.206], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.696, 0.396, 0.206], radius: 0 }] }, { format: "compact-mobile", size: [376, 113], ground: { role: "texture", fill: "#333333" }, copy: { rect: [0.27, 0.332, 0.456, 0.415], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.415, rotation: 0, offerFontSize: 50, offerText: "Shop All" }, elements: [] }, { format: "email-body", size: [1200, 1800], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.049, 0.041, 0.773, 0.945], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.031, rotation: 0, offerFontSize: 84, offerText: "APPAREL" }, elements: [{ role: "photo-tile", rect: [0.031, 7e-3, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.209, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.612, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.031, 0.411, 0.939, 0.186], radius: 25 }, { role: "photo-tile", rect: [0.022, 0.814, 0.939, 0.186], radius: 25 }] }, { format: "email-hero", size: [1200, 1636], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.242, 7e-3, 0.684, 0.951], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.123, rotation: 0, offerFontSize: 300, offerText: "75" }, elements: [{ role: "plate", rect: [0.305, 0.459, 0.392, 0.073], radius: 30 }, { role: "photo-tile", rect: [0.287, 0, 0.428, 0.044] }, { role: "texture", rect: [0.534, 0.925, 0.142, 0.046], radius: 0 }, { role: "texture", rect: [0.296, 0.92, 0.131, 0.057], radius: 0 }, { role: "texture", rect: [0.073, 0.919, 0.117, 0.059], radius: 0 }] }, { format: "email-hero", size: [1200, 1510], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.138, 0.346, 0.725, 0.653], align: "centre", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, capHeight: 0.013, rotation: 0, offerFontSize: 28, offerText: "Brand Name" }, elements: [{ role: "photo-tile", rect: [0.083, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.01, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.083, 0.536, 0.396, 0.315], radius: 0 }, { role: "photo-tile", rect: [0.521, 0.536, 0.396, 0.315], radius: 0 }] }, { format: "compact-mobile", size: [376, 113], ground: { role: "texture", fill: "#333333" }, copy: { rect: [0.27, 0.332, 0.456, 0.415], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.415, rotation: 0, offerFontSize: 50, offerText: "Shop All" }, elements: [] }, { format: "email-hero", size: [1200, 1560], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.191, 0.267, 0.619, 0.694], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.022, rotation: 0, offerFontSize: 37, offerText: "Shop Now" }, elements: [{ role: "photo-tile", rect: [0.023, 5e-3, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 5e-3, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.341, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.341, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.023, 0.677, 0.466, 0.318], radius: 23 }, { role: "photo-tile", rect: [0.512, 0.677, 0.466, 0.318], radius: 23 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.379, 0.364, 0.242, 0.065], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.065, rotation: 0, offerFontSize: 69, offerText: "Fall New Arrivals" }, elements: [{ role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.318, 0.671, 0.038, 0.024], radius: 0 }, { role: "texture", rect: [0.358, 0.677, 0.032, 0.019], radius: 0 }, { role: "texture", rect: [0.419, 0.668, 0.036, 0.028], radius: 0 }, { role: "texture", rect: [0.485, 0.677, 0.033, 0.019], radius: 0 }, { role: "texture", rect: [0.519, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.558, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.596, 0.673, 0.023, 0.023], radius: 0 }, { role: "texture", rect: [0.62, 0.677, 0.025, 0.019], radius: 0 }, { role: "texture", rect: [0.647, 0.678, 0.036, 0.027], radius: 0 }, { role: "texture", rect: [0.391, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0.455, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.852, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, -0.203, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.031, 0.333, 0.234], radius: 0 }, { role: "plate", rect: [0.333, 0.265, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.499, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.734, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.968, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.852, 0.333, 0.234], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], copy: { rect: [0.379, 0.364, 0.242, 0.065], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.065, rotation: 0, offerFontSize: 69, offerText: "Fall New Arrivals" }, elements: [{ role: "texture", rect: [0, -0.086, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, -0.075, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.148, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.159, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.383, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.393, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.617, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.628, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.852, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.862, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, -0.203, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, -0.192, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0.333, 0.031, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.041, 0.301, 0.213], radius: 0 }, { role: "plate", rect: [0.333, 0.265, 0.333, 0.234], radius: 0 }, { role: "plate", rect: [0.349, 0.276, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.499, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.51, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.734, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.744, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.968, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.979, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, -0.086, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.683, -0.075, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0.667, 0.148, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.159, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.383, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.393, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.617, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.628, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.852, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.862, 0.301, 0.214], radius: 0 }] }, { format: "email-body", size: [1200, 2133], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.379, 0.364, 0.242, 0.065], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.065, rotation: 0, offerFontSize: 77, offerText: "Fall New Arrivals" }, elements: [{ role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.318, 0.671, 0.038, 0.024], radius: 0 }, { role: "texture", rect: [0.358, 0.677, 0.032, 0.019], radius: 0 }, { role: "texture", rect: [0.419, 0.668, 0.036, 0.028], radius: 0 }, { role: "texture", rect: [0.485, 0.677, 0.033, 0.019], radius: 0 }, { role: "texture", rect: [0.519, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.558, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.596, 0.673, 0.023, 0.023], radius: 0 }, { role: "texture", rect: [0.62, 0.677, 0.025, 0.019], radius: 0 }, { role: "texture", rect: [0.647, 0.678, 0.036, 0.027], radius: 0 }, { role: "texture", rect: [0.391, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0.455, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.852, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, -0.203, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.031, 0.333, 0.234], radius: 0 }, { role: "plate", rect: [0.333, 0.265, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.499, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.734, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.968, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.852, 0.333, 0.234], radius: 0 }] }, { format: "email-body", size: [1200, 2133], copy: { rect: [0.379, 0.364, 0.242, 0.065], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.065, rotation: 0, offerFontSize: 77, offerText: "Fall New Arrivals" }, elements: [{ role: "texture", rect: [0, -0.086, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, -0.075, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.148, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.159, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.383, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.393, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.617, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.628, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.852, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.862, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, -0.203, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, -0.192, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0.333, 0.031, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.041, 0.301, 0.213], radius: 0 }, { role: "plate", rect: [0.333, 0.265, 0.333, 0.234], radius: 0 }, { role: "plate", rect: [0.349, 0.276, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.499, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.51, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.734, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.744, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.968, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.979, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, -0.086, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.683, -0.075, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0.667, 0.148, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.159, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.383, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.393, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.617, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.628, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.852, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.862, 0.301, 0.214], radius: 0 }] }, { format: "email-body", size: [1200, 2133], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.379, 0.364, 0.242, 0.065], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.065, rotation: 0, offerFontSize: 77, offerText: "Fall New Arrivals" }, elements: [{ role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.318, 0.671, 0.038, 0.024], radius: 0 }, { role: "texture", rect: [0.358, 0.677, 0.032, 0.019], radius: 0 }, { role: "texture", rect: [0.419, 0.668, 0.036, 0.028], radius: 0 }, { role: "texture", rect: [0.485, 0.677, 0.033, 0.019], radius: 0 }, { role: "texture", rect: [0.519, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.558, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.596, 0.673, 0.023, 0.023], radius: 0 }, { role: "texture", rect: [0.62, 0.677, 0.025, 0.019], radius: 0 }, { role: "texture", rect: [0.647, 0.678, 0.036, 0.027], radius: 0 }, { role: "texture", rect: [0.391, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0.455, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.852, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, -0.203, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.031, 0.333, 0.234], radius: 0 }, { role: "plate", rect: [0.333, 0.265, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.499, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.734, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.968, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.852, 0.333, 0.234], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.379, 0.364, 0.242, 0.065], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.065, rotation: 0, offerFontSize: 69, offerText: "Fall New Arrivals" }, elements: [{ role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.476, 0.615, 0.048, 0.032], radius: 0 }, { role: "texture", rect: [0.444, 0.6, 0.112, 0.063], radius: 0 }, { role: "texture", rect: [0.318, 0.671, 0.038, 0.024], radius: 0 }, { role: "texture", rect: [0.358, 0.677, 0.032, 0.019], radius: 0 }, { role: "texture", rect: [0.419, 0.668, 0.036, 0.028], radius: 0 }, { role: "texture", rect: [0.485, 0.677, 0.033, 0.019], radius: 0 }, { role: "texture", rect: [0.519, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.558, 0.677, 0.037, 0.019], radius: 0 }, { role: "texture", rect: [0.596, 0.673, 0.023, 0.023], radius: 0 }, { role: "texture", rect: [0.62, 0.677, 0.025, 0.019], radius: 0 }, { role: "texture", rect: [0.647, 0.678, 0.036, 0.027], radius: 0 }, { role: "texture", rect: [0.391, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0.455, 0.677, 0.028, 0.019], radius: 0 }, { role: "texture", rect: [0, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0, 0.852, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, -0.203, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.031, 0.333, 0.234], radius: 0 }, { role: "plate", rect: [0.333, 0.265, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.499, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.734, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.333, 0.968, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, -0.086, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.148, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.383, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.617, 0.333, 0.234], radius: 0 }, { role: "texture", rect: [0.667, 0.852, 0.333, 0.234], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], copy: { rect: [0.379, 0.364, 0.242, 0.065], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 2, capHeight: 0.065, rotation: 0, offerFontSize: 69, offerText: "Fall New Arrivals" }, elements: [{ role: "texture", rect: [0, -0.086, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, -0.075, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.148, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.159, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.383, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.393, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.617, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.628, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0, 0.852, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.016, 0.862, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, -0.203, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, -0.192, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0.333, 0.031, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.041, 0.301, 0.213], radius: 0 }, { role: "plate", rect: [0.333, 0.265, 0.333, 0.234], radius: 0 }, { role: "plate", rect: [0.349, 0.276, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.499, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.51, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.734, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.744, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.333, 0.968, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.349, 0.979, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, -0.086, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.683, -0.075, 0.301, 0.213], radius: 0 }, { role: "texture", rect: [0.667, 0.148, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.159, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.383, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.393, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.617, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.628, 0.301, 0.214], radius: 0 }, { role: "texture", rect: [0.667, 0.852, 0.333, 0.234], radius: 0 }, { role: "photo-tile", rect: [0.682, 0.862, 0.301, 0.214], radius: 0 }] }] }, { campaign: "SC26_0015 Spend And Save March", fileKey: "Jn8joxu9tIPcP0X4E8Awd9", type: "spend-save", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer", "cta"] }, signature: false, copy: { rect: [0.339, 0.412, 0.639, 0.488], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.189, rotation: 0, stack: ["offer $75 OFF in #F14222", "EXTRA prefix", "qualifier 'Sitewide, valid on orders $300+'", "CTA pill"], toneHex: "#F14222" }, elements: [{ role: "plate", rect: [0.711, 0.822, 0.25, 0.098], radius: 22 }] }, { format: "paid-social-1x1", size: [1080, 1080], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer"] }, signature: false, copy: { rect: [0.11, 0.601, 0.866, 0.342], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.164, rotation: 0, toneHex: "#F14222" }, elements: [] }, { format: "paid-social-4x5", size: [1080, 1350], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer"] }, signature: false, copy: { rect: [0.11, 0.605, 0.866, 0.273], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.131, rotation: 0, toneHex: "#F14222" }, elements: [] }, { format: "paid-social-9x16", size: [1080, 1920], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer"] }, signature: false, copy: { rect: [0.037, 0.516, 0.928, 0.206], align: "left", tone: "ink", register: "display", offerLines: 1, capHeight: 0.098, rotation: 0, toneHex: "#F14222" }, elements: [{ role: "accent-field", rect: [0.819, 0.479, 0.012, 8e-3], radius: 0 }, { role: "accent-field", rect: [0.851, 0.478, 0.012, 9e-3], radius: 0 }, { role: "accent-field", rect: [0.884, 0.481, 0.012, 6e-3], radius: 0 }, { role: "accent-field", rect: [0.925, 0.481, 0.012, 9e-3], radius: 0 }] }, { format: "pdp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.455], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.056, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.075, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.486], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.934], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.023], radius: 0 }, { role: "plate", rect: [0.044, 1e-3, 0.923, 0.094], radius: 0 }, { role: "plate", rect: [0.044, 0.095, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.158, 0.923, 0.959], radius: 0 }, { role: "plate", rect: [0.044, 1.117, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.206, 0.923, 0.501], radius: 0 }, { role: "texture", rect: [0.044, 1.708, 0.923, 2.038], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "pdp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "plp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "email-body", size: [1200, 4190], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.064, 0.118, 0.903, 0.855], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.041, rotation: 0, offerFontSize: 179, offerText: "$75 OFF" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.255], radius: 0 }, { role: "plate", rect: [0.555, 0.209, 0.392, 0.029], radius: 30 }, { role: "texture", rect: [0, 0.255, 1, 0.137], radius: 0 }, { role: "plate", rect: [0.304, 0.34, 0.392, 0.029], radius: 30 }, { role: "photo-tile", rect: [0.115, 0.449, 0.362, 0.105], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.449, 0.362, 0.105], radius: 0 }, { role: "plate", rect: [0, 0.393, 1, 0.036], radius: 0 }, { role: "plate", rect: [0, 0.694, 1, 0.064], radius: 0 }, { role: "plate", rect: [0.311, 0.705, 0.378, 0.029], radius: 30 }, { role: "photo-tile", rect: [0.04, 0.758, 0.919, 0.111], radius: 25 }, { role: "texture", rect: [-2e-3, 0.775, 0.386, 0.02], radius: 25 }, { role: "plate", rect: [0.117, 0.84, 0.226, 0.017], radius: 17 }, { role: "texture", rect: [0.105, 0.81, 0.25, 0.015], radius: 0 }, { role: "photo-tile", rect: [0.04, 0.878, 0.919, 0.111], radius: 25 }] }, { format: "email-body", size: [1200, 4207], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.112, 6e-3, 0.855, 0.965], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.057, rotation: 0, offerFontSize: 321, offerText: "60" }, elements: [{ role: "photo-tile", rect: [0, 0.023, 1, 0.254], radius: 0 }, { role: "plate", rect: [0.555, 0.231, 0.392, 0.029], radius: 30 }, { role: "accent-field", rect: [0, 0, 1, 0.023], radius: 0 }, { role: "texture", rect: [0, 0.277, 1, 0.371], radius: 0 }, { role: "plate", rect: [0.053, 0.337, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.434, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.487, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.54, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.593, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.386, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.015, 0.648, 1, 0.044], radius: 0 }, { role: "photo-tile", rect: [0.056, 0.692, 0.919, 0.172], radius: 25 }, { role: "photo-tile", rect: [0.441, 0.718, 0.477, 0.022], radius: 0 }, { role: "plate", rect: [0.566, 0.809, 0.226, 0.016], radius: 17 }] }, { format: "email-body", size: [1200, 4790], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.043, 0.045, 0.866, 0.93], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.05, rotation: 0, offerFontSize: 321, offerText: "60" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.217], radius: 0 }, { role: "accent-field", rect: [0.093, 0.05, 0.283, 0.017], radius: 0 }, { role: "accent-field", rect: [0.088, 0.101, 0.283, 0.027], radius: 0 }, { role: "plate", rect: [0.093, 0.138, 0.392, 0.025], radius: 30 }, { role: "texture", rect: [0, 0.223, 1, 0.107], radius: 0 }, { role: "plate", rect: [0.304, 0.284, 0.392, 0.025], radius: 30 }, { role: "plate", rect: [0, 0.33, 1, 0.039], radius: 0 }, { role: "plate", rect: [0, 0.585, 1, 0.039], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.379, 0.362, 0.092], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.379, 0.362, 0.092], radius: 0 }, { role: "photo-tile", rect: [0.041, 0.624, 0.919, 0.151], radius: 25 }, { role: "photo-tile", rect: [0.426, 0.646, 0.477, 0.019], radius: 0 }, { role: "plate", rect: [0.551, 0.726, 0.226, 0.014], radius: 17 }, { role: "photo-tile", rect: [0.041, 0.785, 0.919, 0.097], radius: 25 }] }, { format: "email-body", size: [1200, 4658], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.077, 5e-3, 0.846, 0.968], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.051, rotation: 0, offerFontSize: 321, offerText: "60" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.31], radius: 0 }, { role: "plate", rect: [0.304, 0.229, 0.392, 0.026], radius: 30 }, { role: "accent-field", rect: [0, 0, 1, 0.021], radius: 0 }, { role: "texture", rect: [0, 0.31, 1, 0.11], radius: 0 }, { role: "plate", rect: [0.304, 0.372, 0.392, 0.026], radius: 30 }, { role: "plate", rect: [0, 0.419, 1, 0.04], radius: 0 }, { role: "plate", rect: [0, 0.682, 1, 0.04], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.47, 0.362, 0.095], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.47, 0.362, 0.095], radius: 0 }, { role: "photo-tile", rect: [0.041, 0.722, 0.919, 0.155], radius: 25 }, { role: "photo-tile", rect: [0.426, 0.745, 0.477, 0.02], radius: 0 }, { role: "plate", rect: [0.551, 0.827, 0.226, 0.015], radius: 17 }, { role: "photo-tile", rect: [0.042, 0.888, 0.919, 0.1], radius: 25 }, { role: "texture", rect: [0.158, 0.933, 0.147, 0.018], radius: 0 }] }, { format: "email-body", size: [1200, 5585], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.104, 0.024, 0.799, 0.935], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.043, rotation: 0, offerFontSize: 321, offerText: "60" }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.613], radius: 0 }, { role: "plate", rect: [0.304, 0.337, 0.392, 0.021], radius: 30 }, { role: "plate", rect: [0.054, 0.375, 0.893, 0.031], radius: 25 }, { role: "plate", rect: [0.054, 0.448, 0.893, 0.031], radius: 25 }, { role: "plate", rect: [0.054, 0.488, 0.893, 0.031], radius: 25 }, { role: "plate", rect: [0.053, 0.528, 0.893, 0.031], radius: 25 }, { role: "plate", rect: [0.053, 0.567, 0.893, 0.031], radius: 25 }, { role: "plate", rect: [0.053, 0.411, 0.893, 0.031], radius: 25 }, { role: "plate", rect: [0, 0.613, 1, 0.029], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.65, 0.362, 0.079], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.65, 0.362, 0.079], radius: 0 }, { role: "plate", rect: [0, 0.827, 1, 0.033], radius: 0 }, { role: "photo-tile", rect: [0.04, 0.861, 0.919, 0.13], radius: 25 }, { role: "photo-tile", rect: [0.425, 0.88, 0.477, 0.017], radius: 0 }] }, { format: "text-banner", size: [1400, 76], copy: { rect: [0.018, 0.401, 0.888, 0.2], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.154, rotation: 0, offerFontSize: 16, offerText: "New Steals" }, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.339, 0.412, 0.639, 0.488], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.189, rotation: 0, offerFontSize: 179, offerText: "$75 OFF" }, elements: [{ role: "plate", rect: [0.711, 0.822, 0.25, 0.098], radius: 22 }] }, { format: "text-banner", size: [1400, 87], copy: { rect: [1e-3, 0.119, 0.243, 0.707], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.303, rotation: 0, offerFontSize: 28, offerText: "Save By Category" }, elements: [] }, { format: "text-banner", size: [1400, 97], copy: { rect: [0, 0.101, 0.201, 0.626], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.212, rotation: 0, offerFontSize: 28, offerText: "Season\u2019s Best Steals" }, elements: [] }, { format: "text-banner-mobile", size: [390, 58], ground: { role: "texture", fill: "#F5F5F5" }, copy: { rect: [0.305, 0.404, 0.385, 0.177], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.177, rotation: 0, offerFontSize: 14, offerText: "Price Match Guarantee\xA0" }, elements: [] }, { format: "text-banner-mobile", size: [390, 58], copy: { rect: [0.305, 0.404, 0.385, 0.177], align: "centre", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.177, rotation: 0, offerFontSize: 14, offerText: "Price Match Guarantee\xA0" }, elements: [] }, { format: "compact-mobile", size: [382, 130], accent: { hue: "#72A022" }, copy: { rect: [0.13, 0.75, 0.45, 0.118], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.118, rotation: 0, offerFontSize: 16, offerText: "Search for great deals..." }, elements: [{ role: "texture", rect: [0.359, 0.175, 0.107, 0.203], radius: 0 }, { role: "accent-field", rect: [0.473, 0.175, 0.029, 0.161], radius: 0 }, { role: "texture", rect: [0.506, 0.159, 0.114, 0.219], radius: 0 }, { role: "texture", rect: [0, 0.662, 1, 0.277], radius: 2 }, { role: "texture", rect: [0.927, 0.723, 0.052, 0.154], radius: 24 }] }, { format: "compact-mobile", size: [382, 53], copy: { rect: [0.024, 0.193, 0.388, 0.5], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.5, rotation: 0, offerFontSize: 28, offerText: " Bargain Bin" }, elements: [] }, { format: "compact-mobile", size: [382, 53], copy: { rect: [0.024, 0.193, 0.388, 0.5], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.5, rotation: 0, offerFontSize: 28, offerText: " Bargain Bin" }, elements: [] }, { format: "text-banner-mobile", size: [382, 55], copy: { rect: [0.017, 0.178, 0.661, 0.484], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.484, rotation: 0, offerFontSize: 28, offerText: " Top Brands On Sale" }, elements: [] }, { format: "text-banner-mobile", size: [382, 55], copy: { rect: [0.017, 0.178, 0.661, 0.484], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.484, rotation: 0, offerFontSize: 28, offerText: " Top Brands On Sale" }, elements: [] }, { format: "compact-mobile", size: [382, 50], copy: { rect: [0.017, 0.205, 0.51, 0.53], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.53, rotation: 0, offerFontSize: 28, offerText: " Top Categories" }, elements: [] }, { format: "compact-mobile", size: [382, 50], copy: { rect: [0.017, 0.205, 0.51, 0.53], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.53, rotation: 0, offerFontSize: 28, offerText: " Top Categories" }, elements: [] }, { format: "email-hero", size: [1200, 1069], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.212, 0.464, 0.755, 0.444], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.16, rotation: 0, offerFontSize: 179, offerText: "$75 OFF" }, elements: [{ role: "plate", rect: [0.555, 0.819, 0.392, 0.112], radius: 30 }] }, { format: "email-hero", size: [1200, 1069], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.212, 0.464, 0.755, 0.444], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.16, rotation: 0, offerFontSize: 179, offerText: "$75 OFF" }, elements: [{ role: "plate", rect: [0.555, 0.819, 0.392, 0.112], radius: 30 }] }, { format: "email-hero", size: [1200, 1560], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, copy: { rect: [0.236, 0.075, 0.527, 0.848], align: "centre", tone: "ink", toneHex: "#333333", register: "sentence", offerLines: 1, capHeight: 0.061, rotation: 0, offerFontSize: 104, offerText: "Top Categories" }, elements: [{ role: "plate", rect: [0.053, 0.162, 0.893, 0.111], radius: 25 }, { role: "plate", rect: [0.053, 0.424, 0.893, 0.111], radius: 25 }, { role: "plate", rect: [0.053, 0.567, 0.893, 0.111], radius: 25 }, { role: "plate", rect: [0.053, 0.709, 0.893, 0.111], radius: 25 }, { role: "plate", rect: [0.053, 0.851, 0.893, 0.111], radius: 25 }, { role: "photo-tile", rect: [0.113, 0.872, 0.09, 0.069], radius: 0 }, { role: "plate", rect: [0.053, 0.293, 0.893, 0.111], radius: 25 }] }, { format: "email-hero", size: [1200, 1039], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.043, 0.208, 0.546, 0.522], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.165, rotation: 0, offerFontSize: 179, offerText: "$75 OFF" }, elements: [{ role: "accent-field", rect: [0.093, 0.229, 0.283, 0.078], radius: 0 }, { role: "accent-field", rect: [0.088, 0.464, 0.283, 0.124], radius: 0 }, { role: "plate", rect: [0.093, 0.638, 0.392, 0.115], radius: 30 }] }, { format: "email-hero", size: [1200, 1443], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.09, 0.017, 0.799, 0.787], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.125, rotation: 0, offerFontSize: 189, offerText: "$75 OFF" }, elements: [{ role: "plate", rect: [0.304, 0.738, 0.392, 0.083], radius: 30 }, { role: "accent-field", rect: [0, 0, 1, 0.067], radius: 0 }] }, { format: "email-body", size: [1200, 3421], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.104, 0.038, 0.799, 0.921], align: "left", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.053, rotation: 0, offerFontSize: 189, offerText: "$75 OFF" }, elements: [{ role: "plate", rect: [0.304, 0.55, 0.392, 0.035], radius: 30 }, { role: "plate", rect: [0.054, 0.612, 0.893, 0.051], radius: 25 }, { role: "plate", rect: [0.054, 0.732, 0.893, 0.051], radius: 25 }, { role: "plate", rect: [0.054, 0.797, 0.893, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.861, 0.893, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.926, 0.893, 0.051], radius: 25 }, { role: "plate", rect: [0.053, 0.672, 0.893, 0.051], radius: 25 }] }] }, { campaign: "SC26_0039 Spend 300 Save 75 June", fileKey: "8tPJAp9AkpfYHUePhE4Bei", type: "spend-save", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer"] }, signature: false, copy: { rect: [0.629, 0.063, 0.306, 0.883], align: "right", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.249, rotation: 0, stack: ["offer $75 in #F14222 at 286px", "OFF", "qualifier", "CTA plate"] }, elements: [{ role: "photo-tile", rect: [0.56, -0.092, 0.519, 1.211], radius: 0 }, { role: "accent-field", rect: [0.642, 0.405, 0.332, 0.285], radius: 0 }, { role: "plate", rect: [0.683, 0.776, 0.25, 0.098], radius: 22 }] }, { format: "paid-social-1x1", size: [1080, 1080], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer"] }, signature: false, copy: { rect: [0.121, 0.159, 0.747, 0.338], align: "right", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.163, rotation: 0 }, elements: [{ role: "photo-tile", rect: [-0.085, -0.076, 1.152, 0.627], radius: 0 }, { role: "accent-field", rect: [0.103, 0.197, 0.794, 0.195], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer"] }, signature: false, copy: { rect: [0.072, 0.181, 0.844, 0.306], align: "right", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.147, rotation: 0 }, elements: [{ role: "photo-tile", rect: [-0.118, -0.076, 1.215, 0.644], radius: 0 }, { role: "accent-field", rect: [0.052, 0.216, 0.897, 0.177], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["offer"] }, signature: false, copy: { rect: [0.072, 0.188, 0.844, 0.215], align: "right", tone: "ink", toneHex: "#F14222", register: "display", offerLines: 1, capHeight: 0.104, rotation: 0 }, elements: [{ role: "photo-tile", rect: [-0.12, -0.054, 1.214, 0.517], radius: 0 }, { role: "accent-field", rect: [0.052, 0.212, 0.897, 0.124], radius: 0 }] }, { format: "pdp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.455], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.056, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.075, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.486], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.967], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.057], radius: 0 }, { role: "plate", rect: [0.044, 0.012, 0.923, 0.094], radius: 0 }, { role: "plate", rect: [0.044, 0.106, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.17, 0.923, 0.981], radius: 0 }, { role: "plate", rect: [0.044, 1.151, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.24, 0.923, 0.501], radius: 0 }, { role: "texture", rect: [0.044, 1.742, 0.923, 2.038], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "pdp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "plp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }] }, { campaign: "SC26_0040 Spend 250 Save 50 June", fileKey: "ipxwJk969yxfYHbW5pzFLW", type: "spend-save", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F5EBDF", roles: ["offer"] }, signature: false, copy: { rect: [0.629, 0.063, 0.309, 0.883], align: "right", tone: "cream", toneHex: "#F5EBDF", register: "display", offerLines: 1, capHeight: 0.249, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0.56, -0.092, 0.519, 1.211], radius: 0 }, { role: "accent-field", rect: [0.642, 0.405, 0.332, 0.285], radius: 0 }, { role: "plate", rect: [0.683, 0.776, 0.25, 0.098], radius: 22 }] }, { format: "paid-social-1x1", size: [1080, 1080], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["offer"] }, signature: false, copy: { rect: [0.123, 0.17, 0.743, 0.336], align: "right", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.162, rotation: 0 }, elements: [{ role: "accent-field", rect: [0.105, 0.208, 0.789, 0.194], radius: 0 }] }, { format: "paid-social-4x5", size: [1080, 1350], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["offer"] }, signature: false, copy: { rect: [0.092, 0.187, 0.804, 0.291], align: "right", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.14, rotation: 0 }, elements: [{ role: "accent-field", rect: [0.073, 0.22, 0.854, 0.168], radius: 0 }] }, { format: "paid-social-9x16", size: [1080, 1920], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#79AC41", roles: ["offer"] }, signature: false, copy: { rect: [0.092, 0.223, 0.804, 0.204], align: "right", tone: "cream", toneHex: "#79AC41", register: "display", offerLines: 1, capHeight: 0.099, rotation: 0 }, elements: [{ role: "accent-field", rect: [0.073, 0.246, 0.854, 0.118], radius: 0 }] }, { format: "pdp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.455], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.056, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.075, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.486], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.967], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.057], radius: 0 }, { role: "plate", rect: [0.044, 0.012, 0.923, 0.094], radius: 0 }, { role: "plate", rect: [0.044, 0.106, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.17, 0.923, 0.981], radius: 0 }, { role: "plate", rect: [0.044, 1.151, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.24, 0.923, 0.501], radius: 0 }, { role: "texture", rect: [0.044, 1.742, 0.923, 2.038], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "pdp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "plp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }] }, { campaign: "SC26_0025 Spend and Save April", fileKey: "xvbD9zpsBdJdPdLBNJjTwv", type: "spend-save", measuredAt: "2026-10-02", assets: [{ format: "hero-desktop", size: [1418, 906], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#F14222", roles: ["cta"] }, signature: false, copy: { rect: [0.051, 0.298, 0.68, 0.497], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.189, rotation: 0 }, elements: [{ role: "plate", rect: [0.104, 0.717, 0.25, 0.098], radius: 22 }] }, { format: "paid-social-1x1", size: [1080, 1080], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#FFFFFF", roles: ["offer"] }, signature: false, copy: { rect: [0.108, 0.22, 0.846, 0.761], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.216, rotation: 0 }, elements: [] }, { format: "paid-social-4x5", size: [1080, 1350], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#FFFFFF", roles: ["offer"] }, signature: false, copy: { rect: [0.094, 0.234, 0.876, 0.74], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.179, rotation: 0 }, elements: [] }, { format: "paid-social-9x16", size: [1080, 1920], phases: ["launch"], ground: { role: "photo-bleed" }, accent: { hue: "#FFFFFF", roles: ["offer"] }, signature: false, copy: { rect: [0.089, 0.268, 0.888, 0.383], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.127, rotation: 0 }, elements: [] }, { format: "email-body", size: [1200, 4355], phases: ["launch"], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222", roles: ["cta", "category-rows"] }, signature: false, copy: { rect: [0.058, 0.021, 0.886, 0.956], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.054, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.27], radius: 0 }, { role: "plate", rect: [0.304, 0.223, 0.392, 0.028], radius: 30 }, { role: "plate", rect: [0.053, 0.806, 0.893, 0.04], radius: 25 }, { role: "plate", rect: [0.053, 0.854, 0.893, 0.04], radius: 25 }, { role: "plate", rect: [0.053, 0.901, 0.893, 0.04], radius: 25 }, { role: "plate", rect: [0.053, 0.948, 0.893, 0.04], radius: 25 }] }, { format: "email-body", size: [1200, 5147], phases: ["launch"], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222", roles: ["cta"] }, signature: false, copy: { rect: [0.017, 4e-3, 0.976, 0.959], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.031, rotation: 0 }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.236], radius: 0 }, { role: "accent-field", rect: [0.176, 0.094, 0.676, 8e-3], radius: 0 }, { role: "plate", rect: [0.304, 0.306, 0.392, 0.023], radius: 30 }, { role: "photo-tile", rect: [0.118, 0.395, 0.362, 0.086], radius: 0 }, { role: "photo-tile", rect: [0.525, 0.395, 0.362, 0.086], radius: 0 }] }, { format: "pdp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.689, 0.882, 2.455], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 2, capHeight: 0.056, rotation: 0, offerFontSize: 35, offerText: "Cottonwoods Gore-Tex Jacket - " }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.075, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.699, 0.923, 2.486], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "plp-badging-mock", size: [687, 1420], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.064, -0.267, 1.803, 3.934], align: "left", tone: "ink", toneHex: "#000000", register: "sentence", offerLines: 1, rotation: 0, offerFontSize: 49, offerText: "Recommended For You" }, elements: [{ role: "photo-bleed", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "texture", rect: [0, 0, 1.01, 1], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.921, 0.923, 0.063] }, { role: "texture", rect: [0.044, 0.076, 0.923, 0.845], radius: 0 }, { role: "texture", rect: [0.044, -0.277, 0.923, 4.023], radius: 0 }, { role: "plate", rect: [0.044, 1e-3, 0.923, 0.094], radius: 0 }, { role: "plate", rect: [0.044, 0.095, 0.923, 0.062], radius: 0 }, { role: "texture", rect: [0.044, 0.158, 0.923, 0.959], radius: 0 }, { role: "plate", rect: [0.044, 1.117, 0.923, 0.089], radius: 0 }, { role: "texture", rect: [0.044, 1.206, 0.923, 0.501], radius: 0 }, { role: "texture", rect: [0.044, 1.708, 0.923, 2.038], radius: 0 }, { role: "photo-tile", rect: [0.044, 0.017, 0.923, 0.06] }, { role: "texture", rect: [0.246, 0.017, 0.505, 0.042] }] }, { format: "pdp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "plp-badging-mock", size: [1816, 72], ground: { role: "texture", fill: "#101010" }, signature: false, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.387, 0.402, 0.228, 0.193], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.176, rotation: 0, offerFontSize: 17, offerText: "Extra $75 Off Orders $300+" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.231, 0.195, 0.539, 0.649], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.19, rotation: 0, offerFontSize: 17, offerText: "Extra $75 Off Orders $300+" }, elements: [] }, { format: "text-banner", size: [1378, 78], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.351, 0.402, 0.299, 0.212], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.212, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra $75 Off Orde" }, elements: [] }, { format: "text-banner-mobile", size: [388, 72], ground: { role: "photo-bleed" }, signature: false, copy: { rect: [0.105, 0.195, 0.791, 0.649], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.229, rotation: 0, offerFontSize: 17, offerText: "Ends Today: Extra $75 Off Orde" }, elements: [] }, { format: "email-body", size: [1200, 4181], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.028, 0.043, 0.946, 0.929], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.05, rotation: 0, offerFontSize: 225, offerText: "EXTRA " }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.273], radius: 0 }, { role: "plate", rect: [0, 0.251, 1, 0.022], radius: 0 }, { role: "plate", rect: [0, 0.251, 1, 0.022], radius: 0 }, { role: "plate", rect: [0.212, 0.173, 0.392, 0.029], radius: 30 }, { role: "texture", rect: [0, 0.273, 1, 0.122], radius: 0 }, { role: "plate", rect: [0.304, 0.343, 0.392, 0.029], radius: 30 }, { role: "plate", rect: [0, 0.382, 1, 0.045], radius: 0 }, { role: "texture", rect: [0, 0.755, 1, 0.245], radius: 0 }, { role: "plate", rect: [0.053, 0.798, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.896, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.945, 0.893, 0.041], radius: 25 }, { role: "plate", rect: [0.053, 0.847, 0.893, 0.041], radius: 25 }, { role: "photo-tile", rect: [0.118, 0.451, 0.362, 0.106], radius: 0 }, { role: "photo-tile", rect: [0.525, 0.451, 0.362, 0.106], radius: 0 }] }, { format: "email-body", size: [1200, 3353], ground: { role: "texture", fill: "#FFFFFF" }, accent: { hue: "#F14222" }, signature: false, copy: { rect: [0.028, 0.023, 0.948, 0.935], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.058, rotation: 0, offerFontSize: 211, offerText: "EXTRA " }, elements: [{ role: "photo-tile", rect: [0, 0, 1, 0.387], radius: 0 }, { role: "texture", rect: [0.263, 0.029, 0.523, 0.122], radius: 0 }, { role: "plate", rect: [0.304, 0.17, 0.392, 0.036], radius: 30 }, { role: "accent-field", rect: [0, 0.36, 1, 0.027], radius: 0 }, { role: "accent-field", rect: [0, 0.36, 1, 0.027], radius: 0 }, { role: "texture", rect: [0, 0.387, 1, 0.152], radius: 0 }, { role: "plate", rect: [0.304, 0.474, 0.392, 0.036], radius: 30 }, { role: "plate", rect: [-2e-3, 0.54, 1, 0.056], radius: 0 }, { role: "photo-tile", rect: [0.115, 0.625, 0.362, 0.132], radius: 0 }, { role: "photo-tile", rect: [0.523, 0.625, 0.362, 0.132], radius: 0 }, { role: "plate", rect: [0, 0.919, 1, 0.081], radius: 0 }, { role: "plate", rect: [0.311, 0.934, 0.378, 0.036], radius: 30 }] }, { format: "text-banner", size: [1400, 76], copy: { rect: [0.018, 0.401, 0.888, 0.2], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.154, rotation: 0, offerFontSize: 16, offerText: "New Steals" }, elements: [] }, { format: "hero-desktop", size: [1418, 906], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.051, 0.298, 0.68, 0.497], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.189, rotation: 0, offerFontSize: 179, offerText: "$75 OFF" }, elements: [{ role: "plate", rect: [0.104, 0.717, 0.25, 0.098], radius: 22 }] }, { format: "text-banner", size: [1400, 87], copy: { rect: [1e-3, 0.119, 0.243, 0.707], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.303, rotation: 0, offerFontSize: 28, offerText: "Save By Category" }, elements: [] }, { format: "text-banner", size: [1400, 97], copy: { rect: [1e-3, 0.101, 0.201, 0.629], align: "left", tone: "ink", toneHex: "#333333", register: "display", offerLines: 1, capHeight: 0.212, rotation: 0, offerFontSize: 28, offerText: "Season\u2019s Best Steals" }, elements: [] }, { format: "email-hero", size: [1200, 1178], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.126, 0.077, 0.755, 0.827], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.2, rotation: 0, offerFontSize: 247, offerText: "$75 OFF" }, elements: [{ role: "plate", rect: [0.304, 0.823, 0.392, 0.102], radius: 30 }] }, { format: "logo-strip", size: [1200, 151], ground: { role: "photo-bleed" }, copy: { rect: [0.767, 0.688, 0.146, 0.151], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.151, rotation: 0, offerFontSize: 24, offerText: "Past season styles" }, elements: [{ role: "texture", rect: [0.047, 0.306, 0.11, 0.387], radius: 0 }, { role: "texture", rect: [0.393, 0.188, 0.012, 0.138], radius: 0 }, { role: "texture", rect: [0.358, 0.236, 0.018, 0.144], radius: 0 }, { role: "texture", rect: [0.379, 0.195, 0.011, 0.143], radius: 0 }, { role: "texture", rect: [0.443, 0.228, 0.018, 0.163], radius: 0 }, { role: "texture", rect: [0.427, 0.202, 0.014, 0.149], radius: 0 }, { role: "texture", rect: [0.409, 0.186, 0.015, 0.142], radius: 0 }, { role: "texture", rect: [0.353, 0.401, 0.106, 0.442], radius: 0 }, { role: "texture", rect: [0.516, 0.322, 0.154, 0.356], radius: 0 }] }, { format: "email-hero", size: [1200, 1217], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.017, 0.018, 0.976, 0.459], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.133, rotation: 0, offerFontSize: 175, offerText: "EXTRA " }, elements: [{ role: "accent-field", rect: [0.176, 0.397, 0.676, 0.035], radius: 0 }, { role: "plate", rect: [0, 0, 1, 0.076], radius: 0 }, { role: "texture", rect: [0, 0, 1, 0.076], radius: 0 }, { role: "accent-field", rect: [0, 0, 1, 0.076], radius: 0 }] }, { format: "email-hero", size: [1200, 543], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.607, 0.246, 0.201, 0.51], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.043, rotation: 0, offerFontSize: 34, offerText: "UP TO 50% OFF" }, elements: [{ role: "photo-tile", rect: [0.083, 0.077, 0.833, 0.847], radius: 20 }, { role: "photo-tile", rect: [0.125, 0.169, 0.333, 0.663], radius: 20 }, { role: "photo-tile", rect: [0.58, 0.212, 0.253, 0.11], radius: 0 }, { role: "plate", rect: [0.608, 0.662, 0.196, 0.127], radius: 15 }] }, { format: "email-hero", size: [1200, 543], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.178, 0.233, 0.201, 0.536], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.043, rotation: 0, offerFontSize: 34, offerText: "UP TO 60% OFF" }, elements: [{ role: "photo-tile", rect: [0.083, 0.077, 0.833, 0.847], radius: 20 }, { role: "photo-tile", rect: [0.151, 0.2, 0.253, 0.11], radius: 0 }, { role: "texture", rect: [0.165, 0.384, 0.224, 0.218], radius: 0 }, { role: "plate", rect: [0.179, 0.675, 0.196, 0.127], radius: 15 }, { role: "photo-tile", rect: [0.525, 0.169, 0.333, 0.663], radius: 20 }] }, { format: "email-hero", size: [1200, 543], ground: { role: "texture", fill: "#FFFFFF" }, copy: { rect: [0.607, 0.266, 0.201, 0.469], align: "centre", tone: "cream", toneHex: "#FFFFFF", register: "sentence", offerLines: 1, capHeight: 0.043, rotation: 0, offerFontSize: 34, offerText: "UP TO 60% OFF" }, elements: [{ role: "photo-tile", rect: [0.083, 0.077, 0.833, 0.847], radius: 20 }, { role: "photo-tile", rect: [0.125, 0.169, 0.333, 0.663], radius: 20 }, { role: "photo-tile", rect: [0.58, 0.233, 0.253, 0.11], radius: 0 }, { role: "plate", rect: [0.608, 0.642, 0.196, 0.127], radius: 15 }] }, { format: "email-hero", size: [1200, 1143], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.028, 0.157, 0.946, 0.824], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.182, rotation: 0, offerFontSize: 225, offerText: "EXTRA " }, elements: [{ role: "plate", rect: [0, 0.92, 1, 0.08], radius: 0 }, { role: "plate", rect: [0, 0.92, 1, 0.08], radius: 0 }, { role: "texture", rect: [0, 0.92, 1, 0.08], radius: 0 }, { role: "plate", rect: [0.212, 0.633, 0.392, 0.105], radius: 30 }] }, { format: "email-hero", size: [1200, 1299], ground: { role: "photo-bleed" }, accent: { hue: "#F14222" }, copy: { rect: [0.028, 0.061, 0.948, 0.918], align: "left", tone: "cream", toneHex: "#FFFFFF", register: "display", offerLines: 1, capHeight: 0.15, rotation: 0, offerFontSize: 211, offerText: "EXTRA " }, elements: [{ role: "texture", rect: [0.263, 0.074, 0.523, 0.314], radius: 0 }, { role: "plate", rect: [0.304, 0.439, 0.392, 0.092], radius: 30 }, { role: "accent-field", rect: [0, 0.929, 1, 0.071], radius: 0 }, { role: "accent-field", rect: [0, 0.929, 1, 0.071], radius: 0 }, { role: "texture", rect: [0, 0.929, 1, 0.071], radius: 0 }] }] }] };

  // src/brief.ts
  function labelled(html) {
    const out = {};
    if (!html || !/<(b|strong)\b/i.test(html)) return out;
    const re = /<(b|strong)\b[^>]*>([\s\S]*?)<\/\1>([\s\S]*?)(?=<(?:b|strong)\b|$)/gi;
    const strip = (x) => x.replace(/<br\s*\/?>|<\/li>|<\/p>|<\/div>/gi, "\n").replace(/<li[^>]*>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&gt;/gi, ">").replace(/&lt;/gi, "<").replace(/&#39;|&rsquo;/gi, "'").replace(/&quot;|&ldquo;|&rdquo;/gi, '"');
    for (let m = re.exec(html); m; m = re.exec(html)) {
      const label = strip(m[2]).replace(/[\s:·•\-]+$/, "").trim().toLowerCase();
      const value = strip(m[3]).split("\n").map((l) => l.trim()).filter(Boolean).join("\n").trim();
      if (!label || label.length > 40) continue;
      if (!out[label]) out[label] = value;
    }
    return out;
  }
  function plainText(html) {
    if (!/<[a-z][\s\S]*>/i.test(html)) return html;
    return html.replace(/<\/(?:p|div|li|tr|h\d)>/gi, "\n").replace(/<br\s*\/?>/gi, "\n").replace(/<li[^>]*>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&gt;/gi, ">").replace(/&lt;/gi, "<").replace(/&#39;|&rsquo;/gi, "'").replace(/&quot;|&ldquo;|&rdquo;/gi, '"').replace(/\n{3,}/g, "\n\n");
  }
  var BOARDS = references_default.boards;
  var TYPE_WORDS = [
    // A spend-save brief says 'extra' and a percentage too, and a bump always
    // does, so the money shape has to be recognised before the bump words are
    // tried. The window was 40 characters, which a brief like 'Spend $300 and
    // save $75 on full-price gear' overruns -- and that brief came back a bump,
    // which then linked bump boards and shipped their own CHILLY20 code.
    // A spend-save is a threshold and a saving. 'Spend' and 'save' merely near
    // each other is prose -- 'spend less, save more' is any sale's copy -- so it
    // takes money or the mechanic's own name.
    ["spend-save", /\bspend\s*\$?\s*\d|\bspend\s*(&|and)\s*save\b|\bsave\s*\$\s*\d{2,4}\b[\s\S]{0,40}?\bspend\b/i],
    // A bundle promotion is a bump: an extra percentage off, applied in cart.
    ["bump", /\bbuy\s*\d\+?\b[\s\S]{0,40}?\bsave\b|\bbundle\s*(&|and)\s*save\b/i],
    ["bump", /\bbump\b|\bextra\s+\d+%|\bcode\s*[:\-]?\s*[A-Z0-9]{4,}\b[\s\S]{0,60}\bextra\b/i],
    ["flash-sale", /\bflash\s*sale\b|\bflash\b/i],
    ["named-sale", /\b(memorial|labor|labour|presidents?|black\s*friday|cyber|christmas|holiday|anniversary)\b[\s\S]{0,20}\b(day|weekend|sale)?\b/i]
  ];
  var FORMAT_WORDS = [
    ["hero-desktop", /\bhero\b(?![\s\S]{0,12}mobile)|\bhomepage\b|\bhp\s*hero\b/i],
    ["hero-mobile", /\bhero\b[\s\S]{0,12}\bmobile\b|\bmobile\b[\s\S]{0,12}\bhero\b/i],
    // A brief that asks for paid social without naming ratios wants the set.
    // SC26_0065 says 'Paid Social / 2 sets + copy' and nothing about 1x1, so the
    // three formats every board carries were never requested.
    ["paid-social-1x1", /\b1x1\b|\bsquare\b|\bpaid\s*social\b|\bmeta\b/i],
    ["paid-social-4x5", /\b4x5\b|\b4:5\b|\bpaid\s*social\b/i],
    ["paid-social-9x16", /\b9x16\b|\b9:16\b|\bstor(y|ies)\b|\breels?\b|\bpaid\s*social\b/i],
    ["cplp-tile", /\bcplp\b|\bcategory\s*(drop\s*down\s*)?(tile|banner|page)\b/i],
    ["text-banner", /\btop\s*banner\b|\btext\s*banner\b|\bsite\s*banner\b/i],
    // The two-letter names are only taken where the brief is naming an asset,
    // not wherever those letters happen to fall.
    // Site-asset lists write these on a line of their own, with nothing after.
    ["gt", /\bglobal\s*text\b|\bgt\b\s*(?=[:\-]|\d|banner)|^\s*GT\s*$/im],
    ["cb", /\bcampaign\s*banner\b|\bcb\b\s*(?=[:\-]|\d|banner)|^\s*CB\s*$/im],
    // Briefs number their sends 'E1:', 'E2:' as often as 'Email 1'.
    ["email-hero", /\bemail\b[^.\n]{0,20}\bhero\b|\bemail\s*\d+\b|^\s*E\d\s*[:\-]/im],
    ["email-body", /\bsecondary\s*\d\b|\bemail\s*body\b|\btop\s*sale\s*picks\b|\bproduct\s*recs\b/i],
    // 'PLP Card' is served by the PLP badging mock, which is the card in its
    // page. There is no separate asset for it on any board.
    ["plp-badging-mock", /\bplp\b[\s\S]{0,12}badg|\bbadging\b|\bplp\s*card\b/i],
    ["pdp-badging-mock", /\bpdp\b[\s\S]{0,12}badg/i],
    // A brief asking for brand tiles means the brand artwork the boards carry:
    // square brand tiles and the tall brand banners. 'logo-strip' is a name from
    // the old dissection that no board publishes.
    ["brand-tile", /\bbrand\s*tiles?\b|\bbrand\s*logos?\b|\blogo\s*strip\b/i],
    ["brand-banner", /\bbrand\s*(spotlight|banners?)\b|\bsimple\s+square\s+brand\b/i],
    // Named so the run reports them as missing rather than passing over them in
    // silence. Both briefs ask for an affiliate text link and brand tiles, and
    // no board in the library publishes either.
    ["text-link", /\baffiliate\s*(text\s*)?link\b|\btext\s*link\b/i],
    ["compact-mobile", /\bcompact\b/i]
  ];
  var FORMAT_ORDER = [
    "hero-desktop",
    "hero-mobile",
    "paid-social-1x1",
    "paid-social-4x5",
    "paid-social-9x16",
    "cplp-tile",
    "gt",
    "cb",
    "text-banner",
    "text-banner-mobile",
    "plp-badging-mock",
    "pdp-badging-mock",
    "compact-mobile",
    "email-hero",
    "email-body",
    "text-link",
    "brand-tile",
    "brand-banner"
  ];
  var PHASE_WORDS = [
    ["Launch", /\blaunch\b|\bday\s*1\b|\bstarts?\b/i],
    ["Ends Tomorrow", /\bends?\s+tomorrow\b/i],
    ["Ends Today", /\bends?\s+today\b|\blast\s+(day|chance)\b|\bfinal\s+(day|hours)\b/i]
  ];
  function readBrief(text, override, plain) {
    var _a, _b, _c;
    const raw = text || "";
    const marks = labelled(raw);
    const t = (plain || "").trim() ? plain : plainText(raw);
    const placeholders = [];
    const breaks = (t.match(/\n/g) || []).length;
    if (t.length > 400 && breaks < Math.max(3, t.length / 600))
      placeholders.push(`this brief arrived as ${breaks + 1} line(s) over ${t.length} characters \u2014 its line breaks were lost in the paste, and the email sends, category lists and concepts are read line by line. Expect fewer assets than the brief asks for.`);
    if (Object.keys(marks).length) placeholders.push(
      `${Object.keys(marks).length} labelled field(s) read from the brief's own formatting`
    );
    const said = (...labels) => {
      for (const l of labels) {
        const v = marks[l];
        if (v) return v.split("\n")[0].trim();
      }
      return "";
    };
    const erp = t.match(/\bSAC_{1,2}[A-Za-z0-9_%$]{10,}/);
    const fromErp = erp ? /_Bump_/i.test(erp[0]) ? "bump" : /_Cart_|SPEND\d+SAVE/i.test(erp[0]) ? "spend-save" : /_Flash_/i.test(erp[0]) ? "flash-sale" : "" : "";
    const saidType = said("sale type", "campaign type").toLowerCase();
    const fromLabel = /spend\s*(&|and)?\s*save/.test(saidType) ? "spend-save" : /bump/.test(saidType) ? "bump" : /flash/.test(saidType) ? "flash-sale" : /named|holiday|memorial|labor/.test(saidType) ? "named-sale" : "";
    let type = override || fromErp || fromLabel || ((_a = TYPE_WORDS.find(([, re]) => re.test(t))) == null ? void 0 : _a[0]) || "flash-sale";
    const typeWhy = override ? "set in the panel" : fromErp ? `read from the ERP code ${erp[0].slice(0, 44)}` : fromLabel ? "taken from the brief's own 'Sale Type'" : TYPE_WORDS.some(([, re]) => re.test(t)) ? "read from the wording" : "not stated anywhere, so assumed";
    placeholders.unshift(`campaign type is ${type} \u2014 ${typeWhy}`);
    if (override) placeholders.push(`campaign type set to ${override} in the panel, not read from the brief`);
    else if (!TYPE_WORDS.some(([, re]) => re.test(t)))
      placeholders.push("campaign type (no flash / bump / spend-save / named sale wording found) \u2014 assumed flash-sale");
    const fromMark = said("sale name", "campaign name");
    const stated = (fromMark ? [fromMark, fromMark] : null) || t.match(/\bsale\s*name\s*[:\-]\s*([^\n]{2,40})/i) || t.match(/^[ \t]*sale\s*name[ \t]*\n[ \t]*([^\n]{2,40})/im);
    const overlay = stated || t.match(/(?:overlays?|key\s+cop(?:y|ies)|headline)\s*[:\-]?[^"“]{0,40}["“]([^"”]{3,40})["”]/i) || t.match(/["“]([^"”]{3,40})["”]\s*(?:\+|and)\s*["“]/);
    const nameM = overlay || t.match(/\b((?:[A-Za-z']+[^\S\n]+){0,3}sale)\b/i);
    const DEFAULTS = {
      "flash-sale": "FLASH SALE",
      "spend-save": "SPEND & SAVE",
      "named-sale": "SALE",
      bump: ""
    };
    let name = nameM ? nameM[1].trim().toUpperCase() : DEFAULTS[type];
    if (type === "bump" && nameM && !overlay) name = "";
    if (!nameM && DEFAULTS[type]) placeholders.push(`sale name (none found) \u2014 used "${DEFAULTS[type]}"`);
    const spend = t.match(/\bspend\s*\$?\s*(\d{2,4})[\s\S]{0,40}?\bsave\s*\$?\s*(\d{2,4})/i) || t.match(/\bsave\s*\$?\s*(\d{2,4})[\s\S]{0,40}?\bwhen you spend\s*\$?\s*(\d{2,4})/i);
    const money = t.match(/\bextra\s*\$\s*(\d{2,4})\s*off/i) || t.match(/\b\$\s*(\d{2,4})\s*off\b/i);
    const saidOffer = said("offer", "promo", "discount");
    const pctAll = [...(saidOffer || t).matchAll(/\b(up\s*to|extra)?\s*(\d{1,2})\s*%/gi)].sort((a, b) => {
      var _a2, _b2;
      return ((_a2 = a.index) != null ? _a2 : 0) - ((_b2 = b.index) != null ? _b2 : 0);
    });
    const pct = pctAll.length ? [pctAll[0][0], pctAll[0][2]] : null;
    const amounts = spend ? { threshold: spend[1], saving: spend[2] } : money ? { threshold: "", saving: money[1] } : null;
    const percent = pct ? pct[1] : "";
    const offer = spend ? `SPEND $${spend[1]} SAVE $${spend[2]}` : money ? `EXTRA $${money[1]} OFF` : pct ? /extra/i.test(pct[0]) || type === "bump" ? `EXTRA ${pct[1]}% OFF` : `UP TO ${pct[1]}% OFF` : (placeholders.push("offer (no percentage or amount found) \u2014 placeholder shown"), "UP TO XX% OFF");
    const saidCode = said("code", "promo code", "coupon code");
    const codeM = (/^[A-Z][A-Z0-9]{3,}$/.test(saidCode) ? [saidCode, saidCode] : null) || t.match(/\bcode\s*[:\-]?\s*([A-Z][A-Z0-9]{3,})\b/) || t.match(/\b([A-Z]{4,}\d{2})\b/);
    const noCode = /\bno\s+(promo\s+)?code\b|\bwithout\s+a\s+code\b|\bautomatically\s+in\s+cart\b/i.test(t);
    const code = codeM ? codeM[1].toUpperCase() : "";
    if (!code && noCode) placeholders.push("no promo code \u2014 the code line is removed, as the brief says the discount applies in cart");
    else if (!code) placeholders.push("promo code (none named) \u2014 any code on the board is blanked to XXXXXX");
    const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december";
    const dur = t.match(/\b(\d+)\s*[- ]?\s*days?\s*only\b/i) || t.match(/\b(\d+)\s*[- ]?\s*day\s+(sale|event)\b/i);
    const span = t.match(new RegExp(`\\b(${MONTHS})\\s+(\\d{1,2})\\s*[\u2013\\-\u2014to]+\\s*(?:(${MONTHS})\\s+)?(\\d{1,2})\\b`, "i"));
    const duration = dur ? `${dur[1]} DAYS ONLY` : span ? `${span[1].toUpperCase()} ${span[2]}\u2013${span[4]}` : (placeholders.push("duration (no day count or date range found) \u2014 omitted"), "");
    const phases = PHASE_WORDS.filter(([, re]) => re.test(t)).map(([p]) => p);
    if (!phases.length) {
      phases.push("Launch");
      placeholders.push("phases (none named) \u2014 assumed Launch");
    }
    const planRe = /^[ \t]*emails?\s*:?[ \t]*$[\s\S]{0,200}?\bE\d{1,2}\s*[:\-–—]/im;
    const plan = t.match(planRe);
    const emailAt = plan ? (_b = plan.index) != null ? _b : -1 : -1;
    const afterEmail = emailAt >= 0 ? t.slice(emailAt + 1).search(
      /^[ \t]*(affiliates?|paid\s*social|site\s*assets?|site\s*experience|cplp\b|creative\s*direction|merch\s*direction|campaign\s*(details|synopsis)|key\s*messages|brands?\s*to|product\s*categories|additional\s*info|coupon\s*code|channels?\b|claude\s*info)\b/im
    ) : -1;
    const siteText = emailAt < 0 ? t : t.slice(0, emailAt) + (afterEmail >= 0 ? t.slice(emailAt + 1 + afterEmail) : "");
    const hasEmail = /\bemail\b/i.test(t);
    const ALWAYS = [
      "hero-desktop",
      "paid-social-1x1",
      "paid-social-4x5",
      "paid-social-9x16",
      "cplp-tile",
      "gt",
      "cb",
      "plp-badging-mock",
      "pdp-badging-mock",
      "text-link",
      "email-hero",
      "email-body"
    ];
    const askedFor = FORMAT_WORDS.filter(([f, re]) => f.startsWith("email-") ? hasEmail : re.test(siteText)).map(([f]) => f);
    const formats = [.../* @__PURE__ */ new Set([...ALWAYS, ...askedFor])].sort((a, b) => FORMAT_ORDER.indexOf(a) - FORMAT_ORDER.indexOf(b));
    const extra = askedFor.filter((f) => !ALWAYS.includes(f));
    const assumed = ALWAYS.filter((f) => !askedFor.includes(f));
    if (extra.length) placeholders.push(`asked for beyond the standard set: ${extra.join(", ")}`);
    if (assumed.length) placeholders.push(`not named in the brief but built anyway, as every campaign has one: ${assumed.join(", ")}`);
    const PURSUIT_WORDS = [
      ["hike", /\bhiking\b|\bhike\b|\btrail\b/i],
      ["camp", /\bcamping\b|\bcamp\b/i],
      ["climb", /\bclimbing\b|\bclimb\b/i],
      ["water-swim", /\bfishing\b|\bswim\b|\bwater\b|\bpaddle\b/i],
      ["product-gear", /\bproduct\s+imagery\b|\bgear\s+shot/i]
    ];
    const skiAsked = /\bski\b|\bsnowboard\b|\bsnow\b|\bpowder\b|\bmountain\s+opens?\b/i.test(t);
    const asked = PURSUIT_WORDS.filter(([, re]) => re.test(t)).map(([p]) => p);
    const avoidsWinter = /\bavoid\s+(snow|winter)|no\s+(snow|winter)\b|warm[- ]weather\b/i.test(t);
    const pursuit = (_c = asked[0]) != null ? _c : "";
    if (skiAsked) placeholders.push("the brief asks for ski and snow imagery; the published gallery has no ski pursuit, so photography stays as the board has it unless you pick one in the panel");
    if (pursuit) placeholders.push(`imagery reads as ${asked.join(", ")}` + (avoidsWinter ? " and the brief says to avoid winter" : "") + ` \u2014 photographs drawn from ${pursuit} unless the panel says otherwise`);
    const LIST = "((?:[ \\t]*[^\\n:]{2,40}\\n){2,24})";
    const catBlock = siteText.match(new RegExp(`^[ \\t]*cplp\\s+(?:text\\s+links?|tiles?)\\s*:[ \\t]*\\n${LIST}`, "im")) || siteText.match(/^[ \t]*cplp\s+tiles?\s*:[ \t]*([^\n]{20,300})/im) || siteText.match(new RegExp(`^[ \\t]*product\\s+categories\\s+to\\s+include\\s*:?[ \\t]*\\n${LIST}`, "im")) || siteText.match(new RegExp(`^[ \\t]*(?:featured\\s+)?categories\\s+to\\s+include\\s*:?[ \\t]*\\n${LIST}`, "im")) || siteText.match(/^[ \t]*(?:included|featured)\s+categories\s*:[ \t]*([^\n]{20,300})/im) || siteText.match(/^[ \t]*categories\s*:[ \t]*([^\n]{10,200})/im);
    const markedCats = (marks["cplp tiles"] || marks["cplp text links"] || marks["cplp tile"] || marks["product categories to include"] || marks["categories to include"] || marks["included categories"] || marks["featured categories"] || marks["categories"] || marks["cplp rules page"] || "").split("\n").map((c) => c.replace(/^[\s·\-*•]+/, "").trim()).filter((c) => c.length > 2 && c.length < 34 && /[a-z]/i.test(c) && !/^section\b|^e\d\b|^cta\b|^tb\b|:/i.test(c));
    const categories = markedCats.length ? markedCats : catBlock ? catBlock[1].split(/\n|\s*[|,]\s*/).map((c) => c.replace(/^[\s·\-*•]+/, "").replace(/\s*up\s*to\s*\d{1,2}\s*%\s*off\s*$/i, "").trim()).filter((c) => c.length > 2 && c.length < 34 && /[a-z]/i.test(c) && !/^section\b|^e\d\b|^cta\b|^tb\b|^design\b|^copy\b|^merch\b|:/i.test(c)) : [];
    if (categories.length) placeholders.push(`${categories.length} categories named \u2014 a CPLP tile for each: ${categories.slice(0, 4).join(", ")}${categories.length > 4 ? "\u2026" : ""}`);
    const sends = [];
    const blockOf = (at) => {
      var _a2;
      const rest = t.slice(at);
      const nextAt = rest.slice(1).search(/\bE\d{1,2}\s*[:\-\u2013\u2014]\s*(?:\d{1,2}\/|[A-Z])/);
      const block = nextAt > 0 ? rest.slice(0, nextAt + 1) : rest;
      const design = (block.match(/^[ \t]*design\s*[:\-]\s*([^\n]{3,300})/im) || [, ""])[1].trim();
      const tb = (block.match(/^[ \t]*TB\s*[:\-]\s*([^\n]{2,80})/im) || [, ""])[1].trim();
      const here = PURSUIT_WORDS.filter(([, re]) => re.test(design)).map(([x]) => x);
      return { design, tb, pursuit: (_a2 = here[0]) != null ? _a2 : "" };
    };
    const sendRe = /\b(E\d{1,2})\s*[:\-–—]\s*(\d{1,2}\/\d{1,2})\s*[:\-–—]?\s*([^\n]{2,40}?)(?=\s*(?:TB\b|Section\b|CTA\b|Copy\b|Design\b|Headline\b|E\d{1,2}\s*[:\-–—]\s*\d{1,2}\/)|\n|$)/gi;
    for (let m = sendRe.exec(t); m; m = sendRe.exec(t)) {
      const label = m[3].replace(/\s*[:\-–—]\s*$/, "").trim();
      const short = label.includes(":") ? label.slice(label.lastIndexOf(":") + 1).trim() : label;
      sends.push(__spreadValues({
        id: m[1].toUpperCase(),
        date: m[2],
        label: short
      }, blockOf(m.index)));
    }
    const declared = /* @__PURE__ */ new Set();
    const decRe = /\bE(\d{1,2})\s*[:\-–—]/gi;
    for (let m = decRe.exec(t); m; m = decRe.exec(t)) declared.add("E" + Number(m[1]));
    const got = new Set(sends.map((x) => x.id));
    for (const id of declared) {
      if (got.has(id)) continue;
      const loose = new RegExp("\\b" + id + "\\s*[:\\-\u2013\u2014]\\s*([^\\n]{2,60})", "i");
      const hit = loose.exec(t);
      if (!hit) continue;
      const label = hit[1].replace(/\s*[:\-\u2013\u2014]\s*$/, "").trim();
      const short = label.includes(":") ? label.slice(label.lastIndexOf(":") + 1).trim() : label;
      if (!short) continue;
      sends.push(__spreadValues({ id, date: "", label: short }, blockOf(hit.index)));
      got.add(id);
    }
    sends.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
    const sendsMissing = [...declared].filter((id) => !got.has(id)).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
    if (sends.length) placeholders.push(`${sends.length} email send(s) named (${sends.map((x) => `${x.id} ${x.label}`).join(", ")}) \u2014 a hero for each; the sections beneath them are not in the library`);
    if (sendsMissing.length) placeholders.unshift(
      `${sendsMissing.join(", ")} named in the brief but not read \u2014 expected ${declared.size} email send(s), parsed ${sends.length}. Those emails will not be built.`
    );
    else if (!sends.length && /\bemails?\b/i.test(t) && declared.size === 0)
      placeholders.push("no email sends found. If the brief lists E1, E2\u2026 and this says none, the paste lost its line breaks.");
    const concepts = [];
    const conRe = /^[ \t]*concept\s*(\d)\s*[:\-–—]\s*([^\n]{2,60})/gim;
    for (let m = conRe.exec(t); m; m = conRe.exec(t)) {
      const after = t.slice(m.index, m.index + 400);
      const head = after.match(/\bheadline\s*[:\-]\s*([^\n]{2,60})/i);
      concepts.push({
        name: m[2].replace(/\s*\(.*$/, "").trim(),
        headline: (head ? head[1] : m[2]).trim()
      });
    }
    if (concepts.length > 1) placeholders.push(`${concepts.length} paid-social concepts named (${concepts.map((c) => c.name).join(", ")}) \u2014 each ratio is built once per concept`);
    return {
      type,
      percent,
      amounts,
      name,
      offer,
      code,
      noCode,
      pursuit,
      categories,
      sends,
      concepts,
      sendsDeclared: declared.size,
      sendsMissing,
      duration,
      phases,
      formats,
      placeholders
    };
  }
  function matchBoard(brief, boards = BOARDS) {
    const scored = boards.map((board) => {
      const has = new Set(board.assets.map((a) => a.format));
      const covered = brief.formats.filter((f) => has.has(f));
      const phases = new Set(board.assets.flatMap((a) => {
        var _a;
        return (_a = a.phases) != null ? _a : [];
      }));
      const phaseHits = brief.phases.filter((p) => phases.has(p)).length;
      const score = (board.type === brief.type ? 100 : 0) + (brief.formats.length ? covered.length / brief.formats.length * 60 : 0) + (brief.phases.length ? phaseHits / brief.phases.length * 15 : 0) + Math.min(board.assets.length / 50, 5);
      return { board, score, covered, has };
    }).sort((a, b) => b.score - a.score);
    const top = scored[0];
    const missing = brief.formats.filter((f) => !top.has.has(f));
    const sameType = top.board.type === brief.type;
    const why = `${top.board.campaign} \u2014 ${sameType ? `a ${brief.type} board, like the brief` : `the nearest board, though it is a ${top.board.type} and the brief reads ${brief.type}`}, carrying ${top.covered.length} of the ${brief.formats.length} format(s) asked for` + (missing.length ? ` (no ${missing.join(", ")})` : "") + `. ${top.board.assets.length} measured assets.`;
    return {
      board: top.board,
      score: Math.round(top.score),
      why,
      missing,
      runnersUp: scored.slice(1, 4).map((s) => ({ campaign: s.board.campaign, score: Math.round(s.score) }))
    };
  }

  // src/links.json
  var links_default = {
    schemaVersion: 1,
    what: "Reference boards the plugin links to. Every deliverable frame on every pasted board is a published component and every one is listed here. Derived from data/library-components.txt by scripts/sync-links.mjs \u2014 not kept by hand, because keeping it by hand is how 204 frames sat uncomponentised while briefs were told their assets did not exist.",
    boards: [
      {
        campaign: "SC25_0042 Week 31",
        type: "bump",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "hero-desktop",
            key: "ba3b20552cfbdf1977f3b31eea3cc2fad3a14afc",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "e768a56ba1f2a5405da0b7aced9ac133b2537d78",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "fe9343fa03f8507ea134f0772d00cd3ac444eacf",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "fdf1559966ef24e001d995ae63f8022f984f013f",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "100552ce6d535482a341f06c7dc0442cfc87a464",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "4cb945025c8f268901da23927563c65a20816ce1",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "7a363ce421c170c68f0066abd1e5e6171e50caf2",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "63c66d3a9e71a5f213dbbacc331a0b8aa62b6b5b",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "e95380d2c9cfc1a2eec77ad9a90d7fe6ba6fd731",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "5e998a50769a0629fc2f715199371ff3f1c9db08",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "6a43295b3758dd9b68e68ff30c0d144dad9c75ab",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "85d4b908a02613cca81e9921b89eddce0c61b24c",
            phase: "Launch"
          },
          {
            format: "site-mock-desktop",
            key: "9869d0b6cb50ca09a5f4178f03b9d15569fe43db",
            phase: "Launch"
          },
          {
            format: "site-mock-mobile",
            key: "4e275180b9ef1a2139218a93a6b90abedfc576e2",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0058 Wk33 Bump",
        type: "bump",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "cb",
            key: "74453b67ef31e6b72434da283af9852958ffe0c0",
            phase: "Ends Today"
          },
          {
            format: "cb",
            key: "b3ee9bf6f2c587c2075d5068aabb7de168a03c39",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "a33a797ce041237db731d42d49f4e210a4bf20ee",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "82381550c89496d0f4b77d57a20837f9a0e200ac",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "296c6e752a7061858781276440a55c3390b93f08",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "2ab4c3d3991ef810517deaabf98cf7a0edab5752",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "cb325fcfd309a64baa2e4a50b347cd40d3c27311",
            phase: "Launch"
          },
          {
            format: "gt",
            key: "7e3e04e89f053304998a38713426ce2db1aaa230",
            phase: "Ends Today"
          },
          {
            format: "gt",
            key: "011619c03fd6bc71654a89eac654b4e570e6adcc",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "92ab25d6ffff8bfed1546598c9087200794e88d9",
            phase: "Ends Today"
          },
          {
            format: "hero-desktop",
            key: "8d9966e55f25bef6bc811d056c6ea4c64b926291",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "ec1a7146d98f7202235a6aa8352ac4dc8d01b3b3",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "62bcd90cdb9039ad9f61395ad78d9bb31667eeb6",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "afe5151d0c8157d2408be1edd6f864ea25c71dc8",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "ae2feaf79617c01766bdad191056805715d05f30",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "bfe9a389b9b95ce675f641ac54966077cb59f12c",
            phase: "Launch"
          },
          {
            format: "social-copy",
            key: "f9d444467cad55a645f4feff1d9b27e7f489b0cb",
            phase: "Launch"
          },
          {
            format: "text-link",
            key: "2605587851b8341126b7c02940bc2bcbaaaa2313",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0060 Wk35-36 Bump",
        type: "bump",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "cb",
            key: "4e0080ecb2895707be99dcefbc6b837af62597ee",
            phase: "Ends Today"
          },
          {
            format: "cb",
            key: "e5e73e72feed672ed937e248c98ad8bf6255519d",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "18129ad6cd51e3dc32b05ffd36cd16927d495d91",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "b075d3a3cccd74efcdc64c46dd43d39a98c5cdf3",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "d3a30c1bc746c82fa781d74cabbd88faec5234f1",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "bfa561a8d50b60fee5a8e4061138d6af987f8f12",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "f76beeddf51d52c3641a2ba4095f2847fb1ea2fb",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "fc22be59acac9acee5046eba857a2e5fe2b9b970",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "f37dc2929fa0c4f4b30428d39d657c7d49c32d4c",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "3fd4c5e42029d337cbf111c3638987b2c65a7cb9",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "83dabe60d699eb8e5392428e577adb5bfdfdf3a6",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "759579f497b895cc953a43125da9c86f17e13828",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "54c6ba17fb0f0983357a606945afa8e99e8aece7",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "768da17ff848c2dad0ef878e172c5c7125028f98",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "6cd98f18c5bbb30661f7d2913ec0ec3566b59496",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "76c89f2a5f127514aa049791ac0414f4686341d1",
            phase: "Launch"
          },
          {
            format: "gt",
            key: "09528b05bbbe0f64cba4e64d753f07caec66e467",
            phase: "Ends Today"
          },
          {
            format: "gt",
            key: "869d1d820dd3f01fae28c40653aede478c872b9e",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "8296804b7cfeef64de012ef750c3e754dbadf1cd",
            phase: "Ends Today"
          },
          {
            format: "hero-desktop",
            key: "ff88ee0f7d93961f719630ccc83681c07ae3a581",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "67ff5bc7c7df05f5b640d9e6823e4ac1b1a03e16",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "35ad49acecb999081c5a3679c8c3ab32e6d51bf4",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "02c9980181cbdf4e0fcf8ff9a5cde8001ba1ddc7",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "d908a744e2359d56e65efa6f78f36531b565908f",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "b1d5e8b7beb8cc55921d1a81422d703088c0b68a",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "e417e84f99dbef7af17a75e55aa1d3039e507480",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "37366219dede5dff5b04919e5a01905a16b31591",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "168777e9abcd2cb2d46514c44c420eabe2fb42f1",
            phase: "Launch"
          },
          {
            format: "site-mock-desktop",
            key: "8f60aea94a39730e94dc8ac89eeceebbd000efa6",
            phase: "Launch"
          },
          {
            format: "site-mock-desktop",
            key: "715ecb65dc4be6571dca7405a4271243e382720e",
            phase: "Launch"
          },
          {
            format: "site-mock-mobile",
            key: "59c4e64eca4dc640945a4f8ba110c2f214048e8e",
            phase: "Launch"
          },
          {
            format: "site-mock-mobile",
            key: "f5f8a548a6cf8657f929c99a96d6cff4430e44fa",
            phase: "Launch"
          },
          {
            format: "social-copy",
            key: "8491254ef579cdde5e6f1034f2ffa9c4020425e4",
            phase: "Launch"
          },
          {
            format: "text-link",
            key: "a4dd90c44f11eecefd8e3e437fef7d6ccd41e4b9",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0021 Flash Sale Apr 4",
        type: "flash-sale",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "email-body",
            key: "89c6c824254725843a0cc49c8af5218474d8f967",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "55f8674e2bd40e6fc87cdf041b6d646b10128516",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "0202b8536ef408c847d785e188979f167f72e937",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "956270eb5981025e0f19d4443677b225b5fd01a8",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "dc4cc083b18b16420185fa1c7a5b4accfdcb818b",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "e0f5dc1bf3e1d2e3e6e2d2bebbe1352840e3c085",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "82fb7be589b4b0729f6758a8b67d42c7a4fb269f",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "d3ff16fcd6e73ab0b616dc95adea37e780037fbc",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "75f599a84164c3bac2d22fe0b3ede2b5bbaa3f58",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "f7861e14f70044d8f1ede9cfe606b1330d2b6aec",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "37aa1f4ff78471355cd1c4e1613f58263ed97799",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "b2651cf348d3d32da06c3547f9b4a1d149724753",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "753b0227b20081be670a6dcec5419d7afc76cc19",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "34950406d3ea94fdba34ae710236356116b328f4",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "7e25159cf5b85434d9f119cafe6e0246503a5016",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0047 Winter in July Flash Sale",
        type: "flash-sale",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "brand-banner",
            key: "45ab4084c102b7b7981f9da101fd62d8e1405b0f",
            phase: "Launch"
          },
          {
            format: "brand-banner",
            key: "15e44e5c2323ff046ebfdecddb458fcdd3960dbe",
            phase: "Launch"
          },
          {
            format: "brand-banner",
            key: "e883c38a0398acdfe53f4e7b57c7bae896d3b901",
            phase: "Launch"
          },
          {
            format: "brand-banner",
            key: "18db1bcf16bee9c6ff3ba8e89e54bb12d78cb442",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "d9ea7d90c561ce84b10d3228bcb90b967fd8c8a5",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "2b71243bb784b9c98dded8c80169448980e1f3dd",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "515de67dc726365fa956c91826fb2d0fdb24de73",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "de9fa38869eae440f2eb1d5fc05e855771ad4fef",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "90734e9624787567cfa2a5fc61cb94d0147b6eac",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "0bc8f4377d25651561bcd780f374323ce70ea994",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "d243c579159a1a4639830c29e957805fd4eb0f82",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "5381852efe783242074795d04ab9238b13aee47f",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "f4a2db982ac666bf28b74611807134165a551844",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "ca0c7c8730f46bc683a59fe95e68959d3f806ce0",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "61a5312e1537ddd17788a484322ffcf1b8235d83",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "0aa092fdd778e46e0de5ec8d6f10a5e360999da2",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "0115d6d5fcdaed9b673cd98b6fe25d375e2732d3",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "994b9708037ed62b15ef11c286832179b5db66be",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "00c377fa2c645030c3e4cce726b190bb8e3928c1",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "a332c23d7fbf87073e29f3855d4b04f2ecd6fdce",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "d2e3ab8261e0edf9c67f5c9bb2e5664f67aa6d60",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "3f32bbaa7a33418fba770ff870e9862a0b901f9d",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "393778e009160391ed5b5056132d3fa1c672b9ba",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "75fd017f696ec407d9481142e8adeea10023de4e",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "57baad8ceb8893708753cbea52d1fce8a1d404a6",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0055 Labor Day Weekend Flash Sale",
        type: "flash-sale",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "cb",
            key: "98c8a89807dbaafb291e961de08d1b15729093b4",
            phase: "Launch"
          },
          {
            format: "cb",
            key: "9d50f936ca1956476aaf7b1afbd97f0f18a71fe1",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "14fbe4dccc7172d48b7e09f60ec6bd598f28250e",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "1fc930539d9ea54e4aa2e24c0d2a048847224248",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "6229b8c6b29dd543e643127c8600154a11628eb2",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "0f6417a2cadb53610180c0ba9055d4bbb6cb0f7e",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "fd8983a7f9474e876a2c6b1295571ee5f437b874",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "d061c541e0991b65ee6426d1d35b38037028f55a",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "c62dc375544fc01fcd609c0be6af5aa3f9e2099f",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "7b5bd8e53065326b9e0ae5af92f083e5dbdc7876",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "9722d08d1fff1f591a24b67c5bbb74e8b25db3a0",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "46227fab63f8034f664a80e08276768c1d3eab39",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "64e797fc8d29cfce315edb671dd46f33328d35bc",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "a0a4a434b7cc0120c00ca22bc3d6f0dc18360671",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "115c10e4864398d4a0bbec02ab499258dfb3358c",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "29119a99c1744882663f76c079dd184a5b59f382",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "08f36e5c9004880aff23e27e688d33098e7b6f48",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "a901b3616615cbf1658b422445b13671c91e3ec8",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "a75f492312f141e0af90a3f563fb3e63ea001580",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "a23728c9dcddd230c3bfceeb097e181a3c27cc85",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "572d1d2b91b3bcb49f70b339cc7230947e579618",
            phase: "Launch"
          },
          {
            format: "gt",
            key: "41cb35feb4115e5e22b7f151aa5c1884dbfbd39c",
            phase: "Launch"
          },
          {
            format: "gt",
            key: "6e4a1a307936c6010ef331fb5b2ab3cd08b645f8",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "727e9da7d82a11b1cc590517e1089684e4eaac3f",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "52c39d8ceec3e7312c5e3b3d2a8ffb69fa869e29",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "d866518934b9577f48ce49918c0e6a062bd66cb1",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "df8a6b39c33861bb3f853f2a75c4b3be3056da54",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "e91d23b8b6365ce1241509d29adbb7e5da090c1a",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "1398a71afbb152dc48742402aa8e48295ae70a4c",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "64901cc79ee57efb98d61544ac56223564ebd9b5",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "daa18777d1d221cbdfbc3f24193e087a964cbcea",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "f1596ec6ccdcd332c85776d6d7f413e6dac16640",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "8aca0eb84d7ceea88616ca7b59a7435e9f80fe7d",
            phase: "Launch"
          },
          {
            format: "text-link",
            key: "0959e520cc85cb0e13c04863aa28c78d561731c6",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0027 Memorial Day Sale",
        type: "named-sale",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "cplp-tile",
            key: "bef80970a8f417b2036ffaffb96db938f7464661",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "d88d722add9176e41b9ba3fbafbe6ae134f0e040",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "ee9fe06eabbdd384759e5b65c10cff851415be8a",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "1f17425c04300e2f1a5589c60e2de7076840496d",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "488bda814a11830a355e1fabee7292ed2899400c",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "ffdbee30df0a3cdfb9b90bb7f2d1eeb7c39ce46c",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "d85c15ba7cac32913aa144e7bea671f0dcc91335",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "a93667734cc4464ed9384cd409a685fcb9154851",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "a126681976e4480e5b5f4d9565a2a60b2e862f9b",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "0cecec538d321e37849ad1f07e4111404a7d7455",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "3832f57b25368eb46a84260c4d2324c8fd60d216",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "11f3adb46c950e4613a334ad08191e34cdfa5778",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "9235956d3eb01316e37eeb02099c89e970eb2c94",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "574a4b4ef901c5a1413bb193a0726add41a497fe",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "b327055f2653479fb61ffe033e6e5bed6b9f5036",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "a4ea7e15f129e3717ff2b8ffa3b1c8f13ff9794b",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "61119adce7f0181551518da8a8a698864511e84d",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "b89b49c25cf2dc104f603fe8d957929824b0ab06",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "0ee3a12b35fcd1c1a70da571fa945a44039e241f",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "2831f98d9e12e7b9937bdad3fca401b3ef7c8187",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "280903fcaee5f8da8591dc1d7025f8f95d6e4214",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "23bf48016cc8589643abbcdc48f9890e61c789ae",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "13d559ff81695aeac4506a2dd48437598afc3ff6",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "b3cb54f679c4e420ddb335602f911e481c71f261",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "c38ece6ce2b476138ac3dceb3464688fc41f5da5",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "cadbb0916b74a58c568b49d8e5440613e44c6a9c",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "86d78c0ab4fbb300dda4aec697ec62cf195ff86d",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "134547b816b386e510397d52ec1ef87fd53feaa3",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "4fae229e514b973823d73bfca75d1cdd1c6e8ee6",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "67bf90f44a1692bfd11d4b45ca478e680ef364bc",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "e399a436046ab112f82b396e609a07c979d7fcaa",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "ca55ef43ae2cf07009b83db6f7ce6b2b935bea49",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "593f1b5d15400cc1388caff07a6db1c8cb31dd4a",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "cededa87fbc0acec8c7ac304348f8ddffa9812eb",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "96cde908240b10f4d79601719ea67b7281de9b20",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "198a5361657fcad31364c5d00818b8c6c5e30315",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "f2f1529f593b1228f13faee71c79e2b8611b8863",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "8c4d4eb85c2dc1195b4a0c66b5777a5cfe5cb503",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "935ba2e29e9d535620af7466ab6a27be8f3e62bf",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "17654b2cbf34cc3a17aa4bcd2aff1e5859738f3a",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "13b5a3e890a9f8116346b1ac2ada555ccc3b6459",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "d02998e669d08d362eec8fdb0ded2438d517e8ae",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "360298ce4e93648b4df484f0895d8d4a88173039",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "0cdec36d565dd2d532bc36d39b503cc0a7fa1391",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "3acc4f5905776f4bbdbac1521f3a0bc575ba173c",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "07d2fd37bf986c46931cb64b6f753fab6f0afa99",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "c4e715e82703225f99c9117523dc9dcbd04014a7",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0054 LDS Campaign",
        type: "named-sale",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "brand-banner",
            key: "d88f132f77e06ce927872bb28d8d3a26bbd02862",
            phase: "Launch"
          },
          {
            format: "brand-banner",
            key: "b92538e520b51c03991a31c819496e47f441d270",
            phase: "Launch"
          },
          {
            format: "brand-banner",
            key: "2f519f984ad9e0abccf110d1d8dde0828b4c3b4c",
            phase: "Launch"
          },
          {
            format: "brand-banner",
            key: "3eb12dc1c86d25e16a458757510330d504a770e8",
            phase: "Launch"
          },
          {
            format: "brand-tile",
            key: "b8b15c5d03ca600f6207db02d29e43ef74ca2c13",
            phase: "Launch"
          },
          {
            format: "brand-tile",
            key: "423acd45c3f5dd9560af6a3f10305e132456a143",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "7ff32ebd8291c1cecbf255d6627ae2908209b61a",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "69c39d394f4ef5c4ea70a5da77834fefeba5ee55",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "4256eb35cda86cdbac13c7a84847f86df5492159",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "0fd9265cd56f451757633d3e3ede8d831bdd6117",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "445455454583d968ac3c021a624fa72756d69607",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "de01eab1fa6228fecacccfd9adde0aabc13eb2aa",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "71a8fb6535aa1491c1c8232db69ac62bc61e6d0d",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "6e7448cb7072b4454ea96837a932cd2d2d9d53f7",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "4405a41aa414f27f3b4e158541302d305ef4a33d",
            phase: "Launch"
          },
          {
            format: "cplp-tile",
            key: "42e2ddaccc97ab0fc08729e2bf9eb44bca7a4c2c",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "ab5d5ebf2260aa4f189f5c97adc394d348a7b8e2",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "83133caa911420af08dccfccfd03c3f110d312ba",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "e5b7e8ecf654352768acacc5022a2c486b64964d",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "aca266a6678131ccb1aa40124d26900782220bfd",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "ffddb2431580a2a520f95cbd4d221fbf0865ccd6",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "fb2f662a269c05fe0d098a7cada6ed00477dda31",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "1e77996b7934ad41f6b8b133c3f7cab3f887522d",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "8495626726f484668f70da04f2f7a4ba493d86c4",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "5c38f0579ed01f5ac6bdb8f59312e683af278257",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "23d8dbaa3279dc9767879e6a1f13fbbf86ae2462",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "1e3cddb2219f45b03c96827e4a83d91613dc6562",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "d3fa6594091dc09556d6d79d2dc286dc9d34ffb2",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "068cb02ade2b47823b6abe1d9f4340540c831923",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "38aefb0900206a7f85680f6443aedb0e2dbc1328",
            phase: "Launch"
          },
          {
            format: "email-hero",
            key: "c720e5adac99595d6a2cb3d9bf87bdec5c303d3c",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "fb9a62ebe9dc6539b9378a296133c76495abce53",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "5a3843313fb47d32b18f08218bdb670e42fffb3f",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "6454f9e9420657301aa20be05e01ebf270f4cc88",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "eb2a2a98d711ab70d3c6b34ffae3297f72a33510",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "d227ae91f194bed2e3819e84c64f6103e420f9b6",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "981711c5a399dd61902442390ea77a3cbdb5caae",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "c1c022b2ab416be77214b7e5680239f3b49efe03",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "f5bd9938b4b0356d58e6c0bf507217d256e7b854",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "f0674e1e7be9e8debb58426232412f036a16902b",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "61b5529dcc45f7bcf5fbecf9f232232fc5ef7191",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "e5248e3a9d32e3b63ff19801553e1adb12ed724b",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "db2d4f1b44e98f6174b0c9f4d8c871b90b9ac23a",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "63f6679acb8103fae4fa89b96533762ae32f6ab5",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "9bbb572ef33ed336840cb7ed1635065d54ae9b49",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "5d1c2500833c93107d1ad3f8e8d2780b3b6da15a",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "a38f974e5b409cfa426ac8b26cfcfd174b736d6a",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "dae1428fa196d9d9c3b09097d8641a703f3968d4",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0015 Spend And Save March",
        type: "spend-save",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "email-body",
            key: "59367d4922cb06742d66aded234fbbaa16cbb45b",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "37839e26f2fe35adeece3485d3c3911b4ba12f43",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "32c30013808c3daacca9bc522a8fbb1fc412a504",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "7a083e066c4dedb9256d5df03a96b8e686f2caa7",
            phase: "Launch"
          },
          {
            format: "email-body",
            key: "21d5ab78c4b65abda0f3b9ce62e0055d0f0db91c",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "49bc46daa0c5131c49834ff81f0263ea19f1d923",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "e4a9b0416806833e4057bb1fca00eaf3c1de4702",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "0c52e6cec15aa38ae6cf9058ad892437e7fe8849",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "b2413bcf395fb9c15873fb8e523b5d72e981efd3",
            phase: "Launch"
          },
          {
            format: "email-copy",
            key: "e99d4b9236e9aa978e13dd0524b079a495602931",
            phase: "Launch"
          },
          {
            format: "hero-desktop",
            key: "365f35cce840b5d1306d3720bb70edc79fbf4719",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "e49ba302329e6715e7a020e38cd0d3ca549ecf37",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "d88ed0d66675ea296064a0a0f8fb9241b8c6676f",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "91124844d3e94f82afebb2b8deae3b0ae3468bbb",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "15ef11bad80d8c8b9d92efccb7026acd84aa4d91",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "0b61cb0174fd982e3abcbc0a82a75a843478ac49",
            phase: "Launch"
          },
          {
            format: "site-mock-desktop",
            key: "9e2c83295c2086b9bed4ed6108ba0d0f48abbf47",
            phase: "Launch"
          },
          {
            format: "site-mock-mobile",
            key: "7e96e2bd03274e1f2299dfe0404619721a2a784a",
            phase: "Launch"
          }
        ]
      },
      {
        campaign: "SC26_0025 Spend and Save April",
        type: "spend-save",
        fileKey: "ioB3sP8LwBiTUPQN7jlF81",
        assets: [
          {
            format: "hero-desktop",
            key: "d46b26a44570acbc06d71dfd3018120d947ea80f",
            phase: "Launch"
          },
          {
            format: "paid-social-1x1",
            key: "bcaddeccf39f6b87463299b30620d5d872e4a4ef",
            phase: "Launch"
          },
          {
            format: "paid-social-4x5",
            key: "bedc3a7c9e2be68bc239094878a33a52c1562cd9",
            phase: "Launch"
          },
          {
            format: "paid-social-9x16",
            key: "640143bd995212707f5825d684e3b8cde79fbe27",
            phase: "Launch"
          },
          {
            format: "pdp-badging-mock",
            key: "a0ba7e4f4c511f2bc5f1670cadde78cb49d9e6dd",
            phase: "Launch"
          },
          {
            format: "plp-badging-mock",
            key: "822d03f7b7e4c68a9c1b6917c3a9c8248544b26a",
            phase: "Launch"
          },
          {
            format: "site-mock-desktop",
            key: "6c278270865f8373ee675695d6023b9c285c5ec9",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "41372dfe99b09bb4113785a7503cc049ed576028",
            phase: "Launch"
          },
          {
            format: "text-banner",
            key: "42d7acc8ce1772826e7d2ac7be19949646d6d19f",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "203ec8a7d368230aca5970a39d2f754800aff201",
            phase: "Launch"
          },
          {
            format: "text-banner-mobile",
            key: "f83eeb3da43f140354590153ab5e40165edd9ed2",
            phase: "Launch"
          }
        ]
      }
    ]
  };

  // src/store.ts
  var LINKED = links_default.boards;
  var carriedBy = (format) => LINKED.filter((b) => b.assets.some((a) => a.format === format)).map((b) => `${b.campaign.split(" ")[0]} (${b.type})`);
  var linksFor = (campaign, type, format, phase = "Launch") => {
    const match = (b) => b.assets.filter((a) => {
      var _a;
      return a.format === format && ((_a = a.phase) != null ? _a : "Launch") === phase;
    });
    const out = [];
    const push = (b, sameType) => {
      for (const a of match(b)) if (!out.some((o) => o.asset.key === a.key)) out.push({ board: b, asset: a, sameType });
    };
    const own = LINKED.find((b) => b.campaign === campaign);
    if (own) push(own, true);
    for (const b of LINKED) if (b.type === type) push(b, true);
    for (const b of LINKED) push(b, false);
    return out;
  };
  var linkFor = (campaign, type, format, phase = "Launch") => {
    const pick = (b) => b.assets.find((a) => {
      var _a;
      return a.format === format && ((_a = a.phase) != null ? _a : "Launch") === phase;
    });
    const own = LINKED.find((b) => b.campaign === campaign);
    const here = own && pick(own);
    if (here) return { board: own, asset: here, sameType: true };
    for (const b of LINKED) {
      if (b.type !== type) continue;
      const a = pick(b);
      if (a) return { board: b, asset: a, sameType: true };
    }
    for (const b of LINKED) {
      const a = pick(b);
      if (a) return { board: b, asset: a, sameType: false };
    }
    return null;
  };
  var phasesFor = (campaign, type, format, want) => want.filter((ph) => linkFor(campaign, type, format, ph));
  var INDEX = "sac.index.v1";
  var keyFor = (campaign, format) => `sac.asset.v1.${campaign}|${format}`;
  var SIZES = (() => {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const b of references_default.boards)
      for (const a of b.assets) {
        if (!a.size || a.size.length !== 2) continue;
        const k = `${a.format}|${a.size[0]}x${a.size[1]}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push({ format: a.format, w: a.size[0], h: a.size[1] });
      }
    return out;
  })();
  function formatOf(w, h) {
    let best = null;
    for (const s of SIZES) {
      const off = Math.abs(s.w - w) / Math.max(s.w, 1) + Math.abs(s.h - h) / Math.max(s.h, 1);
      if (off < 0.02 && (!best || off < best.off)) best = { format: s.format, off };
    }
    return best ? best.format : null;
  }
  function labelFor(w, h) {
    var _a;
    return (_a = formatOf(w, h)) != null ? _a : `${Math.round(w)}x${Math.round(h)}`;
  }
  function isDeliverable(n) {
    if (!("children" in n) || !n.children.length) return false;
    return n.width >= 120 && n.height >= 40;
  }
  async function index() {
    var _a;
    return (_a = await figma.clientStorage.getAsync(INDEX)) != null ? _a : [];
  }
  async function put(campaign, format, spec, nodes) {
    const bytes = JSON.stringify(spec).length;
    await figma.clientStorage.setAsync(keyFor(campaign, format), spec);
    const rest = (await index()).filter((r) => !(r.campaign === campaign && r.format === format));
    rest.push({
      campaign,
      format,
      w: Math.round(spec.w),
      h: Math.round(spec.h),
      nodes,
      bytes,
      storedAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
    });
    await figma.clientStorage.setAsync(INDEX, rest);
    return bytes;
  }
  async function clear() {
    for (const r of await index()) await figma.clientStorage.deleteAsync(keyFor(r.campaign, r.format));
    await figma.clientStorage.setAsync(INDEX, []);
  }

  // src/iterate.ts
  var CHROME = /iphone|browser|device|screen|mock|logo|powered by|\b1:1\b|product|pli\b|badge|star|header|footer|\bnav\b|icon|avatar/i;
  function isPhotography(path, w, h, frameArea, isRoot) {
    if (CHROME.test(path)) return false;
    if (isRoot) return true;
    const share = w * h / Math.max(1, frameArea);
    const aspect = Math.max(w / Math.max(1, h), h / Math.max(1, w));
    return share >= 0.06 && aspect <= 5;
  }
  var hex2 = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  var rgb3 = (h) => ({
    r: parseInt(h.slice(1, 3), 16) / 255,
    g: parseInt(h.slice(3, 5), 16) / 255,
    b: parseInt(h.slice(5, 7), 16) / 255
  });
  function isAccent2(h) {
    const { r, g, b } = rgb3(h);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    return max - min > 0.12 && max > 0.12 && min < 0.96;
  }
  function descendants(root) {
    const out = [];
    (function w(n) {
      out.push(n);
      if ("children" in n) n.children.forEach(w);
    })(root);
    return out;
  }
  function paletteOf(root) {
    var _a;
    const seen = /* @__PURE__ */ new Map();
    for (const n of descendants(root)) {
      const area = (n.width || 0) * (n.height || 0);
      const fills = "fills" in n && Array.isArray(n.fills) ? n.fills : [];
      for (const f of fills) {
        if (f.type !== "SOLID" || f.visible === false) continue;
        const h = hex2(f.color);
        const u = (_a = seen.get(h)) != null ? _a : { hex: h, area: 0, onText: false };
        u.area += area;
        if (n.type === "TEXT") u.onText = true;
        seen.set(h, u);
      }
    }
    return [...seen.values()].sort((a, b) => b.area - a.area);
  }
  function recolour(root, seed) {
    const pal = paletteOf(root);
    const accents = pal.filter((u) => isAccent2(u.hex) && !u.onText);
    const from = accents[0];
    if (!from) return ["nothing on this board reads as an accent, so there is nothing to recolour"];
    const ink = pal.filter((u) => u.onText).map((u) => u.hex);
    const floor = 3;
    const safe = pal.filter((u) => u.hex !== from.hex && isAccent2(u.hex) && (!ink.length || Math.min(...ink.map((i) => contrast(i, u.hex))) >= floor));
    if (!safe.length) return [`${from.hex} has no alternative on this board that keeps type readable`];
    const to = choose(seed, safe);
    let n = 0;
    for (const node of descendants(root)) {
      if (!("fills" in node) || !Array.isArray(node.fills)) continue;
      const fills = [...node.fills];
      let hit = false;
      for (let i = 0; i < fills.length; i++) {
        const f = fills[i];
        if (f.type !== "SOLID" || f.visible === false || hex2(f.color) !== from.hex) continue;
        fills[i] = __spreadProps(__spreadValues({}, f), { color: rgb3(to.hex) });
        hit = true;
      }
      if (hit) {
        node.fills = fills;
        n++;
      }
    }
    return [`${from.hex} recoloured to ${to.hex} on ${n} node(s) \u2014 both already on this board`];
  }
  function corners(root, mode) {
    let n = 0;
    for (const node of descendants(root)) {
      if (!("cornerRadius" in node)) continue;
      const r = node.cornerRadius;
      if (typeof r !== "number" || r < 4) continue;
      try {
        node.cornerRadius = mode === "sharp" ? 0 : Math.min(node.width, node.height) / 2;
        n++;
      } catch (e) {
      }
    }
    return [`${n} rounded corner${n === 1 ? "" : "s"} taken ${mode === "sharp" ? "to zero" : "to a pill"}`];
  }
  async function photos(root, pursuit, seed, offset = 0) {
    var _a;
    const pool = ZONE_LIST.filter((z) => !pursuit || pursuitOf(z.id) === pursuit);
    const picked = pool.length ? pool : ZONE_LIST;
    const turn = (offset % picked.length + picked.length) % picked.length;
    const use = turn ? [...picked.slice(turn), ...picked.slice(0, turn)] : picked;
    const notes = [];
    if (pursuit && !pool.length) notes.push(`no ${pursuit} photographs; the whole pool was used`);
    const frameArea = Math.max(1, (root.width || 1) * (root.height || 1));
    const cache = /* @__PURE__ */ new Map();
    let n = 0, skipped = 0;
    for (const node of descendants(root)) {
      if (!("fills" in node) || !Array.isArray(node.fills)) continue;
      const fills = [...node.fills];
      if (!fills.some((f) => f.type === "IMAGE" && f.visible !== false)) continue;
      let path = node.name, p = node.parent;
      for (let i = 0; i < 4 && p; i++) {
        path += " / " + p.name;
        p = p.parent;
      }
      if (!isPhotography(path, node.width, node.height, frameArea, node === root)) {
        skipped++;
        continue;
      }
      const zone = choose(seed + node.id + n, use);
      if (!cache.has(zone.key)) {
        let h = null;
        try {
          const comp = await figma.importComponentByKeyAsync(zone.key);
          (function w(x) {
            if (h) return;
            if ("fills" in x && Array.isArray(x.fills)) {
              for (const f of x.fills)
                if (f.type === "IMAGE" && f.imageHash && f.visible !== false) {
                  h = f.imageHash;
                  return;
                }
            }
            if ("children" in x) x.children.forEach(w);
          })(comp);
        } catch (e) {
          h = null;
        }
        cache.set(zone.key, h);
      }
      const hash = cache.get(zone.key);
      if (!hash) continue;
      for (let i = 0; i < fills.length; i++) {
        const f = fills[i];
        if (f.type !== "IMAGE" || f.visible === false) continue;
        fills[i] = {
          type: "IMAGE",
          scaleMode: "FILL",
          imageHash: hash,
          visible: true,
          opacity: (_a = f.opacity) != null ? _a : 1
        };
      }
      node.fills = fills;
      n++;
    }
    notes.push(`${n} photograph(s) changed${skipped ? `, ${skipped} left alone as chrome or product` : ""}`);
    return notes;
  }

  // src/fill.ts
  function rewrite(s, brief) {
    let out = s;
    if (brief.percent) out = out.replace(/\d{1,2}(\s*)%/g, `${brief.percent}$1%`);
    if (brief.amounts) {
      const { threshold, saving } = brief.amounts;
      out = out.replace(
        /(\b(?:orders?(?:\s+of)?|spend|minimum|min\.?|cart)\b[^$\d]{0,12})?\$\s*(\d{2,4})/gi,
        (_m, lead) => {
          const n = lead && threshold ? threshold : saving;
          return `${lead != null ? lead : ""}$${n}`;
        }
      );
    }
    const dayCount = brief.duration.match(/^(\d+)\s+DAYS?\s+ONLY$/i);
    if (dayCount) out = out.replace(/\b\d+(\s*[- ]?\s*days?\b)/gi, `${dayCount[1]}$1`);
    else if (brief.duration && /\b\d+\s*[- ]?\s*days?\s*only\b/i.test(out))
      out = out.replace(/\b\d+\s*[- ]?\s*days?\s*only\b/i, brief.duration);
    if (brief.noCode) {
      const stripped = out.replace(/\s*[,;·|—–-]?\s*\b(?:use|with|enter|apply)?\s*\bcode\s*:?\s*[A-Za-z][A-Za-z0-9]{3,}[.!]?/gi, "").replace(/\s{2,}/g, " ");
      out = stripped === out ? out : stripped.trim();
      if (/^[\s\W]*[A-Z]{3,}\d{2}[\s\W]*$/.test(s)) out = "";
    } else {
      const code = brief.code || "XXXXXX";
      out = out.replace(
        /\b(code\s*:?\s*)([A-Za-z][A-Za-z0-9]{3,})/gi,
        (_m, lead) => lead + code
      );
      if (/^[\s\W]*[A-Z]{3,}\d{2}[\s\W]*$/.test(s)) out = s.replace(/[A-Z]{3,}\d{2}/, code);
    }
    if (brief.name && /^[\s\W]*[\w'&\s-]*\bsale\b[\s\W]*$/i.test(s) && !/shop/i.test(s)) {
      const name = s === s.toUpperCase() ? brief.name : titleCase(brief.name);
      out = s.replace(/[\w'&\s-]*\bsale\b/i, name);
    }
    return out;
  }
  var titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

  // src/main.ts
  figma.showUI(__html__, { width: 480, height: 640, themeColors: true, title: "SAC Recreate" });
  figma.ui.postMessage({ type: "pursuits", pursuits: PURSUITS });
  var post = (m) => figma.ui.postMessage(m);
  function topLevel(page) {
    return page.children.slice();
  }
  var zoneSizes = null;
  async function copyZoneSizes(say) {
    if (zoneSizes) return zoneSizes;
    const sizes = /* @__PURE__ */ new Map();
    say(`Reading ${ZONE_LIST.length} published copy-zone images\u2026`);
    for (const z of ZONE_LIST) {
      try {
        const comp = await figma.importComponentByKeyAsync(z.key);
        let hash = null;
        (function w(x) {
          if (hash) return;
          if ("fills" in x && Array.isArray(x.fills)) {
            for (const f of x.fills)
              if (f.type === "IMAGE" && f.imageHash && f.visible !== false) {
                hash = f.imageHash;
                return;
              }
          }
          if ("children" in x) x.children.forEach(w);
        })(comp);
        if (hash) sizes.set(z.id, await figma.getImageByHash(hash).getSizeAsync());
      } catch (e) {
      }
    }
    zoneSizes = sizes;
    return sizes;
  }
  var URGENCY = new RegExp("^[\\s\\W]*(?:" + [
    "\\d+\\s*days?\\s*only",
    "ends\\s+(?:today|tonight|tomorrow|soon|sunday|monday|tuesday|wednesday|thursday|friday|saturday)",
    "last\\s+chance",
    "final\\s+(?:hours?|day)",
    "ends\\s+in\\s+\\d",
    "now\\s+live",
    "starts?\\s+(?:today|now)",
    "this\\s+week(?:end)?\\s+only",
    "hurry"
  ].join("|") + ")[\\s\\W]*$", "i");
  function writeAngle(inst, angle) {
    if (!angle) return [];
    for (const t of inst.findAllWithCriteria({ types: ["TEXT"] })) {
      const ref = t.componentPropertyReferences;
      if (ref && ref.characters) continue;
      const was = t.characters;
      if (!URGENCY.test(was)) continue;
      const next = was === was.toUpperCase() ? angle.toUpperCase() : angle;
      if (next === was) return [];
      try {
        t.deleteCharacters(0, was.length);
        t.insertCharacters(0, next);
        return [`urgency: "${was.slice(0, 24)}" \u2192 "${next.slice(0, 24)}"`];
      } catch (e) {
        return [`urgency unchanged \u2014 ${e instanceof Error ? e.message : String(e)}`];
      }
    }
    return [];
  }
  function rewriteInPlace(inst, brief) {
    const notes = [];
    const texts = inst.findAllWithCriteria({ types: ["TEXT"] });
    const bound = /* @__PURE__ */ new Set();
    for (const t of texts) {
      const ref = t.componentPropertyReferences;
      if (ref && ref.characters) bound.add(t.id);
    }
    let count = 0;
    const shown = [];
    for (const t of texts) {
      if (bound.has(t.id)) continue;
      const segs = t.getStyledTextSegments(["fontName"]);
      const next = segs.map((sg) => rewrite(sg.characters, brief));
      if (!next.some((c, i) => c !== segs[i].characters)) continue;
      const was = t.characters;
      for (let i = segs.length - 1; i >= 0; i--) {
        if (next[i] === segs[i].characters) continue;
        try {
          t.deleteCharacters(segs[i].start, segs[i].end);
          t.insertCharacters(segs[i].start, next[i]);
        } catch (e) {
          notes.push(`could not rewrite "${segs[i].characters.slice(0, 20)}" \u2014 ` + (e instanceof Error ? e.message : String(e)));
        }
      }
      count++;
      if (shown.length < 6) shown.push(`"${was.slice(0, 26)}" \u2192 "${t.characters.slice(0, 26)}"`);
    }
    if (count) notes.push(`${count} run(s) of type rewritten in place: ` + shown.join(", ") + (count > shown.length ? ", \u2026" : ""));
    return { count, notes };
  }
  figma.ui.onmessage = async (msg) => {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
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
        post({ type: "scanned", page: page.name, found, pursuits: PURSUITS });
        return;
      }
      if (msg.type === "store") {
        const page = figma.currentPage;
        const campaign = ((_a = msg.campaign) != null ? _a : "").trim() || page.name;
        const kept = [];
        const skipped = [];
        for (const f of topLevel(page)) {
          if (!isDeliverable(f)) {
            skipped.push(`${f.name.slice(0, 40)} \u2014 ${f.type.toLowerCase()} ${Math.round(f.width)}x${Math.round(f.height)}`);
            continue;
          }
          const format = labelFor(f.width, f.height);
          post({ type: "progress", message: `Capturing ${format}\u2026` });
          const spec = capture(f, null);
          const nodes = countNodes(spec);
          try {
            const bytes = await put(campaign, format, spec, nodes);
            kept.push({ format, nodes, bytes });
          } catch (e) {
            const why = e instanceof Error ? e.message : String(e);
            skipped.push(`${format}: ${why}`);
            if (/quota|storage|exceed/i.test(why)) {
              post({
                type: "stored",
                campaign,
                kept,
                skipped: skipped.slice(0, 12),
                skippedTotal: skipped.length,
                index: await index(),
                full: `Storage filled up after ${kept.length} frame(s). Forget the boards you do not need, or store fewer formats per board.`
              });
              return;
            }
          }
        }
        post({
          type: "stored",
          campaign,
          kept,
          skipped: skipped.slice(0, 12),
          skippedTotal: skipped.length,
          index: await index()
        });
        return;
      }
      if (msg.type === "stored?") {
        post({
          type: "stored",
          campaign: "",
          kept: [],
          skipped: [],
          skippedTotal: 0,
          index: await index()
        });
        return;
      }
      if (msg.type === "forget") {
        await clear();
        post({
          type: "stored",
          campaign: "",
          kept: [],
          skipped: [],
          skippedTotal: 0,
          index: []
        });
        return;
      }
      if (msg.type === "brief") {
        const text = ((_b = msg.text) != null ? _b : "").trim();
        if (!text) {
          post({ type: "error", message: "Paste a brief first." });
          return;
        }
        const brief = readBrief(
          text,
          (_c = msg.campaignType) != null ? _c : "",
          (_d = msg.plain) != null ? _d : ""
        );
        const match = matchBoard(brief);
        post({ type: "briefRead", brief, match: {
          campaign: match.board.campaign,
          fileKey: match.board.fileKey,
          boardType: match.board.type,
          assets: match.board.assets.length,
          score: match.score,
          why: match.why,
          missing: match.missing,
          runnersUp: match.runnersUp,
          formats: [...new Set(match.board.assets.map((a) => a.format))].sort()
        } });
        return;
      }
      if (msg.type === "build") {
        const text = ((_e = msg.text) != null ? _e : "").trim();
        if (!text) {
          post({ type: "error", message: "Paste a brief first." });
          return;
        }
        const brief = readBrief(
          text,
          (_f = msg.campaignType) != null ? _f : "",
          (_g = msg.plain) != null ? _g : ""
        );
        const match = matchBoard(brief);
        const withText = msg.text2 === true;
        const withIterations = msg.variations === true;
        const pursuit = msg.pursuit || brief.pursuit || "";
        const stored = await index();
        if (!stored.length && !LINKED.length) {
          post({ type: "error", message: "No reference boards are available. Either link them \u2014 publish each board\u2019s deliverable frames as components and record their keys in links.json \u2014 or open a board and use Store this board for briefs." });
          return;
        }
        let page = null;
        const pageFor = async () => {
          if (!page) {
            page = figma.createPage();
            page.name = `FROM BRIEF \xB7 ${brief.name || brief.type} \xB7 ${match.board.campaign}`;
            await figma.setCurrentPageAsync(page);
          }
          return page;
        };
        const built = [];
        const skipped = [];
        let importFailures = 0;
        let x = 0;
        const slotValue = (slot, current) => {
          if (slot === "SaleName") return brief.name || void 0;
          if (slot === "Code") {
            const justCode = /^[\s\W]*(code\s*:?\s*)?[A-Za-z][A-Za-z0-9]{3,}[\s\W]*$/i.test(current) && current.length < 24;
            if (brief.noCode && justCode) return "";
            const next2 = rewrite(current, brief);
            return next2 === current ? void 0 : next2;
          }
          const next = rewrite(current, brief);
          return next === current ? void 0 : next;
        };
        for (const format of brief.formats) {
          const phases = phasesFor(match.board.campaign, brief.type, format, brief.phases);
          for (const phase of phases.length ? phases : ["Launch"]) {
            const link = linkFor(match.board.campaign, brief.type, format, phase);
            if (!link) {
              const elsewhere = carriedBy(format);
              skipped.push(elsewhere.length ? `${format}: carried by ${elsewhere.join(", ")} \u2014 none of them a ${brief.type} board` : `${format}: no linked board carries it. Add it to the library to use it.`);
              continue;
            }
            const phaseSuffix = phases.length > 1 ? ` \xB7 ${phase}` : "";
            const copies = format === "cplp-tile" && brief.categories.length ? brief.categories.map((c) => ({
              suffix: ` \xB7 ${c}`,
              seed: c,
              extra: { Category: c }
            })) : format.startsWith("paid-social-") && brief.concepts.length > 1 ? brief.concepts.map((c) => ({
              suffix: ` \xB7 ${c.name}`,
              seed: c.name,
              extra: { SaleName: c.headline.toUpperCase() }
            })) : format.startsWith("email-") && brief.sends.length ? brief.sends.map((sd) => ({
              suffix: ` \xB7 ${sd.id} ${sd.label}`,
              seed: sd.id,
              pursuit: sd.pursuit,
              extra: __spreadValues(__spreadValues({
                Urgency: sd.label.toUpperCase()
              }, sd.date ? { EndDate: `Ends ${sd.date}` } : {}), sd.tb ? { TB: sd.tb, TeaserBar: sd.tb } : {})
            })) : [{ suffix: "", extra: {}, seed: "" }];
            if (copies.length > 1)
              post({ type: "progress", message: `Placing ${copies.length} ${format}s\u2026` });
            for (const copy of copies) {
              post({ type: "progress", message: `Placing ${format}${copy.suffix}\u2026` });
              try {
                const notesExtra = [];
                const candidates = linksFor(match.board.campaign, brief.type, format, phase);
                let comp = null, unpublished = 0;
                for (const c of candidates.length ? candidates : [link]) {
                  try {
                    comp = await figma.importComponentByKeyAsync(c.asset.key);
                    break;
                  } catch (e) {
                    unpublished++;
                  }
                }
                if (!comp) throw Error(`none of the ${candidates.length || 1} component(s) for this format could be imported \u2014 they exist in the library but have not been published`);
                if (unpublished) notesExtra.push(`${unpublished} component(s) for this format are in the library but not published; the next one was used`);
                const inst = comp.createInstance();
                (await pageFor()).appendChild(inst);
                inst.x = x;
                inst.y = 0;
                const notes = [`placed from ${link.board.campaign}` + (link.board.campaign === match.board.campaign ? "" : link.sameType ? ` (the matched board publishes no ${format})` : ` \u2014 a ${link.board.type} board, borrowed because no ${brief.type} board publishes a ${format}. Colour and copy carry the campaign here, not layout.`)];
                notes.push(...notesExtra);
                if (withIterations && pursuit) notes.push(
                  `photography drawn from ${pursuit}` + (msg.pursuit ? " (chosen in the panel)" : " (read from the brief)")
                );
                let appliedSet = {};
                const defs = inst.componentProperties;
                const slots = Object.entries(defs).filter(([, d]) => d.type === "TEXT");
                if (withText) {
                  const fonts = /* @__PURE__ */ new Map();
                  for (const t of inst.findAllWithCriteria({ types: ["TEXT"] }))
                    for (const sg of t.getStyledTextSegments(["fontName"]))
                      fonts.set(sg.fontName.family + "\0" + sg.fontName.style, sg.fontName);
                  const unloadable = [];
                  for (const f of fonts.values()) {
                    try {
                      await figma.loadFontAsync(f);
                    } catch (e) {
                      unloadable.push(`${f.family} ${f.style}`);
                    }
                  }
                  if (unloadable.length) {
                    notes.push(`left as it is: ${unloadable.join(", ")} would not load, and Figma refuses a text change on a face it has not loaded`);
                  } else {
                    const set = {};
                    const changed = [];
                    for (const [key, def] of slots) {
                      const slot = key.replace(/#.*$/, "").replace(/ \d+$/, "");
                      const current = String(def.value);
                      const want = (_h = copy.extra[slot]) != null ? _h : slotValue(slot, current);
                      if (want === void 0) continue;
                      if (want === current) continue;
                      set[key] = want;
                      changed.push(`${slot}: ${JSON.stringify(String(def.value).slice(0, 20))} \u2192 ${JSON.stringify(want.slice(0, 20))}`);
                    }
                    appliedSet = set;
                    if (Object.keys(set).length) {
                      try {
                        inst.setProperties(set);
                        notes.push(...changed);
                      } catch (e) {
                        notes.push(`text unchanged \u2014 ${e instanceof Error ? e.message : String(e)}`);
                      }
                    } else notes.push("the brief changes nothing this board declares");
                    const untouched = slots.map(([k]) => k.replace(/#.*$/, "")).filter((sl) => !(sl in set));
                    if (untouched.length) notes.push(`left at the board's own value: ${untouched.join(", ")}`);
                    if (copy.extra.Urgency) notes.push(...writeAngle(inst, copy.extra.Urgency));
                    const inPlace = rewriteInPlace(inst, brief);
                    notes.push(...inPlace.notes);
                    if (!inPlace.count && !slots.length) notes.push("this board declares no text slots, and nothing in it carries a number, code or name the brief restates \u2014 so it is placed as it is");
                  }
                }
                if (copies.length > 1 && format !== "cplp-tile") {
                  const pool = copy.pursuit || pursuit;
                  try {
                    const pnotes = await photos(
                      inst,
                      pool,
                      `${brief.name || brief.type}/${format}`,
                      copies.indexOf(copy)
                    );
                    notes.push(...pnotes);
                    if (copy.pursuit) notes.push(`photography drawn from ${copy.pursuit}, which this send asks for`);
                  } catch (e) {
                    notes.push(`photography unchanged \u2014 ${e instanceof Error ? e.message : String(e)}`);
                  }
                }
                inst.name = `${brief.name || brief.type} \xB7 ${format}${phaseSuffix}${copy.suffix} \xB7 ${link.board.campaign}`;
                inst.setSharedPluginData("sacRecreate", "fromBrief", JSON.stringify({
                  board: link.board.campaign,
                  format,
                  phase,
                  type: brief.type,
                  offer: brief.offer,
                  code: brief.code,
                  textApplied: withText
                }));
                built.push({ name: inst.name, nodeId: inst.id, format: format + phaseSuffix, notes });
                const iterates = /^(hero-|paid-social-)/.test(format);
                if (withIterations && iterates) {
                  const look = brief.name || brief.type;
                  const at = copies.indexOf(copy);
                  const shift2 = at + copies.length;
                  const kinds = [
                    ["Accent recoloured", (n) => recolour(n, look + "/1")],
                    [
                      choose(look, ["Hard-edged", "Fully rounded"]),
                      (n) => corners(n, choose(look, ["sharp", "round"]))
                    ],
                    [
                      "Photography changed",
                      (n) => photos(
                        n,
                        copy.pursuit || pursuit,
                        `${look}/${format}`,
                        shift2
                      )
                    ]
                  ];
                  let vy = inst.height + 120;
                  for (const [vname, run] of kinds) {
                    post({ type: "progress", message: `${format} \u2014 ${vname}\u2026` });
                    const vi = comp.createInstance();
                    (await pageFor()).appendChild(vi);
                    vi.x = x;
                    vi.y = vy;
                    if (withText) {
                      if (Object.keys(appliedSet).length) {
                        try {
                          vi.setProperties(appliedSet);
                        } catch (e) {
                        }
                      }
                      rewriteInPlace(vi, brief);
                    }
                    let vnotes = [];
                    try {
                      vnotes = await run(vi);
                    } catch (e) {
                      vnotes = [`could not apply: ${e instanceof Error ? e.message : String(e)}`];
                    }
                    vi.name = `${inst.name} \u2014 ${vname}`;
                    built.push({ name: vi.name, nodeId: vi.id, format: `${format} \xB7 ${vname}`, notes: vnotes });
                    vy += inst.height + 120;
                  }
                }
                x += inst.width + 120;
              } catch (e) {
                importFailures++;
                skipped.push(`${format}${copy.suffix}: ${e instanceof Error ? e.message : String(e)}`);
              }
            }
          }
        }
        if (!built.length) {
          if (page) page.remove();
          const allImports = importFailures > 0 && importFailures === skipped.length;
          post({ type: "error", message: allImports ? `None of the ${importFailures} linked board(s) could be imported. Publish the library, then run this again.` : "Nothing could be built: " + (skipped.join("; ") || "no linked board carries these formats.") });
          return;
        }
        const heroes = built.filter((b) => /^email-hero/.test(b.format));
        const placedIds = new Set(built.flatMap((b) => {
          const hit = / \u00b7 (E\d{1,2}) /.exec(b.name);
          return hit ? [hit[1]] : [];
        }));
        const emails = {
          declared: brief.sendsDeclared,
          parsed: brief.sends.length,
          placed: heroes.length,
          missing: [.../* @__PURE__ */ new Set([
            ...brief.sendsMissing,
            ...brief.sends.map((sd) => sd.id).filter((id) => !placedIds.has(id))
          ])].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)))
        };
        post({
          type: "builtFromBrief",
          brief,
          font: "the board\u2019s own",
          read: {
            type: brief.type,
            categories: brief.categories.length,
            sends: brief.sends.length,
            concepts: brief.concepts.length,
            phases: brief.phases,
            formats: brief.formats.length,
            emails
          },
          match: { campaign: match.board.campaign, why: match.why },
          built,
          skipped,
          pageId: (_i = page == null ? void 0 : page.id) != null ? _i : null
        });
        return;
      }
      if (msg.type === "rebuild") {
        const ids = (_j = msg.ids) != null ? _j : [];
        const withVariations = msg.variations !== false;
        const pursuit = (_k = msg.pursuit) != null ? _k : "";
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
        page.name = "REBUILT \xB7 " + ((_m = (_l = specs[0]) == null ? void 0 : _l.name) != null ? _m : "board");
        await figma.setCurrentPageAsync(page);
        const board = /* @__PURE__ */ new Map();
        for (const s of specs) palette(s, board);
        const boardPalette = [...board.values()].sort((a, b) => b.area - a.area);
        const sizes = await copyZoneSizes((m) => post({ type: "progress", message: m }));
        const imageSize = (id) => {
          var _a2;
          return (_a2 = sizes.get(id)) != null ? _a2 : null;
        };
        const results = [];
        let y = 0;
        for (const spec of specs) {
          post({ type: "progress", message: `Rebuilding ${spec.name}\u2026` });
          const { node, issues } = await rebuildFrame(spec, page, { x: 0, y });
          const variants = [];
          const notes = [];
          if (withVariations) {
            let x = spec.w + 160;
            for (const v of propose(spec, boardPalette, imageSize, pursuit, notes)) {
              post({ type: "progress", message: `${spec.name} \u2014 ${v.name}\u2026` });
              const { spec: varied, changes, warnings } = apply(spec, v);
              for (const n of await resolveSwaps(varied)) warnings.push(n);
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
            issues: [...issues.map((i) => `${i.path}: ${i.what}`), ...notes],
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
        const n = await figma.getNodeByIdAsync((_n = msg.nodeId) != null ? _n : "");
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
