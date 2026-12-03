(function () {
  "use strict";

  const E = window.EmailOpsEngine;
  const KEY = "biolama:email-calendar-ops";

  const state = {
    now: new Date(),
    tab: "triage",
    mailFilter: "all",
    data: null,
    flash: null,
  };

  function load() {
    const raw = localStorage.getItem(KEY);
    const fresh = window.EmailOpsData.build(state.now);
    if (!raw) {
      state.data = fresh;
      persist();
      return;
    }
    try {
      const saved = JSON.parse(raw);
      state.data = hydrate(saved, fresh.generatedAt);
    } catch (err) {
      state.data = fresh;
    }
  }

  function hydrate(saved) {
    const revive = (m) => ({
      ...m,
      start: new Date(m.start),
      end: new Date(m.end),
    });
    const mail = (saved.mail || []).map((item) => ({
      ...item,
      receivedAt: new Date(item.receivedAt),
    }));
    return {
      ...saved,
      mail,
      meetings: (saved.meetings || []).map(revive),
      mailArrivals: saved.mailArrivals || [],
      notifications: saved.notifications || [],
    };
  }

  function persist() {
    const payload = {
      ...state.data,
      mail: state.data.mail,
      meetings: state.data.meetings,
      mailArrivals: state.data.mailArrivals,
      notifications: state.data.notifications,
    };
    localStorage.setItem(KEY, JSON.stringify(payload));
  }

  function tickClock() {
    state.now = new Date();
    const el = document.getElementById("clock-time");
    if (el) el.textContent = E.formatET(state.now, true);
  }

  function notify(text) {
    state.data.notifications.unshift({ at: state.now.toISOString(), text });
    state.flash = { kind: "ok", text };
    persist();
  }

  function runWatch() {
    const actions = E.applyZoomCancels(state.data.meetings, state.now, notify);
    if (actions.length) persist();
    return actions;
  }

  function kpis() {
    const lookback = state.data.mail.filter((m) => E.inLookback(m, state.now));
    const unanswered = lookback.filter((m) => m.status === "queued" || m.status === "awaiting-link");
    const bank = state.data.mailArrivals.filter((m) => m.category === "huntington-bank");
    const live = state.data.meetings.filter((m) => m.status !== "cancelled");
    const chase = live.filter((m) => E.zoomState(m, state.now).code === "CHASE");
    const reminders = live.filter((m) => E.reminderState(m, state.now).code !== "SET");
    return {
      unanswered: unanswered.length,
      bankPending: bank.filter((m) => m.expected && !m.arrived).length,
      meetings: live.length,
      chase: chase.length + reminders.length,
    };
  }

  function renderKpis() {
    const k = kpis();
    document.getElementById("kpi-mail").textContent = String(k.unanswered);
    document.getElementById("kpi-usps").textContent = String(k.bankPending);
    document.getElementById("kpi-cal").textContent = String(k.meetings);
    document.getElementById("kpi-chase").textContent = String(k.chase);
  }

  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
    });
    document.querySelectorAll("[data-panel]").forEach((panel) => {
      panel.hidden = panel.getAttribute("data-panel") !== tab;
    });
  }

  function renderMail() {
    const root = document.getElementById("mail-list");
    const items = state.data.mail.filter((item) => {
      if (!E.inLookback(item, state.now)) return false;
      if (state.mailFilter === "all") return true;
      if (state.mailFilter === "unanswered") return item.status === "queued" || item.status === "awaiting-link";
      return item.mailbox === state.mailFilter;
    });
    if (!items.length) {
      root.innerHTML = '<div class="empty">No threads in this 4-day filter. The lookback is empty, or everything is already answered.</div>';
      return;
    }
    root.innerHTML = "";
    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card";
      const hours = Math.round(E.mailAgeHours(item, state.now));
      card.innerHTML =
        "<header><h3></h3><span class=\"badge " +
        E.toneForMail(item.status) +
        "\"></span></header><p></p><div class=\"meta\"></div>";
      card.querySelector("h3").textContent = item.subject;
      card.querySelector(".badge").textContent = item.status;
      card.querySelector("p").textContent = item.snippet;
      card.querySelector(".meta").innerHTML =
        '<span class="badge">' +
        item.source +
        "</span><span class=\"badge\">" +
        hours +
        "h ago</span><span class=\"badge\">" +
        item.kind +
        "</span>";
      const actions = document.createElement("div");
      actions.className = "actions";
      [
        ["replied", "Mark replied"],
        ["awaiting-link", "Awaiting Zoom link"],
        ["queued", "Keep queued"],
        ["ignored", "Not a job thread"],
      ].forEach(([status, label]) => {
        const btn = document.createElement("button");
        btn.textContent = label;
        btn.disabled = item.status === status;
        btn.onclick = () => {
          item.status = status;
          notify("Mail " + item.id + " → " + status + ".");
          render();
        };
        actions.appendChild(btn);
      });
      card.appendChild(actions);
      root.appendChild(card);
    });
  }

  function renderUsps() {
    const root = document.getElementById("usps-list");
    root.innerHTML = "";
    const bank = state.data.mailArrivals;
    if (!bank.length) {
      root.innerHTML = '<div class="empty">No Informed Delivery previews in the demo ledger.</div>';
      return;
    }
    bank.forEach((piece) => {
      const card = document.createElement("article");
      card.className = "card";
      const tone = piece.arrived ? "green" : piece.category === "huntington-bank" ? "orange" : "muted";
      card.innerHTML =
        "<header><h3></h3><span class=\"badge " +
        tone +
        "\"></span></header><p></p><div class=\"meta\"></div>";
      card.querySelector("h3").textContent = piece.label;
      card.querySelector(".badge").textContent = piece.arrived ? "Arrived" : "In transit";
      card.querySelector("p").textContent = piece.informedDelivery + " — " + piece.note;
      card.querySelector(".meta").innerHTML =
        '<span class="badge">' + piece.date + '</span><span class="badge">' + piece.category + "</span>";
      if (!piece.arrived) {
        const actions = document.createElement("div");
        actions.className = "actions";
        const btn = document.createElement("button");
        btn.className = "primary";
        btn.textContent = "Mark arrived";
        btn.onclick = () => {
          piece.arrived = true;
          notify("USPS piece " + piece.id + " marked arrived.");
          render();
        };
        actions.appendChild(btn);
        card.appendChild(actions);
      }
      root.appendChild(card);
    });
  }

  function dayKey(date) {
    const p = E.detroitParts(date);
    return p.year + "-" + String(p.month).padStart(2, "0") + "-" + String(p.day).padStart(2, "0");
  }

  function renderCalendar() {
    const root = document.getElementById("cal-list");
    const horizon = new Date(state.now.getTime() + 28 * 24 * 3600 * 1000);
    const days = {};
    for (let t = state.now.getTime(); t <= horizon.getTime(); t += 24 * 3600 * 1000) {
      const d = new Date(t);
      const key = dayKey(d);
      days[key] = days[key] || { date: d, items: [] };
      const p = E.detroitParts(d);
      E.RULES.hardBlocks.forEach((b) => {
        if (b.days.includes(p.weekday)) {
          days[key].items.push({ kind: "hard", label: b.label, startHour: b.startHour, endHour: b.endHour });
        }
      });
    }
    state.data.meetings.forEach((m) => {
      const key = dayKey(m.start);
      if (!days[key]) return;
      days[key].items.push({ kind: "meet", meeting: m });
    });
    const keys = Object.keys(days).slice(0, 28);
    root.innerHTML = "";
    keys.forEach((key) => {
      const day = days[key];
      const row = document.createElement("div");
      row.className = "day";
      const when = document.createElement("div");
      when.className = "when";
      when.textContent = E.formatET(day.date, true).replace(/,\s+\d.*/, "");
      const col = document.createElement("div");
      if (!day.items.length) {
        const empty = document.createElement("div");
        empty.className = "block";
        empty.textContent = "Open — no holds";
        col.appendChild(empty);
      }
      day.items.forEach((item) => {
        const el = document.createElement("div");
        if (item.kind === "hard") {
          el.className = "block hard";
          el.textContent = item.label;
        } else {
          const z = E.zoomState(item.meeting, state.now);
          el.className = "block meet" + (item.meeting.status === "cancelled" ? " cancelled" : "");
          el.textContent =
            E.formatET(item.meeting.start) +
            " · " +
            item.meeting.title +
            " · " +
            z.label;
        }
        col.appendChild(el);
      });
      row.appendChild(when);
      row.appendChild(col);
      root.appendChild(row);
    });
  }

  function renderReminders() {
    const root = document.getElementById("reminder-list");
    root.innerHTML = "";
    const live = state.data.meetings.slice().sort((a, b) => a.start - b.start);
    if (!live.length) {
      root.innerHTML = '<div class="empty">No meetings on the 3–4 week horizon.</div>';
      return;
    }
    live.forEach((m) => {
      const r = E.reminderState(m, state.now);
      const card = document.createElement("article");
      card.className = "card";
      const tone = r.code === "SET" ? "green" : r.code === "OVERDUE" ? "red" : r.code === "SKIP" ? "muted" : "yellow";
      card.innerHTML = "<header><h3></h3><span class=\"badge " + tone + "\"></span></header><p></p>";
      card.querySelector("h3").textContent = m.title;
      card.querySelector(".badge").textContent = r.code;
      card.querySelector("p").textContent =
        r.label + " · meeting " + E.formatET(m.start, true);
      if (r.code !== "SET" && r.code !== "SKIP") {
        const actions = document.createElement("div");
        actions.className = "actions";
        const btn = document.createElement("button");
        btn.className = "primary";
        btn.textContent = "Create Apple Reminder (T−5 min)";
        btn.onclick = () => {
          m.reminderCreated = true;
          notify("Apple Reminder created for \"" + m.title + "\" at " + E.formatET(r.due, true) + ".");
          render();
        };
        actions.appendChild(btn);
        card.appendChild(actions);
      }
      root.appendChild(card);
    });
  }

  function renderZoom() {
    const root = document.getElementById("zoom-list");
    root.innerHTML = "";
    const live = state.data.meetings.slice().sort((a, b) => a.start - b.start);
    live.forEach((m) => {
      const z = E.zoomState(m, state.now);
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML =
        "<header><h3></h3><span class=\"badge " +
        z.tone +
        "\"></span></header><p></p><div class=\"meta\"></div>";
      card.querySelector("h3").textContent = m.title;
      card.querySelector(".badge").textContent = z.code;
      const eta = z.minutes >= 0 ? z.minutes + " min to start" : Math.abs(z.minutes) + " min ago";
      card.querySelector("p").textContent = z.label + " · " + E.formatET(m.start, true);
      card.querySelector(".meta").innerHTML =
        '<span class="badge">' +
        m.mode +
        '</span><span class="badge">' +
        eta +
        "</span>" +
        (m.zoomLink ? '<span class="badge green">link on file</span>' : '<span class="badge orange">link pending</span>');
      const actions = document.createElement("div");
      actions.className = "actions";
      if (m.status !== "cancelled" && m.mode === "video" && !m.zoomLink) {
        const add = document.createElement("button");
        add.className = "primary";
        add.textContent = "Attach Zoom link";
        add.onclick = () => {
          m.zoomLink = "https://zoom.example.com/j/public-demo-" + m.id;
          notify("Zoom link attached for \"" + m.title + "\". Edgar would be sent this link.");
          render();
        };
        actions.appendChild(add);
      }
      if (m.status !== "cancelled" && z.code === "CANCEL") {
        const del = document.createElement("button");
        del.className = "danger";
        del.textContent = "Run T−60 auto-cancel";
        del.onclick = () => {
          runWatch();
          render();
        };
        actions.appendChild(del);
      }
      card.appendChild(actions);
      root.appendChild(card);
    });
  }

  function renderLog() {
    const root = document.getElementById("log");
    if (!state.data.notifications.length) {
      root.innerHTML = '<div class="empty">Execution log is empty.</div>';
      return;
    }
    root.innerHTML = state.data.notifications
      .slice(0, 12)
      .map((n) => "<div>" + escapeHtml(n.text) + "</div>")
      .join("");
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function bindScheduleForm() {
    const form = document.getElementById("schedule-form");
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const title = document.getElementById("mtg-title").value.trim();
      const startLocal = document.getElementById("mtg-start").value;
      const mode = document.getElementById("mtg-mode").value;
      const link = document.getElementById("mtg-link").value.trim();
      if (!title || !startLocal) {
        state.flash = { kind: "error", text: "Title and start time are required." };
        render();
        return;
      }
      const start = new Date(startLocal);
      const end = new Date(start.getTime() + E.RULES.defaultMeetingMinutes * 60000);
      const candidate = { id: "mtg-" + Date.now(), start, end };
      const check = E.assertSchedulable(candidate, state.data.meetings);
      if (!check.ok) {
        state.flash = { kind: "error", text: check.reasons.join(" ") };
        render();
        return;
      }
      const meeting = {
        id: candidate.id,
        title,
        mode,
        start,
        end,
        zoomLink: mode === "video" && link ? link : null,
        reminderCreated: false,
        status: "scheduled",
        calendarLink: "cal://meetings/" + candidate.id,
        notifyEdgar: true,
      };
      state.data.meetings.push(meeting);
      notify(
        "Booked \"" +
          title +
          "\" at " +
          E.formatET(start, true) +
          ". Calendar link " +
          meeting.calendarLink +
          " would be sent to Edgar. Apple Reminder still needed at T−5."
      );
      form.reset();
      render();
    };
    document.getElementById("suggest-slot").onclick = () => {
      const slot = E.nextOpenSlot(state.now, state.data.meetings);
      if (!slot) {
        state.flash = { kind: "error", text: "No open weekday slot found in the next four weeks." };
        render();
        return;
      }
      const iso = new Date(slot.getTime() - slot.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      document.getElementById("mtg-start").value = iso;
      state.flash = { kind: "ok", text: "Next open slot: " + E.formatET(slot, true) + "." };
      renderFlash();
    };
  }

  function renderFlash() {
    const el = document.getElementById("flash");
    if (!state.flash) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.className = state.flash.kind === "error" ? "error" : "ok";
    el.textContent = state.flash.text;
  }

  function render() {
    tickClock();
    renderKpis();
    renderFlash();
    renderMail();
    renderUsps();
    renderCalendar();
    renderReminders();
    renderZoom();
    renderLog();
  }

  function resetAll() {
    localStorage.removeItem(KEY);
    state.now = new Date();
    state.data = window.EmailOpsData.build(state.now);
    state.flash = { kind: "ok", text: "Demo board reset. Progress lives only in this browser." };
    persist();
    render();
  }

  document.addEventListener("DOMContentLoaded", () => {
    load();
    bindScheduleForm();
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.onclick = () => setTab(btn.getAttribute("data-tab"));
    });
    document.querySelectorAll("[data-mail-filter]").forEach((btn) => {
      btn.onclick = () => {
        state.mailFilter = btn.getAttribute("data-mail-filter");
        document.querySelectorAll("[data-mail-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        renderMail();
      };
    });
    document.getElementById("reset").onclick = resetAll;
    document.getElementById("run-watch").onclick = () => {
      const actions = runWatch();
      state.flash = {
        kind: "ok",
        text: actions.length ? "Watch fired: " + actions.length + " auto-cancel(s)." : "Watch fired: nothing to cancel.",
      };
      render();
    };
    setTab("triage");
    render();
    setInterval(() => {
      tickClock();
    }, 30000);
  });
})();
