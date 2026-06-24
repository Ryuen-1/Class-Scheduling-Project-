import XLSX from 'xlsx-js-style';

export const buildStyledExcelPreviewHtml = (workbook, options = {}) => {
  const firstSheetName = workbook.SheetNames?.[0];
  if (!firstSheetName) return '<html><body><p>No worksheet data available.</p></body></html>';

  const firstSheet = workbook.Sheets[firstSheetName];
  const range = XLSX.utils.decode_range(firstSheet['!ref'] || 'A1');
  const merges = firstSheet['!merges'] || [];
  const mergeStarts = new Map();
  const mergedAway = new Set();
  const showSheetMeta = options.showSheetMeta !== false;

  const escapeHtml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const toCssColor = (colorObj) => {
    const hex = colorObj?.rgb;
    if (!hex) return null;
    const clean = String(hex).replace(/^FF/i, '');
    return clean.length === 6 ? `#${clean}` : null;
  };

  const borderStyleMap = {
    thin: '1px solid',
    medium: '2px solid',
    thick: '3px solid',
    dashed: '1px dashed',
    dotted: '1px dotted',
    double: '3px double'
  };

  merges.forEach((m) => {
    const key = `${m.s.r}:${m.s.c}`;
    mergeStarts.set(key, {
      rowspan: m.e.r - m.s.r + 1,
      colspan: m.e.c - m.s.c + 1
    });
    for (let r = m.s.r; r <= m.e.r; r += 1) {
      for (let c = m.s.c; c <= m.e.c; c += 1) {
        if (r !== m.s.r || c !== m.s.c) mergedAway.add(`${r}:${c}`);
      }
    }
  });

  const rowsHtml = [];
  for (let r = range.s.r; r <= range.e.r; r += 1) {
    const rowMeta = firstSheet['!rows']?.[r];
    const rowHeight = rowMeta?.hpt ? `height:${Math.round((rowMeta.hpt * 96) / 72)}px;` : '';
    const cellsHtml = [];

    for (let c = range.s.c; c <= range.e.c; c += 1) {
      const key = `${r}:${c}`;
      if (mergedAway.has(key)) continue;

      const cellRef = XLSX.utils.encode_cell({ r, c });
      const cell = firstSheet[cellRef];
      const merge = mergeStarts.get(key);
      const value = cell ? XLSX.utils.format_cell(cell) : '';
      const style = cell?.s || {};
      const styles = [];

      const colMeta = firstSheet['!cols']?.[c];
      if (colMeta?.wch) styles.push(`width:${Math.round(colMeta.wch * 7 + 14)}px`);

      const fill = toCssColor(style.fill?.fgColor);
      if (fill) styles.push(`background:${fill}`);

      const fontColor = toCssColor(style.font?.color);
      if (fontColor) styles.push(`color:${fontColor}`);
      if (style.font?.bold) styles.push('font-weight:700');
      if (style.font?.italic) styles.push('font-style:italic');
      if (style.font?.sz) styles.push(`font-size:${style.font.sz}px`);

      const hAlign = style.alignment?.horizontal;
      const vAlign = style.alignment?.vertical;
      if (hAlign) styles.push(`text-align:${hAlign}`);
      if (vAlign) styles.push(`vertical-align:${vAlign}`);
      if (style.alignment?.wrapText) styles.push('white-space:pre-wrap');

      const border = style.border || {};
      ['top', 'right', 'bottom', 'left'].forEach((side) => {
        const sideStyle = border[side]?.style;
        const sideColor = toCssColor(border[side]?.color) || '#d1d5db';
        if (sideStyle) {
          const css = borderStyleMap[sideStyle] || '1px solid';
          styles.push(`border-${side}:${css} ${sideColor}`);
        }
      });

      const spanAttrs = [];
      if (merge?.rowspan > 1) spanAttrs.push(`rowspan="${merge.rowspan}"`);
      if (merge?.colspan > 1) spanAttrs.push(`colspan="${merge.colspan}"`);

      cellsHtml.push(`<td ${spanAttrs.join(' ')} style="${styles.join(';')}">${escapeHtml(value)}</td>`);
    }

    rowsHtml.push(`<tr style="${rowHeight}">${cellsHtml.join('')}</tr>`);
  }

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Excel Preview</title>
  <style>
    body { font-family: Segoe UI, Arial, sans-serif; margin: 16px; color: #1f2937; }
    .meta { margin-bottom: 12px; }
    .meta strong { color: #0f172a; }
    table { border-collapse: collapse; width: max-content; min-width: 100%; font-size: 12px; }
    td { border: 1px solid #d1d5db; padding: 4px 6px; vertical-align: middle; }
  </style>
</head>
<body>
  ${showSheetMeta ? `<div class="meta"><strong>Sheet:</strong> ${firstSheetName}</div>` : ''}
  <table>
    <tbody>
      ${rowsHtml.join('')}
    </tbody>
  </table>
</body>
</html>`;
};
