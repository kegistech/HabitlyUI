export const accessAPI = 'Auth/signup';
export const loginAPI='Auth/login';
export const forgotPasswordAPI='Auth/forgot-password';
export const verifyForgotPasswordOtpAPI='Auth/verify-forgot-password-otp';
export const resetPasswordAPI='Auth/reset-password';
export const countriesAPI = 'Master/countries';
export const statesAPI = 'Master/states';
export const updateWakeUpTimeAPI='Users/update-wakeup-time';
export const updateReflectionTimeAPI='Users/update-reflection-time';
export const updateRatingAPI='Users/update-rating';
export const editProfileAPI='Users/edit-profile';
export const settingUserAPI='Users/update-settings';
export const notificationsUserAPI='Users/update-notifications';
export const habitCategoriesAPI = 'Master/habit-categories';
export const habitsMasterAPI = 'Master/habits';
export const colorCodesAPI = 'Master/color-codes';
export const habitAPI='Habit';
export const habitsByDateAPI= 'Habit/list-by-date';
export const trackHabitAPI= 'Habit/track';
export const habitStatsAPI='Habit/stats';
export const archiveHabitAPI='Habit/archive';
export const upcomingHabitsAPI='Habit/upcoming';
export const changePasswordAPI = 'Users/change-password';
export const manageSubscriptionAPI='UserSubscription/manage-subscription';
export const userProfileSummaryAPI = 'Users/profile-summary';
export const updateRegisterTokenAPI='Users/register-token';
export const updateLanguageAPI = 'Users/update-language';
export const userScreenTrackingAPI = 'UserScreenTracking';

// Stats (all need the normal login; `today` is the user's local date, yyyy-MM-dd)
export const statsOverviewAPI = 'Stats/overview';
export const statsCalendarAPI = 'Stats/calendar';
export const statsBadgesAPI = 'Stats/badges';
export const statsInsightsAPI = 'Stats/insights';
export const statsHabitsAPI = 'Stats/habits';
export const statsHeatmapAPI = 'Stats/heatmap';
export const statsReportAPI = 'Stats/report';
export const statsExportAPI = 'Stats/export';
export const statsWeeklyReportSettingsAPI = 'Stats/weekly-report-settings';

// Admin Stats (admin ids only, 403 otherwise) and the daily activity ping (any logged-in user)
export const adminStatsOverviewAPI = 'admin/stats/overview';
export const activityPingAPI = 'activity/ping';

// Challenges (`api/challenges`, normal login; `today` is the user's local date, yyyy-MM-dd)
export const challengesAPI = 'challenges';
