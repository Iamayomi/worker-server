/**
 * Calendar helpers for interviews: ICS generation and
 * "add to calendar" deep links for Google Calendar and Outlook.
 */

export interface CalendarLinkInput {
  title: string;
  description?: string;
  location?: string;
  start: Date;
  durationMinutes: number;
}

export interface CalendarLinkResult {
  googleUrl: string;
  outlookUrl: string;
  ics: string;
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function formatIcsDate(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function escapeUrlParam(value: string): string {
  return encodeURIComponent(value);
}

export function buildCalendarLinks(input: CalendarLinkInput): CalendarLinkResult {
  const end = new Date(input.start.getTime() + input.durationMinutes * 60_000);

  const googleUrl =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${escapeUrlParam(input.title)}` +
    `&dates=${formatIcsDate(input.start)}/${formatIcsDate(end)}` +
    (input.description
      ? `&details=${escapeUrlParam(input.description)}`
      : "") +
    (input.location ? `&location=${escapeUrlParam(input.location)}` : "");

  const outlookUrl =
    "https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent" +
    `&subject=${escapeUrlParam(input.title)}` +
    `&startdt=${input.start.toISOString()}` +
    `&enddt=${end.toISOString()}` +
    (input.description ? `&body=${escapeUrlParam(input.description)}` : "") +
    (input.location ? `&location=${escapeUrlParam(input.location)}` : "");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Worker//Interviews//EN",
    "BEGIN:VEVENT",
    `UID:${input.start.getTime()}@worker.com`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(input.start)}`,
    `DTEND:${formatIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(input.title)}`,
    input.description
      ? `DESCRIPTION:${escapeIcsText(input.description)}`
      : "",
    input.location ? `LOCATION:${escapeIcsText(input.location)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  return { googleUrl, outlookUrl, ics };
}
