
/* =====================================
   CONFIGURAÇÕES E DADOS
===================================== */

const STORAGE_KEY = "meuRastreadorHabitosCompleto";

const STUDY_GOAL_DAILY = 270;
const WATER_GOAL = 2000;
const RESUME_GOAL = 10;

const dailyList = [
  "🛀 Banho Matinal",
  "🧼 Limpeza do Rosto (Manhã)",
  "🗑️ Tirar o Lixo",
  "🍽️ Lavar a louça",
  "🧹 Organizar a casa",
  "🚶 Caminhar",
  "🥗 Refeição Saudável",
  "🧼 Limpeza do Rosto (Noite)"
];

const languages = [
  {id:"spanish",name:"Espanhol",goal:360,icon:"🇪🇸"},
  {id:"english",name:"Inglês",goal:180,icon:"🇬🇧"},
  {id:"italian",name:"Italiano",goal:180,icon:"🇮🇹"},
  {id:"japanese",name:"Japonês",goal:270,icon:"🇯🇵"},
  {id:"french",name:"Francês",goal:180,icon:"🇫🇷"},
  {id:"technology",name:"Tecnologia",goal:180,icon:"💻"}
];

const activities = [
  {id:"reading",name:"Leitura",goal:150},
  {id:"podcast",name:"Podcasts",goal:150}
];

/* =====================================
   CARREGAMENTO DOS DADOS
===================================== */

let data = {};

try {
  const savedData = localStorage.getItem(STORAGE_KEY);
  data = savedData ? JSON.parse(savedData) : {};

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    data = {};
  }
} catch (error) {
  console.error("Erro ao carregar os dados:",error);
  data = {};
}

/* =====================================
   DATAS E ARMAZENAMENTO
===================================== */

function localDate(date = new Date()) {
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0,10);
}

const selectedDate = document.getElementById("selectedDate");

selectedDate.value = localDate();

function getDate() {
  return selectedDate.value || localDate();
}

function getDay(date = getDate()) {
  if (!data[date] || typeof data[date] !== "object") {
    data[date] = {
      checks:{},
      times:{},
      resumes:0,
      water:0
    };
  }

  const day = data[date];

  if (!day.checks || typeof day.checks !== "object") {
    day.checks = {};
  }

  if (!day.times || typeof day.times !== "object") {
    day.times = {};
  }

  if (!Number.isFinite(day.resumes)) {
    day.resumes = 0;
  }

  if (!Number.isFinite(day.water)) {
    day.water = 0;
  }

  return day;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
  } catch (error) {
    alert("Não foi possível salvar os dados no navegador.");
    console.error(error);
  }
}

/* =====================================
   SEMANA: SEGUNDA A DOMINGO
===================================== */

function weekDates(dateString) {
  const date = new Date(dateString + "T12:00:00");
  const day = date.getDay();
  const monday = new Date(date);

  monday.setDate(
    date.getDate() - (day === 0 ? 6 : day - 1)
  );

  return Array.from({length:7},(_,i) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + i);

    return localDate(current);
  });
}

function weeklyTotal(id) {
  return weekDates(getDate()).reduce((sum,date) => {
    return sum + (data[date]?.times?.[id] || 0);
  },0);
}

function formatTime(minutes) {
  const value = Math.max(0,Math.floor(minutes || 0));
  const hours = Math.floor(value / 60);
  const mins = value % 60;

  if (!hours) return mins + " min";
  if (!mins) return hours + "h";

  return hours + "h" + String(mins).padStart(2,"0");
}

/* =====================================
   HÁBITOS DIÁRIOS
===================================== */

function renderDaily() {
  const day = getDay();

  document.getElementById("dailyHabits").innerHTML =
    dailyList.map((habit,index) => {
      const id = "habit" + index;

      return `
        <div class="mini-card habit-card">
          <label>
            <input
              type="checkbox"
              ${day.checks[id] ? "checked" : ""}
              onchange="toggleHabit('${id}',this.checked)"
            >

            ${habit}
          </label>

          <small>☀ Diário</small>
        </div>
      `;
    }).join("");

  renderOverview();
}

/* MARCAR E DESMARCAR HÁBITOS */

function toggleHabit(id,checked) {
  const day = getDay();

  day.checks[id] = checked;

  save();
  renderAll();
}

/* =====================================
   CONTROLE DE ÁGUA
===================================== */

