# Stats UI handoff (for the API step)

This file lists every Stats screen and card: the data it needs, where that data comes from today, the exact TypeScript shape the UI reads, and the rules the UI applies on top.

Use it to plan the server work. When an endpoint returns one of these shapes, swap the method body in `src/services/stats/statsRepository.ts` and leave the UI alone.

- **Shapes:** all types are in `src/services/stats/types.ts`. The UI imports only from there.
- **Calculations:** pure functions in `src/services/stats/statsMath.ts`, covered by `__tests__/statsMath.test.ts`.
- **Sample data:** `src/services/stats/sampleData.ts`.

## Sources

| Mark | Meaning |
|---|---|
| **API** | Returned by the server: `Stats/overview`, `Stats/calendar`, `Stats/badges`, `Stats/insights`, `Stats/habits/{id}`, `Stats/heatmap`, `Stats/report`, `Stats/export`, `Stats/weekly-report-settings`, plus `Habit/list-by-date` for the day sheet. |
| **COMPUTED** | Calculated on the phone from those numbers (motivation state, badge list). |

Every Stats call sends `today` (the user's local date). The API has no Pro check; the app decides what is Pro. There is no sample data on real screens (`sampleData.ts` is only for the locked preview), so there are no "Preview data" chips; the `stats.preview` key stays in the files.

Errors carry a message key (`stats.errors.invalidDate`, `invalidRange`, `rangeTooLong`, `habitNotFound`). Screens show its translation (`statsErrors.ts`), else their generic message.

Every repository method returns `Loaded<T>`:

```ts
interface Loaded<T> {
  data: T;
  offlineSince: number | null; // ms since epoch; set when the network failed and the saved copy is shown
}
```

## Global rules

- **Dates.** Day keys are local `YYYY-MM-DD` strings (`DayKey`). Weeks run Sunday to Saturday. Requests to `Habit/list-by-date` use the same format as Today: the local day at the current time of day, sent with `toISOString()`.
- **Cache.** Responses are reused from memory for 60 s for current data and for 30 min for past periods (the CSV export is not cached). The last good response of each call is saved per user in AsyncStorage `stats_cache_v1:<id>`, and is read only when the network fails. Pull to refresh clears the memory cache.
- **Offline.** If any part of a screen came from the saved copy, the screen shows the banner "Offline · showing data from {time}" (`stats.states.offline`).
- **Pro access.** `useStatsAccess()` returns `isPro` = the RevenueCat `'Habitly Pro'` entitlement **or** a user ID in `STATS_ALLOWLIST_USER_IDS = [1, 5]` (`src/config/statsAccess.ts`, `TODO(API)`, easy to remove). The entitlement is `userData.isProUser` from SubscriptionContext, overridden by RevenueCat's customer-info updates (`services/stats/proEntitlement.ts`, one listener for the app). So a purchase or restore unlocks Stats at once, and an expired entitlement locks it again, without a restart. SubscriptionContext and the purchase flow are unchanged.
- **What is free and what is Pro:**
  - Free: the Week and Month tabs, streak, metrics, chart, motivation, calendar, day sheet, badges, and the basic report card.
  - Pro: the Year and All tabs, the Insights section, habit detail, year heatmap, the Pro part of the report card, CSV export, and the weekly report push.
- **Locked Pro view** (`components/stats/insights/LockedInsights.tsx`), designed to convert:
  - The real Strength, Trend and Weekday cards drawn from `SAMPLE_INSIGHTS` (never the user's data), each with a crown "PRO" badge on its title. They are hidden from screen readers and not tappable.
  - A repeated crown "PRO" watermark (8% opacity), a 35% scrim (no blur library is installed) and a gradient fade after the 3 cards. The free stats above stay fully visible.
  - A "Sample preview" label (screen readers hear "These cards show example data, not yours").
  - A panel: crown icon, headline, 3 benefit lines (see your strongest days, track habit strength, share weekly reports) and the primary "Unlock with Pro" button (screen-reader label "Unlock with Pro. Opens the subscription screen.").
  - Headline: "Habits completed: {n}. See which day you're strongest." when the user's **free** all-time completions (`LifetimeTotals.completions`) are 2 or more; otherwise "Unlock your insights". The wording avoids plural forms so it reads right in every language.
  - The panel is in the normal layout (minimum height 560 dp), so large font sizes make the block taller instead of cutting it off. The app has a dark theme only; the colours come from the design tokens.
- **Pro entry points.** For free users, the heatmap, report card and export rows show a crown "Pro" badge. Heatmap and export open the paywall. The report card still opens, because its basic fields are free and only its Pro part is locked. Year and All tabs show a lock and open the paywall.
- **Paywall.** Every Stats paywall opens through `openStatsPaywall` (`services/stats/statsPaywall.ts`), which tracks `Paywall_Open_stats_locked` (source `stats_locked`). If the entitlement turns on within 60 minutes after that, `Stats_Purchase_stats_locked` is tracked once (purchase or restore).
- **Analytics.** Events go through `trackUserActivity` (the existing endpoint) and are listed at the end of this file.

---

## Stats tab (`src/screens/Stats/index.tsx`)

Screen states, in this order:

1. **Loading.** Skeleton (`StatsSkeleton`).
2. **Error.** No data and no saved copy: error state with a "Try again" button.
3. **New user.** `LifetimeTotals.daysTracked === 0` and the current period is empty. Shows the motivation card, the empty state "No stats yet" with a "Go to Today" button, and the badges.
4. **Normal.** The cards below, top to bottom.

The header TRY PRO button is hidden through `AppLayout hideProButton`. Its default is unchanged for the other screens.

### 1. Period tabs + period switcher

| | |
|---|---|
| Data | `Period`, `offset` (0 = current, -1 = previous, and so on) |
| Source | UI state |
| Shape | `type Period = 'week' \| 'month' \| 'year' \| 'all'` |
| Rules | <ul><li>Default is Month.</li><li>For free users, Year and All show a lock; tapping one opens the paywall and the selection does not change.</li><li>The switcher goes back without limit and forward only to the current period. It is hidden for All.</li><li>The title is the localized range (`formatPeriodTitle`).</li></ul> |

### 2. Streak card

| | |
|---|---|
| Data | Current streak, longest streak |
| Source | **API**: `streak` from `Stats/overview` (current month) |
| Shape | see below |
| Rules | <ul><li>Chip text: `isRecord` → "New record! Keep it going".</li><li>`current === 0` → "Complete today's habits to start a streak".</li><li>Otherwise → "{N days} to beat your record", where N = `daysToBeatRecord`.</li></ul> |

```ts
interface StreakInfo {
  current: number;
  longest: number;
  daysToBeatRecord: number; // longest - current + 1; 0 while holding the record
  isRecord: boolean;        // current >= longest && current > 0
  source: DataSource;
}
```

### 3. Metrics (2x2)

| | |
|---|---|
| Data | Perfect days, total completed, completion rate, daily average |
| Source | **API**: `metrics` from `Stats/overview`. A full month shows the same numbers as `Habit/stats`; other periods show the rate as a whole percent. |
| Shape | see below |
| Rules | <ul><li>The rate is shown as `N%` and the daily average with one decimal.</li><li>The label "Average per daily" is now "Daily average" (`stats.dailyAverage`); the old key stays in the files.</li><li>In development, a warning is logged if the computed Month numbers differ from the API numbers.</li></ul> |

```ts
interface PeriodMetrics {
  perfectDays: number;
  totalCompleted: number;
  completionRate: number; // whole percent 0-100
  dailyAverage: number;   // completed per day that had at least one habit scheduled
  source: DataSource;
}
```

### 4. Completion chart

| | |
|---|---|
| Data | Completed vs scheduled per bar |
| Source | **API**: `chart` from `Stats/overview` (`group=month` for Year and All) |
| Shape | `ChartBar[]`, `interface ChartBar { key: string; completed: number; scheduled: number }` |
| Rules | <ul><li>Week: 7 daily bars. Month: one bar per day.</li><li>Year: 12 monthly bars (`key = 'YYYY-MM'`). All: the last 12 months.</li><li>Drawn with SVG.</li><li>One screen-reader label with the totals.</li></ul> |

### 5. Motivation card

| | |
|---|---|
| Data | Today, yesterday, streak, days tracked |
| Source | **COMPUTED** |
| Shape | `interface Motivation { state: MotivationState; days?: number }` |
| Rules | <ul><li>The first match wins: `allDoneToday` → `newRecord` → `nearRecord` (still needs 1–2 days) → `milestone` (current streak is 3/7/14/30/60/100) → `comeback` (yesterday missed, something done today) → `newUser` (fewer than 3 days tracked) → `default`.</li><li>The `default` text is the old quote.</li></ul> |

### 6. Calendar + day sheet

| | |
|---|---|
| Data | <ul><li>Per day of the shown month: scheduled, completed, status.</li><li>Vacation days.</li><li>The day sheet: that day's habits.</li></ul> |
| Source | <ul><li>Days and vacation days: **API** `Stats/calendar`.</li><li>Day sheet: **API** `Habit/list-by-date` (the same call as Today).</li><li>Settings sends `today` with the vacation toggle (`Users/update-settings`).</li></ul> |
| Shape | see below |
| Rules | <ul><li>Legend: complete (`status 2`), partial (`status 1` or completed > 0), missed (scheduled > 0, nothing done), vacation. A day with nothing scheduled, or a future day, gets no mark.</li><li>The calendar keeps its own month, independent of the period tabs, like the old screen.</li><li>The day sheet shows "Done" or "{done} / {target} {unit}" per habit, an empty state, or an error with "Try again".</li></ul> |

```ts
interface DayStat { date: DayKey; scheduled: number; completed: number; status: 0 | 1 | 2 }
interface DayHabit {
  id: number; name: string; color: string;
  completedValue: number; targetValue: number; valueTypeName: string; isCompleted: boolean;
}
type LegendStatus = 'complete' | 'partial' | 'missed' | 'vacation' | 'none' | 'future';
```

### 7. Badges (free)

| | |
|---|---|
| Data | Longest streak, all-time perfect days, all-time completions |
| Source | **API**: `Stats/badges` (totals and first day); longest streak from `Stats/overview`. The badge list is **COMPUTED**. |
| Shape | see below |
| Rules | <ul><li>Thresholds: streak 3/7/14/30/60/100, perfect days 10/50/100, completions 50/250/1000.</li><li>`next` = the unearned badge with the smallest remaining share. A progress bar shows `value / threshold`.</li></ul> |

```ts
interface Badge { id: string; kind: 'streak' | 'perfectDays' | 'completions'; threshold: number; earned: boolean; value: number }
interface BadgesState { earned: Badge[]; next: Badge | null; source: DataSource }
interface LifetimeTotals { perfectDays: number; completions: number; daysTracked: number; source: DataSource }
```

### 8. Insights section (Pro)

Loaded with `getInsights(periodStats, firstDay, daysTracked)`. Free users get the locked view instead.

```ts
interface Insights {
  strength: StrengthSummary;
  trend: TrendInfo;
  weekdays: WeekdayInsight;
  time: TimeTotals | null; // null = no time-based habit -> card hidden
  smart: SmartInsightsState;
  correlations: CorrelationsState;
}
```

All six cards come from one call, **API** `Stats/insights?from&to&period`.

#### 8a. Habit strength

| | |
|---|---|
| Source | **API** `Stats/insights` |
| Shape | see below |
| Rules | <ul><li>On each scheduled day, `s = 0.9·s + 0.1·progress`, starting at 0; shown 0–100.</li><li>Unscheduled days leave it unchanged.</li><li>`change7d` = now minus 7 days ago. Trend: up when ≥ +2, down when ≤ −2, flat otherwise.</li><li>Habits are sorted strongest first; tapping one opens Habit detail.</li></ul> |

```ts
interface HabitRef { id: number; name: string; color: string; valueTypeName: string; isTimeBased: boolean }
interface HabitStrength { habit: HabitRef; score: number; change7d: number; trend: 'up' | 'down' | 'flat' }
interface StrengthSummary { overall: number; habits: HabitStrength[]; source: DataSource }
```

One-time tasks are left out.

#### 8b. Trend

| | |
|---|---|
| Source | **API** `Stats/insights` |
| Shape | `interface TrendInfo { current: number; previous: number \| null; delta: number \| null; source: DataSource }` |
| Rules | <ul><li>Completion rate of this period vs the previous period of the same length.</li><li>`previous` is null before the account started; the card then says "Not enough history".</li><li>All has no previous period.</li></ul> |

#### 8c. Best and hardest weekday

| | |
|---|---|
| Source | **API** `Stats/insights` |
| Shape | see below |
| Rules | <ul><li>The rate per weekday over the period.</li><li>Best = highest rate and worst = lowest, among weekdays with at least one scheduled habit.</li><li>Null when there is not enough data.</li></ul> |

```ts
interface WeekdayStat { weekday: number /* 0 Sun..6 Sat */; scheduled: number; completed: number; rate: number }
interface WeekdayInsight { days: WeekdayStat[]; best: number | null; worst: number | null; source: DataSource }
```

#### 8d. Time totals

| | |
|---|---|
| Source | **API** `Stats/insights` (`time`), real minutes for every period |
| Shape | `interface TimeTotals { totalMinutes: number; avgPerActiveDay: number; bestDay: { date: DayKey; minutes: number } \| null; source: DataSource }` |
| Rules | <ul><li>Hidden when the user has no time-based habit (`time` is null).</li></ul> |

#### 8e. Smart insights

| | |
|---|---|
| Source | **API** `Stats/insights` |
| Shape | see below |
| Rules | <ul><li>Locked until 7 tracked days: "Track for 7 days to unlock insights" with a progress bar.</li><li>Then up to 4 sentences: strongest habit, a slipping habit (−3 or worse in 7 days), the weakest weekday, and either improving overall (+5 or more) or an improving habit (+3 or more).</li></ul> |

```ts
type SmartInsightKind = 'strongest' | 'slipping' | 'weakWeekday' | 'improving' | 'improvingHabit';
interface SmartInsight { kind: SmartInsightKind; habitName?: string; weekday?: number; value?: number }
interface SmartInsightsState { unlocked: boolean; daysTracked: number; required: number; items: SmartInsight[]; source: DataSource }
```

#### 8f. Correlations

| | |
|---|---|
| Source | **API** `Stats/insights` |
| Shape | see below |
| Rules | <ul><li>Only days when both habits were scheduled count.</li><li>Needs at least 5 days with A done and 3 without.</li><li>Kept when B's rate with A minus its rate without A is at least 15 points. Top 3 by lift.</li><li>The card always shows "Patterns, not proof."</li></ul> |

```ts
interface Correlation { a: HabitRef; b: HabitRef; withA: number; withoutA: number }
interface CorrelationsState { items: Correlation[]; source: DataSource }
```

### 9. Tools rows

Year heatmap (Pro), Report card (everyone, Pro part locked), Export data (Pro). For a free user every row shows a crown "Pro" badge; heatmap and export open the paywall.

---

## Habit detail (Pro) (`StatsHabitDetailScreen`, route `StatsHabitDetail { habit: HabitRef }`)

| | |
|---|---|
| Source | **API** `Stats/habits/{id}` (real minutes) |
| Shape | see below |
| Rules | <ul><li>The 90-day heatmap is in weekly columns, Sunday at the top. Levels follow the year heatmap.</li><li>Free users see the Pro gate.</li></ul> |

```ts
interface HabitInsight {
  habit: HabitRef;
  currentStreak: number;
  longestStreak: number;
  completionRate: number; // last 90 days
  strength: number;
  weekdays: WeekdayStat[];
  heatmap: { date: DayKey; level: 0 | 1 | 2 | 3 | 4 }[]; // last 90 days, oldest first
  totalCount: number;
  totalMinutes: number | null;
  sources: { streak: DataSource; computed: DataSource; minutes: DataSource | null };
}
```

## Year heatmap (Pro) (`YearHeatmapScreen`, route `YearHeatmap`)

| | |
|---|---|
| Source | **API** `Stats/heatmap?year` |
| Shape | `interface HeatmapDay { date: DayKey; level: 0 \| 1 \| 2 \| 3 \| 4; completed: number; scheduled: number }` |
| Rules | <ul><li>Levels: 0 = nothing scheduled or a future day, 1 = none done, 2 = under half, 3 = half or more, 4 = all done.</li><li>The year switcher runs from the account's first year to the current year.</li><li>Tapping a day shows "{date} · {completed} of {scheduled} done".</li><li>The header counts level-4 days.</li></ul> |

## Report card (`ReportCardScreen`, route `ReportCard`)

| | |
|---|---|
| Source | **API** `Stats/report?period`. The Pro part is returned to everyone and hidden from free users by the app. |
| Shape | see below |
| Rules | <ul><li>Weekly or monthly toggle, current period only.</li><li>The card is drawn in SVG (brand "HabitZest"). Share exports it as a 1080 px wide PNG through the Svg `toDataURL` and opens the share sheet.</li><li>Free users get a card without the Pro part, plus a Pro gate under it.</li></ul> |

```ts
interface ReportCard {
  period: 'week' | 'month';
  range: PeriodRange;
  completionRate: number;
  totalCompleted: number;
  perfectDays: number;
  currentStreak: number;
  pro: { strength: number; bestWeekday: number | null; topHabit: string | null; trendDelta: number | null };
}
```

## CSV export (Pro) (`ExportDataScreen`, route `ExportData`)

| | |
|---|---|
| Source | **API** `Stats/export?from&to` |
| Shape | `{ date: DayKey; habit: string; scheduled: boolean; status: 'done' \| 'partial' \| 'missed' \| 'not_scheduled'; value: number; goal: number; unit: string }[]` |
| Rules | <ul><li>Presets: 7, 30 and 90 days, this year, or custom (date picker, no future days, nothing before the account started).</li><li>At most 366 days.</li><li>The file has English headers `date,habit,scheduled,status,value,goal,unit`, CRLF line endings and a UTF-8 BOM. It is shared as `text/csv`.</li></ul> |

## Weekly report push (Pro)

| | |
|---|---|
| Source | Sent by the server (Sunday from 19:00 in the user's time zone). The app calls `PUT Stats/weekly-report-settings` `{ enabled, timeZoneId }`. |
| Storage | AsyncStorage `weekly_report_enabled` (`'false'` = off; missing = on) |
| Rules | <ul><li>`enabled` = Pro and toggle on. Sent at app start (`WeeklyReportHost`), on Pro changes and on the toggle, only when signed in.</li><li>The old local notification `weekly_report` is cancelled.</li><li>Push data: `type: weekly_report`, `link: habitly://stats`, `titleKey`, `bodyKey`, `args` (JSON), `weekStart`. While the app is open the text is translated on the phone; otherwise the system shows the server's text.</li><li>A tap opens the Stats tab (foreground, background and closed), only for signed-in users.</li></ul> |
| UI | A card on the Notifications screen. For free users it shows a gold PRO pill that opens the paywall. |

## Analytics events (`trackUserActivity`)

| Group | Events |
|---|---|
| Stats tab | `Stats`, `Stats_Period_<week\|month\|year\|all>`, `Stats_DayOpened`, `Stats_Retry` |
| Paywall and locks | `Stats_ProLocked_<year\|all\|heatmap\|export>`, `Stats_ProLocked_<HabitDetail\|YearHeatmap\|ReportCard\|Export>`, `Stats_UnlockTap_<place>` |
| Insights | `Stats_InsightsLockedView`, `Stats_InsightsUnlockTap` |
| Paywall source | `Paywall_Open_stats_locked` (every paywall opened from Stats), `Stats_Purchase_stats_locked` (entitlement on within 60 min of it) |
| Pro screens | `Stats_HabitDetail`, `Stats_YearHeatmap`, `Stats_ReportCard`, `Stats_ReportShare_<week\|month>`, `Stats_Export`, `Stats_ExportCsv_<preset>` |
| Weekly report | `WeeklyReport_On`, `WeeklyReport_Off`, `Stats_UnlockTap_WeeklyReport` |

## API wishlist (summary)

| Need | Replaces | Saves |
|---|---|---|
| Range metrics `Habit/stats?from&to` | Computed Week / Year / All metrics | One call per month |
| Lifetime totals | Summing every month since sign-up | Up to 12+ calls |
| Vacation days `DayKey[]` | Empty mock set | n/a (new data) |
| Minutes per day (account and per habit) | One `list-by-date` call per day; mock for Year / All and habit detail | Up to 31 calls; removes mocks |
| Per-habit day progress values | Partial counted as 0.5 | More accurate strength |
| Export rows `Habit/export?from&to` | Per-habit, per-month calls | Habits × months calls |
| Pro allowlist from the server | `STATS_ALLOWLIST_USER_IDS` | n/a |
