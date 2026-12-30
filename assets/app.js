/* سيكدي — سكربت صغير، ES5، بدون أي مكتبة. كل حاجة ملفوفة في try/catch
   وكل خطأ بيظهر رسالة مقروءة بدل مساحة فاضية. */
(function () {
  "use strict";

  var CFG = {
    url: "https://sunwvwvazcouzorfzalq.supabase.co",
    key: "sb_publishable_LI0IA5GQmrqehURN5hipoQ_hCtMnXRM",
    skey: "sekdi.sess.v1"
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function ar(s) {
    return String(s == null ? "" : s).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); });
  }

  /* ---------- الجلسة ---------- */
  function sess() {
    try { return JSON.parse(localStorage.getItem(CFG.skey) || "null"); } catch (e) { return null; }
  }
  function setSess(s) {
    try { if (s) localStorage.setItem(CFG.skey, JSON.stringify(s)); else localStorage.removeItem(CFG.skey); } catch (e) {}
  }

  /* ---------- نداء الشبكة: مهلة قاطعة 8 ثواني ---------- */
  function api(path, opts) {
    opts = opts || {};
    var headers = { apikey: CFG.key, "Content-Type": "application/json" };
    var s = sess();
    headers.Authorization = "Bearer " + (opts.auth && s && s.access_token ? s.access_token : CFG.key);
    if (opts.prefer) headers.Prefer = opts.prefer;

    var ctl = null, timer = null;
    try { if (typeof AbortController !== "undefined") ctl = new AbortController(); } catch (e) {}
    if (ctl) timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 8000);

    return fetch(CFG.url + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if (!res.ok) {
          var msg = (data && (data.msg || data.message || data.error_description || data.error)) || ("HTTP " + res.status);
          var err = new Error(msg);
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    }, function () {
      if (timer) clearTimeout(timer);
      var err = new Error("الشبكة مش بتوصل للسيرفر — جرّب تاني");
      err.network = true;
      throw err;
    });
  }

  /* ---------- رسائل الواجهة ---------- */
  function show(el, kind, msg) {
    if (!el) return;
    el.className = kind === "ok" ? "ok" : "err";
    el.innerHTML = esc(msg);
    el.style.display = "block";
  }
  function hide(el) { if (el) el.style.display = "none"; }

  /* ---------- الحساب ---------- */
  function phoneEmail(phone) {
    /* نفس صيغة الحسابات القديمة بالظبط: الأرقام زي ما هي + @phone.sekdi.local */
    var d = String(phone || "").replace(/[^0-9]/g, "");
    return d + "@phone.sekdi.local";
  }

  function login(phone, password) {
    return api("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: phoneEmail(phone), password: password }
    }).then(function (d) { setSess(d); return d; });
  }

  function signup(phone, password, name, dept) {
    return api("/auth/v1/signup", {
      method: "POST",
      body: { email: phoneEmail(phone), password: password, data: { name: name, phone: phone, dept: dept || null } }
    }).then(function (d) {
      if (d && d.access_token) {
        setSess(d);
        return api("/rest/v1/profiles", {
          method: "POST", auth: true, prefer: "resolution=merge-duplicates",
          body: { id: d.user.id, role: "customer", name: name, phone: phone, dept: dept || null }
        }).catch(function () {}).then(function () { return d; });
      }
      return login(phone, password);
    });
  }

  /* ---------- البرامج ---------- */
  function loadPrograms() {
    return api("/rest/v1/public_programs?select=*&order=created_at.desc&limit=60").then(function (rows) {
      return rows || [];
    });
  }

  function money(n, cur) {
    if (n == null) return "";
    var v = Number(n);
    if (!v) return "";
    try { return v.toLocaleString("ar-EG") + " " + (cur || "ج.م"); } catch (e) { return v + " " + (cur || "ج.م"); }
  }

  /* ---------- الحماية: أي خطأ يظهر، مفيش مساحة فاضية ---------- */
  function guard(fn, box) {
    try {
      var r = fn();
      if (r && r.catch) r.catch(function (e) { show(box, "err", (e && e.message) || "حصلت مشكلة"); });
    } catch (e) { show(box, "err", (e && e.message) || "حصلت مشكلة"); }
  }

  /* ---------- جرص الإشعارات ---------- */
  function bell() {
    try {
      var s = sess();
      if (!s || !s.access_token || !s.user) return;
      var el = document.createElement("a");
      el.href = "notifications.html";
      el.id = "skBell";
      el.setAttribute("aria-label", "الإشعارات");
      el.style.cssText = "position:fixed;top:56px;left:12px;z-index:60;width:42px;height:42px;border-radius:50%;background:#12202c;border:1px solid #1e3746;display:grid;place-items:center;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.35)";
      el.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#E4C25B" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>'
        + '<span id="skBellN" style="position:absolute;top:-4px;right:-4px;min-width:19px;height:19px;border-radius:10px;background:#C9A227;color:#101820;font-size:11px;font-weight:900;display:none;align-items:center;justify-content:center;padding:0 4px;font-family:Arial"></span>';
      document.body.appendChild(el);
      api("/rest/v1/notifications?select=id&read_at=is.null&limit=99", { auth: true }).then(function (rows) {
        var n = (rows || []).length;
        var b = document.getElementById("skBellN");
        if (b && n) { b.style.display = "flex"; b.textContent = n > 9 ? "٩+" : ar(n); }
      }).catch(function () {});
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bell); else bell();

  window.SEKDI = {
    $: $, $$: $all, esc: esc, ar: ar, api: api, sess: sess, setSess: setSess,
    show: show, hide: hide, login: login, signup: signup,
    loadPrograms: loadPrograms, money: money, guard: guard, phoneEmail: phoneEmail, CFG: CFG
  };
})();
