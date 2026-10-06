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
          corners++;
        }
        if (n.corners && n.corners.some((x) => x >= 4)) {
          n.corners = [r, r, r, r];
          corners++;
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
    if (v.corners) changes.push(`${corners} corner${corners === 1 ? "" : "s"} ` + (v.corners === "sharp" ? "squared" : "rounded to a pill"));
    if (!paints2 && !corners && !v.relocate)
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
        post({ type: "scanned", page: page.name, found, pursuits: PURSUITS });
        return;
      }
      if (msg.type === "rebuild") {
        const ids = (_a = msg.ids) != null ? _a : [];
        const withVariations = msg.variations !== false;
        const pursuit = (_b = msg.pursuit) != null ? _b : "";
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
        page.name = "REBUILT \xB7 " + ((_d = (_c = specs[0]) == null ? void 0 : _c.name) != null ? _d : "board");
        await figma.setCurrentPageAsync(page);
        const board = /* @__PURE__ */ new Map();
        for (const s of specs) palette(s, board);
        const boardPalette = [...board.values()].sort((a, b) => b.area - a.area);
        post({ type: "progress", message: `Reading ${ZONE_LIST.length} published copy-zone images\u2026` });
        const sizes = /* @__PURE__ */ new Map();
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
