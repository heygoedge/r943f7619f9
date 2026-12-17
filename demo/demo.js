const $ = (s) => document.querySelector(s),
  screenEl = $("#screen"),
  overlay = $("#overlay"),
  detail = $("#detail"),
  frame = $("iframe"),
  tab = $(".tabbar");
const pages = ["profile", "home", "report", "card", "unlock"];
let current = "",
  seen = false,
  previous = "profile";
const arrow =
  '<svg class="arrow" viewBox="0 0 24 24" width="18" height="18"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const diamond =
  '<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor"><path d="M10 0C11.8 7.6 12.4 8.2 20 10 12.4 11.8 11.8 12.4 10 20 8.2 12.4 7.6 11.8 0 10 7.6 8.2 8.2 7.6 10 0Z"/></svg>';
const rows = (items) =>
  items
    .map(
      ([label, num, unit]) =>
        `<div><span>${label}</span><div class="nums">${num}<small>${unit}</small></div></div>`,
    )
    .join("");
function snowCard(report = false) {
  return `<button class="snow" data-to="${!seen && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "unlock" : "card"}" aria-label="${report ? "查看新解锁的雪卡" : "我的雪卡"}，蓝天雪脊">
 <span class="copy"><span class="tag">${diamond}${report ? "新解锁的雪卡" : "我的雪卡"}${!seen && !report ? "<i></i>" : ""}</span>
 <strong>蓝天雪脊</strong><span class="subline">${report ? "单日滑行 10 趟" : "高山系列 · No.002"}</span>
 <span class="open">${!seen ? "打开雪卡" : "查看雪卡"}${arrow}</span></span>
 <span class="fan"><img class="rear" src="demo/reverse.webp" alt=""><img class="face" src="assets/preview.webp" alt="Jason 单板滑雪闪卡"><span class="shine"></span></span>
 </button>`;
}
function profile() {
  const scores = [
    ["流畅度", 140],
    ["施压", 121],
    ["相似度", 110],
    ["时机", 128],
  ];
  return `<div class="mine-body">
 <div class="settings"><button class="circle-btn" data-panel="设置" aria-label="设置"><img src="demo/icon-profile-settings.svg" width="23" alt=""></button></div>
 <button class="person" data-panel="个人资料"><span class="avatar"></span><span><strong>Jason ${arrow}</strong><span class="stance">右脚前</span></span></button>
 <div class="stats">${rows([
   ["总雪日", 2, "天"],
   ["全部雪场", 1, "个"],
   ["在雪总时长", 7.4, "h"],
   ["总滑行趟数", 31, "趟"],
 ])}</div>
 <button class="pro card" data-panel="HeyGo Pro"><span class="pro-row"><img src="demo/pro_card_title.svg" alt="HeyGo Pro"><span>2027年4月28日 到期</span></span><span class="pro-link">查看 Pro ${arrow}</span></button>
 ${snowCard()}
 <button class="iq card" data-panel="历史最高 HEYGO IQ"><span class="iq-cap">历史最高 HEYGO IQ ${arrow}</span><span class="big nums">128<small> / 200</small></span>
 <span class="score-grid">${scores.map(([n, v]) => `<span class="score"><span>${n}</span><span class="nums">${v}<small> / 200</small></span><span class="rail"><i style="width:${v / 2}%"></i></span></span>`).join("")}</span></button>
 <div class="personal-bests">${[
   ["最高速度", "42", "km/h"],
   ["最大刃角", "50°", ""],
 ]
   .map(
     ([n, v, u]) =>
       `<div class="record card"><span>${n}</span><strong class="nums">${v}<small>${u}</small></strong></div>`,
   )
   .join("")}</div>
 <button class="linkrow card" data-to="report">雪日报告<span>12 月 17 日 ${arrow}</span></button>
 <p class="footnote">HeyGo 交互演示 · 示例数据</p></div>`;
}
function summary() {
  return `<div class="summary card"><div class="mount"><span>2026 年 12 月 17 日</span><strong>云顶滑雪公园</strong></div>
 <div class="stats">${rows([
   ["滑行趟数", 10, "趟"],
   ["滑行距离", 12.6, "km"],
   ["在雪时长", 2.5, "h"],
 ])}</div></div>`;
}
function report() {
  return `<div class="page"><div class="topnav"><button class="circle-btn" aria-label="返回" data-to="${history.state?.reportFrom || "home"}">${arrow}</button>雪日报告</div>
 ${summary()}<h2>今日成就</h2>${snowCard(true)}
 <section class="turns card"><strong>滑行记录</strong><span>10 趟</span>${[10, 9, 8].map((n, i) => `<div><b>第 ${n} 趟</b><span>${["14:35", "14:20", "14:06"][i]}</span><strong>${["1.4", "1.2", "1.3"][i]} km</strong></div>`).join("")}<button data-panel="全部滑行">查看全部滑行 ${arrow}</button></section>
 <button class="linkrow card" data-to="profile">我的雪卡<span>去「我的」查看 ${arrow}</span></button><p class="footnote">示例雪日 · 解锁条件仅用于演示</p></div>`;
}
function home() {
  return `<div class="page"><div class="welcome"><img src="demo/login-logo.svg" width="92" alt="HeyGo"><span>26 / 27 雪季</span></div><h1>下午好，Jason</h1><h2>最近滑行</h2>
 <button class="daylink card" data-to="report">${summary()}<span class="linkrow"><span>${diamond} 解锁 1 张雪卡</span>查看雪日报告 ${arrow}</span></button>
 <h2>雪季回顾</h2><div class="stats card season">${rows([
   ["雪日", 2, "天"],
   ["滑行趟数", 31, "趟"],
   ["在雪时长", 7.4, "h"],
 ])}</div>
 <button class="linkrow card" data-to="profile">我的雪卡<span>已收藏 1 张 ${arrow}</span></button></div>`;
}
function panel(name) {
  const paragraphs = {
    设置: "这是 HeyGo 雪卡演示。数据仅作示例，编辑内容只在当前页面保留。",
    个人资料: "Jason · 单板滑雪 · 右脚前",
    "HeyGo Pro": "演示会员有效期至 2027 年 4 月 28 日。",
    "历史最高 HEYGO IQ": "历史最高 128 分。四个维度分别显示各自的历史最高分。",
    Go: "今天的滑行已结束。去雪日报告，看看第 10 趟解锁的纪念卡。",
  };
  const all = name === "全部滑行";
  overlay.innerHTML = `<div class="veil"><section class="panel" role="dialog" aria-modal="true" aria-label="${name}"><div class="handle"></div><div class="panel-head"><div class="panel-heading"><h2>${name}</h2><button aria-label="关闭" data-dismiss><span>×</span></button></div></div>
 <div class="panel-body">${all ? [1.4, 1.2, 1.3, 1.1, 1.4, 1.2, 1.2, 1.3, 1.4, 1.1].map((d, i) => `<div class="run">第 ${10 - i} 趟<b>${d} km</b></div>`).join("") : `<p>${paragraphs[name]}</p>`}
 <button class="primary" data-to="report">查看雪日报告</button></div></section></div>`;
  $(".panel-heading button").focus({ preventScroll: true });
}
const movie = $("#movie"),
  cinema = $("#premiere"),
  sound = $("#sound"),
  play = $("#startFilm");
