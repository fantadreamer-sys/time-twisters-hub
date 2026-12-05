import { collection, doc, writeBatch, getDocs } from 'firebase/firestore';
import { db, appId, COLL_PREFIX } from '../config/firebase';
import { BAND_MEMBERS } from '../constants/band';

export const INITIAL_SONGS = [
  { id: 's_1', title: 'About a girl', artist: 'Nirvana', type: 'M', bpm: 129, key: 'Em', chords: 'Em - G', bass2: false, acoustic: true, totta: false, vocalFx: 'Chorus + Reverbero', notes: '' },
  { id: 's_2', title: 'Basket case', artist: 'Green Day', type: 'V', bpm: 170, key: 'Eb', chords: 'Eb', bass2: false, acoustic: false, totta: false, vocalFx: 'Slap Echo', notes: '' },
  { id: 's_3', title: 'Black', artist: 'Pearl Jam', type: 'L', bpm: 78, key: 'E', chords: 'E - A', bass2: false, acoustic: false, totta: false, vocalFx: 'Reverbero caldo', notes: '' },
  { id: 's_4', title: 'Blitzkrieg bop', artist: 'Ramones', type: 'V', bpm: 176, key: 'A', chords: 'A - D - E', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_5', title: 'Come as you are', artist: 'Nirvana', type: 'M', bpm: 120, key: 'Em', chords: 'Em - D', bass2: true, acoustic: false, totta: false, vocalFx: 'Chorus', notes: '' },
  { id: 's_6', title: 'Comfortably numb', artist: 'Pink Floyd', type: 'L', bpm: 64, key: 'Bm', chords: 'Bm - A - G - Em', bass2: false, acoustic: true, totta: false, vocalFx: 'Delay + Hall', notes: '' },
  { id: 's_7', title: 'Highway to hell', artist: 'AC/DC', type: 'V', bpm: 116, key: 'A', chords: 'A - D/F# - G', bass2: false, acoustic: false, totta: false, vocalFx: 'Slap Echo', notes: '' },
  { id: 's_8', title: 'Jeremy', artist: 'Pearl Jam', type: 'M', bpm: 108, key: 'A', chords: 'A - G', bass2: true, acoustic: false, totta: false, vocalFx: 'Reverbero', notes: '' },
  { id: 's_9', title: "Jumpin' Jack Flash", artist: 'Motörhead', type: 'V', bpm: 140, key: 'Bb', chords: 'Bb', bass2: false, acoustic: false, totta: false, vocalFx: 'Distorsione leggera + Echo', notes: '' },
  { id: 's_10', title: 'Killing in the name', artist: 'Rage Against The Machine', type: 'V', bpm: 88, key: 'Dm', chords: 'Dm', bass2: true, acoustic: false, totta: false, vocalFx: 'Megafono / Dry', notes: '' },
  { id: 's_11', title: 'Mr. Brightside', artist: 'The Killers', type: 'V', bpm: 148, key: 'Db', chords: 'C#', bass2: false, acoustic: false, totta: false, vocalFx: 'Delay ritmico', notes: '' },
  { id: 's_12', title: "Nobody's wife", artist: 'Anouk', type: 'V', bpm: 96, key: 'Bm', chords: 'Bm - G - D - A', bass2: false, acoustic: false, totta: true, vocalFx: 'Cori', notes: 'Cantata da Carlotta (Totta)' },
  { id: 's_13', title: 'Paranoid', artist: 'Black Sabbath', type: 'V', bpm: 163, key: 'Em', chords: 'Em - D - G', bass2: false, acoustic: false, totta: false, vocalFx: 'Slap Echo', notes: '' },
  { id: 's_14', title: 'Plug in baby', artist: 'Muse', type: 'V', bpm: 136, key: 'Bm', chords: 'Bm', bass2: false, acoustic: false, totta: false, vocalFx: 'Reverbero + Delay', notes: '' },
  { id: 's_15', title: 'Self control', artist: 'Raf', type: 'V', bpm: 108, key: 'Am', chords: 'Am - G - F - E', bass2: false, acoustic: false, totta: false, vocalFx: 'Chorus + Delay', notes: '' },
  { id: 's_16', title: 'Seven nation army', artist: 'The White Stripes', type: 'V', bpm: 124, key: 'Em', chords: 'Em - G - C - B', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_17', title: 'Time is running out', artist: 'Muse', type: 'V', bpm: 118, key: 'Am', chords: 'Am - D - G - C', bass2: false, acoustic: false, totta: false, vocalFx: 'Reverbero + Delay', notes: '' },
  { id: 's_18', title: "What's my age again?", artist: 'Blink-182', type: 'V', bpm: 158, key: 'F#', chords: 'F# - C# - D#m - B', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_19', title: 'Whole lotta love', artist: 'Led Zeppelin', type: 'V', bpm: 90, key: 'E', chords: 'E', bass2: false, acoustic: false, totta: false, vocalFx: 'Delay lungo (break)', notes: '' },
  { id: 's_20', title: 'Wicked game', artist: 'Chris Isaak / HIM', type: 'L', bpm: 112, key: 'Bm', chords: 'Bm - A - E', bass2: false, acoustic: true, totta: false, vocalFx: 'Hall + Delay', notes: '' },
  { id: 's_21', title: 'You oughta know', artist: 'Alanis Morissette', type: 'V', bpm: 105, key: 'F#m', chords: 'F#m', bass2: false, acoustic: false, totta: true, vocalFx: 'Cori', notes: 'Cantata da Carlotta (Totta)' },
  { id: 's_22', title: 'You shook me all night long', artist: 'AC/DC', type: 'V', bpm: 127, key: 'G', chords: 'G - C - D', bass2: false, acoustic: false, totta: false, vocalFx: 'Slap Echo', notes: '' },
  { id: 's_23', title: 'Ziggy Stardust', artist: 'David Bowie', type: 'M', bpm: 84, key: 'G', chords: 'G - D - C', bass2: false, acoustic: true, totta: false, vocalFx: 'Echo', notes: '' },
];

export const INITIAL_PROPOSALS = [
  { id: 'prop_1', title: 'Everlong', artist: 'Foo Fighters', key: 'D', status: 'In prova', proposedBy: 'Marco', votes: { Marco: 'yes', Gianni: 'yes', Tiziano: 'yes' } },
  { id: 'prop_2', title: 'The Pretender', artist: 'Foo Fighters', key: 'Am', status: 'Da provare', proposedBy: 'Gianni', votes: { Gianni: 'yes', Marco: 'yes', Piranha: 'yes' } },
  { id: 'prop_3', title: 'Are You Gonna Be My Girl', artist: 'Jet', key: 'A', status: 'Da provare', proposedBy: 'Tiziano', votes: { Tiziano: 'yes', Francesco: 'yes', Carlotta: 'yes' } },
  { id: 'prop_4', title: 'Smells Like Teen Spirit', artist: 'Nirvana', key: 'Fm', status: 'Da provare', proposedBy: 'Piranha', votes: { Piranha: 'yes', Marco: 'maybe' } },
];

export const INITIAL_CONCERTS = [
  { id: 'conc_18', date: '2026-12-19', venue: 'The Stellar (FI)', city: 'Firenze', status: 'Prossimo', cachet: 250, soundcheckTime: '18:30', startTime: '21:00', endTime: '23:00', lineup: BAND_MEMBERS.map(m => m.id), notes: 'Live #18 - Scaletta 22 brani' },
  { id: 'conc_17', date: '2026-11-28', venue: 'Hard Rock Cafe Firenze', city: 'Firenze', status: 'Svolto', cachet: 250, soundcheckTime: '18:00', startTime: '21:30', endTime: '23:30', lineup: BAND_MEMBERS.map(m => m.id), notes: 'Rock Riot Night con REC101 e Giotto Band' },
  { id: 'conc_16', date: '2026-09-05', venue: 'Fico Bistrò', city: 'Firenze', status: 'Svolto', cachet: 200, soundcheckTime: '', startTime: '', endTime: '', lineup: BAND_MEMBERS.map(m => m.id), notes: '' },
  { id: 'conc_15', date: '2026-08-01', venue: 'Caffè Letterario Le Murate', city: 'Firenze', status: 'Svolto', cachet: 200, soundcheckTime: '', startTime: '', endTime: '', lineup: BAND_MEMBERS.map(m => m.id), notes: '' },
  { id: 'conc_14', date: '2026-07-24', venue: 'RivaSud Beach Bar', city: 'Firenze', status: 'Svolto', cachet: 200, soundcheckTime: '', startTime: '', endTime: '', lineup: BAND_MEMBERS.map(m => m.id), notes: '' },
  { id: 'conc_13', date: '2026-07-10', venue: 'Circolo Sportivo Anchetta', city: 'Firenze', status: 'Svolto', cachet: 250, soundcheckTime: '', startTime: '', endTime: '', lineup: BAND_MEMBERS.map(m => m.id), notes: '' },
  { id: 'conc_12', date: '2026-05-31', venue: 'The Stony Pub', city: 'Bagno a Ripoli', status: 'Svolto', cachet: 150, soundcheckTime: '', startTime: '', endTime: '', lineup: BAND_MEMBERS.map(m => m.id), notes: '' },
  { id: 'conc_11', date: '2026-05-01', venue: 'Combo Social Club', city: 'Firenze', status: 'Svolto', cachet: 200, soundcheckTime: '', startTime: '', endTime: '', lineup: BAND_MEMBERS.map(m => m.id), notes: '' },
  { id: 'conc_10', date: '2026-04-10', venue: 'Hard Rock Cafe Firenze', city: 'Firenze', status: 'Svolto', cachet: 200, soundcheckTime: '', startTime: '', endTime: '', lineup: BAND_MEMBERS.map(m => m.id), notes: '' },
];

export const INITIAL_SETLISTS = [
  {
    id: 'set_191226',
    name: 'Scaletta_191226 (The Stellar)',
    concertId: 'conc_18',
    items: [
      { songId: 's_4', isEncore: false, stageNote: 'Apertura esplosiva' },
      { songId: 's_7', isEncore: false, stageNote: '' },
      { songId: 's_1', isEncore: false, stageNote: '' },
      { songId: 's_5', isEncore: false, stageNote: '' },
      { songId: 's_13', isEncore: false, stageNote: '' },
      { songId: 's_12', isEncore: false, stageNote: 'Voce Carlotta' },
      { songId: 's_23', isEncore: false, stageNote: '' },
      { songId: 's_20', isEncore: false, stageNote: '' },
      { songId: 's_3', isEncore: false, stageNote: '' },
      { songId: 's_8', isEncore: false, stageNote: '' },
      { songId: 's_21', isEncore: false, stageNote: 'Voce Carlotta' },
      { songId: 's_14', isEncore: false, stageNote: '' },
      { songId: 's_17', isEncore: false, stageNote: '' },
      { songId: 's_11', isEncore: false, stageNote: '' },
      { songId: 's_18', isEncore: false, stageNote: '' },
      { songId: 's_2', isEncore: false, stageNote: '' },
      { songId: 's_15', isEncore: false, stageNote: '' },
      { songId: 's_16', isEncore: false, stageNote: '' },
      { songId: 's_22', isEncore: false, stageNote: '' },
      { songId: 's_10', isEncore: false, stageNote: '' },
      { songId: 's_9', isEncore: true, stageNote: 'Primo Bis' },
      { songId: 's_19', isEncore: true, stageNote: 'Chiusura show' },
    ]
  }
];

export const INITIAL_FINANCES = [
  { id: 'f_1', seq: 1, date: '2025-10-15', year: 2025, type: 'in', category: 'Cachet Live', description: 'Fondo cassa 2025', amount: 466, notes: '' },
  { id: 'f_9', seq: 9, date: '2026-04-10', year: 2026, type: 'in', category: 'Cachet Live', description: 'Hard Rock 10/04/26', amount: 200, notes: '' },
  { id: 'f_10', seq: 10, date: '2026-05-01', year: 2026, type: 'in', category: 'Cachet Live', description: 'Combo 01/05/26', amount: 200, notes: '' },
  { id: 'f_11', seq: 11, date: '2026-05-01', year: 2026, type: 'out', category: 'Noleggio', description: 'Noleggio Combo', amount: 60, notes: '' },
  { id: 'f_12', seq: 12, date: '2026-05-31', year: 2026, type: 'in', category: 'Cachet Live', description: 'Stony Pub 31/05/26', amount: 150, notes: '' },
  { id: 'f_13', seq: 13, date: '2026-05-31', year: 2026, type: 'out', category: 'Noleggio', description: 'Noleggio Stony Pub', amount: 20, notes: '' },
  { id: 'f_14', seq: 14, date: '2026-06-10', year: 2026, type: 'out', category: 'Strumentazione', description: 'Acquisto mixer + case', amount: 490, notes: 'Bonifico da Gianni a Marco del 10/6/26' },
  { id: 'f_15', seq: 15, date: '2026-07-10', year: 2026, type: 'in', category: 'Cachet Live', description: 'Anchetta 10/07/26', amount: 250, notes: '' },
  { id: 'f_16', seq: 16, date: '2026-07-10', year: 2026, type: 'out', category: 'Noleggio', description: 'Noleggio Anchetta', amount: 90, notes: '' },
  { id: 'f_17', seq: 17, date: '2026-07-10', year: 2026, type: 'out', category: 'Fonico', description: 'Fonico Anchetta', amount: 100, notes: '' },
  { id: 'f_18', seq: 18, date: '2026-07-24', year: 2026, type: 'in', category: 'Cachet Live', description: 'RivaSud 24/07/26', amount: 200, notes: '' },
  { id: 'f_19', seq: 19, date: '2026-07-24', year: 2026, type: 'out', category: 'Noleggio', description: 'Noleggio RivaSud', amount: 50, notes: '' },
  { id: 'f_20', seq: 20, date: '2026-08-01', year: 2026, type: 'in', category: 'Cachet Live', description: 'Le Murate 01/08/26', amount: 200, notes: '' },
  { id: 'f_21', seq: 21, date: '2026-08-01', year: 2026, type: 'out', category: 'Noleggio', description: 'Noleggio Murate', amount: 50, notes: '' },
  { id: 'f_22', seq: 22, date: '2026-09-05', year: 2026, type: 'in', category: 'Cachet Live', description: 'Fico Bistrò 05/09/26', amount: 200, notes: '' },
  { id: 'f_23', seq: 23, date: '2026-09-05', year: 2026, type: 'out', category: 'Noleggio', description: 'Noleggio rullante', amount: 10, notes: '' },
];

export const INITIAL_CALENDAR = [
  { id: 'cal_2026_12_19', date: '2026-12-19', type: 'C', title: 'Concerto The Stellar (FI)', venue: 'The Stellar (FI)', soundcheckTime: '', startTime: '21:00', endTime: '23:00', unavailable: [], notes: 'Prossimo Live #18', notifyEnabled: true },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif_welcome',
    type: 'concert',
    title: 'Prossimo Live: The Stellar (FI)',
    message: 'Scaletta_191226 pronta (22 brani). Ricordate di segnare le disponibilità in calendario!',
    targetTab: 'setlist',
    author: 'Marco',
    createdAt: '2026-12-01T18:00:00.000Z',
    readBy: []
  }
];

export async function runSeedData({ wipeExisting = false, onSuccess, onError }) {
  try {
    const collections = ['songs', 'proposals', 'concerts', 'setlists', 'calendar', 'finances', 'notifications'];

    if (wipeExisting) {
      for (const colName of collections) {
        const snap = await getDocs(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}${colName}`));
        if (!snap.empty) {
          const delBatch = writeBatch(db);
          snap.docs.forEach(d => delBatch.delete(d.ref));
          await delBatch.commit();
        }
      }
    }

    const allOps = [
      ...INITIAL_SONGS.map(s => ({ col: 'songs', id: s.id, data: s })),
      ...INITIAL_PROPOSALS.map(p => ({ col: 'proposals', id: p.id, data: p })),
      ...INITIAL_CONCERTS.map(c => ({ col: 'concerts', id: c.id, data: c })),
      ...INITIAL_SETLISTS.map(sl => ({ col: 'setlists', id: sl.id, data: sl })),
      ...INITIAL_CALENDAR.map(ev => ({ col: 'calendar', id: ev.id, data: ev })),
      ...INITIAL_FINANCES.map(fn => ({ col: 'finances', id: fn.id, data: fn })),
      ...INITIAL_NOTIFICATIONS.map(nt => ({ col: 'notifications', id: nt.id, data: nt })),
    ];

    for (let i = 0; i < allOps.length; i += 400) {
      const batch = writeBatch(db);
      const chunk = allOps.slice(i, i + 400);
      chunk.forEach(op => {
        batch.set(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}${op.col}`, op.id), op.data);
      });
      await batch.commit();
    }

    if (onSuccess) onSuccess();
  } catch (err) {
    console.error('Seed error:', err);
    if (onError) onError(err);
  }
}