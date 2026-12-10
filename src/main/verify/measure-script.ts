/**
 * Runs inside the page copy (Chrome headless): walks the DOM and writes the Layout JSON into
 * `<script type="application/json" id="<id>">`. Plain ES2017 so any Chrome runs it; `<` is escaped so the
 * dumped DOM stays parseable.
 */
export const measureSource = (id: string): string => `(function () {
  var MAX = 1000;
  var boxes = [];
  var opaque = function (c) { return c && c !== 'transparent' && !/rgba\\([^)]*,\\s*0\\)$/.test(c); };
  var backgroundOf = function (el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
      var bg = getComputedStyle(n).backgroundColor;
      if (opaque(bg)) return bg;
    }
    return 'rgb(255, 255, 255)';
  };
  var ownText = function (el) {
    var t = '';
    for (var i = 0; i < el.childNodes.length; i++) {
      if (el.childNodes[i].nodeType === 3) t += el.childNodes[i].textContent;
    }
    return t.replace(/\\s+/g, ' ').trim().slice(0, 200);
  };
  var selectorOf = function (el) {
    var s = el.tagName.toLowerCase();
    if (el.id) return s + '#' + el.id;
    var cls = typeof el.className === 'string' ? el.className.trim().split(/\\s+/).filter(Boolean) : [];
    return (cls.length ? s + '.' + cls.slice(0, 2).join('.') : s).slice(0, 200);
  };
  var isLogo = function (el) {
    var hint = (el.id + ' ' + (el.getAttribute('class') || '') + ' ' + (el.getAttribute('alt') || '')).toLowerCase();
    return hint.indexOf('logo') >= 0;
  };
  var roleOf = function (el, cs, text) {
    var tag = el.tagName.toLowerCase();
    if (['img', 'svg', 'picture', 'video', 'canvas'].indexOf(tag) >= 0) return isLogo(el) ? 'logo' : 'image';
    if (text) return 'text';
    if (cs.backgroundImage && cs.backgroundImage !== 'none') return isLogo(el) ? 'logo' : 'image';
    if (opaque(cs.backgroundColor)) return 'box';
    return undefined;
  };
  var all = document.body ? document.body.querySelectorAll('*') : [];
  for (var i = 0; i < all.length && boxes.length < MAX; i++) {
    var el = all[i];
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    var tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style') continue;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    var r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    var text = ownText(el);
    var role = roleOf(el, cs, text);
    if (!role) continue;
    var size = parseFloat(cs.fontSize) || 16;
    var weight = Math.min(1000, Math.max(1, parseInt(cs.fontWeight, 10) || 400));
    boxes.push({
      selector: selectorOf(el), role: role, text: role === 'text' ? text : '', page: 0,
      rect: { x: r.left, y: r.top, width: r.width, height: r.height },
      client: { width: el.clientWidth || r.width, height: el.clientHeight || r.height },
      scroll: { width: el.scrollWidth || r.width, height: el.scrollHeight || r.height },
      color: cs.color, background: backgroundOf(el),
      fontSize: size, fontWeight: weight, fontFamily: cs.fontFamily
    });
  }
  var out = document.createElement('script');
  out.type = 'application/json';
  out.id = '${id}';
  out.textContent = JSON.stringify({
    canvas: { width: window.innerWidth, height: window.innerHeight }, boxes: boxes
  }).replace(/</g, '\\\\u003c');
  document.body.appendChild(out);
})();`