let wantSound = true,
  run = 0;
function adjustSound(on) {
  movie.muted = !on;
  sound.setAttribute("aria-label", on ? "关闭声音" : "打开声音");
  sound.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/>' +
    (on
      ? '<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>'
      : '<path d="m16 9 6 6m0-6-6 6"/>') +
    "</svg>";
}
async function startMovie(soundOn) {
  const seq = ++run;
  play.hidden = true;
  movie.currentTime = 0;
  adjustSound(soundOn);
  try {
    await movie.play();
  } catch {
    if (seq !== run) return;
    adjustSound(false);
    try {
      await movie.play();
    } catch {
      if (seq === run) play.hidden = false;
    }
  }
}
function finishMovie() {
  if (current !== "unlock") return;
  history.replaceState(history.state, "", "#card");
  route();
}
movie.addEventListener("ended", finishMovie);
movie.addEventListener("error", finishMovie);
$("#skip").onclick = finishMovie;
sound.onclick = () => {
  wantSound = movie.muted;
  adjustSound(wantSound);
  if (movie.paused) movie.play().catch(() => (play.hidden = false));
};
play.onclick = () => startMovie(wantSound);
function mountCard() {
  if (!frame.hasAttribute("src")) {
    frame.remove();
    frame.src = "card.html?v=5";
    detail.appendChild(frame);
  }
}
function route() {
  const hash = location.hash.slice(1),
    next = pages.includes(hash) ? hash : "profile";
  overlay.innerHTML = "";
  if (current === "card" && next !== "card")
    frame.contentWindow?.postMessage("pause-card", location.origin);
  if (current === "unlock" && next !== "unlock") {
    run++;
    movie.pause();
  }
  const isFilm = next === "unlock",
    isCard = next === "card";
  cinema.hidden = !isFilm;
  detail.hidden = !isCard;
  screenEl.inert = isFilm || isCard;
  tab.hidden = isFilm || isCard || next === "report";
  const from = current;
  current = next;
  if (isCard || isFilm) {
    if (from && from !== "card" && from !== "unlock") previous = from;
    seen = true;
    if (isFilm) {
      movie.poster = "demo/unlock.jpg";
      startMovie(wantSound && navigator.userActivation?.isActive);
      mountCard();
    } else if (!frame.hasAttribute("src")) mountCard();
    else frame.contentWindow.postMessage("open-card", location.origin);
  } else {
    screenEl.innerHTML = { profile, home, report }[next]();
    screenEl.scrollTop = 0;
  }
  $("#device").dataset.screen = next;
  document
    .querySelectorAll("[data-to]")
    .forEach((b) => b.toggleAttribute("data-active", b.dataset.to === next));
  document
    .querySelectorAll(".tabbar button")
    .forEach((b) =>
      b.setAttribute("aria-current", b.dataset.to === next ? "page" : "false"),
    );
}
function go(name) {
  overlay.innerHTML = "";
  if (name === "go") return panel("Go");
  if (name === "unlock" && current === "unlock") {
    startMovie(wantSound);
    return;
  }
  if (name === current) {
    screenEl.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (current === "card" || current === "unlock") {
    history.replaceState(
      name === "unlock" || name === "card" ? history.state : null,
      "",
      "#" + name,
    );
    route();
  } else if (name === "report") {
    history.pushState({ reportFrom: current }, "", "#report");
    route();
  } else if (name === "card" || name === "unlock") {
    history.pushState({ origin: current }, "", "#" + name);
    route();
  } else location.hash = name;
}
function back() {
  if (history.state?.origin) history.back();
  else go(previous);
}
window.addEventListener("message", (e) => {
  if (
    e.origin === location.origin &&
    e.source === frame.contentWindow &&
    e.data === "heygo-replay"
  )
    go("unlock");
  if (
    e.origin === location.origin &&
    e.source === frame.contentWindow &&
    e.data === "heygo-back"
  )
    back();
});
window.addEventListener("popstate", route);
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b?.dataset.to) go(b.dataset.to);
  else if (b?.dataset.panel) panel(b.dataset.panel);
  else if (
    b?.hasAttribute("data-dismiss") ||
    e.target.classList.contains("veil")
  )
    overlay.innerHTML = "";
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (current === "unlock") finishMovie();
    else if (current === "card") back();
    else overlay.innerHTML = "";
  }
});
route();
function fit() {
  document.documentElement.style.setProperty(
    "--zoom",
    Math.min(1, Math.max(0.48, (innerHeight - 60) / 898)),
  );
}
fit();
window.addEventListener("resize", fit);