function renderWater() {
  const water = getDay().water || 0;

  const percent = Math.min(
    100,
    water / WATER_GOAL * 100
  );

  const remaining = Math.max(
    0,
    WATER_GOAL - water
  );

  document.getElementById("waterTotal").textContent =
    water.toLocaleString("pt-BR") + " mL / 2.030 mL";

  document.getElementById("waterProgress").style.width =
    percent + "%";

  document.getElementById("waterPercent").textContent =
    Math.round(percent) + "% concluídos";

  document.getElementById("waterMessage").textContent =
    water >= WATER_GOAL
      ? "Meta diária alcançada! Parabéns! 🎉"
      : "Faltam " +
        remaining.toLocaleString("pt-BR") +
        " mL para alcançar sua meta.";
}

/* ADICIONAR ÁGUA */

function addWater() {
  const input = document.getElementById("waterInput");
  const value = Number(input.value);

  if (
    input.value.trim() === "" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    !Number.isInteger(value)
  ) {
    alert("Digite uma quantidade válida em mL.");
    return;
  }

  const day = getDay();

  day.water = (day.water || 0) + value;

  input.value = "";

  save();
  renderAll();
}

/* =====================================
   VISÃO GERAL DO DIA
===================================== */

function renderOverview() {
  const day = getDay();

  const regularHabits = dailyList.filter((_,index) => {
    return !!day.checks["habit" + index];
  }).length;

  // Água conta como atividade independente.
  const waterCompleted =
    day.water >= WATER_GOAL ? 1 : 0;

  // Estudos: cada área conta como uma atividade.
  const studyCompleted = languages.filter(lang => {
    return (day.times[lang.id] || 0) > 0;
  }).length;

  const readingCompleted =
    day.times.reading > 0 ? 1 : 0;

  const podcastCompleted =
    day.times.podcast > 0 ? 1 : 0;

  const resumeCompleted =
    day.resumes >= RESUME_GOAL ? 1 : 0;

  const total =
    dailyList.length +
    1 +
    languages.length +
    activities.length +
    1;

  const completed =
    regularHabits +
    waterCompleted +
    studyCompleted +
    readingCompleted +
    podcastCompleted +
    resumeCompleted;

  const percent = Math.round(completed / total * 100);

  document.getElementById("dailyPercent").textContent =
    percent + "%";

  document.getElementById("dailyProgress").style.width =
    percent + "%";

  document.getElementById("completedCount").textContent =
    completed + " atividades concluídas";

  document.getElementById("totalCount").textContent =
    total + " atividades";
}

/* =====================================
   ESTUDOS
===================================== */

function dailyStudyTotal(date = getDate()) {
  const times = data[date]?.times || {};

  return languages.reduce((sum,lang) => {
    return sum + (times[lang.id] || 0);
  },0);
}

function renderLanguages() {
  const day = getDay();

  document.getElementById("languages").innerHTML =
    languages.map(lang => {
      const todayMinutes = day.times[lang.id] || 0;
      const total = weeklyTotal(lang.id);

      const percent = Math.min(
        100,
        total / lang.goal * 100
      );

      return `
        <div class="mini-card study-card">

          <div>
            <div style="font-size:23px">${lang.icon}</div>

            <h3>${lang.name}</h3>

            <small>
              Meta: ${formatTime(lang.goal)}/semana
            </small>
          </div>

          <div class="time-row">
            <input
              type="number"
              min="1"
              step="1"
              id="input-${lang.id}"
            >

            <button onclick="addLanguageTime('${lang.id}')">
              + Adicionar
            </button>
          </div>

          <div>
            <div class="progress-bg">
              <div class="progress"
                style="width:${percent}%">
              </div>
            </div>

            <div class="progress-info">
              <span>${formatTime(total)}</span>
              <span>${Math.round(percent)}%</span>
            </div>

            <small>Hoje: ${formatTime(todayMinutes)}</small>
          </div>

        </div>
      `;
    }).join("");

  renderStudyDaily();
}

function renderStudyDaily() {
  const total = dailyStudyTotal();

  const percent = Math.min(
    100,
    total / STUDY_GOAL_DAILY * 100
  );

  const remaining = Math.max(
    0,
    STUDY_GOAL_DAILY - total
  );

  document.getElementById("studyDailyTotal").textContent =
    formatTime(total) + " estudados hoje";

  document.getElementById("studyDailyProgress").style.width =
    percent + "%";

  document.getElementById("studyDailyRemaining").textContent =
    remaining === 0
      ? "Meta diária concluída! 🎉"
      : "Faltam " + formatTime(remaining);
}

