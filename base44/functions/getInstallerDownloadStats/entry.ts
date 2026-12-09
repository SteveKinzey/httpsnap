import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// The HTTPSNAP property in Google Analytics 4. The site already reports one
// download_click event for every click on a download button, so this reads that
// existing count rather than opening a write endpoint for anonymous visitors.
const PROPERTY_ID = '557871083';
const EVENT_NAME = 'download_click';

const runReport = async (accessToken, body) => {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY_ID}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    }
  );
  if (!res.ok) throw new Error(`Analytics answered ${res.status}`);
  return res.json();
};

// Admin-only: the download total shown on the private build status page.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_analytics');

    const report = await runReport(accessToken, {
      dateRanges: [
        { startDate: '2020-01-01', endDate: 'today' },
        { startDate: '30daysAgo', endDate: 'today' },
        { startDate: '7daysAgo', endDate: 'today' },
      ],
      metrics: [{ name: 'eventCount' }],
      dimensionFilter: {
        filter: { fieldName: 'eventName', stringFilter: { value: EVENT_NAME, matchType: 'EXACT' } },
      },
      limit: 3,
    });

    const rows = Array.isArray(report.rows) ? report.rows : [];
    const count = (index) => {
      const row = rows.find((item) => item.dimensionValues?.[0]?.value === `date_range_${index}`);
      return Number(row?.metricValues?.[0]?.value || 0);
    };

    return Response.json({
      total: count(0),
      last30Days: count(1),
      last7Days: count(2),
      eventName: EVENT_NAME,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}