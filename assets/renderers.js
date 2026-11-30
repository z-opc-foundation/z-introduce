/* z-introduce · 渲染单元（纯函数层）
   输入视图模型，输出受控 HTML 片段；转义内聚在此层，不摸 DOM、不持有状态。
   可被 Node assert 直接单测（不依赖浏览器）。 */
(function () {
  "use strict";

  var C = window.ZCORE;
  var esc = C.esc, fmt = C.fmt, LANG_COLOR = C.LANG_COLOR;

  function badge(p) {
    if (!p.cloned) return '<span class="badge badge-nc">未 clone</span>';
    if (p.published === "central") return '<span class="badge badge-pub">' +
      (p.maven ? "Central" : "npm") + '</span>';
    if (p.published === "pending") return '<span class="badge badge-none">待发版</span>';
    if (p.published === "meta") return '<span class="badge badge-meta">meta</span>';
    if (!p.published) return '<span class="badge badge-none">发布状态未登记</span>';
    return '<span class="badge badge-priv">未登记发布</span>';
  }

  function card(p, layerOf) {
    var c = layerOf[p.layer] ? "var(--l-" + p.layer + ")" : "var(--accent)";
    var sum = p.summary
      ? esc(p.summary)
      : '<span style="color:var(--text-faint)">（本机无 README 摘要，详见 purpose 字段）</span>';
    return '<button class="card layer-' + esc(p.layer) + '" style="--c:' + c + '" data-repo="' +
      esc(p.name) + '">' +
      '<div class="card-top"><span class="card-name">' + esc(p.name) + "</span>" +
      (p.version ? '<span class="card-ver">v' + esc(p.version) + "</span>" : "") + "</div>" +
      '<div class="card-tag">' + esc(p.tagline) + "</div>" +
      '<p class="card-sum">' + sum + "</p>" +
      (p.note ? '<div class="card-note">' + esc(p.note) + "</div>" : "") +
      '<div class="card-foot">' + badge(p) +
      '<span class="card-mods">' + p.modules.length + " 模块</span>" +
      "<span><b>" + fmt(p.codeFiles) + "</b> 文件</span>" +
      (p.commits ? "<span><b>" + fmt(p.commits) + "</b> 提交</span>" : "") +
      "</div></button>";
  }

  function heroStats(D) {
    var s = D.stats;
    var cells = [
      [s.repos, "登记仓库"], [fmt(s.codeFiles), "代码文件"],
      [s.modules, "子模块"], [fmt(s.commits), "Git 提交"]
    ];
    return cells.map(function (c) {
      return '<div class="hstat"><b>' + c[0] + "</b><span>" + c[1] + "</span></div>";
    }).join("");
  }

  function layers(D) {
    return D.layers.map(function (l) {
      var chips = l.repos.map(function (r) {
        return '<button class="lchip" data-repo="' + esc(r) + '">' + esc(r) + "</button>";
      }).join("");
      return '<div class="layer layer-' + esc(l.id) + '">' +
        '<div class="layer-name"><b>' + esc(l.name) + "</b><em>" + esc(l.en) + "</em></div>" +
        '<div class="layer-mid"><p>' + esc(l.tagline) + "</p><span>" + esc(l.desc) + "</span></div>" +
        '<div class="layer-repos">' + chips +
        '<span class="lcount">' + l.repos.length + " 仓</span></div></div>";
    }).join("");
  }

  function depFans(fans) {
    var max = Math.max.apply(null, fans.map(function (d) { return d.count; }));
    return fans.map(function (d, i) {
      return '<div class="fan"><span class="fan-name">' + esc(d.name) + "</span>" +
        '<span class="fan-bar"><i style="width:' + Math.round(d.count / max * 100) +
        '%;animation-delay:' + (i * 90) + 'ms"></i></span>' +
        '<span class="fan-n">' + d.count + " 仓</span></div>";
    }).join("");
  }

  function zeroDep(list) {
    return list.map(function (z) {
      return '<span class="chip">' + esc(z) + "</span>";
    }).join("");
  }

  function filters(D) {
    var all = '<button class="fbtn on" data-layer="all">全部 ' + D.projects.length + "</button>";
    var rest = D.layers.map(function (l) {
      return '<button class="fbtn" data-layer="' + esc(l.id) + '" style="--f:' +
        (LANG_COLOR[l.id] || "var(--accent)") + '">' + esc(l.name) + " " + l.repos.length + "</button>";
    }).join("");
    return all + rest;
  }

  function resultLine(list, total, state, layerOf) {
    return list.length === total
      ? "显示全部 " + total + " 个仓库"
      : "匹配 " + list.length + " / " + total + " 个仓库" +
        (state.q ? ' · 关键词「' + state.q + '」' : "") +
        (state.layer !== "all" ? " · " + layerOf[state.layer].name : "");
  }

  function dsec(title, inner) {
    return '<div class="dsec"><h4>' + title + "</h4>" + inner + "</div>";
  }

  function dcell(k, v) {
    return '<div class="dcell"><dt>' + k + "</dt><dd>" + v + "</dd></div>";
  }

  /** 详情抽屉正文（纯函数；焦点/遮挡管理在 app.js 交互层） */
  function drawerBody(p, layerOf) {
    var c = "var(--l-" + p.layer + ")";
    var lname = layerOf[p.layer] ? layerOf[p.layer].name : p.layer;

    var h = '<div class="dh" style="--c:' + c + '"><h3 id="dTitle" style="color:' + c + '">' +
      esc(p.name) + " " + badge(p) + '</h3><div class="ver">' +
      (p.artifactId ? esc(p.artifactId) : "—") +
      (p.version ? " · v" + esc(p.version) : "") + " · " + esc(lname) + "</div></div>" +
      '<p class="dtag" style="color:' + c + '">' + esc(p.tagline) + "</p>";

    if (p.summary) h += '<p class="dsum">' + esc(p.summary) + "</p>";
    if (p.purpose) h += '<p class="dpurpose">manifest 登记定位（可能含历史口径）：' + esc(p.purpose) + "</p>";
    if (p.note) h += '<div class="dnote">' + esc(p.note) + "</div>";

    var grid = dcell("仓库名", esc(p.name)) +
      dcell("构件坐标", esc(p.artifactId || "—")) +
      dcell("本地版本", p.version ? "v" + esc(p.version) : "—") +
      dcell("发布状态（登记快照）", p.published === "central" ?
        (p.maven ? "已登记 Maven Central 发布" : "已登记 npm 发布") :
        p.published === "pending" ? "待发版" :
        p.published === "meta" ? "meta（不发版）" :
        p.published === "none" ? "未登记发布" : "未登记") +
      dcell("可见性", p.private === true ? "private" : p.private === false ? "public" : "未核实") +
      dcell("分层", esc(lname)) +
      dcell("代码文件", fmt(p.codeFiles)) +
      dcell("代码体量", fmt(p.codeKB) + " KB") +
      dcell("子模块", p.modules.length + " 个") +
      dcell("Git 提交", p.commits ? fmt(p.commits) : (p.cloned ? "—" : "未 clone")) +
      dcell("最后提交", p.lastCommit || "—");
    h += dsec("元数据", '<dl class="dgrid">' + grid + "</dl>");

    if (p.modules.length) {
      var shown = p.modules.slice(0, 22);
      h += dsec("模块结构（" + p.modules.length + "）",
        '<div class="mods">' + shown.map(function (m) {
          return '<span class="mod">' + esc(m) + "</span>";
        }).join("") +
        (p.modules.length > shown.length
          ? '<span class="mmore">+' + (p.modules.length - shown.length) + " 更多</span>" : "") +
        "</div>");
    }

    var langs = p.languages || {};
    var keys = Object.keys(langs);
    if (keys.length) {
      var tot = keys.reduce(function (a, k) { return a + langs[k]; }, 0) || 1;
      var bar = keys.map(function (k) {
        return '<i style="width:' + (langs[k] / tot * 100) + '%;background:' +
          (LANG_COLOR[k] || "#66738c") + '"></i>';
      }).join("");
      var legend = keys.slice(0, 6).map(function (k) {
        return '<span><u style="background:' + (LANG_COLOR[k] || "#66738c") + '"></u>' +
          esc(k) + " " + fmt(langs[k]) + "</span>";
      }).join("");
      h += dsec("语言分布", '<div class="langs-bar">' + bar + "</div>" +
        '<div class="langs-legend">' + legend + "</div>");
    }

    var pills = [];
    if (p.docs && p.docs.length) pills.push("文档目录 " + p.docs.join(" / "));
    if (p.frontend && p.frontend.length) pills.push("前端 " + p.frontend.join(" / "));
    if (p.docker) pills.push("含 docker 编排");
    if (p.readmeFile) pills.push("README " + p.readmeFile);
    if (p.language) pills.push("manifest 语言 " + p.language);
    if (pills.length) {
      h += dsec("仓库特征", '<div class="pill-row">' + pills.map(function (x) {
        return '<span class="pill">' + esc(x) + "</span>";
      }).join("") + "</div>");
    }

    if (p.remote) {
      h += dsec("链接", '<div class="dlinks"><a href="' + esc(p.remote) +
        '" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>' +
        (p.artifactId
          ? '<a href="https://central.sonatype.com/artifact/' + esc(p.artifactId) +
            '" target="_blank" rel="noopener noreferrer">Maven Central ↗</a>'
          : "") + "</div>");
    }
    return h;
  }

  function stack(langs) {
    var max = Math.max.apply(null, langs.map(function (l) { return l.count; }));
    return langs.map(function (l, i) {
      return '<div class="srow"><span class="srow-name">' + esc(l.name) + "</span>" +
        '<span class="srow-bar"><i style="width:' + Math.round(l.count / max * 100) +
        '%;animation-delay:' + (i * 70) + 'ms"></i></span>' +
        '<span class="srow-n">' + fmt(l.count) + " 文件</span></div>";
    }).join("");
  }

  function about(D) {
    var html = "<p>" + esc(D.org.desc) + "</p><p>" +
      esc(D.org.tagline) + "。组织当前登记 <strong>" + D.stats.repos +
      "</strong> 个仓库，本机已 clone <strong>" + D.stats.cloned +
      "</strong> 个，累计 <strong>" + fmt(D.stats.codeFiles) + "</strong> 个代码文件、" +
      "<strong>" + fmt(D.stats.commits) + "</strong> 次提交。分层是按职责维护的展示分组，不等于部署拓扑。</p>" +
      '<p>本地版本取自各仓 pom；可见性、发布状态与登记定位沿用 manifest，未在生成时访问远端核验。' +
      "跨仓依赖取自已有 maven-inventory 快照（" + esc(D.inventoryGenerated || "日期未记录") +
      "），按当前有效仓集合统计，并非本次重新扫描。</p>";
    return html;
  }

  window.ZRENDER = {
    badge: badge,
    card: card,
    heroStats: heroStats,
    layers: layers,
    depFans: depFans,
    zeroDep: zeroDep,
    filters: filters,
    resultLine: resultLine,
    drawerBody: drawerBody,
    stack: stack,
    about: about
  };
})();
