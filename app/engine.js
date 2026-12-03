/**
 * Email & Calendar Operations — rule engine.
 * All times are America/Detroit. No secrets. No personal identifiers.
 */
(function (root) {
  "use strict";

  const TZ = "America/Detroit";
  const STATUSES = ["queued", "replied", "awaiting-link", "ignored"];

  const RULES = Object.freeze({
    timezone: TZ,
    mailLookbackDays: 4,
    calendarHorizonWeeksMin: 3,
    calendarHorizonWeeksMax: 4,
    workdayStartHour: 9,
    workdayEndHour: 17,
    wednesdayStartHour: 11,
    latestWorkHour: 21,
    gapMinutes: 15,
    defaultMeetingMinutes: 60,
    reminderLeadMinutes: 5,
    zoomCancelLeadMinutes: 60,
    hardBlocks: [
      { days: [2, 4], startHour: 18, endHour: 19, label: "Standing personal call (Tue/Thu 6–7 PM ET)" },
    ],
  });

  function detroitParts(date) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = {};
    fmt.formatToParts(date).forEach((p) => {
      if (p.type !== "literal") parts[p.type] = p.value;
    });
    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      year: Number(parts.year),
      month: Number(parts.month),
      day: Number(parts.day),
      hour: Number(parts.hour === "24" ? 0 : parts.hour),
      minute: Number(parts.minute),
      weekday: weekdayMap[parts.weekday],
    };
  }

  function formatET(date, withWeekday) {
    const opts = {
      timeZone: TZ,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    };
    if (withWeekday) opts.weekday = "short";
    return new Intl.DateTimeFormat("en-US", opts).format(date) + " ET";
  }

  function minutesUntil(from, to) {
    return Math.round((to.getTime() - from.getTime()) / 60000);
  }

  function rangesOverlap(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
  }

  function hardBlockWindows(date) {
    const p = detroitParts(date);
    return RULES.hardBlocks
      .filter((b) => b.days.includes(p.weekday))
      .map((b) => ({
        start: new Date(date.getTime() + (b.startHour * 60 + 0 - (p.hour * 60 + p.minute)) * 60000),
        end: new Date(date.getTime() + (b.endHour * 60 + 0 - (p.hour * 60 + p.minute)) * 60000),
        label: b.label,
      }));
  }

  function hitsHardBlock(start, end) {
    const hits = [];
    const cursor = new Date(start.getTime() - 24 * 3600 * 1000);
    const last = new Date(end.getTime() + 24 * 3600 * 1000);
    for (let t = cursor.getTime(); t <= last.getTime(); t += 24 * 3600 * 1000) {
      hardBlockWindows(new Date(t)).forEach((w) => {
        if (rangesOverlap(start, end, w.start, w.end)) hits.push(w.label);
      });
    }
    return [...new Set(hits)];
  }

  function overlappingMeetings(candidate, meetings) {
    return meetings.filter((m) => {
      if (m.id === candidate.id) return false;
      if (m.status === "cancelled") return false;
      return rangesOverlap(candidate.start, candidate.end, m.start, m.end);
    });
  }

  function withinWorkHours(start, end) {
    const s = detroitParts(start);
    const e = detroitParts(end);
    if (s.weekday === 0 || s.weekday === 6) {
      return { ok: false, reason: "Weekends are not offered for employer slots." };
    }
    const startHour = s.weekday === 3 ? RULES.wednesdayStartHour : RULES.workdayStartHour;
    const startMin = s.hour * 60 + s.minute;
    const endMin = e.hour * 60 + e.minute + (e.day !== s.day ? 24 * 60 : 0);
    if (startMin < startHour * 60) {
      return {
        ok: false,
        reason:
          s.weekday === 3
            ? "Wednesdays start at 11:00 AM ET."
            : "Employer slots start at 9:00 AM ET.",
      };
    }
    if (endMin > RULES.workdayEndHour * 60) {
      return { ok: false, reason: "Employer slots must end by 5:00 PM ET." };
    }
    return { ok: true, reason: null };
  }

  function overlappingMeetingsWithGap(candidate, meetings) {
    const gap = RULES.gapMinutes * 60000;
    return meetings.filter((m) => {
      if (m.id === candidate.id) return false;
      if (m.status === "cancelled") return false;
      return rangesOverlap(
        candidate.start,
        candidate.end,
        new Date(m.start.getTime() - gap),
        new Date(m.end.getTime() + gap)
      );
    });
  }

  function assertSchedulable(candidate, meetings) {
    const reasons = [];
    if (candidate.end <= candidate.start) reasons.push("End must be after start.");
    const hours = withinWorkHours(candidate.start, candidate.end);
    if (!hours.ok) reasons.push(hours.reason);
    const blocks = hitsHardBlock(candidate.start, candidate.end);
    if (blocks.length) reasons.push("Overlaps hard block: " + blocks.join("; ") + ".");
    const others = overlappingMeetingsWithGap(candidate, meetings);
    if (others.length) {
      reasons.push(
        "Overlaps existing meeting or its 15-minute buffer: " +
          others.map((m) => m.title + " (" + formatET(m.start, true) + ")").join("; ") +
          "."
      );
    }
    return { ok: reasons.length === 0, reasons };
  }

  /**
   * Zoom-link ladder (this app, 2026-12-03).
   * GREEN: has a video link, or phone interview where the employer calls.
   * CHASE: video meeting, no link, more than 60 minutes out.
   * CANCEL: video meeting, no link, 60 minutes or fewer before start → delete and notify.
   * Phone interviews (mode === "phone-employer-calls") are exempt.
   */
  function zoomState(meeting, now) {
    const minutes = minutesUntil(now, meeting.start);
    if (meeting.status === "cancelled") {
      return { code: "CANCELLED", label: "Cancelled", tone: "muted", minutes };
    }
    if (meeting.mode === "phone-employer-calls") {
      return { code: "GREEN", label: "Phone — employer calls (exempt)", tone: "green", minutes };
    }
    if (meeting.zoomLink) {
      return { code: "GREEN", label: "Link on file", tone: "green", minutes };
    }
    if (minutes <= RULES.zoomCancelLeadMinutes) {
      return {
        code: "CANCEL",
        label: "No Zoom link at T−60 — delete and notify",
        tone: "red",
        minutes,
      };
    }
    if (minutes <= 12 * 60) {
      return { code: "CHASE", label: "No link — chase now (inside 12h)", tone: "orange", minutes };
    }
    if (minutes <= 24 * 60) {
      return { code: "CHASE", label: "No link — escalate (inside 24h)", tone: "yellow", minutes };
    }
    return { code: "CHASE", label: "No link — chase continuously", tone: "blue", minutes };
  }

  function reminderDueAt(meeting) {
    return new Date(meeting.start.getTime() - RULES.reminderLeadMinutes * 60000);
  }

  function reminderState(meeting, now) {
    const due = reminderDueAt(meeting);
    if (meeting.status === "cancelled") {
      return { code: "SKIP", label: "Cancelled — no reminder", due };
    }
    if (meeting.reminderCreated) {
      return { code: "SET", label: "Apple Reminder set (T−5 min)", due };
    }
    if (now >= due) {
      return { code: "OVERDUE", label: "Reminder missing — create immediately", due };
    }
    return { code: "PENDING", label: "Reminder will fire " + formatET(due, true), due };
  }

  function applyZoomCancels(meetings, now, notify) {
    const actions = [];
    meetings.forEach((m) => {
      const z = zoomState(m, now);
      if (z.code === "CANCEL" && m.status !== "cancelled") {
        m.status = "cancelled";
        m.cancelledAt = now.toISOString();
        m.cancelReason = "Video meeting lacked a Zoom link 1 hour before start.";
        const note = "Deleted \"" + m.title + "\" (" + formatET(m.start, true) + "). Edgar notified.";
        actions.push({ meetingId: m.id, type: "auto-cancel", note });
        if (typeof notify === "function") notify(note);
      }
    });
    return actions;
  }

  function mailAgeHours(item, now) {
    return (now.getTime() - item.receivedAt.getTime()) / 3600000;
  }

  function inLookback(item, now) {
    return mailAgeHours(item, now) <= RULES.mailLookbackDays * 24;
  }

  function roundUpFifteen(date) {
    const p = detroitParts(date);
    const rem = p.minute % 15;
    const add = rem === 0 ? 0 : 15 - rem;
    return new Date(date.getTime() + add * 60000);
  }

  function nextOpenSlot(from, meetings, durationMinutes) {
    const duration = (durationMinutes || RULES.defaultMeetingMinutes) * 60000;
    let cursor = roundUpFifteen(new Date(from.getTime() + 30 * 60000));
    for (let i = 0; i < 28 * 24 * 4; i += 1) {
      const candidate = {
        id: "__probe__",
        start: new Date(cursor.getTime()),
        end: new Date(cursor.getTime() + duration),
      };
      const check = assertSchedulable(candidate, meetings);
      if (check.ok) return candidate.start;
      cursor = new Date(cursor.getTime() + 15 * 60000);
    }
    return null;
  }

  function never(x) {
    throw new Error("Unhandled variant: " + String(x));
  }

  function toneForMail(status) {
    switch (status) {
      case "queued":
        return "orange";
      case "replied":
        return "green";
      case "awaiting-link":
        return "yellow";
      case "ignored":
        return "muted";
      default:
        return never(status);
    }
  }

  root.EmailOpsEngine = {
    RULES,
    STATUSES,
    detroitParts,
    formatET,
    minutesUntil,
    rangesOverlap,
    hitsHardBlock,
    overlappingMeetings,
    assertSchedulable,
    zoomState,
    reminderDueAt,
    reminderState,
    applyZoomCancels,
    inLookback,
    mailAgeHours,
    nextOpenSlot,
    toneForMail,
  };
})(typeof window !== "undefined" ? window : globalThis);
