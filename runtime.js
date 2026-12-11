/* Minimal runtime for the Dueling Duets page: renders the design's template
   ({{holes}}, <sc-if>, <sc-for>, event bindings) with Preact. */
(function () {
  var h = preact.h;
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;
  var EVENTS = { onclick: 'onClick', onchange: 'onChange', oninput: 'onInput', onmousemove: 'onMouseMove', onmouseleave: 'onMouseLeave', onmouseenter: 'onMouseEnter', onsubmit: 'onSubmit', onkeydown: 'onKeyDown' };

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }
  function value(str, scope) {
    var m = str.match(WHOLE);
    return m ? lookup(m[1], scope) : (str.indexOf('{{') >= 0 ? interp(str, scope) : str);
  }

  function children(node, scope) {
    var out = [];
    node.childNodes.forEach(function (c) {
      var v = convert(c, scope);
      if (Array.isArray(v)) out.push.apply(out, v); else if (v != null) out.push(v);
    });
    return out;
  }

  function convert(node, scope) {
    if (node.nodeType === 3) {
      var t = node.nodeValue;
      if (!t.trim() && t.indexOf('\n') >= 0) return null;
      return t.indexOf('{{') >= 0 ? interp(t, scope) : t;
    }
    if (node.nodeType !== 1) return null;
    var tag = node.localName;
    if (tag === 'sc-if') {
      return value(node.getAttribute('value') || '', scope) ? children(node, scope) : null;
    }
    if (tag === 'sc-for') {
      var list = value(node.getAttribute('list') || '', scope) || [];
      var as = node.getAttribute('as') || 'item';
      var out = [];
      list.forEach(function (item, i) {
        var inner = Object.create(scope); inner[as] = item; inner.$index = i;
        out.push.apply(out, children(node, inner));
      });
      return out;
    }
    var props = {};
    for (var i = 0; i < node.attributes.length; i++) {
      var a = node.attributes[i], name = a.name;
      if (name.indexOf('hint-') === 0) continue;
      var v = value(a.value, scope);
      if (EVENTS[name]) {
        name = EVENTS[name];
        // React's onChange fires on every keystroke; Preact's is the native change event.
        if (name === 'onChange' && tag === 'input' && node.getAttribute('type') !== 'checkbox' && node.getAttribute('type') !== 'radio') name = 'onInput';
      }
      if (name === 'checked') v = !!v && v !== 'false';
      props[name] = v;
    }
    return h.apply(null, [tag, props].concat(children(node, scope)));
  }

  window.DCLogic = class extends preact.Component {
    render() { return convert(window.__dcRoot, this.renderVals()); }
  };

  window.mountDC = function (Component, props) {
    var tpl = document.getElementById('dc-template').content;
    window.__dcRoot = Array.prototype.find.call(tpl.childNodes, function (n) { return n.nodeType === 1; });
    var host = document.getElementById('app');
    host.textContent = '';
    preact.render(h(Component, props || {}), host);
  };
})();
