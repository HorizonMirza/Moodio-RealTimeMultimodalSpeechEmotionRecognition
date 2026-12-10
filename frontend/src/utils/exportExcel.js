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
 * "Moodio - 00.11 - 11 December 2026.xlsx"
 */
export function buildMoodioExcelFilename(date = new Date()) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const day = date.getDate();
  const month = MONTHS_EN[date.getMonth()];
  const year = date.getFullYear();
  return `Moodio - ${hh}.${mm} - ${day} ${month} ${year}.xlsx`;
}

// High-contrast bright pastel fills + deep dark readable text (WCAG AAA/AA+)
const EMOTION_EXCEL_STYLE = {
  Happy: { fill: 'BAE6FD', text: '075985' },
  Sad: { fill: 'FEF08A', text: '713F12' },
  Angry: { fill: 'FECDD3', text: '9F1239' },
  Neutral: { fill: 'A7F3D0', text: '065F46' },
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
 * Locked Final Excel Export (#1 Bright Emerald Mint — High Contrast):
 * - Font: Times New Roman throughout
 * - All Borders (crisp black #000000) on every cell
 * - Bright emerald/mint palette with high-contrast text (every single word crystal clear)
 * - Auto-sized wide columns so AutoFilter arrows never clip headers and transcripts stay on 1 full line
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
  const transcriptWidth = Math.max(96, Math.min(170, maxTranscriptLen + 14));

  ws.columns = [
    { key: 'no', width: 12 },
    { key: 'time', width: 18 },
    { key: 'emotion', width: 20 },
    { key: 'conf', width: 20 },
    { key: 'transcript', width: transcriptWidth },
  ];

  const FONT = 'Times New Roman';
  const BORDER = allBorders('000000');

  // Row 1: Bright Emerald Title Banner (High-contrast white on vivid #059669)
  ws.mergeCells('A1:E1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'MOODIO — KPI SUMMARY & EVENT LOG';
  titleCell.font = { name: FONT, size: 14, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '059669' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 32;
  for (let c = 1; c <= 5; c += 1) ws.getCell(1, c).border = BORDER;

  // Row 2: Bright Mint Timestamp Sub-Banner (Deep dark green text for maximum legibility)
  ws.mergeCells('A2:E2');
  const subCell = ws.getCell('A2');
  subCell.value = `Exported: ${exportedLabel}`;
  subCell.font = { name: FONT, size: 11, italic: true, bold: true, color: { argb: '064E3B' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'D1FAE5' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 24;
  for (let c = 1; c <= 5; c += 1) ws.getCell(2, c).border = BORDER;

  // Row 3: Spacer
  ws.getRow(3).height = 10;

  // Row 4: KPI Header Row (Bright mint fill + pure black bold text)
  const kpiHeaders = ws.getRow(4);
  kpiHeaders.values = ['TOTAL', 'DOMINANT', 'AVG CONF.', 'HAPPY / SAD', 'ANGRY / NEUTRAL'];
  kpiHeaders.height = 24;
  kpiHeaders.eachCell((c) => {
    c.font = { name: FONT, size: 11, bold: true, color: { argb: '000000' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'A7F3D0' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = BORDER;
  });

  // Row 5: KPI Value Row (Pure white fill + deep emerald bold text)
  const kpiVals = ws.getRow(5);
  kpiVals.values = [
    stats.total,
    stats.dominant,
    stats.avgConf,
    `${stats.counts.Happy}  /  ${stats.counts.Sad}`,
    `${stats.counts.Angry}  /  ${stats.counts.Neutral}`,
  ];
  kpiVals.height = 28;
  kpiVals.eachCell((c, colNum) => {
    c.font = { name: FONT, size: 12, bold: true, color: { argb: '065F46' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = BORDER;
    if (colNum === 3) {
      c.numFmt = '0%';
    }
  });

  // Row 6: Spacer
  ws.getRow(6).height = 12;

  // Row 7: Event Log Table Header (Vivid emerald #059669 + crisp white bold text)
  const headerRowIdx = 7;
  const headerRow = ws.getRow(headerRowIdx);
  headerRow.values = ['NO', 'TIME', 'EMOTION', 'CONFIDENCE', 'TRANSCRIPT'];
  headerRow.height = 28;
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

  // Data Rows (Times New Roman + All Borders + Single-Line Full Width)
  eventLogs.forEach((row, idx) => {
    const rIdx = headerRowIdx + 1 + idx;
    const r = ws.getRow(rIdx);
    const es = EMOTION_EXCEL_STYLE[row.emotion] || EMOTION_EXCEL_STYLE.Neutral;
    const confNum = Number(row.confidence || 0);

    r.values = [idx + 1, row.timestamp, row.emotion.toUpperCase(), confNum, row.transcript];
    r.height = 26;

    const baseFill = idx % 2 === 1 ? 'ECFDF5' : 'FFFFFF';

    r.eachCell((cell, colNum) => {
      cell.font = { name: FONT, size: 11, color: { argb: '000000' } };
      cell.border = BORDER;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: baseFill } };

      if (colNum === 5) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: false };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }

      if (colNum === 3) {
        cell.font = { name: FONT, size: 11, bold: true, color: { argb: es.text } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: es.fill } };
      }

      if (colNum === 4) {
        cell.numFmt = '0%';
        cell.font = { name: FONT, size: 11, bold: true, color: { argb: es.text } };
      }
    });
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
