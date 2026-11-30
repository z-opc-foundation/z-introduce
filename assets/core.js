/* z-introduce · 选择器与工具（纯函数层）
   输入事实与状态，输出判断与视图模型；不摸 DOM、不发请求、不持有状态。
   数据来自 window.ZDESC（tools/generate.py 实测生成）。 */
(function () {
  "use strict";

  var LANG_COLOR = {
    Java: "#ff7b54", TypeScript: "#4d9fff", JavaScript: "#ffb454",
    Python: "#7c5cff", Shell: "#35d39a", Vue: "#4dd4e0", SQL: "#e879a6",
    YAML: "#8b93a8", Kotlin: "#a97bff", "C/C++ Header": "#6b7280", Go: "#4dd4e0"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmt(n) { return (n == null ? 0 : n).toLocaleString("en-US"); }

  /** 分层 id → 分层对象的索引（每次数据加载建一次） */
  function layerIndex(D) {
    var m = {};
    D.layers.forEach(function (l) { m[l.id] = l; });
    return m;
  }

  /** 仓库是否命中当前搜索/筛选状态（纯函数） */
  function match(state, p) {
    if (state.layer !== "all" && p.layer !== state.layer) return false;
    if (!state.q) return true;
    var hay = [p.name, p.tagline, p.purpose, p.artifactId, p.summary,
      p.modules.join(" "), p.docs.join(" "), p.note].join(" ").toLowerCase();
    return state.q.split(/\s+/).every(function (t) { return hay.indexOf(t) > -1; });
  }

  window.ZCORE = {
    esc: esc,
    fmt: fmt,
    LANG_COLOR: LANG_COLOR,
    layerIndex: layerIndex,
    match: match
  };
})();
