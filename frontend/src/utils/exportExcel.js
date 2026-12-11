import ExcelJS from 'exceljs';

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Exact requested filename format:
 * "Moodio - 17.46 - 11 December 2026.xlsx"
 */
export function buildMoodioExcelFilename(date = new Date()) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const day = date.getDate();
  const month = MONTHS_EN[date.getMonth()];
  const year = date.getFullYear();
  return `Moodio - ${hh}.${mm} - ${day} ${month} ${year}.xlsx`;
}

// Pastel emotion cell fills (all text strictly pure black #000000)
const EMOTION_CELL_FILL = {
  Happy: 'BAE6FD',
  Sad: 'FEF08A',
  Angry: 'FECDD3',
  Neutral: 'A7F3D0',
};

function allBorders(color = '000000') {
  return {
    top: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } },
  };
}

function computeStats(logs) {
  const counts = { Happy: 0, Sad: 0, Angry: 0, Neutral: 0 };
  let confSum = 0;
  logs.forEach((r) => {
    if (counts[r.emotion] !== undefined) counts[r.emotion] += 1;
    confSum += Number(r.confidence || 0);
  });
  const total = logs.length;
  const avgConf = total > 0 ? confSum / total : 0;
  let dominant = '-';
  let maxC = -1;
  Object.entries(counts).forEach(([k, c]) => {
    if (c > maxC && c > 0) {
      maxC = c;
      dominant = k.toUpperCase();
    }
  });
  return { counts, total, avgConf, dominant };
}

/**
 * Final Locked Excel Export (Bright Emerald Mint — Compact Black & White Typography):
 * - Font: Times New Roman throughout, strictly BLACK (#000000) and WHITE (#FFFFFF) only
 * - All Borders (#000000 thin) on every table, title, and KPI cell
 * - Row 1 Title Banner: "Exported: Moodio - HH.MM - D Month YYYY" (white bold on #059669)
 * - Compact column widths so the sheet fits cleanly without excessive width
 * - Event Log Table on top, KPI Summary block (TOTAL | DOMINANT | AVG CONF. | HAPPY / SAD | ANGRY / NEUTRAL) below
 */
