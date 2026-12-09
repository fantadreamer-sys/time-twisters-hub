export function parseDurationToSeconds(dur) {
  if (!dur) return 0;
  if (typeof dur === 'number' && !Number.isNaN(dur)) return Math.max(0, Math.round(dur));
  const str = String(dur).trim();
  if (!str) return 0;
  const parts = str.split(':').map(p => Number(p));
  if (parts.some(n => Number.isNaN(n))) return 0;
  if (parts.length === 2) {
    const [mm, ss] = parts;
    return Math.max(0, mm * 60 + ss);
  }
  if (parts.length === 3) {
    const [hh, mm, ss] = parts;
    return Math.max(0, hh * 3600 + mm * 60 + ss);
  }
  return 0;
}

export function formatSecondsToHMS(totalSec) {
  const sec = Math.max(0, Math.round(totalSec || 0));
  const hh = Math.floor(sec / 3600);
  const mm = Math.floor((sec % 3600) / 60);
  const ss = sec % 60;
  return [hh, mm, ss].map(v => String(v).padStart(2, '0')).join(':');
}

export function printSetlistA4({ activeSetlist, songs, printCols }) {
  if (!activeSetlist || typeof window === 'undefined') return;

  const items = activeSetlist.items || [];
  const validEntries = items
    .map((item, rawIdx) => ({
      item,
      rawIdx,
      song: songs.find(s => s.id === item.songId)
    }))
    .filter(entry => Boolean(entry.song && entry.song.title));

  const validCount = validEntries.length;
  const compact = validCount > 23;

  const rowsHtml = validEntries
    .map(({ item, song }, idx) => {
      const rightParts = [];
      if (printCols.bass2 && song.bass2) rightParts.push('Basso 2');
      if (printCols.acoustic && song.acoustic) rightParts.push('Acustica Frise');
      if (printCols.artist && song.artist) rightParts.push(song.artist);
      if (printCols.key && song.key) rightParts.push(`Ton: ${song.key}`);
      if (printCols.chords && song.chords) rightParts.push(`Acc: ${song.chords}`);
      if (printCols.bpm && song.bpm) rightParts.push(`${song.bpm} BPM`);
      if (printCols.vocalFx && (song.fxMarco || song.vocalFx)) {
        rightParts.push(`FX: ${song.fxMarco || song.vocalFx}`);
      }
      if (printCols.totta && song.totta) rightParts.push('Voce Totta');
      if (item.stageNote) rightParts.push(item.stageNote);

      const encoreTag = item.isEncore ? '<span class="bis">BIS</span>' : '';
      const rightText = rightParts.join(' • ');

      return `
        <tr class="${item.isEncore ? 'encore-row' : ''}">
          <td class="row-cell">
            <div class="row-flex">
              <div class="left-col">
                <span class="num">${idx + 1}.</span>
                <span class="title">${escapeHtml(song.title)}</span>${encoreTag}
              </div>
              ${rightText ? `<div class="right-col">${escapeHtml(rightText)}</div>` : ''}
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="it">
    <head>
      <meta charset="UTF-8" />
      <title>${escapeHtml(activeSetlist.name || 'Scaletta')}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 7mm 9mm;
        }
        * {
          box-sizing: border-box;
        }
        body {
          font-family: Arial, Helvetica, sans-serif;
          color: #111;
          margin: 0;
          padding: 0;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          border-bottom: 2px solid #111;
          padding-bottom: 4px;
          margin-bottom: 5px;
        }
        .header h1 {
          margin: 0;
          font-size: ${compact ? '14px' : '16px'};
          font-weight: 900;
          text-transform: uppercase;
        }
        .header .sub {
          font-size: 11px;
          font-weight: 700;
          color: #444;
        }
        table {
          width: 100%;
          border-collapse: collapse;
        }
        .row-cell {
          padding: ${compact ? '2px 3px' : '3.5px 4px'};
          border-bottom: 1px solid #d4d4d4;
          vertical-align: middle;
        }
        .row-flex {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
        }
        .left-col {
          display: flex;
          align-items: baseline;
          min-width: 0;
          flex: 1;
        }
        .num {
          font-size: ${compact ? '12px' : '14px'};
          font-weight: 800;
          color: #444;
          margin-right: 6px;
          flex-shrink: 0;
        }
        .title {
          font-size: ${compact ? '15px' : '17.5px'};
          font-weight: 900;
          color: #000;
          line-height: 1.15;
        }
        .right-col {
          font-size: 11.5px;
          font-weight: 600;
          color: #222;
          text-align: right;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .bis {
          display: inline-block;
          margin-left: 6px;
          padding: 0 5px;
          font-size: 10px;
          font-weight: 900;
          border: 1px solid #b91c1c;
          color: #b91c1c;
          border-radius: 3px;
          vertical-align: middle;
        }
        .encore-row {
          background: #fff5f5;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>${escapeHtml(activeSetlist.name || 'Scaletta')}</h1>
        <span class="sub">TIME TWISTERS • ${validCount} brani</span>
      </div>
      <table>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <script>
        window.onload = function () {
          setTimeout(function () {
            window.print();
          }, 150);
        };
      </script>
    </body>
    </html>
  `;

  const printWin = window.open('', '_blank', 'width=850,height=1100');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  } else {
    window.print();
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function triggerDeviceNotification(title, body) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch (_) {}
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(perm => {
      if (perm === 'granted') {
        try {
          new Notification(title, { body });
        } catch (_) {}
      }
    }).catch(() => {});
  }
}