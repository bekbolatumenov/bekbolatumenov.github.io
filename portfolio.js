"use strict";

const byId = id => document.getElementById(id);
const all = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const params = new URLSearchParams(location.search);
const saved = key => { try { return localStorage.getItem(key); } catch { return null; } };
function remember(key, value) {
  try { localStorage.setItem("portfolio_" + key, value); } catch {}
  if (key === "lang" || params.has(key)) {
    params.set(key, value);
    history.replaceState(null, "", "?" + params + location.hash);
  }
}
let russian = (params.get("lang") || saved("portfolio_lang")) === "ru";
const choose = (en, ru) => russian ? ru : en;

const navigation = byId("nav");
const menu = byId("menu");
const cv = document.querySelector(".cv");
function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("open", open);
  if (open) navigation.querySelector("a").focus({preventScroll:true});
}
menu.onclick = () => showMenu(!navigation.classList.contains("open"));
document.addEventListener("click", e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener("focusin", e => {
  if (!menu.contains(e.target) && !navigation.contains(e.target)) showMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (navigation.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});
const theme = byId("themeToggle");
function updateTheme() {
  theme.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
}
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "paper" : "dark";
  remember("theme", root.dataset.theme);
  updateTheme();
};
updateTheme();

const message = document.querySelector(".copy-note");
let messageTimer;
byId("copyEmailBtn").onclick = async () => {
  clearTimeout(messageTimer);
  const email = document.querySelector(".address a");
  try {
    await navigator.clipboard.writeText(email.textContent);
    message.textContent = choose("Email copied", "Адрес скопирован");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    message.textContent = choose("Select Copy to copy the address", "Скопируйте выделенный адрес");
  }
  messageTimer = setTimeout(() => { message.textContent = ""; }, 4200);
};

// A comparison always has one cohort definition, one time horizon and one unit.
const studies = {
  subscriptions: {
    sample: ["35,887 providers", "35 887 специалистов"],
    question: ["Should auto-renewal be opt-in?", "Стоит ли отключить автопродление по умолчанию?"],
    method: ["I analyzed an A/B test of the default subscription setting. More people bought a plan in the first 30 days when auto-renewal was off. We followed the same groups for 90 days to account for repeat purchases.", "Я проанализировал A/B-тест с разными настройками подписки. За первые 30 дней тариф купило больше людей в группе без автопродления. Чтобы учесть повторные оплаты, мы сравнили те же группы через 90 дней."],
    decision: ["We kept auto-renewal on by default. The initial lift in purchases came with a 6.6% drop in 90-day revenue per user.", "Оставили автопродление включённым. Несмотря на рост первых покупок, выручка от тарифов на участника за 90 дней снизилась на 6,6%."],
    labels: [["On by default", "Включено по умолчанию"], ["Opt-in", "Вручную"]],
    metrics: [
      { tab: ["30 days", "30 дней"], title: ["Purchase conversion", "Конверсия в покупку"], values: [23.70,25.12], unit: "%", digits: 2,
        note: ["+1.42 percentage points with auto-renewal off", "+1,42 п. п. при отключении автопродления"] },
      { tab: ["90 days", "90 дней"], title: ["Subscription revenue per user", "Выручка от тарифов на участника"], values: [100,93.4], digits: 1,
        note: ["Index, control = 100. Revenue per user fell 6.6% (p = 0.037).", "Индекс, контроль = 100. Выручка на участника ниже на 6,6% (p = 0,037)."] }
    ]
  },
  pricing: {
    sample: ["5 fixed prices + dynamic control", "5 фиксированных цен и контроль"],
    question: ["Could one fixed price attract more paying providers?", "Станет ли больше платящих специалистов при фиксированной цене?"],
    method: ["My first idea was to charge extra after three service categories. After modeling the revenue, I dropped the surcharge. I used the distribution of past prices to pick five fixed amounts and designed a test against dynamic pricing.", "Сначала я хотел брать доплату за каждую категорию сверх трёх. Просчитал выручку и отказался от доплаты. По распределению прежних цен выбрал пять фиксированных сумм и спроектировал тест с динамической ценой в контроле."],
    decision: ["Revenue per user was similar across the five fixed prices. The lowest attracted the most paying providers. I waited for second purchases before recommending it to the CPO. We decided to roll it out together.", "При сопоставимом ARPU среди фиксированных тарифов самая низкая цена привлекла больше всего платящих специалистов. Я дождался повторных оплат, показал результаты команде и рекомендовал этот вариант CPO. Решение о запуске приняли вместе."],
    labels: [["Dynamic pricing", "Динамическая цена"], ["Lowest fixed price", "Минимальная цена"]],
    metrics: [
      {tab:["Conversion","Конверсия"],title:["14-day purchase conversion","Конверсия в покупку за 14 дней"],values:[5.1,9.9],digits:1,unit:"%",
        note:["+4.8 percentage points for weekly and monthly plans","+4,8 п. п. для недельных и месячных тарифов"]},
      {tab:["ARPU","ARPU"],title:["Revenue per user","Выручка на участника"],values:[100,164],digits:0,
        note:["Index, control = 100. Revenue per user from these plans rose 64%.","Индекс, контроль = 100. Выручка от этих тарифов на участника выросла на 64%."]}
    ]
  },
  matching: {
    sample:["Historical data · Pre-launch","Проверка до запуска"],
    question:["Whose replies should the customer see first?","Какие три отклика показать клиенту?"],
    method:["A customer can receive 15 replies to a job request. I proposed an AI assistant to shortlist three providers. I studied past bookings and tested different weights for the job description, experience and customer reviews.","Клиент может получить 15 откликов на заявку. Я предложил ИИ-помощника, который покажет трёх кандидатов. На прошлых заказах проверял разные сочетания весов для соответствия заявке, опыта и отзывов."],
    decision:["I checked how often the person actually hired appeared in the top three. The team added the feature to the roadmap. We still need a live test to measure any effect on bookings.","Я проверял, как часто в тройку попадал специалист, которого в итоге выбрал клиент. Команда включила функцию в план разработки. Влияние на заказы сможем измерить после запуска."],
    labels:[["First three replies","Первые три отклика"],["Ranked shortlist","По рекомендациям"]],
    metrics:[
      {tab:["Top three","Топ-3"],title:["Chosen provider in the top three","Выбранный специалист в тройке"],values:[44.55,50.71],scale:100,digits:2,unit:"%",
        note:["+6.16 percentage points on past requests.","+6,16 п. п. на исторических данных."]}
    ]
  },
  payments: {
    sample: ["Payment reconciliation", "Сверка транзакций"],
    question: ["Was the jump in marketplace volume real?", "Откуда взялся скачок оборота?"],
    method: ["The dashboard showed a 29% increase in gross merchandise value (GMV). I traced unusual payments back to individual transactions and recalculated growth without them.", "На дашборде оборот маркетплейса (GMV) вырос на 29%. Я проверил отдельные транзакции, нашёл аномальные платежи и пересчитал рост без них."],
    decision: ["The revised estimate was about 1%. I proposed ten monitoring rules to flag similar patterns in future reports.", "После сверки рост составил около 1%. Я предложил десять правил мониторинга, чтобы выявлять такие случаи в следующих отчётах."],
    labels: [["Previous period","Прошлый период"],["Current period","Текущий период"]],
    metrics: [
      {tab:["Reported","До сверки"],title:["Reported GMV","Оборот до сверки"],values:[100,129],digits:0,scale:129,
        note:["Index, previous period = 100. Reported growth was 29%.","Индекс, прошлый период = 100. Рост на 29%."]},
      {tab:["Adjusted","После сверки"],title:["GMV excluding unusual payments","Оборот без аномальных платежей"],values:[100,101],digits:0,scale:129,
        note:["Index, previous period = 100. Estimated growth was about 1%.","Индекс, прошлый период = 100. Рост примерно на 1%."]}
    ]
  }
};
const fmt = (val, digits) => val.toLocaleString(choose("en-US","ru-RU"), {minimumFractionDigits: digits,maximumFractionDigits: digits});
function renderChart(panel, i) {
  const {metrics, labels} = studies[panel.dataset.report];
  panel.dataset.metric = i;
  const m = metrics[i];
  panel.querySelectorAll(".steps button").forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
  panel.querySelector(".measure").textContent = choose(...m.title);
  panel.querySelector(".bars").replaceChildren(...m.values.map((value,j) => {
    const row = document.createElement("div");
    const label = document.createElement("span");
    const number = document.createElement("b");
    const bar = document.createElement("i");
    label.textContent = choose(...labels[j]);
    number.textContent = fmt(value,m.digits) + (m.unit || "");
    bar.style.setProperty("--v", (value/(m.scale || Math.max(...m.values)))*100+"%");
    row.append(label,number,bar);
    return row;
  }));
  panel.querySelector(".comparison").textContent = choose(...m.note);
}
function renderStudy(panel, index = 0) {
  const info = studies[panel.dataset.report];
  for (const key of ["sample","question","method","decision"]) panel.querySelector("." + key).textContent = choose(...info[key]);
  panel.querySelector(".steps").hidden=info.metrics.length<2;
  panel.querySelector(".steps").replaceChildren(...info.metrics.map((m,i) => {
    const button=document.createElement("button");
    button.textContent=choose(...m.tab);
    button.onclick=()=>renderChart(panel, i);
    return button;
  }));
  renderChart(panel, index);
}

function showStudy(name) {
  const panel = byId("related");
  panel.dataset.report = name;
  all("[data-study]").forEach(b => b.setAttribute("aria-pressed", String(name === b.dataset.study)));
  renderStudy(panel);
}

function setFragment(name) {
  history.replaceState(null, "", location.pathname + location.search + (name ? "#" + name : ""));
}
all("[data-study]").forEach(button => {
  button.onclick=()=>{
    showStudy(button.dataset.study);
    setFragment(button.dataset.study);
  };
});

// Preserve direct links when a reader opens or closes a case with the keyboard.
all(".case").forEach(panel => {
  panel.querySelector("summary").addEventListener("click", () => {
    setFragment(panel.open ? "" : panel.id === "experiments" ? byId("related").dataset.report : panel.id);
  });
});
function deepLink() {
  const name = location.hash.slice(1);
  const isRelated = all("[data-study]").some(button => button.dataset.study === name);
  if (isRelated) showStudy(name);
  const panel = byId(isRelated || name === "study" ? "experiments" : name);
  if (panel && panel.matches(".case")) {
    panel.open = true;
    panel.scrollIntoView({behavior:"instant", block:"start"});
  } else if (name === "repositories" || name === "architecture") {
    setFragment("work");
    byId("work").scrollIntoView({behavior:"instant"});
  }
}
window.addEventListener("hashchange",deepLink);

const textPairs = all("[data-ru]").map(el=>[el,el.textContent,el.dataset.ru]);
const ariaPairs = all("[data-label-ru]").map(el=>[el,el.getAttribute("aria-label"),el.dataset.labelRu]);
const englishTitle=document.title;
function translate() {
  root.lang = choose("en","ru");
  document.title=choose(englishTitle,"Бекболат Уменов — Продуктовый аналитик данных | ИИ-решения и продукты на основе данных");
  textPairs.forEach(([el,en,ru])=>{el.textContent=choose(en,ru);});
  ariaPairs.forEach(([el,en,ru])=>el.setAttribute("aria-label",choose(en,ru)));
  const langButton=byId("language");
  langButton.textContent=choose("RU","EN");
  langButton.lang=choose("ru","en");
  langButton.setAttribute("aria-label",choose("Переключить на русский","Switch to English"));
  const currentCV = document.querySelector('.downloads [hreflang="' + root.lang + '"]');
  cv.href = currentCV.href;
  cv.hreflang = root.lang;
  all("[data-report]").forEach(panel => renderStudy(panel, Number(panel.dataset.metric || 0)));
  message.textContent="";
}
byId("language").onclick=()=>{
  russian=!russian;
  remember("lang",choose("en","ru"));
  translate();
};
translate();
deepLink();