export async function exportEventLogsToExcel(eventLogs) {
  if (!eventLogs || eventLogs.length === 0) return;

  const stats = computeStats(eventLogs);
  const now = new Date();
  const filename = buildMoodioExcelFilename(now);
  const exportedLabel = filename.replace(/\.xlsx$/i, '');

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Moodio SER';
  wb.created = now;

  const ws = wb.addWorksheet('Event Log', {
    views: [{ showGridLines: true }],
  });

  const maxTranscriptLen = eventLogs.reduce(
    (max, r) => Math.max(max, String(r.transcript || '').length),
    0
  );
  // Compact, well-proportioned widths (not overly wide)
  const transcriptWidth = Math.max(44, Math.min(72, maxTranscriptLen + 6));

  ws.columns = [
    { key: 'no', width: 9 },
    { key: 'time', width: 14 },
    { key: 'emotion', width: 15 },
    { key: 'conf', width: 16 },
    { key: 'transcript', width: transcriptWidth },
  ];

  const FONT = 'Times New Roman';
  const BORDER = allBorders('000000');

  // Row 1: Title Banner ("Exported: Moodio - HH.MM - D Month YYYY")
  ws.mergeCells('A1:E1');
  const titleCell = ws.getCell('A1');
  titleCell.value = `Exported: ${exportedLabel}`;
  titleCell.font = { name: FONT, size: 13, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '059669' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 30;
  for (let c = 1; c <= 5; c += 1) ws.getCell(1, c).border = BORDER;

  // Row 2: Thin Spacer
  ws.getRow(2).height = 8;

  // Row 3: Event Log Table Header (Vivid Emerald #059669 + crisp White bold text)
  const headerRowIdx = 3;
  const headerRow = ws.getRow(headerRowIdx);
  headerRow.values = ['NO', 'TIME', 'EMOTION', 'CONFIDENCE', 'TRANSCRIPT'];
  headerRow.height = 26;
  headerRow.eachCell((cell, colNum) => {
    cell.font = { name: FONT, size: 11, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '059669' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNum === 5 ? 'left' : 'center',
      indent: colNum === 5 ? 1 : 0,
    };
    cell.border = BORDER;
  });

  // Rows 4..N: Event Log Data Rows (All text strictly Black #000000)
  eventLogs.forEach((row, idx) => {
    const rIdx = headerRowIdx + 1 + idx;
    const r = ws.getRow(rIdx);
    const emotionFill = EMOTION_CELL_FILL[row.emotion] || EMOTION_CELL_FILL.Neutral;
    const confNum = Number(row.confidence || 0);
    const transcriptText = String(row.transcript || '');
    const needsWrap = transcriptText.length > transcriptWidth - 4;
    const estimatedLines = needsWrap
      ? Math.max(1, Math.ceil(transcriptText.length / Math.max(24, transcriptWidth - 4)))
      : 1;

    r.values = [idx + 1, row.timestamp, row.emotion.toUpperCase(), confNum, transcriptText];
    r.height = Math.max(24, estimatedLines * 18 + 6);

    const baseFill = idx % 2 === 1 ? 'ECFDF5' : 'FFFFFF';

    r.eachCell((cell, colNum) => {
      cell.font = { name: FONT, size: 11, color: { argb: '000000' } };
      cell.border = BORDER;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseFill } };

      if (colNum === 5) {
        cell.alignment = {
          vertical: 'middle',
          horizontal: 'left',
          indent: 1,
          wrapText: needsWrap,
        };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }

      if (colNum === 3) {
        cell.font = { name: FONT, size: 11, bold: true, color: { argb: '000000' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: emotionFill } };
      }

      if (colNum === 4) {
        cell.numFmt = '0%';
        cell.font = { name: FONT, size: 11, bold: true, color: { argb: '000000' } };
      }
    });
  });

  // Spacer Row below Event Log Table
  const spacerAfterDataIdx = headerRowIdx + eventLogs.length + 1;
  ws.getRow(spacerAfterDataIdx).height = 10;

  // Bottom KPI Header Row (Mint fill + pure Black bold text)
  const kpiHeaderIdx = spacerAfterDataIdx + 1;
  const kpiHeaders = ws.getRow(kpiHeaderIdx);
  kpiHeaders.values = ['TOTAL', 'DOMINANT', 'AVG CONF.', 'HAPPY / SAD', 'ANGRY / NEUTRAL'];
  kpiHeaders.height = 24;
  kpiHeaders.eachCell((c) => {
    c.font = { name: FONT, size: 11, bold: true, color: { argb: '000000' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'A7F3D0' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = BORDER;
  });

  // Bottom KPI Value Row (White fill + pure Black bold text)
  const kpiValIdx = kpiHeaderIdx + 1;
  const kpiVals = ws.getRow(kpiValIdx);
  kpiVals.values = [
    stats.total,
    stats.dominant,
    stats.avgConf,
    `${stats.counts.Happy}  /  ${stats.counts.Sad}`,
    `${stats.counts.Angry}  /  ${stats.counts.Neutral}`,
  ];
  kpiVals.height = 26;
  kpiVals.eachCell((c, colNum) => {
    c.font = { name: FONT, size: 11.5, bold: true, color: { argb: '000000' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = BORDER;
    if (colNum === 3) {
      c.numFmt = '0%';
    }
  });

  ws.autoFilter = {
    from: { row: headerRowIdx, column: 1 },
    to: { row: headerRowIdx + eventLogs.length, column: 5 },
  };
  ws.views = [{ state: 'frozen', ySplit: headerRowIdx, showGridLines: true }];

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
