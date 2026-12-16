const dateFormat = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Seoul", year:"numeric", month:"2-digit", day:"2-digit"});
export function daysLabel(deadline, now = new Date()) {
  const parts = Object.fromEntries(dateFormat.formatToParts(now).map(({type,value}) => [type,value]));
  const today = [parts.year, parts.month, parts.day].join("-");
  const days = (Date.parse(deadline) - Date.parse(today)) / 86400000;
  if (days === 0) return "D-Day";
  return days > 0 ? "D-" + days : "D+" + Math.abs(days);
}
