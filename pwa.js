/* Registers the service worker, shows an install button, and refreshes when a new version is live. */
(function () {
  var me = document.currentScript || {};
  var cfg = (me.dataset) || {};
  var SW = cfg.sw || '/sw.js', SCOPE = cfg.scope || '/', NAME = cfg.name || 'Dueling Duets', KEY = 'dd-install-dismissed-' + SCOPE;
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(SW, { scope: SCOPE }).then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && navigator.serviceWorker.controller) toast('A new version is ready.', 'Refresh', function () { location.reload(); });
          });
        });
      }).catch(function () {});
    });
  }

  var deferred = null;
  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  var css = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 16px;border-radius:999px;background:#1C1513;border:1px solid #3A2C27;color:#F3EDE2;font:500 14px Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.45);max-width:calc(100vw - 24px)';
  var btnCss = 'min-height:40px;padding:0 16px;border-radius:999px;border:0;background:#C62B36;color:#fff;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap';
  var xCss = 'min-width:40px;min-height:40px;border-radius:50%;border:0;background:transparent;color:#B9AEA3;font-size:20px;cursor:pointer';

  function toast(text, action, onAction) {
    var old = document.getElementById('dd-toast'); if (old) old.remove();
    var el = document.createElement('div'); el.id = 'dd-toast'; el.setAttribute('role', 'status'); el.style.cssText = css;
    var t = document.createElement('span'); t.textContent = text; el.appendChild(t);
    if (action) { var b = document.createElement('button'); b.type = 'button'; b.textContent = action; b.style.cssText = btnCss; b.onclick = function () { el.remove(); onAction(); }; el.appendChild(b); }
    var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss'); x.textContent = '×'; x.style.cssText = xCss;
    x.onclick = function () { el.remove(); try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} };
    el.appendChild(x); document.body.appendChild(el);
  }
  function dismissedRecently() { try { var v = +localStorage.getItem(KEY); return v && Date.now() - v < 7 * 864e5; } catch (e) { return false; } }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    if (!standalone && !dismissedRecently()) setTimeout(function () {
      toast('Get the ' + NAME + ' app', 'Install', function () { deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; }); });
    }, 2500);
  });
  window.addEventListener('appinstalled', function () { var el = document.getElementById('dd-toast'); if (el) el.remove(); });

  // iPhone and iPad have no install prompt: show how to add it once
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  if (ios && !standalone && !dismissedRecently()) {
    window.addEventListener('load', function () { setTimeout(function () { toast('Install: tap Share, then “Add to Home Screen”', null, null); }, 4000); });
  }
})();
