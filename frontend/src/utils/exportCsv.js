/**
 * Export Moodio Event Log Table rows as a UTF-8 CSV file.
 */
export function exportEventLogsToCsv(eventLogs, filenamePrefix = 'moodio_event_log') {
  if (!eventLogs || eventLogs.length === 0) return;

  const headers = ['TIME', 'SOURCE', 'EMOTION', 'CONFIDENCE', 'TRANSCRIPT'];

  const escapeCsvField = (value) => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = eventLogs.map((row) => [
    escapeCsvField(row.timestamp),
    escapeCsvField(row.source),
    escapeCsvField(row.emotion.toUpperCase()),
    escapeCsvField(`${Math.round(row.confidence * 100)}%`),
    escapeCsvField(row.transcript),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '_',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
  ].join('');

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}_${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