function addLanguageTime(id) {
  const lang = languages.find(item => item.id === id);

  if (!lang) return;

  const input = document.getElementById("input-" + id);
  const value = Number(input.value);

  if (
    input.value.trim() === "" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    !Number.isInteger(value)
  ) {
    alert("Digite uma quantidade válida de minutos.");
    return;
  }

  const day = getDay();

  day.times[id] = (day.times[id] || 0) + value;

  save();
  renderAll();
}


// =====================================
// LEITURA E PODCASTS
// =====================================

function addTime(id) {
  if (!["reading","podcast"].includes(id)) return;

  const input = document.getElementById(
    id === "reading" ? "readingTime" : "podcastTime"
  );

  const value = Number(input.value);

  if (
    input.value.trim() === "" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    !Number.isInteger(value)
  ) {
    alert("Digite uma quantidade válida de minutos.");
    return;
  }

  const day = getDay();

  day.times[id] = (day.times[id] || 0) + value;

  input.value = "";

  save();
  renderAll();
}

function renderActivities() {
  activities.forEach(activity => {
    const total = weeklyTotal(activity.id);

    const percent = Math.min(
      100,
      total / activity.goal * 100
    );

    document.getElementById(
      activity.id + "Total"
    ).textContent = formatTime(total) + " na semana";

    document.getElementById(
      activity.id + "Progress"
    ).style.width = percent + "%";
  });
}

// =====================================
// CURRÍCULOS
// =====================================

function addResume() {
  const day = getDay();

  if (day.resumes >= RESUME_GOAL) {
    alert("Você atingiu sua meta de 10 currículos hoje! 🎉");
    return;
  }

  day.resumes++;

  save();
  renderAll();
}

function removeResume() {
  const day = getDay();

  if (day.resumes <= 0) return;

  day.resumes--;

  save();
  renderAll();
}

function renderResumes() {
  const count = getDay().resumes || 0;

  document.getElementById("resumeCount").textContent =
    count + " / 10";

  document.getElementById("resumeProgress").style.width =
    Math.min(100,count * 10) + "%";

  document.getElementById("resumeMessage").textContent =
    count >= RESUME_GOAL
      ? "Meta diária concluída! Parabéns! 🎉"
      : "Faltam " + (RESUME_GOAL - count) + " currículos.";
}

// =====================================
// RESUMO SEMANAL
// =====================================

function renderSummary() {
  renderActivities();
}


// =====================================
// RESUMO MENSAL
// =====================================

function getMonthDates() {
  const date = new Date(getDate() + "T12:00:00");

  const year = date.getFullYear();
  const month = date.getMonth();

  const lastDay = new Date(year,month + 1,0).getDate();

  return Array.from({length:lastDay},(_,index) => {
    return localDate(
      new Date(year,month,index + 1,12)
    );
  });
}

function renderMonthlySummary() {
  const dates = getMonthDates();

  const activeDays = dates.filter(date => {
    return isActiveDay(date);
  }).length;

  const percentage = Math.round(
    activeDays / dates.length * 100
  );

  document.getElementById("monthlyPercent").textContent =
    percentage + "%";

  document.getElementById("monthlyDays").textContent =
    activeDays + " de " + dates.length + " dias ativos";

  document.getElementById("monthlyProgress").style.width =
    percentage + "%";

  const monthlyStudy = languages.reduce((sum,lang) => {
    return sum + dates.reduce((daySum,date) => {
      return daySum + (data[date]?.times?.[lang.id] || 0);
    },0);
  },0);

  const monthlyReading = dates.reduce((sum,date) => {
    return sum + (data[date]?.times?.reading || 0);
  },0);

  const monthlyPodcast = dates.reduce((sum,date) => {
    return sum + (data[date]?.times?.podcast || 0);
  },0);

  const monthlyResumes = dates.reduce((sum,date) => {
    return sum + (data[date]?.resumes || 0);
  },0);

  const monthlyHabits = dates.reduce((sum,date) => {
    const day = data[date];

    if (!day) return sum;

    return sum + dailyList.filter((_,index) => {
      return !!day.checks?.["habit" + index];
    }).length;
  },0);

  const monthlyWaterDays = dates.filter(date => {
    return (data[date]?.water || 0) >= WATER_GOAL;
  }).length;

  const monthlyWater = dates.reduce((sum,date) => {
    return sum + (data[date]?.water || 0);
  },0);

  const monthlyStudyDays = dates.filter(date => {
    return dailyStudyTotal(date) >= STUDY_GOAL_DAILY;
  }).length;

  const cards = [
    {
      icon:"📚",
      title:"Tempo de estudos",
      value:formatTime(monthlyStudy),
      description:"Total de estudos no mês"
    },
    {
      icon:"🎯",
      title:"Metas de estudo",
      value:monthlyStudyDays + " dias",
      description:"Dias com 4h30 completas"
    },
    {
      icon:"☀️",
      title:"Hábitos realizados",
      value:monthlyHabits,
      description:"Hábitos diários concluídos"
    },
    {
      icon:"💧",
      title:"Água consumida",
      value:monthlyWater.toLocaleString("pt-BR") + " mL",
      description:monthlyWaterDays + " dias com meta alcançada"
    },
    {
      icon:"📖",
      title:"Leitura",
      value:formatTime(monthlyReading),
      description:"Tempo dedicado"
    },
    {
      icon:"🎧",
      title:"Podcasts",
      value:formatTime(monthlyPodcast),
      description:"Tempo escutado"
    },
    {
      icon:"💼",
      title:"Currículos",
      value:monthlyResumes,
      description:"Envios realizados"
    }
  ];

  document.getElementById("monthlySummary").innerHTML =
    cards.map(card => `
      <div class="mini-card">

        <div style="font-size:23px">${card.icon}</div>

        <h3>${card.title}</h3>

        <div style="
          font-family:Georgia,serif;
          font-size:21px;
          color:var(--green)
        ">
          ${card.value}
        </div>

        <small>${card.description}</small>

      </div>
    `).join("");
}

