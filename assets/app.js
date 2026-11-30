/* z-introduce · 站点交互（编排层）
   状态机 + 事件绑定 + 渲染调度；纯函数在 core.js（选择器）与 renderers.js（渲染单元）。
   数据来自 window.ZDESC（由 tools/generate.py 从 manifest 登记的全部仓实测生成），
   双站互链：产品介绍页在 https://opc.zopc.top/welcome（主壳入口）。 */
(function () {
  "use strict";

  var D = window.ZDESC;
  if (!D) { console.error("assets/data.js 未加载"); return; }

  var C = window.ZCORE, R = window.ZRENDER;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var layerOf = C.layerIndex(D);

  /* ── 渲染调度（一次性区块） ─────────────────────────── */
  function renderHero() {
    $("#heroDesc").textContent = D.org.tagline + "。" + D.org.desc;
    $("#heroStats").innerHTML = R.heroStats(D);
  }

  function renderLayers() {
    $("#layerList").innerHTML = R.layers(D);
  }

  function renderDeps() {
    $("#depFans").innerHTML = R.depFans(D.depFans);
    $("#zeroDep").innerHTML = R.zeroDep(D.zeroDep);
  }

  function renderFilters() {
    $("#layerFilters").innerHTML = R.filters(D);
  }

  function renderStack() {
    $("#stackChart").innerHTML = R.stack(D.languages);
  }

  function renderAbout() {
    $("#aboutText").innerHTML = R.about(D);
    $("#genDate").textContent = D.generated;
    // 静态 HTML 不写死仓数，真实读数一律取生成数据。
    ["browseRepos", "subRepos", "footRepos"].forEach(function (id) {
      var el = $("#" + id);
      if (el) el.textContent = D.stats.repos;
    });
  }

  /* ── 状态机：搜索 + 分层筛选 ────────────────────────── */
  var state = { q: "", layer: "all" };

  function renderGrid() {
    var list = D.projects.filter(function (p) { return C.match(state, p); });
    $("#repoGrid").innerHTML = list.map(function (p) { return R.card(p, layerOf); }).join("");
    $("#empty").hidden = list.length > 0;
    $("#resultLine").textContent = R.resultLine(list, D.projects.length, state, layerOf);
  }

  /* ── 详情抽屉（交互态：焦点环 / inert / Esc） ───────── */
  var drawerTrigger = null;
  var backgroundState = [];
  var bodyOverflow = "";

  function openDrawer(name, trigger) {
    var p = D.projects.filter(function (x) { return x.name === name; })[0];
    if (!p) return;

    if ($("#drawer").hidden) {
      drawerTrigger = trigger || document.activeElement;
      bodyOverflow = document.body.style.overflow;
      backgroundState = [].map.call(document.querySelectorAll('body > header, body > main, body > footer'), function (el) {
        var previous = { element: el, inert: el.inert };
        el.inert = true;
        return previous;
      });
    }
    $("#dBody").innerHTML = R.drawerBody(p, layerOf);
    $("#drawer").hidden = false;
    $("#mask").hidden = false;
    document.body.style.overflow = "hidden";
    $("#drawer").scrollTop = 0;
    $("#dClose").focus();
  }

  function closeDrawer() {
    if ($("#drawer").hidden) return;
    $("#drawer").hidden = true;
    $("#mask").hidden = true;
    document.body.style.overflow = bodyOverflow;
    backgroundState.forEach(function (previous) { previous.element.inert = previous.inert; });
    backgroundState = [];
    if (drawerTrigger && drawerTrigger.isConnected) drawerTrigger.focus({ preventScroll: true });
    drawerTrigger = null;
  }

  /* ── 事件绑定 ──────────────────────────────────────── */
  function bind() {
    var q = $("#q"), timer = null;
    q.addEventListener("input", function () {
      $("#clearQ").hidden = !q.value;
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = q.value.trim().toLowerCase();
        renderGrid();
      }, 110);
    });
    $("#clearQ").addEventListener("click", function () {
      q.value = ""; state.q = ""; this.hidden = true; renderGrid(); q.focus();
    });
    $("#layerFilters").addEventListener("click", function (e) {
      var b = e.target.closest(".fbtn"); if (!b) return;
      state.layer = b.dataset.layer;
      [].forEach.call(this.children, function (x) { x.classList.toggle("on", x === b); });
      renderGrid();
      var y = $("#repos").getBoundingClientRect().top + window.scrollY - 66;
      if (window.scrollY > y) window.scrollTo({ top: y, behavior: "smooth" });
    });
    // 卡片点击 + 分层 chip 点击（事件委托）
    document.addEventListener("click", function (e) {
      var cardEl = e.target.closest(".card");
      if (cardEl) { openDrawer(cardEl.dataset.repo, cardEl); return; }
      var chip = e.target.closest(".lchip");
      if (chip) {
        e.preventDefault();
        openDrawer(chip.dataset.repo, chip);
      }
    });
    $("#resetBtn").addEventListener("click", function () {
      state.q = ""; state.layer = "all"; $("#q").value = ""; $("#clearQ").hidden = true;
      [].forEach.call($("#layerFilters").children, function (x, i) {
        x.classList.toggle("on", i === 0);
      });
      renderGrid();
    });
    $("#dClose").addEventListener("click", closeDrawer);
    $("#mask").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      var drawer = $("#drawer");
      if (!drawer.hidden) {
        if (e.key === "Escape") { e.preventDefault(); closeDrawer(); }
        if (e.key === "Tab") {
          var focusable = drawer.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]');
          var first = focusable[0], last = focusable[focusable.length - 1];
          if (e.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
            e.preventDefault(); last.focus();
          } else if (!e.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement))) {
            e.preventDefault(); first.focus();
          }
        }
        return;
      }
      if (e.key === "/" && document.activeElement !== q) { e.preventDefault(); q.focus(); }
    });

    var nav = $("#nav"), tog = $("#navToggle");
    tog.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      tog.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { nav.classList.remove("open"); tog.setAttribute("aria-expanded", "false"); }
    });

    // 滚动高亮
    var secs = [].slice.call(document.querySelectorAll("main section[id]"));
    var links = {};
    [].forEach.call(nav.querySelectorAll("a"), function (a) {
      links[a.getAttribute("href").slice(1)] = a;
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        [].forEach.call(Object.keys(links), function (k) { links[k].classList.remove("on"); });
        if (links[en.target.id]) links[en.target.id].classList.add("on");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach(function (s) { io.observe(s); });
  }

  renderHero();
  renderLayers();
  renderDeps();
  renderFilters();
  renderGrid();
  renderStack();
  renderAbout();
  bind();
})();
