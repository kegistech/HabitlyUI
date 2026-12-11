import { useEffect } from 'react';

import { useStatsAccess } from '../../hooks/useStatsAccess';
import { syncWeeklyReport } from '../../services/stats/weeklyReport';

/**
 * Keeps the server's weekly report setting in step with Pro access (mounted once in App.tsx inside
 * SubscriptionProvider). Renders nothing.
 */
const WeeklyReportHost: React.FC = () => {
  const { isPro, loading } = useStatsAccess();
  useEffect(() => {
    if (!loading) {
      syncWeeklyReport(isPro);
    }
  }, [isPro, loading]);
  return null;
};

export default WeeklyReportHost;
