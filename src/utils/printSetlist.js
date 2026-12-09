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
  const totalCount = items.length;
  const compact = totalCount > 24;

  const rowsHtml = items
    .map((item, idx) => {
      const song = songs.find(s => s.id === item.songId);
      if (!song) return '';

      const extraParts = [];
      if (printCols.artist && song.artist) extraParts.push(song.artist);
      if (printCols.key && song.key) extraParts.push(`Ton: ${song.key}`);
      if (printCols.chords && song.chords) extraParts.push(`Acc: ${song.chords}`);
      if (printCols.bpm && song.bpm) extraParts.push(`${song.bpm} BPM`);
      if (song.duration) extraParts.push(song.duration);
      if (printCols.bass2 && song.bass2) extraParts.push('Basso 2');
      if (printCols.acoustic && song.acoustic) extraParts.push('Acustica Frise');
      if (printCols.vocalFx && (song.fxMarco || song.vocalFx)) {
        extraParts.push(`FX: ${song.fxMarco || song.vocalFx}`);
      }
      if (printCols.totta && song.totta) extraParts.push('Voce Totta');
      if (item.stageNote) extraParts.push(item.stageNote);

      const encoreTag = item.isEncore ? '<span class="bis">BIS</span>' : '';
      const metaText = extraParts.join(' • ');

      return `
        <tr class="${item.isEncore ? 'encore-row' : ''}">
          <td class="num">${idx + 1}.</td>
          <td class="song-cell">
            <span class="title">${escapeHtml(song.title || '')}</span>${encoreTag}
            ${metaText ? `<span class="meta"> — ${escapeHtml(metaText)}</span>` : ''}
          </td>
        </tr>
      `;
    })
    .filter(Boolean)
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
          margin: 8mm 10mm;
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
          margin-bottom: 6px;
        }
        .header h1 {
          margin: 0;
          font-size: ${compact ? '15px' : '17px'};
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
        td {
          padding: ${compact ? '2px 4px' : '3.5px 5px'};
          border-bottom: 1px solid #ddd;
          vertical-align: baseline;
          line-height: 1.15;
        }
        .num {
          width: 26px;
          font-size: ${compact ? '12px' : '13px'};
          font-weight: 800;
          color: #555;
        }
        .title {
          font-size: ${compact ? '14px' : '16.5px'};
          font-weight: 900;
          color: #000;
        }
        .meta {
          font-size: ${compact ? '10.5px' : '11.5px'};
          font-weight: 600;
          color: #333;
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
        <span class="sub">TIME TWISTERS • ${totalCount} brani</span>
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