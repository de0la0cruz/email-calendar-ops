/**
 * Synthetic fixtures only. No real names, phones, emails, addresses, or employers.
 * Relative to "now" so Zoom-chaser and reminder states stay demonstrable.
 */
(function (root) {
  "use strict";

  function minutesFrom(now, n) {
    return new Date(now.getTime() + n * 60000);
  }

  function daysFrom(now, n, hour, minute) {
    const p = root.EmailOpsEngine.detroitParts(now);
    const base = new Date(now.getTime());
    const targetHour = hour == null ? p.hour : hour;
    const targetMin = minute == null ? 0 : minute;
    const deltaMin =
      n * 24 * 60 + (targetHour * 60 + targetMin) - (p.hour * 60 + p.minute);
    return new Date(base.getTime() + deltaMin * 60000);
  }

  function build(now) {
    const E = root.EmailOpsEngine;
    const mail = [
      {
        id: "mail-001",
        mailbox: "gmail",
        kind: "job-inquiry",
        subject: "Unanswered screening request — last 4 days",
        snippet: "A hiring contact asked for availability this week. No reply is on file.",
        source: "Gmail",
        receivedAt: minutesFrom(now, -18 * 60),
        status: "queued",
      },
      {
        id: "mail-002",
        mailbox: "icloud",
        kind: "scheduling",
        subject: "Proposed Zoom time — needs a calendar hold",
        snippet: "Inbound scheduling email. Slot is free if it clears hard blocks.",
        source: "iCloud Mail",
        receivedAt: minutesFrom(now, -30 * 60),
        status: "queued",
      },
      {
        id: "mail-003",
        mailbox: "linkedin",
        kind: "portal",
        subject: "LinkedIn InMail — role screen, no reply",
        snippet: "Portal message waiting in the 4-day window.",
        source: "LinkedIn",
        receivedAt: minutesFrom(now, -52 * 60),
        status: "queued",
      },
      {
        id: "mail-004",
        mailbox: "portal",
        kind: "portal",
        subject: "Job-board message — interview card unanswered",
        snippet: "Third-party portal thread. Reply from the portal, then book.",
        source: "Job portal",
        receivedAt: minutesFrom(now, -6 * 60),
        status: "queued",
      },
      {
        id: "mail-005",
        mailbox: "gmail",
        kind: "scheduling",
        subject: "Zoom link arrived — attach to calendar event",
        snippet: "Link is in the thread. Put it on the event and ping Edgar with the link itself.",
        source: "Gmail",
        receivedAt: minutesFrom(now, -90),
        status: "awaiting-link",
      },
      {
        id: "mail-006",
        mailbox: "icloud",
        kind: "job-inquiry",
        subject: "Already answered — keep in the 4-day ledger",
        snippet: "Reply sent. Left on the board for the lookback window.",
        source: "iCloud Mail",
        receivedAt: minutesFrom(now, -70 * 60),
        status: "replied",
      },
    ];

    const meetings = [
      {
        id: "mtg-cancel-demo",
        title: "Video screen — link still missing",
        mode: "video",
        start: minutesFrom(now, 45),
        end: minutesFrom(now, 105),
        zoomLink: null,
        reminderCreated: false,
        status: "scheduled",
        calendarLink: "cal://meetings/mtg-cancel-demo",
        notifyEdgar: true,
      },
      {
        id: "mtg-chase",
        title: "Video intro — chase the Zoom link",
        mode: "video",
        start: minutesFrom(now, 2 * 60 + 15),
        end: minutesFrom(now, 3 * 60 + 15),
        zoomLink: null,
        reminderCreated: false,
        status: "scheduled",
        calendarLink: "cal://meetings/mtg-chase",
        notifyEdgar: true,
      },
      {
        id: "mtg-green",
        title: "Video interview — link on file",
        mode: "video",
        start: daysFrom(now, 1, 14, 0),
        end: daysFrom(now, 1, 15, 0),
        zoomLink: "https://zoom.example.com/j/public-demo-room",
        reminderCreated: true,
        status: "scheduled",
        calendarLink: "cal://meetings/mtg-green",
        notifyEdgar: true,
      },
      {
        id: "mtg-phone",
        title: "Phone screen — employer calls you",
        mode: "phone-employer-calls",
        start: daysFrom(now, 1, 10, 0),
        end: daysFrom(now, 1, 10, 30),
        zoomLink: null,
        reminderCreated: true,
        status: "scheduled",
        calendarLink: "cal://meetings/mtg-phone",
        notifyEdgar: true,
      },
      {
        id: "mtg-horizon",
        title: "Hold — week-three orientation",
        mode: "video",
        start: daysFrom(now, 18, 11, 0),
        end: daysFrom(now, 18, 12, 0),
        zoomLink: "https://zoom.example.com/j/public-demo-orientation",
        reminderCreated: true,
        status: "scheduled",
        calendarLink: "cal://meetings/mtg-horizon",
        notifyEdgar: true,
      },
    ];

    const mailArrivals = [
      {
        id: "usps-001",
        date: E.formatET(now, true).split(",")[0],
        category: "huntington-bank",
        label: "Financial-institution mail (Huntington Bank category)",
        expected: true,
        arrived: false,
        informedDelivery: "Scanned — statement-sized envelope",
        note: "Track arrival only. No account numbers, no address images in this repo.",
      },
      {
        id: "usps-002",
        date: E.formatET(now, true).split(",")[0],
        category: "huntington-bank",
        label: "Financial-institution mail (Huntington Bank category)",
        expected: true,
        arrived: true,
        informedDelivery: "Arrived — logged at the door",
        note: "Physical piece is in hand. Ledger only; no images in git.",
      },
      {
        id: "usps-003",
        date: "Next delivery day",
        category: "other",
        label: "Marketing flyer",
        expected: true,
        arrived: false,
        informedDelivery: "Previewed — not bank mail",
        note: "Out of the Huntington tracker; kept so the queue is honest.",
      },
    ];

    const notifications = [
      {
        at: now.toISOString(),
        text: "Demo board loaded with synthetic threads, mail, and meetings. No personal data.",
      },
    ];

    return { mail, meetings, mailArrivals, notifications, generatedAt: now.toISOString() };
  }

  root.EmailOpsData = { build };
})(typeof window !== "undefined" ? window : globalThis);
