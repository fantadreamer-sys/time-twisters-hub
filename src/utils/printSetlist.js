export async function triggerDeviceNotification(title, body) {
  try {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
      } else if (Notification.permission !== 'denied') {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          new Notification(title, { body });
        }
      }
    }
  } catch (_) {}
}

export function printSetlistA4({ activeSetlist, songs, printCols }) {
  if (!activeSetlist) return;

  const escapeHtml = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const extraHeaders = [
    printCols.artist ? '<th style="text-align:left;">Artista</th>' : '',
    printCols.key ? '<th style="text-align:center; width:58px;">Tonalità</th>' : '',
    printCols.chords ? '<th style="text-align:center; width:75px;">Accordi</th>' : '',
    printCols.bpm ? '<th style="text-align:center; width:46px;">BPM</th>' : '',
    printCols.bass2 ? '<th style="text-align:center; width:64px;">Basso 2</th>' : '',
    printCols.acoustic ? '<th style="text-align:center; width:74px;">Acustica</th>' : '',
    printCols.vocalFx ? '<th style="text-align:left; width:115px;">FX Marco</th>' : '',
    printCols.totta ? '<th style="text-align:center; width:64px;">Totta</th>' : '',
  ].join('');

  const activeExtraCount = Object.values(printCols).filter(Boolean).length;
  const totalCols = 2 + activeExtraCount;

  const rowsHtml = activeSetlist.items
    .map((item, idx) => {
      const song = songs.find((s) => s.id === item.songId);
      if (!song) return '';
      const prevItem = idx > 0 ? activeSetlist.items[idx - 1] : null;
      const showEncore = item.isEncore && (!prevItem || !prevItem.isEncore);
      const effectiveFx = item.customFx || song.vocalFx || '-';

      const encoreRow = showEncore
        ? `<tr>
            <td colspan="${totalCols}" style="text-align:center; font-weight:900; background:#e5e5e5; letter-spacing:2px; padding:4px;">
              *** BIS / ENCORE ***
            </td>
          </tr>`
        : '';

      const extraCells = [
        printCols.artist ? `<td style="text-align:left;">${escapeHtml(song.artist || '-')}</td>` : '',
        printCols.key ? `<td style="text-align:center; font-weight:700;">${escapeHtml(song.key || '-')}</td>` : '',
        printCols.chords ? `<td style="text-align:center; font-weight:700;">${escapeHtml(song.chords || '-')}</td>` : '',
        printCols.bpm ? `<td style="text-align:center; font-weight:700;">${escapeHtml(song.bpm || '-')}</td>` : '',
        printCols.bass2 ? `<td style="text-align:center; font-weight:800;">${song.bass2 ? 'BASSO 2' : '-'}</td>` : '',
        printCols.acoustic ? `<td style="text-align:center; font-weight:800;">${song.acoustic ? 'ACUSTICA' : '-'}</td>` : '',
        printCols.vocalFx ? `<td style="text-align:left;">${escapeHtml(effectiveFx)}</td>` : '',
        printCols.totta ? `<td style="text-align:center; font-weight:800;">${song.totta ? 'TOTTA' : '-'}</td>` : '',
      ].join('');

      return `${encoreRow}
        <tr>
          <td style="text-align:center; font-weight:800; width:28px;">${idx + 1}</td>
          <td style="text-align:left;"><strong>${escapeHtml(song.title)}</strong></td>
          ${extraCells}
        </tr>`;
    })
    .join('');

  const count = activeSetlist.items.length;
  const fontSize = count > 24 ? '8.5pt' : count > 18 ? '9.5pt' : '10.5pt';
  const cellPad = count > 24 ? '3px 5px' : count > 18 ? '4px 6px' : '5px 7px';

  const printHtml = `<!doctype html>
    <html lang="it">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(activeSetlist.name)}</title>
        <style>
          @page { size: A4 portrait; margin: 10mm; }
          * { box-sizing: border-box; }
          body { font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; margin: 0; padding: 0; }
          .header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 8px; }
          .header h1 { font-size: 14pt; margin: 0; font-weight: 900; text-transform: uppercase; }
          .header span { font-size: 9.5pt; font-weight: 700; }
          table { width: 100%; border-collapse: collapse; font-size: ${fontSize}; }
          th, td { border: 1px solid #222; padding: ${cellPad}; vertical-align: middle; line-height: 1.25; }
          th { background: #efefef; font-weight: 800; text-transform: uppercase; font-size: 8pt; }
          tr { page-break-inside: avoid; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>TIME TWISTERS — ${escapeHtml(activeSetlist.name)}</h1>
          <span>${count} brani</span>
        </div>
        <table>
          <thead>
            <tr>
              <th style="text-align:center; width:28px;">#</th>
              <th style="text-align:left;">Canzone</th>
              ${extraHeaders}
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>`;

  const oldFrame = document.getElementById('tt-print-frame');
  if (oldFrame) oldFrame.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'tt-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(printHtml);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  }, 200);
}