// =====================================
// CALENDÁRIO
// =====================================

let calendarMonth = new Date(getDate() + "T12:00:00");

const calendarCategories = [
  {
    id:"habits",
    name:"Hábitos diários",
    color:"#83a77c"
  },
  {
    id:"development",
    name:"Estudos e conhecimento",
    color:"#d2ad78"
  },
  {
    id:"water",
    name:"Consumo de água",
    color:"#76a9c8"
  },
  {
    id:"career",
    name:"Desenvolvimento profissional",
    color:"#c58eaa"
  }
];

const calendarHabits = [
  ...dailyList.map((name,index) => ({
    id:"habit" + index,
    name,
    category:"habits"
  })),

  ...languages.map(lang => ({
    id:lang.id,
    name:lang.name,
    category:"development"
  })),

  {
    id:"reading",
    name:"Leitura",
    category:"development"
  },

  {
    id:"podcast",
    name:"Podcasts",
    category:"development"
  },

  {
    id:"water",
    name:"Beber água",
    category:"water"
  },

  {
    id:"resumes",
    name:"Currículos",
    category:"career"
  }
];

// ATIVIDADES CONCLUÍDAS EM UMA DATA

function getCompletedHabits(date) {
  const day = data[date];

  if (!day) return [];

  return calendarHabits.filter(habit => {

    // Água: somente quando atingir 2 litros.
    if (habit.id === "water") {
      return (day.water || 0) >= WATER_GOAL;
    }

    // Hábitos comuns.
    if (habit.id.startsWith("habit")) {
      return !!day.checks?.[habit.id];
    }

    // Currículos.
    if (habit.id === "resumes") {
      return (day.resumes || 0) > 0;
    }

    // Estudos, leitura e podcasts.
    return (day.times?.[habit.id] || 0) > 0;
  });
}

function isActiveDay(date) {
  return getCompletedHabits(date).length > 0;
}

function getCompletedCategories(date) {
  const completed = getCompletedHabits(date);

  return calendarCategories.filter(category => {
    return completed.some(habit => {
      return habit.category === category.id;
    });
  });
}

// NAVEGAÇÃO DOS MESES

function changeMonth(amount) {
  calendarMonth = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + amount,
    1,
    12
  );

  renderCalendar();
}

// RENDERIZAÇÃO DO CALENDÁRIO

