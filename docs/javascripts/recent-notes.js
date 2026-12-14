let siteStatsRequest;

document$.subscribe(() => {
  const container = document.querySelector("[data-recent-notes]");
  const statsContainer = document.querySelector("[data-site-stats]");
  const randomLink = document.querySelector("[data-random-note]");
  const activity = document.querySelector("[data-home-activity]");

  if (!container && !statsContainer && !randomLink && !activity) {
    return;
  }

  if (!siteStatsRequest) {
    siteStatsRequest = fetch(resolveDataPath("assets/data/site_stats.json"))
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load site stats: ${response.status}`);
        return response.json();
      })
      .catch((error) => { siteStatsRequest = null; throw error; });
  }

  siteStatsRequest
    .then((stats) => {
      if (statsContainer) {
        renderSiteStats(statsContainer, stats);
      }
      if (container) {
        renderRecentNotes(container, stats.pages);
      }

      const randomPages = Array.isArray(stats.random_pages) ? stats.random_pages : stats.pages;
      if (randomLink && Array.isArray(randomPages) && randomPages.length) {
        const chooseNote = () => {
          const page = randomPages[Math.floor(Math.random() * randomPages.length)];
          randomLink.href = resolveSiteUrl(page.url);
        };
        chooseNote();
        // Set the native link target before Material intercepts the click.
        randomLink.addEventListener("pointerdown", chooseNote);
        randomLink.addEventListener("keydown", (event) => {
          if (event.key === "Enter") chooseNote();
        });
      }

      if (activity && stats.activity) {
        renderNoteActivity(activity, stats.activity);
      }
    })
    .catch(() => {
      if (statsContainer) {
        statsContainer.innerHTML = '<span class="home-stat home-stat--empty">站点概览暂时没有加载出来。</span>';
      }
      if (container) {
        container.innerHTML = '<span class="home-update-card home-update-card--empty">最近更新暂时没有加载出来。</span>';
      }
    });
});

function renderNoteActivity(panel, counts) {
  const grid = panel.querySelector("[data-activity-grid]");
  const scroller = grid.parentElement;
  const tooltip = panel.querySelector("[data-activity-tooltip]");
  const days = [];
  const cells = document.createDocumentFragment();
  // Use the Shanghai calendar date regardless of the visitor's time zone.
  const date = new Date(Date.now() + 8 * 60 * 60 * 1000);
  date.setUTCDate(date.getUTCDate() - 364);
  const offset = (date.getUTCDay() + 6) % 7; // Monday first
  let total = 0;
  let activeDays = 0;

  for (let i = 0; i < 365; i++) {
    const key = date.toISOString().slice(0, 10);
    const count = counts[key] || 0;
    const week = Math.floor((i + offset) / 7);
    const weekday = (i + offset) % 7;
    total += count;
    if (count) activeDays++;

    // Label month boundaries without crowding a partial first month.
    if (date.getUTCDate() === 1 || (i === 0 && date.getUTCDate() <= 15)) {
      const month = document.createElement("span");
      month.className = "home-activity__month";
      month.style.gridColumn = `${Math.min(week + 1, 52)} / span 2`;
      month.textContent = `${date.getUTCMonth() + 1}月`;
      cells.append(month);
    }

    const day = document.createElement("button");
    day.type = "button";
    day.tabIndex = i === 364 ? 0 : -1;
    day.dataset.date = key;
    day.dataset.level = Math.min(4, count);
    day.style.gridArea = `${weekday + 2} / ${week + 1}`;
    day.setAttribute("aria-label", `${key} · ${count} 次更新`);
    days.push(day);
    cells.append(day);
    date.setUTCDate(date.getUTCDate() + 1);
  }

  grid.replaceChildren(cells);
  panel.querySelector("[data-activity-summary]").textContent =
    `近一年更新 ${total} 次 · 活跃 ${activeDays} 天`;
  panel.hidden = false;

  // On small screens a cropped "10月" could otherwise read as "0月".
  if ("IntersectionObserver" in window) {
    const months = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.style.visibility = entry.intersectionRatio >= 0.95 ? "visible" : "hidden";
      }
    }, { root: scroller, threshold: 0.95 });
    grid.querySelectorAll(".home-activity__month").forEach((label) => months.observe(label));
  }

  function showDay(day) {
    if (!day.dataset.date) return;
    tooltip.textContent = day.getAttribute("aria-label");
    tooltip.hidden = false;
    const bounds = panel.getBoundingClientRect();
    const cell = day.getBoundingClientRect();
    const half = tooltip.offsetWidth / 2 + 6;
    const x = cell.left + cell.width / 2 - bounds.left;
    tooltip.style.left = `${Math.max(half, Math.min(bounds.width - half, x))}px`;
    tooltip.style.top = `${cell.top - bounds.top}px`;
  }

  const hideDay = () => { tooltip.hidden = true; };
  grid.onpointerover = grid.onclick = (event) => showDay(event.target);
  grid.onpointerout = (event) => {
    if (event.pointerType !== "touch") hideDay();
  };
  grid.addEventListener("focusin", (event) => showDay(event.target));
  grid.addEventListener("focusout", hideDay);
  scroller.onscroll = hideDay;
  grid.onkeydown = (event) => {
    if (event.key === "Escape") hideDay();
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = days[days.indexOf(event.target) + step];
    if (next) {
      grid.querySelector('[tabindex="0"]').tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    }
  };
}

function resolveDataPath(path) {
  return resolveSiteUrl(path);
}

function resolveSiteUrl(path) {
  if (!path) {
    return "#";
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(path) || path.startsWith("//")) {
    return path;
  }

  const normalized = path.replace(/^\/+/, "");
  const base = document.querySelector("base[href]");
  if (base) {
    return new URL(normalized, base.href).toString();
  }
  return new URL(normalized, document.location.origin + "/").toString();
}

function renderRecentNotes(container, pages) {
  const notes = sortedPages(pages);
  container.innerHTML = "";
  if (!notes.length) {
    container.innerHTML = '<span class="home-update-card home-update-card--empty">这座花园还没有公开笔记。</span>';
    return;
  }

  notes.slice(0, 5).forEach((note, index) => {
    container.append(createUpdateCard(note, index));
  });
}

function createUpdateCard(note, index = 0) {
  const link = document.createElement("a");
  link.className = index === 0 ? "home-update-card home-update-card--featured" : "home-update-card";
  link.href = resolveSiteUrl(note.url);

  const number = document.createElement("span");
  number.className = "home-update-card__number";
  number.textContent = String(index + 1).padStart(2, "0");

  const title = document.createElement("span");
  title.className = "home-update-card__title";
  title.textContent = note.title;

  const meta = document.createElement("span");
  meta.className = "home-update-card__meta";
  meta.textContent = `${note.section} · ${note.date} · ${note.word_count || ""} · 约 ${note.minutes} 分钟`;

  const arrow = document.createElement("span");
  arrow.className = "home-update-card__arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";

  link.append(number, title, arrow, meta);
  return link;
}

function sortedPages(pages) {
  return Array.isArray(pages)
    ? [...pages].sort((a, b) => (b.updated || "").localeCompare(a.updated || ""))
    : [];
}

function renderSiteStats(container, stats) {
  const items = [
    ["公开笔记", `${stats.article_count || 0} 篇`],
    ["已记录", stats.total_word_count || "约 0 字"],
    ["最近更新", stats.date || "未知"],
  ];

  container.innerHTML = "";
  items.forEach(([label, value]) => {
    const item = document.createElement("span");
    item.className = "home-stat";

    const valueEl = document.createElement("strong");
    valueEl.textContent = value;

    const labelEl = document.createElement("small");
    labelEl.textContent = label;

    item.append(valueEl, labelEl);
    container.append(item);
  });
}
