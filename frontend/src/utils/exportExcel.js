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

const EMOTION_EXCEL_STYLE = {
  Happy: { fill: 'E0F2FE', text: '0369A1' },
  Sad: { fill: 'FEF9C3', text: 'A16207' },
  Angry: { fill: 'FFE4E6', text: 'BE123C' },
  Neutral: { fill: 'D1FAE5', text: '047857' },
};

function thinBorder(color = 'CBD5E1') {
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
 * Locked Excel Export (#5 KPI Summary + Detailed Event Log)
 * - Auto-sized wide TRANSCRIPT column so every utterance fits cleanly on 1 single line
 * - Wide NO / TIME / EMOTION / CONFIDENCE columns so AutoFilter arrows never overlap headers
 * - True numeric percentage formatting (zero green warning triangles in Excel)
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

  // Compute dynamic transcript width so every row stays on 1 clean single line
  const maxTranscriptLen = eventLogs.reduce(
    (max, r) => Math.max(max, String(r.transcript || '').length),
    0
  );
  const transcriptWidth = Math.max(92, Math.min(160, maxTranscriptLen + 10));

  ws.columns = [
    { key: 'no', width: 10 },
    { key: 'time', width: 16 },
    { key: 'emotion', width: 18 },
    { key: 'conf', width: 18 },
    { key: 'transcript', width: transcriptWidth },
  ];

  // Row 1: Title Banner
  ws.mergeCells('A1:E1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'MOODIO — KPI SUMMARY & EVENT LOG';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F172A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 32;

  // Row 2: Export Timestamp Sub-Banner
  ws.mergeCells('A2:E2');
  const subCell = ws.getCell('A2');
  subCell.value = `Exported: ${exportedLabel}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: '065F46' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'ECFDF5' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 22;

  // Row 3: Blank spacer
  ws.getRow(3).height = 10;

  // Row 4: KPI Header Row
  const kpiHeaders = ws.getRow(4);
  kpiHeaders.values = ['TOTAL', 'DOMINANT', 'AVG CONF.', 'HAPPY / SAD', 'ANGRY / NEUTRAL'];
  kpiHeaders.height = 22;
  kpiHeaders.eachCell((c) => {
    c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: '475569' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder('94A3B8');
  });

  // Row 5: KPI Value Row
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
    c.font = { name: 'Calibri', size: 12, bold: true, color: { argb: '059669' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thinBorder('94A3B8');
    if (colNum === 3) {
      c.numFmt = '0%';
    }
  });

  // Row 6: Blank spacer
  ws.getRow(6).height = 12;

  // Row 7: Event Log Table Header
  const headerRowIdx = 7;
  const headerRow = ws.getRow(headerRowIdx);
  headerRow.values = ['NO', 'TIME', 'EMOTION', 'CONFIDENCE', 'TRANSCRIPT'];
  headerRow.height = 28;
  headerRow.eachCell((cell, colNum) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '059669' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNum === 5 ? 'left' : 'center',
      indent: colNum === 5 ? 1 : 0,
    };
    cell.border = thinBorder('047857');
  });

  // Data Rows (Single-Line Full Width)
  eventLogs.forEach((row, idx) => {
    const rIdx = headerRowIdx + 1 + idx;
    const r = ws.getRow(rIdx);
    const es = EMOTION_EXCEL_STYLE[row.emotion] || EMOTION_EXCEL_STYLE.Neutral;
    const confNum = Number(row.confidence || 0);

    r.values = [idx + 1, row.timestamp, row.emotion.toUpperCase(), confNum, row.transcript];
    r.height = 26;

    const isZebra = idx % 2 === 1;

    r.eachCell((cell, colNum) => {
      cell.font = { name: 'Calibri', size: 11, color: { argb: '0F172A' } };
      cell.border = thinBorder('CBD5E1');

      if (isZebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } };
      }

      if (colNum === 5) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: false };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }

      if (colNum === 3) {
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: es.text } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: es.fill } };
      }

      if (colNum === 4) {
        cell.numFmt = '0%';
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: es.text } };
      }
    });
  });

  // AutoFilter & Freeze Header Row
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
