# Stats API prompts

Ready-to-paste prompts for Claude Code in the **.NET Core API repo** (prompts 1–12), plus one for the **app repo** (prompt 13). Run them in order.

**Before prompt 1:** copy these app files into the API repo under `docs/app-contract/` (reference only): `STATS_UI_HANDOFF.md`, `src/services/stats/types.ts`, `src/services/stats/statsMath.ts`, `__tests__/statsMath.test.ts`.

## Rules every prompt follows

- **No breaking changes.** `Habit/stats`, `Habit/list-by-date`, `Habit/upcoming`, `Habit/track` and `Users/*` keep their routes, params and responses. New work = new `Stats/*` endpoints, or optional fields (missing = old behaviour).
- **No Pro check in the API.** Every endpoint needs only a normal login; the userId comes from the token. The app decides what is Pro (RevenueCat).
- **`today` comes from the client** (`yyyy-MM-dd`, the user's local date). Stats code never reads the server clock for "today". The weekly report job is the only exception (no client), and it uses UTC now plus the user's time zone.
- **Completion:** a habit is complete on a date when `SUM(app_habitTracking.ValueOFHabit) >= app_habit.ValueOFHabit`. Archived habits are excluded, soft-deleted rows are excluded, and one-time habits (`HabitType = 2`) are scheduled on `StartDate` only. Scheduling reuses the existing due-date logic. Streaks use the existing streak logic, unchanged.
- **Parity:** for a full calendar month, every number equals what `Habit/stats?month&year` returns today (the numbers the current Stats screen shows). If the existing code differs from the completion rule above, the existing code wins and the difference is reported.
- **Speed:** one habits query + one tracking query per request, `AsNoTracking`, then in-memory calculation. Index `(UserId, TrackDate, HabitId)`.
- **Text:** the API returns message keys + args, never sentences. Errors use `messageKey`: `stats.errors.invalidDate`, `stats.errors.invalidRange`, `stats.errors.rangeTooLong`, `stats.errors.habitNotFound`.

## Endpoint summary

| # | Endpoint | Create / update |
|---|---|---|
| 3 | `GET Stats/overview` (metrics, chart, streak) | CREATE |
| 4 | `GET Stats/calendar` (days + vacation days) | CREATE, plus an internal addition to `Users/update-settings` (response unchanged) |
| 5 | `GET Stats/badges` (all-time totals) | CREATE |
| 6 | `GET Stats/insights` | CREATE |
| 7 | `GET Stats/habits/{habitId}` | CREATE |
| 8 | `GET Stats/heatmap` | CREATE |
| 9 | `GET Stats/report` | CREATE |
| 10 | `GET Stats/export` | CREATE |
| 11 | `GET` / `PUT Stats/weekly-report-settings` | CREATE |
| 12 | Weekly report job + push | CREATE |

---

## 1. Analysis (read-only)

```
Read-only. Change nothing except the new file docs/STATS_API_ANALYSIS.md.
The mobile app needs new Stats endpoints; its contract is in docs/app-contract/.
Document, with file paths and line numbers:
1. How Habit/track writes app_habitTracking: one row per tap or one per day? Is ValueOFHabit a delta or a total? How TrackDate is stored (date or datetime, UTC or local) and how the client's ISO date string becomes a day. Same for list-by-date.
2. BaseEntity: soft-delete field, global query filters, audit fields.
3. Due-date logic: where GoalTypeId 1/2/3, GoalOnSunday..GoalOnSaturday, GoalRepeatAmount, StartDate, HabitType 2 and IsHabitArchive decide "scheduled on a date".
4. Habit/stats: how calendarDays (completionStatus, totalScheduledHabits, completedHabitsCount), totalPerfectDays, totalTimesCompleted, habitCompletionRate (rounding), averagePerDaily (divisor), currentStreak and longestStreak are calculated, for the account and with habitId. Do future days count?
5. Streak logic: where it lives; does it treat vacation or unscheduled days specially?
6. Vacation mode: where vacationModeOn is stored (Users/update-settings); is there any history?
7. User time zone (timeZoneId from sign-up) and language: where stored, can they be updated later?
8. Push: FCM sender, token storage (Users/register-token), payload format used today.
9. Background jobs: Hangfire, Quartz, hosted services? How reminders are scheduled.
10. Response envelope class, error handling, auth (how userId is read from the token), controller/service patterns, test project, EF migrations, DB provider, existing indexes on app_habitTracking.
End with "Differences from the completion rule" and "Questions for the owner" (real blockers only). No code.
```

## 2. Foundation: index, day engine, envelope

```
Read docs/STATS_API_ANALYSIS.md. Do not change any existing endpoint's behaviour or response.
1. Migration: index on app_habitTracking (UserId, TrackDate, HabitId). Nothing else.
2. StatsDates helper: parse today/from/to as yyyy-MM-dd (DateOnly, invariant culture). Bad format -> 400 stats.errors.invalidDate; from > to -> 400 stats.errors.invalidRange.
3. StatsDayEngine (pure): input = habits + tracking rows loaded with one query each (AsNoTracking, UserId from token, soft-deleted excluded, tracking limited to the range up to today, projected to HabitId/Date/Value). Output per habit per day: scheduled (existing due-date logic, reused), value = SUM of tracked values, goal = ValueOFHabit, done = value >= goal, progress = min(1, value/goal) (goal <= 0 -> done when value > 0). Archived habits excluded; one-time habits only on StartDate; nothing before StartDate; days after today are future (scheduled 0).
   Account day: scheduled = scheduled habits, completed = done habits, status 2 = all done (scheduled > 0), 1 = some done or some progress, 0 = none.
   If Habit/stats counts differently, follow Habit/stats and note it in a comment.
4. Envelope: add optional messageKey and messageArgs to the existing response class (null by default; existing endpoints' JSON stays the same).
Tests: engine cases (daily, weekly days, weekly GoalRepeatAmount, monthly, one-time, archived, soft-deleted, several taps per day, minutes habit); PARITY: engine month totals and every calendar day equal the existing Habit/stats calculation for the same data; date parsing.
```

## 3. Overview and chart

```
CREATE GET /api/Stats/overview  [Authorize], userId from token.
Query: from, to, today (yyyy-MM-dd), group = day | month (default day). Range max 3660 days (400 stats.errors.rangeTooLong).
Response data:
{
  "days": [ { "date": "2026-12-01", "scheduled": 4, "completed": 3, "status": 1 } ],
  "metrics": { "perfectDays": 2, "totalCompleted": 21, "completionRate": 78, "dailyAverage": 2.625 },
  "chart": [ { "key": "2026-12-01", "completed": 3, "scheduled": 4 } ],
  "streak": { "current": 5, "longest": 9 },
  "isEmpty": false
}
Logic:
- days: every date from..to; after today -> 0/0/0.
- metrics, dates <= today only: perfectDays = days with status 2; totalCompleted = sum completed; completionRate = round(sum completed / sum scheduled * 100), same rounding as Habit/stats, 0 if nothing scheduled; dailyAverage = totalCompleted / days with scheduled > 0 (raw number).
- If from..to is exactly one calendar month, metrics must equal Habit/stats?month&year for that month.
- chart: group=day -> one bar per day (key yyyy-MM-dd); group=month -> one bar per month (key yyyy-MM).
- streak: existing streak logic as of today.
- isEmpty: no day with scheduled > 0.
Edge cases: user with no habits -> zeros, isEmpty true (not an error); range before the account started -> zeros.
Tests: week, month (equals Habit/stats), year with group=month, future days, empty user, bad dates.
```

## 4. Calendar (with vacation days)

```
CREATE GET /api/Stats/calendar  [Authorize].
Query: year, month, today.
Response data:
{ "days": [ { "date": "2026-12-01", "scheduled": 4, "completed": 3, "status": 1 } ], "vacationDays": ["2026-12-03"] }
Logic:
- days: same values as Habit/stats calendarDays for that month (use the engine; must match).
- Vacation history (the API only stores the current vacationModeOn flag):
  a. New table app_vacationPeriod: Id, UserId, StartDate (date), EndDate (date, null = still on), BaseEntity fields. Index (UserId, StartDate).
  b. UPDATE (internal only) Users/update-settings: after the existing save succeeds, when vacationModeOn goes false -> true insert a period starting on the user's local date; true -> false set EndDate = local date - 1 (delete the period if that is before StartDate). Local date = optional new request field "today" when sent, else UTC now in the user's stored time zone. The response does not change.
  c. Backfill: users with vacationModeOn = true now get one open period starting today (no older history exists).
- vacationDays: dates of the month up to today covered by a period. Vacation does not change metrics or streaks.
Edge cases: on and off on the same day, open period, month in the future.
Tests: calendar days equal Habit/stats; vacation on 3 days; open period; old client without "today".
```

## 5. Badges (all-time totals)

```
CREATE GET /api/Stats/badges  [Authorize].
Query: today.
Response data:
{ "perfectDays": 41, "completions": 612, "daysTracked": 118, "longestStreak": 21, "firstDay": "2026-03-02" }
Logic:
- From the first day (the earlier of the user's CreatedOn local date and the first habit StartDate) to today.
- perfectDays = days with status 2; completions = sum of completed habits per day; daysTracked = days with something scheduled; longestStreak = existing streak logic; firstDay as above.
- The app turns these into badges (streak 3/7/14/30/60/100, perfect days 10/50/100, completions 50/250/1000) and uses firstDay as the earliest selectable date.
Edge cases: no habits -> zeros, firstDay = CreatedOn date.
Tests: zero user; totals over 3 months equal the sum of Habit/stats month totals; archived habit.
```

## 6. Pro insights

```
CREATE GET /api/Stats/insights  [Authorize]. No Pro check (the app gates it).
Query: from, to, today, period = week | month | year | all.
Port the formulas from docs/app-contract/statsMath.ts to a pure C# class, and port the matching cases from statsMath.test.ts as tests.
Load once: habits + tracking from min(from, today - 119 days) to today, including the previous period (same length, ending the day before from).
Response data:
{
  "strength": { "overall": 68, "habits": [ { "habit": { "id": 12, "name": "Read", "color": "#6366F1", "valueTypeName": "Times", "isTimeBased": false }, "score": 86, "change7d": 4, "trend": "up" } ] },
  "trend": { "current": 78, "previous": 64, "delta": 14 },
  "weekdays": { "days": [ { "weekday": 0, "scheduled": 10, "completed": 6, "rate": 60 } ], "best": 1, "worst": 6 },
  "time": { "totalMinutes": 315, "avgPerActiveDay": 45, "bestDay": { "date": "2026-12-02", "minutes": 70 } },
  "smart": { "unlocked": true, "daysTracked": 118, "required": 7, "items": [ { "kind": "strongest", "key": "stats.insights.smart.strongest", "args": { "habit": "Read", "n": 86 } } ] },
  "correlations": { "items": [ { "a": { "id": 3, "name": "Walk", "color": "#F472B6", "valueTypeName": "Times", "isTimeBased": false }, "b": { "id": 4, "name": "Meditate", "color": "#A78BFA", "valueTypeName": "Minutes", "isTimeBased": true }, "withA": 82, "withoutA": 41 } ] }
}
Logic:
- Habits: regular, not archived. color = ColorCode hex; isTimeBased = ValueTypeId == 2.
- strength: per habit, each scheduled day s = 0.9*s + 0.1*progress (start 0, real progress = min(1, value/goal)); unscheduled days unchanged; score = round(s*100); change7d = score now - score 7 days ago; trend up >= 2, down <= -2, else flat; sort by score desc; overall = round(average).
- trend: completion rate of from..min(to, today) vs the previous period of the same length; previous and delta null when that period is before firstDay or period = all.
- weekdays: rate per weekday (0 = Sunday) over the period up to today; best/worst among weekdays with scheduled > 0; null if fewer than 2 such weekdays or all rates are equal.
- time: null if the user has no minutes habit. Otherwise totalMinutes = sum of tracked minutes in the period; avgPerActiveDay = round(total / days with minutes > 0); bestDay = day with most minutes (null if 0).
- smart: unlocked when daysTracked (all time) >= 7. Up to 4 items in this order: strongest (n = score), slipping (first habit with change7d <= -3, n = abs), weakWeekday (args.day = weekday number), then improving (trend delta >= 5, n = delta) or else improvingHabit (change7d >= 3, n = change). key = "stats.insights.smart.<kind>"; arg names exactly habit, day, n.
- correlations: last 90 days; for each pair (A, B) only days where both are scheduled; need >= 5 days with A done and >= 3 without; withA / withoutA = % of those days with B done; keep when withA - withoutA >= 15; top 3 by the difference.
Edge cases: no habits -> empty lists, overall 0, time null; goal 0; habit created inside the window.
Tests: ported statsMath cases; real-progress strength; time totals for a year; smart keys and args; correlations thresholds.
```

## 7. Habit detail

```
CREATE GET /api/Stats/habits/{habitId}  [Authorize].
Query: today.
Response data:
{
  "habit": { "id": 12, "name": "Meditate", "color": "#A78BFA", "valueTypeName": "Minutes", "isTimeBased": true },
  "currentStreak": 5, "longestStreak": 14, "completionRate": 72, "strength": 64,
  "weekdays": [ { "weekday": 0, "scheduled": 13, "completed": 9, "rate": 69 } ],
  "heatmap": [ { "date": "2026-09-10", "level": 3 } ],
  "totalCount": 54, "totalMinutes": 980
}
Logic (window = last 90 days to today; strength warms up over 120 days):
- Habit must belong to the user and not be soft-deleted, else 404 stats.errors.habitNotFound. Archived habits are allowed.
- Streaks: existing per-habit streak logic (same as Habit/stats?habitId).
- completionRate = round(done scheduled days / scheduled days * 100); strength = formula from prompt 6.
- heatmap: 90 entries oldest first; level 0 not scheduled or future, 1 none, 2 progress < 0.5, 3 progress >= 0.5, 4 done.
- totalCount = done days; totalMinutes = tracked minutes in the window for minutes habits, else null.
Tests: another user's habit -> 404; minutes habit; times habit; archived; one-time.
```

## 8. Year heatmap

```
CREATE GET /api/Stats/heatmap  [Authorize].
Query: year, today.
Response data:
{ "year": 2026, "firstYear": 2025, "perfectDays": 41, "days": [ { "date": "2026-01-01", "level": 4, "completed": 3, "scheduled": 3 } ] }
Logic:
- Every date of the year. level 0 = nothing scheduled or future, 1 = none done, 2 = under half done, 3 = half or more, 4 = all done.
- perfectDays = days with level 4. firstYear = year of the user's first day (prompt 5).
- Day values equal Habit/stats calendarDays for each month.
Edge cases: current year (future days level 0), year before the account started (all 0), leap year.
Tests: levels at each boundary, leap year, parity with Habit/stats for one month.
```

## 9. Report card

```
CREATE GET /api/Stats/report  [Authorize]. Returns all fields; the app hides the Pro part for free users.
Query: period = week | month, today. Current period only (week = Sunday to Saturday containing today; month = calendar month of today).
Response data:
{
  "period": "week", "from": "2026-12-06", "to": "2026-12-12",
  "completionRate": 82, "totalCompleted": 23, "perfectDays": 3, "currentStreak": 5,
  "pro": { "strength": 68, "bestWeekday": 1, "topHabit": "Read", "trendDelta": 6 }
}
Logic: basic fields = Stats/overview metrics for the range (month equals Habit/stats); currentStreak = existing logic; pro = insights for the same range (strength.overall, weekdays.best, top habit name, trend.delta). Reuse the services of prompts 3 and 6; one habits + one tracking query.
Edge cases: no habits -> zeros, topHabit null, nulls where there is no data.
Tests: week and month values equal overview and insights for the same range.
```

## 10. CSV export

```
CREATE GET /api/Stats/export  [Authorize]. JSON rows; the app builds the CSV file.
Query: from, to, today. Max 366 days (400 stats.errors.rangeTooLong). to is clamped to today; from is clamped to the user's first day.
Response data:
{ "rows": [ { "date": "2026-12-01", "habit": "Read", "scheduled": true, "status": "done", "value": 20, "goal": 20, "unit": "Minutes" } ] }
Logic: one row per habit per date (dates ascending, then habit name) for habits that existed that day (StartDate <= date, not archived, not soft-deleted). status: done; partial (0 < value < goal); missed (scheduled, value 0); not_scheduled (tracked values on unscheduled days keep their value). unit = value type name.
Tests: 367 days -> 400; each status; one-time habit; clamping.
```

## 11. Weekly report setting (on/off)

```
CREATE GET and PUT /api/Stats/weekly-report-settings  [Authorize].
PUT body: { "enabled": true, "timeZoneId": "Asia/Kolkata" }
GET / PUT response data: { "enabled": true, "timeZoneId": "Asia/Kolkata" }
Logic:
- New table app_weeklyReportSetting: UserId (unique), Enabled (bit, default false), TimeZoneId (string), UpdatedOn.
- The app sends enabled = (user is Pro AND the toggle is on) at every start and when the toggle changes, so the API needs no Pro check. Default false: free users and older app versions get no push.
- timeZoneId is IANA; validate with TimeZoneInfo.TryFindSystemTimeZoneById (convert IANA <-> Windows if the server runs on Windows). Invalid -> keep the old value, do not fail. Also update the user's stored time zone if the analysis found one.
- GET with no row -> { "enabled": false, "timeZoneId": null }.
Tests: create, update, invalid time zone ignored, GET without a row.
```

## 12. Weekly report job and push

```
CREATE the weekly report push. Reuse the existing FCM sender and job setup from the analysis; no new NuGet package (use a BackgroundService + PeriodicTimer if nothing exists).
1. Table app_weeklyReportLog: Id, UserId, WeekStart (date), SentAt (UTC), Status (sent / failed / skipped), Error. Unique index (UserId, WeekStart) = dedupe.
2. Job runs every hour (minute 5). For each user with Enabled = true and at least one push token:
   - local = UtcNow in the user's TimeZoneId (fallback UTC);
   - send when local is Sunday and local hour >= 19 (catch-up until 23:59 if a run was missed);
   - insert the log row first (WeekStart = local date); send only if the insert succeeded (safe with several servers);
   - week = the Sunday-to-Saturday week that ended yesterday: from = local date - 7, to = local date - 1; compute completed, scheduled, rate with the day engine (one habits + one tracking query per user; users in pages of 200).
3. Push payload (same format as existing pushes):
   data: { "type": "weekly_report", "link": "habitly://stats", "titleKey": "notifications.weeklyReport.pushTitle", "bodyKey": "notifications.weeklyReport.pushBodyStats", "args": "{\"completed\":23,\"scheduled\":28,\"rate\":82}", "weekStart": "2026-12-06" }
   Use bodyKey "notifications.weeklyReport.pushBody" with args "{}" when scheduled = 0.
   notification (shown by the OS while the app is closed): the same two texts in the user's language from a small server resource copied from the app's translation files (en fallback). This is the only translated text on the server.
   Android channel "common_announcements"; iOS default sound.
4. Invalid tokens: handle as the existing push code does. Failures go in the log row.
5. Config Stats:WeeklyReport:Enabled (default false until the app release with prompt 13 is live).
Tests: time zones (UTC+5:30, UTC-8, a DST week); Sunday 18:59 no, 19:00 yes, 23:30 catch-up; second run sends nothing (dedupe); disabled user skipped; scheduled 0 uses pushBody.
```

---

## 13. App repo: switch to the real endpoints

```
Read CLAUDE.md, STATS_UI_HANDOFF.md and the new API endpoints (prompts 3-12 of STATS_API_PROMPTS.md, or the API's docs). The owner approves the API call changes listed here. Keep all CLAUDE.md rules (no protected files, no new libraries, every string in all 20 languages inserted as text, __DEV__ logging, small batches with an explanation each).
1. apiendpoints.ts: add new exports only: Stats/overview, Stats/calendar, Stats/badges, Stats/insights, Stats/habits, Stats/heatmap, Stats/report, Stats/export, Stats/weekly-report-settings.
2. statsRepository.ts: every call sends today = dayKey(new Date()). Replace method bodies, keep signatures and return types so the UI does not change:
   - getPeriodStats -> Stats/overview (from/to from periodRange; group=month for year/all). getStreak -> overview streak.
   - getMonth (calendar) + getVacationDays -> Stats/calendar (vacation source 'api').
   - getLifetime -> Stats/badges; useStatsFirstDay -> firstDay (profile createdOn as offline fallback).
   - getInsights -> Stats/insights (smart items use key + args; time is real for every period; drop SAMPLE_TIME_TOTALS).
   - getHabitInsight -> Stats/habits/{id} (real minutes; drop the 25-minute sample).
   - getYearHeatmap -> Stats/heatmap. getReportCard -> Stats/report (still hide the pro part for free users). getExportRows -> Stats/export; add value, goal, unit columns at the end of the CSV header.
   - Remove helpers that are no longer used; keep statsMath.ts and its tests. Keep the cache (stats_cache_v1:<id>) and the offline banner. Translate messageKey errors when the key exists, else the existing generic error.
3. Remove the mocks and every "Preview data" chip (StatsCardHeader preview/PreviewChip, StatsCalendar vacationIsPreview, TimeTotalsCard, habit detail minutes). Keep SAMPLE_INSIGHTS / SAMPLE_HABITS for the locked preview only. Keep the stats.preview key in the files.
4. Keep the tester IDs [1, 5] in src/config/statsAccess.ts and useStatsAccess unchanged (Pro stays app-side via RevenueCat).
5. Weekly report becomes a server push:
   - WeeklyReportHost and the toggle card call PUT Stats/weekly-report-settings with enabled = isPro && toggle on, and timeZoneId = Intl.DateTimeFormat().resolvedOptions().timeZone; at every start and on toggle or Pro change. Keep AsyncStorage weekly_report_enabled as the local toggle value.
   - Stop scheduling the local Notifee notification; syncWeeklyReport only cancels 'weekly_report'.
   - Foreground FCM (notificationService): for data.type 'weekly_report', show the title/body from data.titleKey / data.bodyKey / JSON.parse(data.args) via i18n, keep data.link. Make sure taps from background and closed states open data.link through openAppLink.
   - Add notifications.weeklyReport.pushBodyStats = "You completed {{completed}} of {{scheduled}} habits ({{rate}}%). See your week." in all 20 languages, and give the texts to the owner for the server resource (prompt 12).
6. Users/update-settings: add the optional "today" field to the vacation toggle payload.
7. Verify on a real account: Month metrics for this and last month equal the previous build (same as Habit/stats); Week totals equal the sum of the calendar days; streak, badges, insights, heatmap, report and export look right for a Pro user, a tester ID and a free user (locked view); the weekly push opens Stats on Android and iOS (foreground, background, closed).
8. Update STATS_UI_HANDOFF.md (sources become API, mocks gone), CLAUDE.md (Stats section, weekly report is server-sent) and the tests (weeklyReport.test.ts, repository mapping tests). Run npx tsc --noEmit, npm run lint, npm test. Report changed files, FEATURES.md items to re-check and anything that did not match the API.
```