function renderCalendar() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  const firstDay = new Date(year,month,1);
  const lastDay = new Date(year,month + 1,0);

  const start = (firstDay.getDay() + 6) % 7;

  document.getElementById("calendarTitle").textContent =
    calendarMonth.toLocaleDateString("pt-BR",{
      month:"long",
      year:"numeric"
    });

  const grid = document.getElementById("calendarGrid");

  grid.innerHTML = "";

  const weekdays = [
    "SEG","TER","QUA","QUI","SEX","SÁB","DOM"
  ];

  weekdays.forEach(name => {
    grid.innerHTML += `
      <div class="calendar-weekday">${name}</div>
    `;
  });

  for (let i = 0;i < start;i++) {
    grid.innerHTML += `
      <div class="calendar-day empty"></div>
    `;
  }

  let activeDays = 0;
  const today = localDate();

  for (let number = 1;number <= lastDay.getDate();number++) {

    const date = localDate(
      new Date(year,month,number,12)
    );

    const completed = getCompletedCategories(date);

    if (completed.length > 0) activeDays++;

    const dots = completed.map(category => `
      <span
        class="day-dot"
        style="background:${category.color}"
        title="${category.name}"
      ></span>
    `).join("");

    const classes = [
      "calendar-day",
      date === getDate() ? "selected" : "",
      date === today ? "today" : ""
    ].filter(Boolean).join(" ");

    grid.innerHTML += `
      <button
        type="button"
        class="${classes}"
        onclick="selectCalendarDay('${date}')"
        aria-label="${number} de ${month + 1} de ${year}"
      >
        <span class="day-number">${number}</span>
        <div class="day-dots">${dots}</div>
      </button>
    `;
  }

  // LEGENDA

  document.getElementById("calendarLegend").innerHTML =
    calendarCategories.map(category => `
      <div class="legend-item">

        <span
          class="legend-color"
          style="background:${category.color}"
        ></span>

        ${category.name}

      </div>
    `).join("");

  const percentage = Math.round(
    activeDays / lastDay.getDate() * 100
  );

  document.getElementById("monthProgress").style.width =
    percentage + "%";

  document.getElementById("monthStats").textContent =
    activeDays + " de " + lastDay.getDate() +
    " dias com pelo menos uma atividade realizada.";

  renderSelectedDay();
}


// SELECIONAR UM DIA

function selectCalendarDay(date) {
  selectedDate.value = date;

  calendarMonth = new Date(date + "T12:00:00");

  renderAll();
}

// DETALHES DO DIA SELECIONADO

function renderSelectedDay() {
  const date = getDate();
  const completed = getCompletedHabits(date);

  const formattedDate = new Date(
    date + "T12:00:00"
  ).toLocaleDateString("pt-BR",{
    day:"2-digit",
    month:"long",
    year:"numeric"
  });

  let html = `
    <h3>Atividades de ${formattedDate}</h3>
  `;

  if (completed.length === 0) {
    html += `
      <p class="description">
        Nenhuma atividade registrada neste dia.
      </p>
    `;
  } else {

    completed.forEach(habit => {
      const day = getDay(date);

      let detail = "Concluído";

      if (habit.id === "resumes") {
        detail = day.resumes + " currículos enviados";
      } else if (habit.id === "water") {
        detail = (day.water || 0).toLocaleString("pt-BR") + " mL";
      } else if (day.times?.[habit.id]) {
        detail = formatTime(day.times[habit.id]);
      }

      const category = calendarCategories.find(
        item => item.id === habit.category
      );

      html += `
        <div style="
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:10px;
          padding:11px 0;
          border-bottom:1px solid var(--border);
        ">

          <span style="
            display:flex;
            align-items:center;
            gap:8px;
            font-size:13px
          ">

            <span
              class="legend-color"
              style="background:${category.color}"
            ></span>

            ${habit.name}

          </span>

          <strong style="
            font-size:11px;
            color:var(--green)
          ">
            ${detail}
          </strong>

        </div>
      `;
    });

    const studyTotal = dailyStudyTotal(date);

    html += `
      <div class="study-goal" style="margin-top:15px">

        <strong style="font-size:19px">
          ${formatTime(studyTotal)} / 4h30
        </strong>

        <p>Tempo total de estudos no dia selecionado.</p>

        <div class="progress-bg">
          <div class="progress"
            style="width:${Math.min(
              100,
              studyTotal / STUDY_GOAL_DAILY * 100
            )}%">
          </div>
        </div>

        <small>
          ${
            studyTotal >= STUDY_GOAL_DAILY
              ? "Meta diária alcançada! 🎉"
              : "Faltam " +
                formatTime(STUDY_GOAL_DAILY - studyTotal)
          }
        </small>

      </div>
    `;
  }

  document.getElementById("selectedDayDetails").innerHTML = html;
}

// =====================================
// CONQUISTAS POR DIAS
// =====================================

const rewards = [
  {days:1,name:"Primeiro dia",icon:"🌱"},
  {days:3,name:"3 dias",icon:"🌿"},
  {days:7,name:"Uma semana",icon:"🌷"},
  {days:15,name:"15 dias",icon:"🌸"},
  {days:30,name:"30 dias",icon:"🌻"},
  {days:45,name:"45 dias",icon:"🍃"},
  {days:60,name:"2 meses",icon:"🌳"},
  {days:90,name:"3 meses",icon:"💚"},
  {days:100,name:"100 dias",icon:"🏅"},
  {days:120,name:"120 dias",icon:"🌺"},
  {days:150,name:"150 dias",icon:"✨"},
  {days:180,name:"6 meses",icon:"🥇"},
  {days:200,name:"200 dias",icon:"💎"},
  {days:250,name:"250 dias",icon:"👑"},
  {days:300,name:"300 dias",icon:"🏆"},
  {days:365,name:"1 ano",icon:"🌟"},
  {days:400,name:"400 dias",icon:"💫"},
  {days:500,name:"500 dias",icon:"🦋"},
  {days:600,name:"600 dias",icon:"💖"},
  {days:730,name:"2 anos",icon:"🎖️"},
  {days:1095,name:"3 anos",icon:"🏆"},
  {days:1460,name:"4 anos",icon:"💫"},
  {days:1825,name:"5 anos",icon:"👑"},
  {days:2190,name:"6 anos",icon:"🌟"},
  {days:2555,name:"7 anos",icon:"💎"},
  {days:2920,name:"8 anos",icon:"🥇"},
  {days:3285,name:"9 anos",icon:"💐"},
  {days:3650,name:"10 anos",icon:"🏆"}
];

// MARCOS DE 5 EM 5 ANOS

for (let year = 15;year <= 20;year += 5) {
  rewards.push({
    days:Math.round(year * 365.25),
    name:year + " anos",
    icon:year % 10 === 0 ? "👑" : "🌟"
  });
}

// =====================================
// MAIOR SEQUÊNCIA HISTÓRICA
// =====================================

function getBestStreak() {
  const dates = Object.keys(data)
    .filter(date => isActiveDay(date))
    .sort();

  let best = 0;
  let current = 0;
  let previous = null;

  dates.forEach(date => {
    const currentDate = new Date(date + "T12:00:00");

    if (previous) {
      const difference = Math.round(
        (currentDate - previous) / 86400000
      );

      current = difference === 1 ? current + 1 : 1;
    } else {
      current = 1;
    }

    best = Math.max(best,current);
    previous = currentDate;
  });

  return best;
}

// =====================================
// RENDERIZAR CONQUISTAS
// =====================================

function renderRewards() {
  const best = getBestStreak();

  const unlocked = rewards.filter(reward => {
    return best >= reward.days;
  });

  document.getElementById("bestStreak").textContent =
    best + (best === 1 ? " dia" : " dias");

  document.getElementById("unlockedCount").textContent =
    unlocked.length + " de " + rewards.length +
    " conquistas desbloqueadas";

  const next = rewards.find(reward => {
    return best < reward.days;
  });

  document.getElementById("nextReward").textContent =
    next
      ? "Próxima conquista: " + next.name +
        " — faltam " + (next.days - best) + " dias."
      : "Você desbloqueou todas as conquistas!";

  document.getElementById("rewardsGrid").innerHTML =
    rewards.map(reward => {
      const isUnlocked = best >= reward.days;

      return `
        <div class="reward ${isUnlocked ? "unlocked" : ""}">

          <div class="reward-icon">
            ${isUnlocked ? reward.icon : "🔒"}
          </div>

          <strong>${reward.name}</strong>

          <small>
            ${isUnlocked ? "✓ Desbloqueada" : reward.days + " dias"}
          </small>

        </div>
      `;
    }).join("");
}

// =====================================
// ATUALIZAÇÃO GERAL
// =====================================

function renderAll() {
  renderDaily();
  renderWater();
  renderLanguages();
  renderActivities();
  renderResumes();
  renderSummary();
  renderMonthlySummary();
  renderCalendar();
  renderRewards();
}

// =====================================
// ALTERAÇÃO DA DATA
// =====================================

selectedDate.addEventListener("change",() => {
  if (!selectedDate.value) return;

  calendarMonth = new Date(
    getDate() + "T12:00:00"
  );

  renderAll();
});

// =====================================
// RODAPÉ AUTOMÁTICO
// =====================================

document.getElementById("footerYear").textContent =
  "Habit Tracker © " + new Date().getFullYear() +
  " • Feito por Sthefany Spina";

// =====================================
// INICIALIZAÇÃO
// =====================================

renderAll();
