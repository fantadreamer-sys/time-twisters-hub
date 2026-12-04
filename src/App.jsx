import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore, collection, doc, addDoc, updateDoc, deleteDoc,
  onSnapshot, writeBatch, getDocs
} from 'firebase/firestore';
import {
  Music, ListMusic, Calendar as CalendarIcon, Wallet, Sparkles, Mic2,
  Plus, Trash2, Edit3, Search, ChevronUp, ChevronDown, Maximize2, Minimize2,
  Printer, X, AlertTriangle, CheckCircle2, Flame, Volume2,
  ArrowUpRight, ArrowDownRight, MapPin, Award, RefreshCw,
  ChevronLeft, ChevronRight, Info, RotateCcw, List, LayoutGrid,
  Home, Bell, BellRing, BellOff, ExternalLink, Check, ArrowRight, Radio
} from 'lucide-react';

// ============================================================================
// CONFIGURAZIONE FIREBASE UFFICIALE (TIME TWISTERS HUB)
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyClVRlN20aWQgv3iTpSNC8lQwWKsQj7dUk",
  authDomain: "time-twisters-hub.firebaseapp.com",
  projectId: "time-twisters-hub",
  storageBucket: "time-twisters-hub.firebasestorage.app",
  messagingSenderId: "417256274811",
  appId: "1:417256274811:web:7cf92c0f940ddf5e849bde"
};

const appId = 'time-twisters-hub';
const COLL_PREFIX = 'tt_v2_';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ============================================================================
// COMPONENTI DELLA BAND
// ============================================================================
const BAND_MEMBERS = [
  { id: 'Marco', name: 'Marco', role: 'Voce', shortRole: 'Voce', color: 'bg-[#C94A4A]', text: 'text-[#E88D8D]' },
  { id: 'Carlotta', name: 'Carlotta', role: 'Cori', shortRole: 'Cori', color: 'bg-[#9E3337]', text: 'text-[#F0A3A3]' },
  { id: 'Tiziano', name: 'Tiziano', role: 'Chitarra', shortRole: 'Chitarra', color: 'bg-[#C8A252]', text: 'text-[#DFBE75]' },
  { id: 'Francesco', name: 'Francesco', role: 'Chitarra', shortRole: 'Chitarra', color: 'bg-[#A88234]', text: 'text-[#E6C77E]' },
  { id: 'Piranha', name: 'Piranha', role: 'Basso', shortRole: 'Basso', color: 'bg-[#4E7D96]', text: 'text-[#8EC0DB]' },
  { id: 'Gianni', name: 'Gianni', role: 'Batteria', shortRole: 'Batteria', color: 'bg-[#33566B]', text: 'text-[#9AD0EC]' },
  { id: 'Filippo', name: 'Filippo', role: 'Cori', shortRole: 'Cori', color: 'bg-[#5B687A]', text: 'text-[#B8C2D1]' },
];

const MemberAvatar = ({ memberId, size = 'md' }) => {
  const member = BAND_MEMBERS.find(m => m.id === memberId);
  const dims = size === 'sm' ? 'w-6 h-6 text-[10px]' : size === 'lg' ? 'w-10 h-10 text-sm' : 'w-8 h-8 text-xs';
  return (
    <span
      title={member ? `${member.name} — ${member.role}` : memberId}
      className={`${dims} ${member?.color || 'bg-zinc-700'} rounded-full inline-flex items-center justify-center font-black text-white shadow-sm ring-1 ring-white/20 shrink-0`}
    >
      {memberId ? memberId.slice(0, 2).toUpperCase() : 'TT'}
    </span>
  );
};

// ============================================================================
// SIMBOLO / LOGO UFFICIALE DEL GRUPPO (TIME TWISTERS FIRENZE)
// ============================================================================
const TimeTwistersEmblem = ({ className = "w-28 h-28", rounded = true }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#08090C] flex items-center justify-center shrink-0 ${
          rounded ? 'rounded-full ring-2 ring-[#C8A252]/40 shadow-[0_0_28px_rgba(201,74,74,0.32)]' : 'rounded-2xl'
        } ${className}`}
      >
        <img
          src="/logo.jpg"
          alt="Time Twisters Logo Ufficiale"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain bg-[#08090C] scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <svg viewBox="0 0 240 240" className={`${className} shrink-0`} fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Logo Time Twisters">
      <defs>
        <linearGradient id="ttBrickSwirl" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D6625E" />
          <stop offset="55%" stopColor="#B84448" />
          <stop offset="100%" stopColor="#7A242B" />
        </linearGradient>
        <linearGradient id="ttPetrolSwirl" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6594AD" />
          <stop offset="55%" stopColor="#46728B" />
          <stop offset="100%" stopColor="#264354" />
        </linearGradient>
      </defs>
      <circle cx="120" cy="120" r="116" fill="#08090C" stroke="#232B38" strokeWidth="2" />
      <path d="M92 66 C110 22, 165 16, 198 44 C162 42, 134 54, 118 76 Z" fill="url(#ttBrickSwirl)" />
      <path d="M126 70 C158 34, 206 42, 224 76 C192 66, 164 70, 144 86 Z" fill="url(#ttBrickSwirl)" />
      <path d="M150 86 C188 64, 224 84, 228 118 C202 100, 176 98, 156 108 Z" fill="url(#ttBrickSwirl)" />
      <path d="M158 112 C196 106, 222 132, 214 164 C196 142, 174 132, 154 134 Z" fill="url(#ttBrickSwirl)" />
      <path d="M84 96 C48 76, 38 36, 62 16 C64 46, 76 68, 98 82 Z" fill="url(#ttPetrolSwirl)" />
      <path d="M62 16 C52 28, 48 42, 50 56 C55 40, 62 28, 62 16 Z" fill="#C8A252" />
      <path d="M68 122 C30 112, 14 76, 28 46 C38 74, 54 92, 78 104 Z" fill="url(#ttPetrolSwirl)" />
      <path d="M154 146 C184 164, 192 202, 166 222 C166 194, 154 172, 134 158 Z" fill="url(#ttPetrolSwirl)" />
      <path d="M128 164 C144 198, 128 228, 94 232 C110 210, 114 186, 108 166 Z" fill="url(#ttPetrolSwirl)" />
      <path d="M98 164 C88 198, 54 214, 26 196 C54 192, 74 178, 84 158 Z" fill="url(#ttBrickSwirl)" />
      <text
        x="122"
        y="112"
        textAnchor="middle"
        fill="#F5F2EB"
        stroke="#2B1418"
        strokeWidth="5"
        paintOrder="stroke"
        fontSize="40"
        fontWeight="900"
        fontFamily="Georgia, serif"
        letterSpacing="1"
      >
        TIME
      </text>
      <text
        x="120"
        y="152"
        textAnchor="middle"
        fill="#F5F2EB"
        stroke="#1C2E38"
        strokeWidth="5"
        paintOrder="stroke"
        fontSize="37"
        fontWeight="900"
        fontFamily="Georgia, serif"
      >
        Twisters
      </text>
    </svg>
  );
};

// ============================================================================
// DATI INIZIALI DAL FOGLIO EXCEL (TimeTwisters Scaletta.xlsx)
// ============================================================================
const INITIAL_SONGS = [
  { id: 's_basket_case', title: 'Basket Case', artist: 'Green Day', type: 'V', bpm: 175, key: 'RE', chords: 'Mib', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_black', title: 'Black', artist: 'Pearl Jam', type: 'L', bpm: 77, key: 'MIb', chords: 'MI', bass2: false, acoustic: false, totta: true, vocalFx: 'Echo', notes: '' },
  { id: 's_blitzkrieg_bop', title: 'Blitzkrieg Bop', artist: 'Ramones', type: 'V', bpm: 177, key: 'LAb', chords: 'LA', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_came_as_you_are', title: 'Came as you are', artist: 'Nirvana', type: 'L', bpm: 120, key: 'MIb', chords: 'MI', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_come_together', title: 'Come Togheter (The Beatles)', artist: 'Godsmack', type: 'M', bpm: 89, key: 'REb-', chords: 'RE-', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_comfortably_numb', title: 'Comfortably Numb', artist: 'Pink Floyd', type: 'L', bpm: 65, key: 'SIb-', chords: 'SI-', bass2: true, acoustic: false, totta: false, vocalFx: 'Chatedral', notes: '' },
  { id: 's_creep', title: 'Creep', artist: 'Radiohead', type: 'M', bpm: 92, key: 'SOLb', chords: 'SOL', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_dont_cry', title: "Don't cry", artist: 'Guns n Roses', type: 'L', bpm: null, key: 'LAb-', chords: 'LA-', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_friday_im_in_love', title: "Friday I'm in love", artist: 'The Cure', type: 'M', bpm: null, key: 'REb', chords: 'RE', bass2: false, acoustic: true, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_heroes', title: 'Heroes (David Bowie)', artist: 'Motorhead', type: 'V', bpm: null, key: 'REb', chords: 'RE', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_jumpin_jack_flash', title: "Jampin' Jack Flash (Rolling Stones)", artist: 'Motorhead', type: 'V', bpm: 140, key: 'MIb', chords: 'MI', bass2: false, acoustic: true, totta: false, vocalFx: 'Jamp', notes: '' },
  { id: 's_knockin_on_heavens_door', title: 'Knockin on heavens door (Bob Dylan)', artist: 'Guns n Roses', type: 'M', bpm: 66, key: 'SOLb', chords: 'SOL', bass2: false, acoustic: true, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_learn_to_fly', title: 'Learn to fly', artist: 'Foo Fighters', type: 'V', bpm: null, key: 'SIb', chords: 'SI', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo+Megaphone', notes: '' },
  { id: 's_mr_brightside', title: 'Mr. Brightside', artist: 'The Killers', type: 'V', bpm: 148, key: 'REb', chords: 'RE', bass2: false, acoustic: false, totta: false, vocalFx: 'Megaphone + Echo', notes: '' },
  { id: 's_nobodys_wife', title: "Nobody's wife", artist: 'Anouk', type: 'V', bpm: 98, key: 'MIb-', chords: 'MI-', bass2: true, acoustic: false, totta: true, vocalFx: '', notes: '' },
  { id: 's_paranoid', title: 'Paranoid', artist: 'Black Sabbath', type: 'V', bpm: 155, key: 'MIb', chords: 'MI', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo+DobleVoice', notes: '' },
  { id: 's_plug_in_baby', title: 'Plug in baby', artist: 'Muse', type: 'V', bpm: 135, key: 'SIb', chords: 'SI', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_self_control', title: 'Self Control (Raf)', artist: 'Jesus was Homeless', type: 'V', bpm: 117, key: 'MIb-', chords: 'MI-', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_sole_spento', title: 'Sole Spento', artist: 'Timoria', type: 'M', bpm: 86, key: 'Mib-', chords: 'Mi-', bass2: true, acoustic: true, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_song_2', title: 'Song 2', artist: 'Blur', type: 'V', bpm: 130, key: 'SOLb', chords: 'SOL', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_sweet_child_o_mine', title: 'Sweet Child of mine', artist: 'Guns n Roses', type: 'V', bpm: 125, key: 'SIb', chords: 'SI', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_sympathy_for_the_devil', title: 'Sympathy for the devil (Rolling Stones)', artist: 'Guns n Roses', type: 'V', bpm: 116, key: 'MIb', chords: 'MI', bass2: false, acoustic: false, totta: true, vocalFx: 'Echo', notes: '' },
  { id: 's_the_big_medley', title: 'The Big Medley (Beat it/Seven Nation Army/Killing in the name)', artist: 'Time Twisters', type: 'V', bpm: null, key: '', chords: '', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo/Megaphone', notes: '' },
  { id: 's_time_is_running_out', title: 'Time is running out', artist: 'Muse', type: 'V', bpm: 118, key: 'LAb-', chords: 'LA-', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_whats_my_age_again', title: "What's my age again", artist: 'Blink-182', type: 'V', bpm: 150, key: 'FA', chords: 'FA#', bass2: false, acoustic: false, totta: false, vocalFx: '', notes: '' },
  { id: 's_wicked_game', title: 'Wicked Game (Chris Isaak)', artist: 'HIM', type: 'M', bpm: 120, key: 'SIb-', chords: 'SI-', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo', notes: 'Inizio Totta' },
  { id: 's_wish_you_were_here', title: 'Wish you were here', artist: 'Pink Floyd', type: 'L', bpm: null, key: 'SOLb', chords: 'SOL', bass2: false, acoustic: true, totta: false, vocalFx: 'Echo', notes: '' },
  { id: 's_you_oughta_know', title: 'You oughta know', artist: 'Alanis Morrisette', type: 'M', bpm: 105, key: 'SOLb', chords: 'SOL', bass2: true, acoustic: false, totta: true, vocalFx: '', notes: '' },
  { id: 's_you_shook_me', title: 'You Shook me all night long', artist: 'AC/DC', type: 'V', bpm: 125, key: 'LAb', chords: 'LA', bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: 'Strofe alternate con Pippo' },
  { id: 's_ziggy_stardust', title: 'Ziggy Stardust', artist: 'David Bowie', type: 'M', bpm: 80, key: 'SOLb', chords: 'SOL', bass2: true, acoustic: false, totta: false, vocalFx: 'Echo+DoubleVoice', notes: '' },
];

const INITIAL_PROPOSALS = [
  { id: 'prop_1', title: 'My Sharona', artist: 'The Knack', key: '', link: '', status: 'Da provare', proposedBy: 'Marco', votes: {} },
  { id: 'prop_2', title: 'City of blinding lights', artist: 'U2', key: '', link: '', status: 'Da provare', proposedBy: 'Tiziano', votes: {} },
  { id: 'prop_3', title: 'You give love a bad name', artist: 'Bon Jovi', key: '', link: '', status: 'Da provare', proposedBy: 'Marco', votes: {} },
  { id: 'prop_4', title: 'Cosmic Girl', artist: 'Jamiroquai', key: '', link: '', status: 'Da provare', proposedBy: 'Carlotta', votes: {} },
  { id: 'prop_5', title: "What's my age again", artist: 'Blink 182', key: '', link: '', status: 'Da provare', proposedBy: 'Gianni', votes: {} },
  { id: 'prop_6', title: 'Give it away', artist: 'Red Hot Chilli Peppers', key: '', link: '', status: 'Da provare', proposedBy: 'Piranha', votes: {} },
  { id: 'prop_7', title: 'Celebrity Skin', artist: 'Hole', key: '', link: '', status: 'Da provare', proposedBy: 'Carlotta', votes: {} },
  { id: 'prop_8', title: 'Nothing else metters', artist: 'Metallica', key: '', link: '', status: 'Da provare', proposedBy: 'Francesco', votes: {} },
  { id: 'prop_9', title: 'Whisky in the jar', artist: 'Metallica', key: '', link: '', status: 'Da provare', proposedBy: 'Tiziano', votes: {} },
  { id: 'prop_10', title: 'Beat it - Seven nation Army - Killing in the name', artist: '', key: '', link: '', status: 'Da provare', proposedBy: 'Marco', votes: {} },
  { id: 'prop_11', title: 'Jampin Jack Flash', artist: 'Motorhead', key: '', link: '', status: 'Da provare', proposedBy: 'Gianni', votes: {} },
  { id: 'prop_12', title: 'Proibito', artist: 'Litfiba', key: '', link: '', status: 'Da provare', proposedBy: 'Filippo', votes: {} },
  { id: 'prop_13', title: 'Amore Disperato (versione rock)', artist: 'Nada', key: '', link: '', status: 'Da provare', proposedBy: 'Carlotta', votes: {} },
];

const INITIAL_CONCERTS = [
  { id: 'c_1', num: 1, date: '2024-06-04', venue: 'Piazza Savonarola (FI)', city: 'Firenze', status: 'Completato', cachet: 0, lineup: ['Tiziano', 'Leonardo', 'Marco', 'Gianni', 'Piranha'], notes: 'Concerto #1 — formazione storica' },
  { id: 'c_2', num: 2, date: '2024-06-21', venue: 'Villa Ruspoli (FI)', city: 'Firenze', status: 'Completato', cachet: 0, lineup: ['Tiziano', 'Leonardo', 'Marco', 'Gianni', 'Piranha'], notes: 'Concerto #2 — scaletta 11 brani' },
  { id: 'c_3', num: 3, date: '2024-09-21', venue: 'Circolo Anchetta (FI)', city: 'Firenze', status: 'Completato', cachet: 0, lineup: ['Tiziano', 'Leonardo', 'Marco', 'Gianni', 'Piranha'], notes: 'Concerto #3 — scaletta 15 brani' },
  { id: 'c_4', num: 4, date: '2024-12-22', venue: 'The Stony Pub (FI)', city: 'Firenze', status: 'Completato', cachet: 0, lineup: ['Tiziano', 'Leonardo', 'Marco', 'Gianni', 'Piranha', 'Carlotta'], notes: 'Concerto #4 — ingresso Carlotta ai cori' },
  { id: 'c_5', num: 5, date: '2025-04-25', venue: 'Combo Social Club (FI)', city: 'Firenze', status: 'Completato', cachet: 0, lineup: ['Tiziano', 'Leonardo', 'Marco', 'Gianni', 'Piranha', 'Francesco'], notes: 'Concerto #5 — con Francesco alla chitarra' },
  { id: 'c_6', num: 6, date: '2025-06-27', venue: 'Riva Sud Beach Bar (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #6 — formazione completa a 7' },
  { id: 'c_7', num: 7, date: '2025-07-13', venue: 'The Stony Pub (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Leonardo', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #7' },
  { id: 'c_8', num: 8, date: '2025-09-07', venue: 'Atollo (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #8' },
  { id: 'c_9', num: 9, date: '2025-09-12', venue: 'Circolo Anchetta (FI)', city: 'Firenze', status: 'Completato', cachet: 250, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #9' },
  { id: 'c_10', num: 10, date: '2026-04-10', venue: 'Hard Rock Cafè (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #10 — Hard Rock Cafè Firenze' },
  { id: 'c_11', num: 11, date: '2026-05-01', venue: 'Combo Social Club (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #11 — Combo 1° Maggio' },
  { id: 'c_12', num: 12, date: '2026-05-31', venue: 'The Stony Pub (FI)', city: 'Firenze', status: 'Completato', cachet: 150, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #12' },
  { id: 'c_13', num: 13, date: '2026-07-10', venue: 'Circolo Anchetta (FI)', city: 'Firenze', status: 'Completato', cachet: 250, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #13' },
  { id: 'c_14', num: 14, date: '2026-07-24', venue: 'Riva Sud Beach Bar (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #14' },
  { id: 'c_15', num: 15, date: '2026-08-01', venue: 'Le Murate Caffè Letterario (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #15' },
  { id: 'c_16', num: 16, date: '2026-09-05', venue: 'Fico Bistrot (FI)', city: 'Firenze', status: 'Completato', cachet: 200, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #16' },
  { id: 'c_17', num: 17, date: '2026-11-28', venue: 'Hard Rock Cafè (FI)', city: 'Firenze', status: 'Completato', cachet: 0, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #17 — Hard Rock Cafè (14 brani)' },
  { id: 'c_18', num: 18, date: '2026-12-19', venue: 'The Stellar (FI)', city: 'Firenze', status: 'Prossimo', cachet: 0, lineup: ['Tiziano', 'Marco', 'Gianni', 'Piranha', 'Carlotta', 'Filippo', 'Francesco'], notes: 'Concerto #18 — Prossimo Live al The Stellar (22 brani)' },
];

const INITIAL_SETLISTS = [
  {
    id: 'set_191226',
    name: 'Scaletta_191226 Concerto The Stellar 19/12/2026',
    concertId: 'c_18',
    items: [
      { songId: 's_jumpin_jack_flash', isEncore: false, stageNote: 'Jampin (Basso 2)' },
      { songId: 's_self_control', isEncore: false, stageNote: 'Basso 2' },
      { songId: 's_wicked_game', isEncore: false, stageNote: 'Basso 2 • Inizio Totta' },
      { songId: 's_plug_in_baby', isEncore: false, stageNote: 'Basso 2' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: 'Basso 2' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: 'Basso 2 • Chatedral' },
      { songId: 's_sole_spento', isEncore: false, stageNote: 'Basso 2 + Acustica Frise' },
      { songId: 's_came_as_you_are', isEncore: false, stageNote: 'Basso 2' },
      { songId: 's_paranoid', isEncore: false, stageNote: 'Basso 2 • Echo+Harmonizer' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: 'Basso 2' },
      { songId: 's_creep', isEncore: false, stageNote: '' },
      { songId: 's_song_2', isEncore: false, stageNote: '' },
      { songId: 's_whats_my_age_again', isEncore: false, stageNote: '' },
      { songId: 's_knockin_on_heavens_door', isEncore: false, stageNote: 'Acustica Frise' },
      { songId: 's_blitzkrieg_bop', isEncore: false, stageNote: '' },
      { songId: 's_heroes', isEncore: false, stageNote: '' },
      { songId: 's_sympathy_for_the_devil', isEncore: false, stageNote: 'Acustica Frise • Voce Totta' },
      { songId: 's_basket_case', isEncore: false, stageNote: '' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: 'Megaphone Inizio' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: 'Strofe alternate con Pippo' },
      { songId: 's_the_big_medley', isEncore: false, stageNote: 'Basso 2 • Echo/Megaphone' },
    ]
  },
  {
    id: 'set_281126',
    name: 'Scaletta_281126 Concerto Hard Rock Cafè 28/11/2026',
    concertId: 'c_17',
    items: [
      { songId: 's_jumpin_jack_flash', isEncore: false, stageNote: '140 BPM • Jampin' },
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM • Basso 2' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM • Basso 2' },
      { songId: 's_plug_in_baby', isEncore: false, stageNote: '135 BPM • Basso 2' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM • Basso 2' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM • Basso 2' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM • Basso 2' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_whats_my_age_again', isEncore: false, stageNote: '150 BPM • FA# / SOL' },
      { songId: 's_basket_case', isEncore: false, stageNote: '175 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_the_big_medley', isEncore: false, stageNote: 'Basso 2 • Echo/Megaphone' },
    ]
  },
  {
    id: 'set_050926',
    name: 'Scaletta_050926 Concerto Fico Bistrot 05/09/2026',
    concertId: 'c_16',
    items: [
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM • Basso 2' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM • Basso 2' },
      { songId: 's_came_as_you_are', isEncore: false, stageNote: '120 BPM • Basso 2' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM • Basso 2' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM • Basso 2' },
      { songId: 's_sole_spento', isEncore: false, stageNote: '86 BPM • Basso 2 + Acustica' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_nobodys_wife', isEncore: false, stageNote: '98 BPM • Basso 2 + Acustica + Totta' },
      { songId: 's_plug_in_baby', isEncore: false, stageNote: '135 BPM • Basso 2' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM • Basso 2' },
      { songId: 's_creep', isEncore: false, stageNote: '92 BPM' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_basket_case', isEncore: false, stageNote: '175 BPM' },
      { songId: 's_blitzkrieg_bop', isEncore: false, stageNote: '177 BPM' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_sympathy_for_the_devil', isEncore: false, stageNote: '116 BPM • Acustica' },
      { songId: 's_paranoid', isEncore: true, stageNote: 'BIS1 • 155 BPM • Echo+Harmonizer' },
      { songId: 's_heroes', isEncore: true, stageNote: 'BIS2' },
      { songId: 's_black', isEncore: true, stageNote: 'BIS3 • 77 BPM • Acustica' },
      { songId: 's_knockin_on_heavens_door', isEncore: true, stageNote: 'BIS4 • 66 BPM • Acustica' },
    ]
  },
  {
    id: 'set_010826',
    name: 'Scaletta_010826 Concerto Le Murate 01/08/2026',
    concertId: 'c_15',
    items: [
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM' },
      { songId: 's_came_as_you_are', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM' },
      { songId: 's_sole_spento', isEncore: false, stageNote: '86 BPM' },
      { songId: 's_black', isEncore: false, stageNote: '77 BPM' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_nobodys_wife', isEncore: false, stageNote: '98 BPM' },
      { songId: 's_paranoid', isEncore: false, stageNote: '155 BPM • Echo+Harmonizer' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM' },
      { songId: 's_plug_in_baby', isEncore: false, stageNote: '135 BPM' },
      { songId: 's_creep', isEncore: false, stageNote: '92 BPM' },
      { songId: 's_heroes', isEncore: false, stageNote: '' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_basket_case', isEncore: false, stageNote: '175 BPM' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_sympathy_for_the_devil', isEncore: false, stageNote: '116 BPM' },
      { songId: 's_blitzkrieg_bop', isEncore: true, stageNote: 'BIS1 • 177 BPM' },
      { songId: 's_knockin_on_heavens_door', isEncore: true, stageNote: 'BIS2 • 66 BPM' },
    ]
  },
  {
    id: 'set_240726',
    name: 'Scaletta_240726 Concerto RivaSud 24/07/2026',
    concertId: 'c_14',
    items: [
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM' },
      { songId: 's_came_as_you_are', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM' },
      { songId: 's_sole_spento', isEncore: false, stageNote: '86 BPM' },
      { songId: 's_black', isEncore: false, stageNote: '77 BPM' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_dont_cry', isEncore: false, stageNote: 'Basso 2' },
      { songId: 's_nobodys_wife', isEncore: false, stageNote: '98 BPM' },
      { songId: 's_paranoid', isEncore: false, stageNote: '155 BPM • Echo+Harmonizer' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM' },
      { songId: 's_plug_in_baby', isEncore: false, stageNote: '135 BPM' },
      { songId: 's_creep', isEncore: false, stageNote: '92 BPM' },
      { songId: 's_heroes', isEncore: false, stageNote: '' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_basket_case', isEncore: false, stageNote: '175 BPM' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_sympathy_for_the_devil', isEncore: false, stageNote: '116 BPM' },
      { songId: 's_blitzkrieg_bop', isEncore: true, stageNote: 'BIS1 • 177 BPM' },
      { songId: 's_knockin_on_heavens_door', isEncore: true, stageNote: 'BIS2 • 66 BPM' },
    ]
  },
  {
    id: 'set_100726',
    name: 'Scaletta_100726 Concerto Anchetta 10/07/2026',
    concertId: 'c_13',
    items: [
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM' },
      { songId: 's_came_as_you_are', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM' },
      { songId: 's_sole_spento', isEncore: false, stageNote: '86 BPM' },
      { songId: 's_black', isEncore: false, stageNote: '77 BPM' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_come_together', isEncore: false, stageNote: '89 BPM • Megaphone Strofe' },
      { songId: 's_dont_cry', isEncore: false, stageNote: 'Basso 2' },
      { songId: 's_you_oughta_know', isEncore: false, stageNote: '105 BPM' },
      { songId: 's_nobodys_wife', isEncore: false, stageNote: '98 BPM' },
      { songId: 's_paranoid', isEncore: false, stageNote: '155 BPM • Echo+Harmonizer' },
      { songId: 's_plug_in_baby', isEncore: false, stageNote: '135 BPM' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM' },
      { songId: 's_creep', isEncore: false, stageNote: '92 BPM' },
      { songId: 's_heroes', isEncore: false, stageNote: '' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_basket_case', isEncore: false, stageNote: '175 BPM' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_sympathy_for_the_devil', isEncore: false, stageNote: '116 BPM' },
      { songId: 's_blitzkrieg_bop', isEncore: true, stageNote: 'BIS1 • 177 BPM' },
      { songId: 's_knockin_on_heavens_door', isEncore: true, stageNote: 'BIS2 • 66 BPM' },
    ]
  },
  {
    id: 'set_310526',
    name: 'Scaletta_310526 Concerto Stony Pub 31/05/2026',
    concertId: 'c_12',
    items: [
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_nobodys_wife', isEncore: false, stageNote: '98 BPM' },
      { songId: 's_paranoid', isEncore: false, stageNote: '155 BPM • Echo+Harmonizer' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM' },
      { songId: 's_creep', isEncore: false, stageNote: '92 BPM' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_basket_case', isEncore: false, stageNote: '175 BPM' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: '125 BPM' },
    ]
  },
  {
    id: 'set_010526',
    name: 'Scaletta_010526 Concerto Combo Social Club 01/05/2026',
    concertId: 'c_11',
    items: [
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM' },
      { songId: 's_sole_spento', isEncore: false, stageNote: '86 BPM' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_come_together', isEncore: false, stageNote: '89 BPM • Megaphone Strofe' },
      { songId: 's_you_oughta_know', isEncore: false, stageNote: '105 BPM' },
      { songId: 's_nobodys_wife', isEncore: false, stageNote: '98 BPM' },
      { songId: 's_paranoid', isEncore: false, stageNote: '155 BPM • Echo+Harmonizer' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM' },
      { songId: 's_creep', isEncore: false, stageNote: '92 BPM' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
    ]
  },
  {
    id: 'set_100426',
    name: 'Scaletta_100426 Concerto Hard Rock Cafè 10/04/2026',
    concertId: 'c_10',
    items: [
      { songId: 's_self_control', isEncore: false, stageNote: '117 BPM' },
      { songId: 's_time_is_running_out', isEncore: false, stageNote: '118 BPM' },
      { songId: 's_came_as_you_are', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_wicked_game', isEncore: false, stageNote: '120 BPM' },
      { songId: 's_comfortably_numb', isEncore: false, stageNote: '65 BPM' },
      { songId: 's_sole_spento', isEncore: false, stageNote: '86 BPM' },
      { songId: 's_black', isEncore: false, stageNote: '77 BPM' },
      { songId: 's_song_2', isEncore: false, stageNote: '130 BPM' },
      { songId: 's_mr_brightside', isEncore: false, stageNote: '148 BPM • Megaphone Inizio' },
      { songId: 's_come_together', isEncore: false, stageNote: '89 BPM • Megaphone Strofe' },
      { songId: 's_you_oughta_know', isEncore: false, stageNote: '105 BPM' },
      { songId: 's_nobodys_wife', isEncore: false, stageNote: '98 BPM' },
      { songId: 's_paranoid', isEncore: false, stageNote: '155 BPM • Echo+Harmonizer' },
      { songId: 's_plug_in_baby', isEncore: false, stageNote: '135 BPM' },
      { songId: 's_ziggy_stardust', isEncore: false, stageNote: '80 BPM' },
      { songId: 's_creep', isEncore: false, stageNote: '92 BPM' },
      { songId: 's_sweet_child_o_mine', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_basket_case', isEncore: false, stageNote: '175 BPM' },
      { songId: 's_you_shook_me', isEncore: false, stageNote: '125 BPM' },
      { songId: 's_sympathy_for_the_devil', isEncore: false, stageNote: '116 BPM' },
      { songId: 's_blitzkrieg_bop', isEncore: true, stageNote: 'BIS1 • 177 BPM' },
      { songId: 's_knockin_on_heavens_door', isEncore: true, stageNote: 'BIS2 • 66 BPM' },
    ]
  },
];

const INITIAL_FINANCES = [
  { id: 'f_01', seq: 1, date: '2025-06-27', year: 2025, type: 'in', category: 'Cachet Live', description: 'RivaSud 27/06/25', amount: 200, notes: '' },
  { id: 'f_02', seq: 2, date: '2025-06-27', year: 2025, type: 'out', category: 'Noleggio', description: 'Noleggio RivaSud', amount: 65, notes: '' },
  { id: 'f_03', seq: 3, date: '2025-07-13', year: 2025, type: 'in', category: 'Cachet Live', description: 'Stony Pub 13/07/25', amount: 200, notes: '' },
  { id: 'f_04', seq: 4, date: '2025-07-13', year: 2025, type: 'out', category: 'Noleggio', description: 'Noleggio Stony Pub', amount: 30, notes: '' },
  { id: 'f_05', seq: 5, date: '2025-09-07', year: 2025, type: 'in', category: 'Cachet Live', description: 'Atollo 07/09/25', amount: 200, notes: '' },
  { id: 'f_06', seq: 6, date: '2025-09-07', year: 2025, type: 'out', category: 'Noleggio', description: 'Noleggio Atollo', amount: 160, notes: '' },
  { id: 'f_07', seq: 7, date: '2025-09-12', year: 2025, type: 'in', category: 'Cachet Live', description: 'Anchetta 12/09/25', amount: 250, notes: '' },
  { id: 'f_08', seq: 8, date: '2025-09-12', year: 2025, type: 'out', category: 'Noleggio', description: 'Noleggio Anchetta', amount: 150, notes: '' },
  { id: 'f_09', seq: 9, date: '2026-04-10', year: 2026, type: 'in', category: 'Cachet Live', description: 'Hard Rock 10/04/26', amount: 200, notes: '' },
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

const INITIAL_CALENDAR = [
  { id: 'cal_2026_04_10', date: '2026-04-10', type: 'C', title: 'Concerto Hard Rock Cafè (FI)', unavailable: [], notes: 'Data C da Calendario26', notifyEnabled: false },
  { id: 'cal_2026_05_01', date: '2026-05-01', type: 'C', title: 'Concerto Combo Social Club (FI)', unavailable: [], notes: 'Data C da Calendario26', notifyEnabled: false },
  { id: 'cal_2026_05_31', date: '2026-05-31', type: 'C', title: 'Concerto The Stony Pub (FI)', unavailable: [], notes: 'Data C da Calendario26', notifyEnabled: false },
  { id: 'cal_2026_07_10', date: '2026-07-10', type: 'C', title: 'Concerto Circolo Anchetta (FI)', unavailable: [], notes: 'Data C da Calendario26', notifyEnabled: false },
  { id: 'cal_2026_07_24', date: '2026-07-24', type: 'C', title: 'Concerto Riva Sud Beach Bar (FI)', unavailable: [], notes: 'Data C da Calendario26', notifyEnabled: false },
  { id: 'cal_2026_08_01', date: '2026-08-01', type: 'C', title: 'Concerto Le Murate (FI)', unavailable: [], notes: 'Data C da Calendario26', notifyEnabled: false },
  { id: 'cal_2026_09_05', date: '2026-09-05', type: 'C', title: 'Concerto Fico Bistrot (FI)', unavailable: [], notes: 'Data C da Calendario26', notifyEnabled: false },
  { id: 'cal_2026_11_28', date: '2026-11-28', type: 'C', title: 'Concerto Hard Rock Cafè (FI)', unavailable: [], notes: 'Concerto #17', notifyEnabled: false },
  { id: 'cal_2026_12_19', date: '2026-12-19', type: 'C', title: 'Concerto The Stellar (FI)', unavailable: [], notes: 'Prossimo Live #18', notifyEnabled: true },
  { id: 'cal_2026_01_19', date: '2026-01-19', type: 'P', title: 'Prove Time Twisters', unavailable: ['Francesco'], notes: 'P per Carlotta, Filippo, Gianni, Marco, Piranha, Tiziano; X per Francesco', notifyEnabled: false },
  { id: 'cal_2026_01_27', date: '2026-01-27', type: 'P', title: 'Prove Time Twisters', unavailable: [], notes: 'P per tutti i componenti', notifyEnabled: false },
  { id: 'cal_2026_02_04', date: '2026-02-04', type: 'P', title: 'Prove Time Twisters', unavailable: [], notes: 'P per tutti i componenti', notifyEnabled: false },
  { id: 'cal_2026_02_26', date: '2026-02-26', type: 'P', title: 'Prove Time Twisters', unavailable: [], notes: 'P per tutti i componenti', notifyEnabled: false },
  { id: 'cal_2026_03_13', date: '2026-03-13', type: 'P', title: 'Prove Time Twisters', unavailable: ['Gianni', 'Piranha', 'Tiziano'], notes: 'P per Carlotta, Filippo, Francesco, Marco', notifyEnabled: false },
  { id: 'cal_2026_03_20', date: '2026-03-20', type: 'P', title: 'Prove Time Twisters', unavailable: ['Gianni', 'Piranha', 'Tiziano'], notes: 'P per Carlotta, Filippo, Francesco, Marco', notifyEnabled: false },
  { id: 'cal_2026_04_02', date: '2026-04-02', type: 'P', title: 'Prove Time Twisters', unavailable: ['Gianni'], notes: 'P per Carlotta, Filippo, Francesco, Marco, Piranha, Tiziano', notifyEnabled: false },
  { id: 'cal_2026_06_04', date: '2026-06-04', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_05', date: '2026-06-05', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_11', date: '2026-06-11', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_12', date: '2026-06-12', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_13', date: '2026-06-13', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_14', date: '2026-06-14', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_15', date: '2026-06-15', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_16', date: '2026-06-16', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_17', date: '2026-06-17', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_18', date: '2026-06-18', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_19', date: '2026-06-19', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
  { id: 'cal_2026_06_20', date: '2026-06-20', type: 'X', title: 'Indisponibilità (X)', unavailable: ['Gianni'], notes: 'Gianni segnato X', notifyEnabled: false },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif_init_1',
    type: 'concert',
    title: 'Prossimo Live: The Stellar (19/12/2026)',
    message: 'Scaletta_191226 pronta con 22 brani e note palco per tutti gli strumenti.',
    targetTab: 'setlist',
    author: 'Marco',
    createdAt: '2026-12-01T10:00:00.000Z',
    readBy: []
  },
  {
    id: 'notif_init_2',
    type: 'finance',
    title: 'Saldo Cassa Comune: € 975,00',
    message: 'Riepilogo allineato al foglio Excel (€ 2.250,00 entrate / € 1.275,00 uscite).',
    targetTab: 'cassa',
    author: 'Marco',
    createdAt: '2026-12-01T10:05:00.000Z',
    readBy: []
  }
];

// ============================================================================
// HELPER COMPONENTS
// ============================================================================
const TypeBadge = ({ type }) => {
  if (type === 'V') return <span className="px-2 py-0.5 text-xs font-black rounded bg-[#C94A4A]/20 text-[#E27373] border border-[#C94A4A]/45" title="Veloce">V</span>;
  if (type === 'M') return <span className="px-2 py-0.5 text-xs font-black rounded bg-[#C8A252]/20 text-[#DFBE75] border border-[#C8A252]/45" title="Medio">M</span>;
  if (type === 'L') return <span className="px-2 py-0.5 text-xs font-black rounded bg-[#4E7D96]/25 text-[#83B4CE] border border-[#4E7D96]/50" title="Lento">L</span>;
  return <span className="px-2 py-0.5 text-xs font-bold rounded bg-[#1A202C] text-[#9BA3B0] border border-[#2A3444]" title="Non specificato">-</span>;
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export function App() {
  const [user, setUser] = useState(null);
  
  
  const [activeMember, setActiveMember] = useState(() => {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('chi') || params.get('utente');
    if (fromUrl) {
      const matched = BAND_MEMBERS.find(m => m.id.toLowerCase() === fromUrl.trim().toLowerCase());
      if (matched) {
        localStorage.setItem('tt_active_member', matched.id);
        return matched.id;
      }
    }
    const saved = localStorage.getItem('tt_active_member');
    if (saved && BAND_MEMBERS.some(m => m.id === saved)) {
      return saved;
    }
  }
  return 'Marco';
});

const [showWelcomePicker, setShowWelcomePicker] = useState(() => {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const hasUrlMember = Boolean(params.get('chi') || params.get('utente'));
    const hasSavedMember = Boolean(localStorage.getItem('tt_active_member'));
    return !hasUrlMember && !hasSavedMember;
  }
  return false;
});

const handleSelectMember = (memberId) => {
  setActiveMember(memberId);
  if (typeof window !== 'undefined') {
    localStorage.setItem('tt_active_member', memberId);
  }
  setShowWelcomePicker(false);
};
  
  
  const [activeTab, setActiveTab] = useState('home');

  const [songs, setSongs] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [concerts, setConcerts] = useState([]);
  const [setlists, setSetlists] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [finances, setFinances] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isNotifPanelOpen, setIsNotifPanelOpen] = useState(false);

  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3600);
  };

  const isFirstNotifLoadRef = useRef(true);
  const knownNotifIdsRef = useRef(new Set());

  // Repertorio State
  const [songViewMode, setSongViewMode] = useState('grid');
  const [songSearch, setSongSearch] = useState('');
  const [songFilter, setSongFilter] = useState('ALL');
  const [isSongModalOpen, setIsSongModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState(null);
  const [quickAddSong, setQuickAddSong] = useState(null);

  // Nuove Proposte State
  const [propViewMode, setPropViewMode] = useState('grid');
  const [isPropModalOpen, setIsPropModalOpen] = useState(false);
  const [selectedPropModal, setSelectedPropModal] = useState(null);
  const [newProp, setNewProp] = useState({ title: '', artist: '', key: '', link: '', status: 'Da provare' });

  // Setlist & Stage Mode State
  const [selectedSetlistId, setSelectedSetlistId] = useState('set_191226');
  const [stageMode, setStageMode] = useState(false);
  const [stageMemberFilter, setStageMemberFilter] = useState('ALL');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printCols, setPrintCols] = useState({
    artist: false,
    key: true,
    chords: false,
    bpm: true,
    bass2: false,
    acoustic: false,
    vocalFx: false,
    totta: false,
  });

  const handlePrintA4 = () => {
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

    // Calcola dimensione font automatica per far stare tutto in 1 sola pagina A4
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
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #000;
              background: #fff;
              margin: 0;
              padding: 0;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: baseline;
              border-bottom: 2px solid #000;
              padding-bottom: 5px;
              margin-bottom: 8px;
            }
            .header h1 {
              font-size: 14pt;
              margin: 0;
              font-weight: 900;
              text-transform: uppercase;
            }
            .header span {
              font-size: 9.5pt;
              font-weight: 700;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: ${fontSize};
            }
            th, td {
              border: 1px solid #222;
              padding: ${cellPad};
              vertical-align: middle;
              line-height: 1.25;
            }
            th {
              background: #efefef;
              font-weight: 800;
              text-transform: uppercase;
              font-size: 8pt;
            }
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

    // Usa un iframe nascosto per stampare il foglio A4 pulito senza popup bloccati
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
  };

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printCols, setPrintCols] = useState({
    artist: false,
    key: true,
    chords: false,
    bpm: true,
    bass2: false,
    acoustic: false,
    vocalFx: false,
    totta: false,
  });
  const [isNewSetlistModalOpen, setIsNewSetlistModalOpen] = useState(false);
  const [newSetlistForm, setNewSetlistForm] = useState({ name: '', concertId: '' });

  // Concerti State
  const [concertViewMode, setConcertViewMode] = useState('grid');
  const [selectedConcertDetail, setSelectedConcertDetail] = useState(null);
  const [isConcertModalOpen, setIsConcertModalOpen] = useState(false);
  const [newConcert, setNewConcert] = useState({
    date: '', venue: '', city: 'Firenze', status: 'Prossimo', cachet: 200,
    lineup: BAND_MEMBERS.map(m => m.id), notes: ''
  });

  // Calendario State
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11);
  const [calViewMode, setCalViewMode] = useState('month');
  const [selectedDayStr, setSelectedDayStr] = useState('2026-12-19');
  const [dayEventForm, setDayEventForm] = useState({
    type: 'P',
    title: '',
    notes: '',
    notifyEnabled: false
  });

  // Cassa Comune State
  const [financeYearFilter, setFinanceYearFilter] = useState('ALL');
  const [isFinanceModalOpen, setIsFinanceModalOpen] = useState(false);
  const [newFinance, setNewFinance] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'in',
    category: 'Cachet Live',
    description: '',
    amount: '',
    notes: ''
  });

  const triggerDeviceNotification = async (title, body) => {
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
    } catch (e) {}
  };

  const broadcastNotification = async ({ type, title, message, targetTab = 'home' }) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`), {
        type,
        title,
        message,
        targetTab,
        author: activeMember,
        createdAt: new Date().toISOString(),
        readBy: [activeMember]
      });
    } catch (err) {
      console.error("Broadcast notification error:", err);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth error:", err);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const seedInitialData = async (wipeExisting = false) => {
    if (!user || isSeeding) return;
    setIsSeeding(true);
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

      setSelectedSetlistId('set_191226');
      setIsResetConfirmOpen(false);
      showToast(wipeExisting
        ? 'Dati ripristinati al 100% dal file Excel TimeTwisters Scaletta.xlsx!'
        : 'Database Time Twisters inizializzato!'
      );
    } catch (err) {
      console.error("Seed error:", err);
      showToast('Errore durante il popolamento dati', 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  useEffect(() => {
    if (!user) return;

    let initialCheckDone = false;

    const unsubSongs = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => a.title.localeCompare(b.title));
        setSongs(list);
        if (!initialCheckDone && list.length === 0) {
          initialCheckDone = true;
          seedInitialData(false);
        }
        initialCheckDone = true;
      },
      (err) => console.error("Songs listener error:", err)
    );

    const unsubProposals = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const numA = parseInt(a.id.replace('prop_', ''), 10) || 999;
          const numB = parseInt(b.id.replace('prop_', ''), 10) || 999;
          return numA - numB;
        });
        setProposals(list);
      },
      (err) => console.error("Proposals listener error:", err)
    );

    const unsubConcerts = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => b.date.localeCompare(a.date));
        setConcerts(list);
      },
      (err) => console.error("Concerts listener error:", err)
    );

    const unsubSetlists = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setSetlists(list);
      },
      (err) => console.error("Setlists listener error:", err)
    );

    const unsubCalendar = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`),
      (snap) => {
        setCalendarEvents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Calendar listener error:", err)
    );

    const unsubFinances = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}finances`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return (a.seq || 0) - (b.seq || 0);
        });
        setFinances(list);
      },
      (err) => console.error("Finances listener error:", err)
    );

    const unsubNotifications = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

        if (isFirstNotifLoadRef.current) {
          list.forEach(n => knownNotifIdsRef.current.add(n.id));
          isFirstNotifLoadRef.current = false;
        } else {
          list.forEach(n => {
            if (!knownNotifIdsRef.current.has(n.id)) {
              knownNotifIdsRef.current.add(n.id);
              showToast(`🔔 ${n.title}: ${n.message}`, 'info');
              triggerDeviceNotification(`Time Twisters — ${n.title}`, n.message);
            }
          });
        }
        setNotifications(list);
      },
      (err) => console.error("Notifications listener error:", err)
    );

    return () => {
      unsubSongs();
      unsubProposals();
      unsubConcerts();
      unsubSetlists();
      unsubCalendar();
      unsubFinances();
      unsubNotifications();
    };
  }, [user]);

  const currentMemberObj = useMemo(
    () => BAND_MEMBERS.find(m => m.id === activeMember) || BAND_MEMBERS[0],
    [activeMember]
  );

  const unreadNotifsCount = useMemo(() => {
    return notifications.filter(n => !(n.readBy || []).includes(activeMember)).length;
  }, [notifications, activeMember]);

  const markNotificationAsRead = async (notif) => {
    if (!user) return;
    const readBy = notif.readBy || [];
    if (readBy.includes(activeMember)) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`, notif.id), {
        readBy: [...readBy, activeMember]
      });
    } catch (err) {
      console.error(err);
    }
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    const unread = notifications.filter(n => !(n.readBy || []).includes(activeMember));
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach(n => {
        batch.update(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`, n.id), {
          readBy: [...(n.readBy || []), activeMember]
        });
      });
      await batch.commit();
      showToast('Tutte le notifiche segnate come lette');
    } catch (err) {
      console.error(err);
    }
  };

  // ============================================================================
  // REPERTORIO HANDLERS
  // ============================================================================
  const filteredSongs = useMemo(() => {
    return songs.filter(s => {
      const matchSearch =
        s.title.toLowerCase().includes(songSearch.toLowerCase()) ||
        s.artist.toLowerCase().includes(songSearch.toLowerCase()) ||
        (s.vocalFx && s.vocalFx.toLowerCase().includes(songSearch.toLowerCase())) ||
        (s.notes && s.notes.toLowerCase().includes(songSearch.toLowerCase()));
      if (!matchSearch) return false;

      if (songFilter === 'V') return s.type === 'V';
      if (songFilter === 'M') return s.type === 'M';
      if (songFilter === 'L') return s.type === 'L';
      if (songFilter === 'BASSO2') return Boolean(s.bass2);
      if (songFilter === 'ACUSTICA') return Boolean(s.acoustic);
      if (songFilter === 'TOTTA') return Boolean(s.totta);
      return true;
    });
  }, [songs, songSearch, songFilter]);

  const openNewSongModal = () => {
    setEditingSong({
      title: '', artist: '', type: 'V', bpm: '', key: '', chords: '',
      bass2: false, acoustic: false, totta: false, vocalFx: 'Echo', notes: ''
    });
    setIsSongModalOpen(true);
  };

  const openEditSongModal = (song) => {
    setEditingSong({ ...song, bpm: song.bpm || '' });
    setIsSongModalOpen(true);
  };

  const handleSaveSong = async (e) => {
    e.preventDefault();
    if (!user || !editingSong.title.trim()) return;
    const payload = {
      ...editingSong,
      bpm: editingSong.bpm ? Number(editingSong.bpm) : null,
    };
    try {
      if (editingSong.id) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`, editingSong.id), payload);
        showToast(`Brano "${payload.title}" aggiornato!`);
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`), payload);
        showToast(`Brano "${payload.title}" aggiunto al repertorio!`);
      }
      setIsSongModalOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Errore salvataggio brano', 'error');
    }
  };

  const handleDeleteSong = async (song) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`, song.id));
      showToast(`"${song.title}" rimosso dal repertorio`, 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSongToSetlist = async (song, targetSetlistId) => {
    if (!user) return;
    const sl = setlists.find(x => x.id === targetSetlistId);
    if (!sl) return;
    const updatedItems = [...(sl.items || []), { songId: song.id, isEncore: false, stageNote: '' }];
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, sl.id), { items: updatedItems });
      setQuickAddSong(null);
      showToast(`"${song.title}" aggiunta a ${sl.name}!`);
    } catch (err) {
      console.error(err);
    }
  };

  // ============================================================================
  // NUOVE PROPOSTE HANDLERS
  // ============================================================================
  const handleAddProposal = async (e) => {
    e.preventDefault();
    if (!user || !newProp.title.trim()) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`), {
        ...newProp,
        proposedBy: activeMember,
        votes: { [activeMember]: 'yes' }
      });
      await broadcastNotification({
        type: 'proposal',
        title: 'Nuova proposta brano',
        message: `${activeMember} ha proposto "${newProp.title}"${newProp.artist ? ` (${newProp.artist})` : ''}.`,
        targetTab: 'proposte'
      });
      setNewProp({ title: '', artist: '', key: '', link: '', status: 'Da provare' });
      setIsPropModalOpen(false);
      showToast('Proposta inserita e notificata alla band!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleVoteProposal = async (prop, voteVal) => {
    if (!user) return;
    const currentVotes = { ...(prop.votes || {}) };
    if (currentVotes[activeMember] === voteVal) {
      delete currentVotes[activeMember];
    } else {
      currentVotes[activeMember] = voteVal;
    }
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, prop.id), {
        votes: currentVotes
      });
      if (selectedPropModal?.id === prop.id) {
        setSelectedPropModal({ ...prop, votes: currentVotes });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProposalStatus = async (prop, newStatus) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, prop.id), {
        status: newStatus
      });
      if (selectedPropModal?.id === prop.id) {
        setSelectedPropModal({ ...prop, status: newStatus });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePromoteProposal = async (prop) => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`), {
        title: prop.title,
        artist: prop.artist || '',
        type: 'V',
        bpm: null,
        key: prop.key || '',
        chords: prop.key || '',
        bass2: false,
        acoustic: false,
        totta: false,
        vocalFx: 'Echo',
        notes: `Promossa dalle proposte (proposta da ${prop.proposedBy})`
      });
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, prop.id), {
        status: 'Promossa a Repertorio'
      });
      setSelectedPropModal(null);
      showToast(`"${prop.title}" promossa ufficialmente nel Repertorio!`);
    } catch (err) {
      console.error(err);
    }
  };

const handleDeleteProposal = async (prop) => {
  if (!user) return;
  try {
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, prop.id));
    if (selectedPropModal?.id === prop.id) {
      setSelectedPropModal(null);
    }
    showToast(`Proposta "${prop.title}" eliminata`, 'info');
  } catch (err) {
    console.error(err);
    showToast("Errore durante l'eliminazione della proposta", 'error');
  }
};
  // ============================================================================
  // SETLIST BUILDER & STAGE MODE HANDLERS
  // ============================================================================
  const activeSetlist = useMemo(() => {
    return setlists.find(s => s.id === selectedSetlistId) || setlists.find(s => s.id === 'set_191226') || setlists[0] || null;
  }, [setlists, selectedSetlistId]);

  const moveSetlistItem = async (index, direction) => {
    if (!user || !activeSetlist) return;
    const items = [...activeSetlist.items];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    [items[index], items[targetIdx]] = [items[targetIdx], items[index]];
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, activeSetlist.id), { items });
  };

  const toggleItemEncore = async (index) => {
    if (!user || !activeSetlist) return;
    const items = [...activeSetlist.items];
    items[index] = { ...items[index], isEncore: !items[index].isEncore };
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, activeSetlist.id), { items });
  };

  const updateItemStageNote = async (index, note) => {
    if (!user || !activeSetlist) return;
    const items = [...activeSetlist.items];
    items[index] = { ...items[index], stageNote: note };
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, activeSetlist.id), { items });
  };

  const removeSetlistItem = async (index) => {
    if (!user || !activeSetlist) return;
    const items = activeSetlist.items.filter((_, idx) => idx !== index);
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, activeSetlist.id), { items });
  };

  const handleCreateSetlist = async (e) => {
    e.preventDefault();
    if (!user || !newSetlistForm.name.trim()) return;
    try {
      const ref = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`), {
        name: newSetlistForm.name,
        concertId: newSetlistForm.concertId || '',
        items: []
      });
      setSelectedSetlistId(ref.id);
      setIsNewSetlistModalOpen(false);
      setNewSetlistForm({ name: '', concertId: '' });
      showToast('Nuova scaletta creata!');
    } catch (err) {
      console.error(err);
    }
  };

  // ============================================================================
  // CONCERTI HANDLERS
  // ============================================================================
  const handleAddConcert = async (e) => {
    e.preventDefault();
    if (!user || !newConcert.venue.trim() || !newConcert.date) return;
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`), {
        ...newConcert,
        cachet: Number(newConcert.cachet) || 0
      });
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
        date: newConcert.date,
        type: 'C',
        title: `Concerto ${newConcert.venue}`,
        unavailable: BAND_MEMBERS.map(m => m.id).filter(id => !newConcert.lineup.includes(id)),
        notes: newConcert.notes || '',
        notifyEnabled: true
      });
      await broadcastNotification({
        type: 'concert',
        title: `Nuovo Concerto: ${newConcert.venue}`,
        message: `Data: ${new Date(`${newConcert.date}T12:00:00`).toLocaleDateString('it-IT')} — Inserito da ${activeMember}.`,
        targetTab: 'concerti'
      });
      setIsConcertModalOpen(false);
      setNewConcert({
        date: '', venue: '', city: 'Firenze', status: 'Prossimo', cachet: 200,
        lineup: BAND_MEMBERS.map(m => m.id), notes: ''
      });
      showToast('Concerto aggiunto e sincronizzato con il Calendario!');
    } catch (err) {
      console.error(err);
    }
  };

  // ============================================================================
  // CALENDARIO & CAMPANELLINA PROMEMORIA HANDLERS
  // ============================================================================
  const selectedDayEvents = useMemo(() => {
    return calendarEvents.filter(ev => ev.date === selectedDayStr);
  }, [calendarEvents, selectedDayStr]);

  const toggleMyUnavailability = async (dateStr) => {
    if (!user) return;
    const existing = calendarEvents.find(ev => ev.date === dateStr);
    try {
      if (existing) {
        const unav = existing.unavailable || [];
        const nextUnav = unav.includes(activeMember)
          ? unav.filter(m => m !== activeMember)
          : [...unav, activeMember];
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, existing.id), {
          unavailable: nextUnav
        });
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
          date: dateStr,
          type: 'X',
          title: 'Indisponibilità (X)',
          unavailable: [activeMember],
          notes: '',
          notifyEnabled: false
        });
      }
      showToast(`Disponibilità aggiornata per ${activeMember} (${dateStr})`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleEventBell = async (dateStr, existingEvent = null) => {
    if (!user) return;
    const formattedDate = new Date(`${dateStr}T12:00:00`).toLocaleDateString('it-IT', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });

    try {
      if (existingEvent) {
        const nextNotify = !existingEvent.notifyEnabled;
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, existingEvent.id), {
          notifyEnabled: nextNotify
        });
        setDayEventForm(f => ({ ...f, notifyEnabled: nextNotify }));

        if (nextNotify) {
          const evTitle = existingEvent.title || (existingEvent.type === 'P' ? 'Prova Time Twisters' : existingEvent.type === 'C' ? 'Concerto Live' : 'Evento Band');
          await broadcastNotification({
            type: 'calendar',
            title: `🔔 Promemoria Calendario (${formattedDate})`,
            message: `${activeMember} ha attivato la notifica per "${evTitle}".`,
            targetTab: 'calendario'
          });
          showToast(`Campanellina attivata! Notifica inviata per il ${formattedDate}`);
        } else {
          showToast(`Notifica disattivata per il ${formattedDate}`, 'info');
        }
      } else {
        const defaultTitle = dayEventForm.title.trim() || 'Promemoria Time Twisters';
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
          date: dateStr,
          type: dayEventForm.type || 'P',
          title: defaultTitle,
          unavailable: [],
          notes: dayEventForm.notes || '',
          notifyEnabled: true
        });
        setDayEventForm(f => ({ ...f, notifyEnabled: true }));
        await broadcastNotification({
          type: 'calendar',
          title: `🔔 Promemoria Calendario (${formattedDate})`,
          message: `${activeMember} ha attivato la notifica per "${defaultTitle}".`,
          targetTab: 'calendario'
        });
        showToast(`Campanellina attivata! Notifica inviata per il ${formattedDate}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveDayEvent = async (e) => {
    e.preventDefault();
    if (!user || !selectedDayStr) return;
    const existing = calendarEvents.find(ev => ev.date === selectedDayStr);
    const defaultTitle = dayEventForm.type === 'P' ? 'Prova Time Twisters' : dayEventForm.type === 'C' ? 'Concerto Live' : 'Indisponibilità (X)';
    const finalTitle = dayEventForm.title.trim() || defaultTitle;
    const formattedDate = new Date(`${selectedDayStr}T12:00:00`).toLocaleDateString('it-IT', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });

    try {
      if (existing) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, existing.id), {
          type: dayEventForm.type,
          title: finalTitle,
          notes: dayEventForm.notes,
          notifyEnabled: Boolean(dayEventForm.notifyEnabled)
        });
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
          date: selectedDayStr,
          type: dayEventForm.type,
          title: finalTitle,
          unavailable: [],
          notes: dayEventForm.notes,
          notifyEnabled: Boolean(dayEventForm.notifyEnabled)
        });
      }

      if (dayEventForm.notifyEnabled) {
        await broadcastNotification({
          type: 'calendar',
          title: `🔔 Evento in Calendario (${formattedDate})`,
          message: `${activeMember}: "${finalTitle}" con notifica attiva.`,
          targetTab: 'calendario'
        });
      }
      showToast(`Evento salvato per il ${formattedDate}`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteDayEvent = async (evId) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, evId));
      showToast('Evento rimosso dal calendario', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  // ============================================================================
  // CASSA COMUNE HANDLERS & STATS
  // ============================================================================
  const financeStats = useMemo(() => {
    const filtered = financeYearFilter === 'ALL'
      ? finances
      : finances.filter(f => String(f.year) === String(financeYearFilter));

    const totalIn = filtered.filter(f => f.type === 'in').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    const totalOut = filtered.filter(f => f.type === 'out').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    const balance = totalIn - totalOut;

    const allIn = finances.filter(f => f.type === 'in').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    const allOut = finances.filter(f => f.type === 'out').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    const overallBalance = allIn - allOut;

    const in2025 = finances.filter(f => f.year === 2025 && f.type === 'in').reduce((a, b) => a + Number(b.amount || 0), 0);
    const out2025 = finances.filter(f => f.year === 2025 && f.type === 'out').reduce((a, b) => a + Number(b.amount || 0), 0);
    const in2026 = finances.filter(f => f.year === 2026 && f.type === 'in').reduce((a, b) => a + Number(b.amount || 0), 0);
    const out2026 = finances.filter(f => f.year === 2026 && f.type === 'out').reduce((a, b) => a + Number(b.amount || 0), 0);

    return { filtered, totalIn, totalOut, balance, overallBalance, in2025, out2025, in2026, out2026 };
  }, [finances, financeYearFilter]);

  const handleAddFinance = async (e) => {
    e.preventDefault();
    if (!user || !newFinance.description.trim() || !newFinance.amount) return;
    const amountNum = Number(newFinance.amount);
    const year = new Date(newFinance.date).getFullYear();
    const isIncome = newFinance.type === 'in';
    const nextBalance = financeStats.overallBalance + (isIncome ? amountNum : -amountNum);

    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}finances`), {
        ...newFinance,
        seq: finances.length + 1,
        year,
        amount: amountNum
      });

      const formattedAmount = amountNum.toLocaleString('it-IT', { minimumFractionDigits: 2 });
      const formattedBalance = nextBalance.toLocaleString('it-IT', { minimumFractionDigits: 2 });
      const notifTitle = isIncome
        ? `💰 Nuova Entrata in Cassa (+€ ${formattedAmount})`
        : `💸 Nuova Uscita in Cassa (-€ ${formattedAmount})`;
      const notifMsg = `${activeMember} ha registrato "${newFinance.description}". Nuovo saldo cassa: € ${formattedBalance}.`;

      await broadcastNotification({
        type: 'finance',
        title: notifTitle,
        message: notifMsg,
        targetTab: 'cassa'
      });

      triggerDeviceNotification(`Time Twisters — ${notifTitle}`, notifMsg);

      setIsFinanceModalOpen(false);
      setNewFinance({
        date: new Date().toISOString().split('T')[0],
        type: 'in',
        category: 'Cachet Live',
        description: '',
        amount: '',
        notes: ''
      });
      showToast('Movimento registrato e notifica inviata a tutti i Time Twisters!');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteFinance = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}finances`, id));
      showToast('Movimento eliminato', 'info');
    } catch (err) {
      console.error(err);
    }
  };

  // ============================================================================
  // STAGE MODE FULLSCREEN OVERLAY
  // ============================================================================
  if (stageMode && activeSetlist) {
    return (
      <div className="fixed inset-0 z-50 bg-[#08090C] text-[#F5F2EB] flex flex-col overflow-hidden select-none">
        <div className="bg-[#0E1218] border-b-2 border-[#C94A4A] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="bg-[#C94A4A] text-[#F5F2EB] font-black px-3 py-1 rounded text-sm tracking-wider uppercase animate-pulse">
              LIVE STAGE
            </span>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-[#C8A252]">
              {activeSetlist.name}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            <button
              onClick={() => setStageMemberFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${
                stageMemberFilter === 'ALL' ? 'bg-[#C8A252] text-[#08090C]' : 'bg-[#19202B] text-[#D4D8DF] hover:bg-[#232C3B]'
              }`}
            >
              Vista Completa
            </button>
            {BAND_MEMBERS.map(m => (
              <button
                key={m.id}
                onClick={() => setStageMemberFilter(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${
                  stageMemberFilter === m.id ? `${m.color} text-white ring-2 ring-[#F5F2EB]` : 'bg-[#13171F] text-[#9BA3B0] hover:bg-[#1E2532]'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <button
            onClick={() => setStageMode(false)}
            className="bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] px-4 py-2 rounded-xl font-bold flex items-center gap-2 border border-[#2E3849]"
          >
            <Minimize2 className="w-5 h-5 text-[#C94A4A]" />
            <span>Esci da Palco</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 md:p-6 space-y-3">
          {activeSetlist.items.map((item, idx) => {
            const song = songs.find(s => s.id === item.songId);
            if (!song) return null;
            const prevItem = idx > 0 ? activeSetlist.items[idx - 1] : null;
            const showEncoreDivider = item.isEncore && (!prevItem || !prevItem.isEncore);
            const effectiveFx = item.customFx || song.vocalFx;

            return (
              <React.Fragment key={`${item.songId}_${idx}`}>
                {showEncoreDivider && (
                  <div className="py-3 flex items-center gap-4">
                    <div className="h-1 flex-1 bg-[#C94A4A] rounded"></div>
                    <span className="text-2xl font-black tracking-widest text-[#E27373] uppercase px-4 py-1 border-2 border-[#C94A4A] rounded-xl bg-[#3A1D24]/60">
                      🔥 BIS / ENCORE 🔥
                    </span>
                    <div className="h-1 flex-1 bg-[#C94A4A] rounded"></div>
                  </div>
                )}

                <div className={`rounded-2xl p-4 md:p-5 border-2 transition ${
                  item.isEncore
                    ? 'bg-[#2A151B]/60 border-[#C94A4A]/70'
                    : 'bg-[#13171F] border-[#252E3D]'
                }`}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-start md:items-center gap-4">
                      <span className="text-3xl md:text-4xl font-black text-[#697485] w-10 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="text-2xl md:text-4xl font-black text-[#F5F2EB] tracking-tight leading-none">
                            {song.title}
                          </h2>
                          {song.totta && (
                            <span className="px-3 py-1 rounded-lg bg-[#9E3337] text-[#F5F2EB] font-black text-sm md:text-base uppercase tracking-wider border border-[#C94A4A]">
                              🎤 VOCE TOTTA
                            </span>
                          )}
                        </div>
                        <p className="text-base md:text-lg text-[#9BA3B0] font-semibold mt-1">
                          {song.artist}
                          {item.stageNote && (
                            <span className="ml-3 text-[#C8A252] font-bold">
                              — ⚡ {item.stageNote}
                            </span>
                          )}
                          {song.notes && (
                            <span className="ml-3 text-[#7BB0CC] font-bold">
                              [{song.notes}]
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 md:justify-end pl-14 md:pl-0">
                      {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Gianni') && song.bpm && (
                        <div className={`px-3.5 py-2 rounded-xl border-2 font-black ${
                          stageMemberFilter === 'Gianni'
                            ? 'bg-[#4E7D96] border-[#F5F2EB] text-[#F5F2EB] text-2xl'
                            : 'bg-[#182934] border-[#4E7D96] text-[#8EC0DB] text-lg'
                        }`}>
                          🥁 {song.bpm} BPM
                        </div>
                      )}

                      {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Francesco' || stageMemberFilter === 'Tiziano') && (song.key || song.chords) && (
                        <div className={`px-3.5 py-2 rounded-xl border-2 font-black ${
                          (stageMemberFilter === 'Francesco' || stageMemberFilter === 'Tiziano')
                            ? 'bg-[#C8A252] border-[#F5F2EB] text-[#08090C] text-2xl'
                            : 'bg-[#2B2415] border-[#C8A252] text-[#E6C77E] text-lg'
                        }`}>
                          🎸 Ton: {song.key || '-'} {song.chords ? `(Acc: ${song.chords})` : ''}
                        </div>
                      )}

                      {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Tiziano') && song.acoustic && (
                        <div className="px-4 py-2 rounded-xl bg-[#A88234] border-2 border-[#E6C77E] text-[#F5F2EB] font-black text-lg md:text-xl uppercase animate-pulse">
                          🪕 ACUSTICA FRISE
                        </div>
                      )}

                      {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Piranha') && song.bass2 && (
                        <div className="px-4 py-2 rounded-xl bg-[#33566B] border-2 border-[#7BB0CC] text-[#F5F2EB] font-black text-lg md:text-xl uppercase">
                          🎸 BASSO 2
                        </div>
                      )}

                      {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Marco' || stageMemberFilter === 'Carlotta' || stageMemberFilter === 'Filippo') && effectiveFx && (
                        <div className={`px-3.5 py-2 rounded-xl border-2 font-black ${
                          stageMemberFilter === 'Marco'
                            ? 'bg-[#C94A4A] border-[#F5F2EB] text-[#F5F2EB] text-2xl'
                            : 'bg-[#3A1D24] border-[#C94A4A] text-[#E88D8D] text-lg'
                        }`}>
                          🎙️ FX: {effectiveFx}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  const nextConcert = useMemo(() => {
    return concerts.find(c => c.status === 'Prossimo') || concerts[0] || null;
  }, [concerts]);

  const activeCalendarReminders = useMemo(() => {
    return calendarEvents
      .filter(ev => ev.notifyEnabled)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [calendarEvents]);

  return (
    <div className="min-h-screen bg-[#08090C] text-[#F5F2EB] font-sans selection:bg-[#C94A4A] selection:text-[#F5F2EB] pb-24 md:pb-10">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 8mm; }
          html, body {
            background: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          .print-a4-sheet {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .print-a4-table {
            width: 100% !important;
            border-collapse: collapse !important;
            font-size: 9.5pt !important;
            line-height: 1.2 !important;
          }
          .print-a4-table th,
          .print-a4-table td {
            border: 1px solid #222 !important;
            padding: 3.5px 6px !important;
            color: #000 !important;
            vertical-align: middle !important;
          }
          .print-a4-table th {
            background-color: #efefef !important;
            font-weight: 800 !important;
            text-transform: uppercase !important;
            font-size: 8pt !important;
          }
        }
      `}</style>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 flex items-center gap-3 px-4 py-3.5 rounded-2xl shadow-2xl border bg-[#13171F] border-[#C8A252]/70 text-[#F5F2EB]">
          <BellRing className="w-5 h-5 text-[#C8A252] shrink-0" />
          <span className="text-sm font-semibold leading-snug">{toast.msg}</span>
        </div>
      )}

      {/* TOP HEADER */}
      <header className="sticky top-0 z-30 bg-[#08090C]/95 backdrop-blur-md border-b border-[#232B38] no-print">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 text-left group"
          >
            <TimeTwistersEmblem className="w-11 h-11 group-hover:scale-105 transition-transform" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg md:text-xl font-black tracking-tight text-[#F5F2EB] group-hover:text-[#C8A252] transition">
                  TIME TWISTERS <span className="text-[#C94A4A]">HUB</span>
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-[#18242E] text-[#7BB0CC] border border-[#4E7D96]/40">
                  Firenze Rock
                </span>
              </div>
              <p className="text-[11px] text-[#9BA3B0] hidden sm:block">
                App Condivisa Band • Cloud Sync
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 bg-[#13171F] p-1 rounded-xl border border-[#232B38]">
              <span className="text-xs text-[#9BA3B0] pl-2 hidden lg:inline">Chi sei:</span>
              <div className="flex items-center gap-1 overflow-x-auto max-w-[185px] sm:max-w-none">
                {BAND_MEMBERS.map(member => {
                  const isSelected = activeMember === member.id;
                  return (
                    <button
                      key={member.id}
                      onClick={() => handleSelectMember(member.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
                        isSelected
                          ? `${member.color} text-white shadow-md ring-1 ring-[#F5F2EB]/40`
                          : 'text-[#9BA3B0] hover:text-[#F5F2EB] hover:bg-[#1C222E]'
                      }`}
                    >
                      <span>{member.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsNotifPanelOpen(true);
                triggerDeviceNotification('Time Twisters Hub', 'Notifiche app attive sul dispositivo!');
              }}
              title="Centro Notifiche Band"
              className="relative p-2.5 rounded-xl bg-[#13171F] hover:bg-[#1C222E] text-[#F5F2EB] border border-[#232B38] hover:border-[#C8A252]/60 transition"
            >
              <Bell className={`w-4 h-4 ${unreadNotifsCount > 0 ? 'text-[#C8A252]' : 'text-[#9BA3B0]'}`} />
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#C94A4A] text-[#F5F2EB] text-[10px] font-black flex items-center justify-center ring-2 ring-[#08090C]">
                  {unreadNotifsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsResetConfirmOpen(true)}
              title="Ripristina i dati esatti dal file Excel TimeTwisters Scaletta.xlsx"
              className="px-3 py-2 rounded-xl bg-[#13171F] hover:bg-[#1C222E] text-[#C8A252] border border-[#232B38] hover:border-[#C8A252]/60 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Ripristina Excel</span>
            </button>
          </div>
        </div>

        <nav className="max-w-7xl mx-auto px-4 hidden md:flex items-center gap-1 border-t border-[#1D2430] pt-1 overflow-x-auto">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'repertorio', label: 'Repertorio', icon: Music, count: songs.length },
            { id: 'proposte', label: 'Nuove proposte', icon: Sparkles, count: proposals.length },
            { id: 'setlist', label: 'Setlist & Palco', icon: ListMusic, count: setlists.length },
            { id: 'concerti', label: 'Concerti', icon: Mic2, count: concerts.length },
            { id: 'calendario', label: 'Calendario', icon: CalendarIcon },
            { id: 'cassa', label: 'Cassa Comune', icon: Wallet, badge: `€${financeStats.overallBalance}` },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                  active
                    ? 'border-[#C94A4A] text-[#F5F2EB] bg-[#13171F]'
                    : 'border-transparent text-[#9BA3B0] hover:text-[#F5F2EB] hover:bg-[#13171F]/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#C94A4A]' : ''}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="text-xs px-1.5 py-0.2 rounded-full bg-[#1D2430] text-[#D4D8DF]">
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-[#4E7D96]/20 text-[#8EC0DB] border border-[#4E7D96]/40">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#08090C]/95 backdrop-blur-md border-t border-[#232B38] grid grid-cols-7 py-1.5 px-0.5 no-print">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'repertorio', label: 'Brani', icon: Music },
          { id: 'proposte', label: 'Proposte', icon: Sparkles },
          { id: 'setlist', label: 'Palco', icon: ListMusic },
          { id: 'concerti', label: 'Concerti', icon: Mic2 },
          { id: 'calendario', label: 'Calendario', icon: CalendarIcon },
          { id: 'cassa', label: 'Cassa', icon: Wallet },
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-bold transition ${
                active ? 'text-[#C94A4A] bg-[#13171F]' : 'text-[#9BA3B0]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full px-0.5">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* MAIN CONTENT AREA */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'home' && (
          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#13171F] via-[#08090C] to-[#2A151B]/70 border border-[#232B38] p-6 md:p-8 shadow-2xl">
              <div className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 rounded-full bg-[#4E7D96]/15 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 right-10 w-80 h-80 rounded-full bg-[#C94A4A]/15 blur-3xl" />

              <div className="relative flex flex-col md:flex-row items-center gap-6 md:gap-9">
                <div className="shrink-0">
                  <TimeTwistersEmblem className="w-40 h-40 md:w-48 md:h-48" />
                </div>

                <div className="text-center md:text-left flex-1 space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3A1D24]/80 border border-[#C94A4A]/50 text-[#E88D8D] text-xs font-black uppercase tracking-wider">
                    <Radio className="w-3.5 h-3.5 animate-pulse text-[#C94A4A]" />
                    Ciao {activeMember}! • Band Hub Attivo
                  </div>
                  <h2 className="text-3xl md:text-5xl font-black tracking-tight text-[#F5F2EB]">
                    TIME <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C94A4A] via-[#C8A252] to-[#4E7D96]">TWISTERS</span>
                  </h2>
                  <p className="text-sm md:text-base text-[#9BA3B0] max-w-2xl leading-relaxed">
                    Il quartier generale della band: consulta il repertorio, vota le nuove proposte, prepara la scaletta da palco, segna le disponibilità in calendario e tieni d&apos;occhio la cassa comune.
                  </p>

                  {nextConcert && (
                    <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-3">
                      <button
                        onClick={() => {
                          const linked = setlists.find(s => s.concertId === nextConcert.id);
                          if (linked) setSelectedSetlistId(linked.id);
                          setActiveTab('setlist');
                        }}
                        className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#C94A4A] to-[#9E3337] hover:from-[#D85B5B] hover:to-[#B53D42] text-[#F5F2EB] text-xs md:text-sm font-black flex items-center gap-2 border border-[#C8A252]/40 shadow-lg shadow-[#C94A4A]/20 transition"
                      >
                        <Flame className="w-4 h-4 text-[#C8A252]" />
                        <span>
                          Prossimo Live: {nextConcert.venue} ({new Date(`${nextConcert.date}T12:00:00`).toLocaleDateString('it-IT')})
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-[#9BA3B0] mb-3 px-1">
                Sezioni dell&apos;App
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    id: 'repertorio',
                    title: 'Repertorio',
                    subtitle: `${songs.length} brani ufficiali • Vista Lista & Griglia, tonalità, BPM ed effetti voce`,
                    icon: Music,
                    accent: 'from-[#2A151B] to-[#13171F] border-[#C94A4A]/35 hover:border-[#C94A4A]',
                    iconBg: 'bg-[#C94A4A] text-[#F5F2EB]',
                    stat: `${songs.length} brani`
                  },
                  {
                    id: 'proposte',
                    title: 'Nuove proposte',
                    subtitle: `${proposals.length} brani proposti • Vota le prossime cover da provare in sala`,
                    icon: Sparkles,
                    accent: 'from-[#2A2315] to-[#13171F] border-[#C8A252]/35 hover:border-[#C8A252]',
                    iconBg: 'bg-[#C8A252] text-[#08090C]',
                    stat: `${proposals.filter(p => p.status !== 'Promossa a Repertorio').length} da valutare`
                  },
                  {
                    id: 'setlist',
                    title: 'Setlist & Palco',
                    subtitle: `Scaletta_191226 The Stellar & archivio live • Modalità Palco ad alto contrasto`,
                    icon: ListMusic,
                    accent: 'from-[#271820] to-[#13171F] border-[#9E3337]/45 hover:border-[#D85B5B]',
                    iconBg: 'bg-[#9E3337] text-[#F5F2EB]',
                    stat: `${setlists.length} scalette`
                  },
                  {
                    id: 'concerti',
                    title: 'Concerti',
                    subtitle: `${concerts.length} date dal 2024 al 2026 • Vista Lista & Griglia con formazioni`,
                    icon: Mic2,
                    accent: 'from-[#182733] to-[#13171F] border-[#4E7D96]/35 hover:border-[#4E7D96]',
                    iconBg: 'bg-[#4E7D96] text-[#F5F2EB]',
                    stat: `${concerts.length} live`
                  },
                  {
                    id: 'calendario',
                    title: 'Calendario',
                    subtitle: `Prove, Concerti, indisponibilità (X) e campanellina promemoria notifiche`,
                    icon: CalendarIcon,
                    accent: 'from-[#14222D] to-[#13171F] border-[#33566B]/50 hover:border-[#6594AD]',
                    iconBg: 'bg-[#33566B] text-[#F5F2EB]',
                    stat: `${activeCalendarReminders.length} promemoria attivi`
                  },
                  {
                    id: 'cassa',
                    title: 'Cassa Comune',
                    subtitle: `Entrate, uscite, noleggi e strumentazione con notifica automatica ai membri`,
                    icon: Wallet,
                    accent: 'from-[#1B2624] to-[#13171F] border-[#C8A252]/30 hover:border-[#C8A252]',
                    iconBg: 'bg-[#A88234] text-[#F5F2EB]',
                    stat: `Saldo € ${financeStats.overallBalance.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`
                  },
                ].map(card => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      onClick={() => setActiveTab(card.id)}
                      className={`text-left rounded-2xl p-5 bg-gradient-to-br ${card.accent} border transition-all group flex flex-col justify-between shadow-lg`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className={`w-11 h-11 rounded-xl ${card.iconBg} flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#08090C]/85 border border-[#232B38] text-xs font-black text-[#F5F2EB]">
                          {card.stat}
                        </span>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-lg font-black text-[#F5F2EB] group-hover:text-[#C8A252] transition">
                            {card.title}
                          </h4>
                          <ArrowRight className="w-4 h-4 text-[#9BA3B0] group-hover:text-[#F5F2EB] group-hover:translate-x-1 transition-all" />
                        </div>
                        <p className="text-xs text-[#9BA3B0] mt-1 leading-relaxed">
                          {card.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-[#C8A252] flex items-center gap-2">
                    <BellRing className="w-4 h-4" /> Ultime Notifiche Band
                  </h3>
                  <button
                    onClick={() => setIsNotifPanelOpen(true)}
                    className="text-xs font-bold text-[#9BA3B0] hover:text-[#F5F2EB]"
                  >
                    Vedi tutte ({notifications.length})
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#697485] italic">Nessuna notifica recente.</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.slice(0, 3).map(n => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationAsRead(n);
                          if (n.targetTab) setActiveTab(n.targetTab);
                        }}
                        className="p-3 rounded-xl bg-[#08090C]/80 border border-[#232B38] hover:border-[#4E7D96]/60 cursor-pointer transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-[#F5F2EB]">{n.title}</span>
                          <span className="text-[10px] text-[#697485]">
                            {n.createdAt ? new Date(n.createdAt).toLocaleDateString('it-IT') : ''}
                          </span>
                        </div>
                        <p className="text-xs text-[#9BA3B0] mt-0.5">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-[#7BB0CC] flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4" /> Promemoria Calendario Attivi
                  </h3>
                  <button
                    onClick={() => setActiveTab('calendario')}
                    className="text-xs font-bold text-[#9BA3B0] hover:text-[#F5F2EB]"
                  >
                    Apri Calendario
                  </button>
                </div>
                {activeCalendarReminders.length === 0 ? (
                  <p className="text-xs text-[#697485] italic">
                    Nessun promemoria attivo. Attiva la campanellina su un evento nel Calendario!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeCalendarReminders.slice(0, 3).map(ev => (
                      <div
                        key={ev.id}
                        onClick={() => {
                          setSelectedDayStr(ev.date);
                          setActiveTab('calendario');
                        }}
                        className="p-3 rounded-xl bg-[#08090C]/80 border border-[#C8A252]/35 hover:border-[#C8A252]/70 flex items-center justify-between cursor-pointer transition"
                      >
                        <div>
                          <span className="text-xs font-black text-[#C8A252]">
                            {new Date(`${ev.date}T12:00:00`).toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}
                          </span>
                          <p className="text-xs font-bold text-[#F5F2EB] mt-0.5">{ev.title}</p>
                        </div>
                        <BellRing className="w-4 h-4 text-[#C8A252] shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'repertorio' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <div>
                <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
                  <Music className="w-5 h-5 text-[#C94A4A]" />
                  Lista Canzoni Ufficiale ({songs.length} brani)
                </h2>
                <p className="text-xs text-[#9BA3B0] mt-0.5">
                  Tonalità, accordi eseguiti, BPM, cambi strumento (Basso 2 / Acustica Frise) e patch vocali di Marco.
                </p>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center bg-[#08090C] p-1 rounded-xl border border-[#232B38]">
                  <button
                    type="button"
                    onClick={() => setSongViewMode('list')}
                    title="Vista Lista semplice (Titolo e Artista)"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      songViewMode === 'list'
                        ? 'bg-[#C94A4A] text-[#F5F2EB] shadow'
                        : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    <List className="w-4 h-4" />
                    <span>Lista</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSongViewMode('grid')}
                    title="Vista Griglia dettagliata"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      songViewMode === 'grid'
                        ? 'bg-[#C94A4A] text-[#F5F2EB] shadow'
                        : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Griglia</span>
                  </button>
                </div>

                <button
                  onClick={openNewSongModal}
                  className="px-4 py-2.5 rounded-xl bg-[#C94A4A] hover:bg-[#D85B5B] text-[#F5F2EB] text-sm font-bold flex items-center gap-2 shadow-lg shadow-[#C94A4A]/20 transition"
                >
                  <Plus className="w-4 h-4" /> Nuovo Brano
                </button>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9BA3B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cerca canzone, artista, tonalità, effetto voce o nota..."
                  value={songSearch}
                  onChange={(e) => setSongSearch(e.target.value)}
                  className="w-full bg-[#13171F] border border-[#232B38] focus:border-[#C94A4A] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F2EB] placeholder-[#697485] outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'ALL', label: `Tutte (${songs.length})` },
                  { id: 'V', label: `Veloci (${songs.filter(s => s.type === 'V').length})` },
                  { id: 'M', label: `Medie (${songs.filter(s => s.type === 'M').length})` },
                  { id: 'L', label: `Lente (${songs.filter(s => s.type === 'L').length})` },
                  { id: 'BASSO2', label: `🎸 Basso 2 (${songs.filter(s => s.bass2).length})` },
                  { id: 'ACUSTICA', label: `🪕 Acustica Frise (${songs.filter(s => s.acoustic).length})` },
                  { id: 'TOTTA', label: `🎤 Voce Totta (${songs.filter(s => s.totta).length})` },
                ].map(f => (
                  <button
                    key={f.id}
                    onClick={() => setSongFilter(f.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition ${
                      songFilter === f.id
                        ? 'bg-[#C94A4A] border-[#D85B5B] text-[#F5F2EB]'
                        : 'bg-[#13171F] border-[#232B38] text-[#9BA3B0] hover:text-[#F5F2EB] hover:border-[#4E7D96]/50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {songViewMode === 'list' ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                {filteredSongs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#697485]">
                    Nessun brano trovato con i filtri selezionati.
                  </div>
                ) : (
                  filteredSongs.map((song, idx) => (
                    <div
                      key={song.id}
                      onClick={() => openEditSongModal(song)}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#19202B] transition cursor-pointer group"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="text-xs font-bold text-[#697485] w-6 text-right shrink-0">
                          {idx + 1}.
                        </span>
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 truncate">
                          <span className="font-black text-sm md:text-base text-[#F5F2EB] group-hover:text-[#C8A252] transition truncate">
                            {song.title}
                          </span>
                          <span className="hidden sm:inline text-[#4E7D96]">—</span>
                          <span className="text-xs md:text-sm font-medium text-[#9BA3B0] truncate">
                            {song.artist}
                          </span>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 opacity-70 sm:opacity-0 group-hover:opacity-100 transition shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => openEditSongModal(song)}
                          title="Dettagli e modifica brano"
                          className="p-1.5 rounded-lg text-[#9BA3B0] hover:text-[#F5F2EB] hover:bg-[#232C3B]"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredSongs.map(song => (
                  <div
                    key={song.id}
                    className="bg-[#13171F] border border-[#232B38] hover:border-[#4E7D96]/60 rounded-2xl p-4 flex flex-col justify-between transition group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <TypeBadge type={song.type} />
                            <h3 className="font-black text-base text-[#F5F2EB] group-hover:text-[#C8A252] transition">
                              {song.title}
                            </h3>
                          </div>
                          <p className="text-xs font-semibold text-[#9BA3B0] mt-0.5">{song.artist}</p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEditSongModal(song)}
                            title="Modifica brano"
                            className="p-1.5 rounded-lg text-[#9BA3B0] hover:text-[#F5F2EB] hover:bg-[#1D2430]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteSong(song)}
                            title="Elimina brano"
                            className="p-1.5 rounded-lg text-[#697485] hover:text-[#C94A4A] hover:bg-[#1D2430]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {song.bpm && (
                          <span className="px-2 py-1 rounded-lg bg-[#4E7D96]/15 border border-[#4E7D96]/40 text-[#8EC0DB] text-xs font-bold">
                            🥁 {song.bpm} BPM
                          </span>
                        )}
                        {song.key && (
                          <span className="px-2 py-1 rounded-lg bg-[#C8A252]/15 border border-[#C8A252]/40 text-[#DFBE75] text-xs font-bold">
                            Ton: {song.key}
                          </span>
                        )}
                        {song.chords && (
                          <span className="px-2 py-1 rounded-lg bg-[#1A202C] border border-[#2A3444] text-[#F5F2EB] text-xs font-bold">
                            Acc: {song.chords}
                          </span>
                        )}
                        {song.bass2 && (
                          <span className="px-2 py-1 rounded-lg bg-[#33566B]/40 border border-[#4E7D96]/60 text-[#9AD0EC] text-xs font-black">
                            BASSO 2
                          </span>
                        )}
                        {song.acoustic && (
                          <span className="px-2 py-1 rounded-lg bg-[#C8A252]/25 border border-[#C8A252]/50 text-[#E6C77E] text-xs font-black">
                            ACUSTICA FRISE
                          </span>
                        )}
                        {song.totta && (
                          <span className="px-2 py-1 rounded-lg bg-[#9E3337]/35 border border-[#C94A4A]/50 text-[#F0A3A3] text-xs font-black">
                            VOCE TOTTA
                          </span>
                        )}
                      </div>

                      {(song.vocalFx || song.notes) && (
                        <div className="mt-3 pt-2.5 border-t border-[#1D2430] space-y-1 text-xs">
                          {song.vocalFx && (
                            <div className="flex items-center gap-1.5 text-[#E88D8D]">
                              <Volume2 className="w-3.5 h-3.5 text-[#C94A4A] shrink-0" />
                              <span className="font-semibold">FX Voce:</span>
                              <span>{song.vocalFx}</span>
                            </div>
                          )}
                          {song.notes && (
                            <div className="flex items-center gap-1.5 text-[#D4D8DF]">
                              <Info className="w-3.5 h-3.5 text-[#C8A252] shrink-0" />
                              <span>{song.notes}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-2.5 border-t border-[#1D2430] flex items-center justify-between">
                      {quickAddSong === song.id ? (
                        <div className="w-full flex items-center gap-1.5">
                          <select
                            className="flex-1 bg-[#08090C] text-xs text-[#F5F2EB] rounded-lg px-2 py-1.5 border border-[#232B38] outline-none"
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) handleAddSongToSetlist(song, e.target.value);
                            }}
                          >
                            <option value="" disabled>Scegli scaletta...</option>
                            {setlists.map(sl => (
                              <option key={sl.id} value={sl.id}>{sl.name}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => setQuickAddSong(null)}
                            className="p-1.5 text-[#9BA3B0] hover:text-[#F5F2EB]"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setQuickAddSong(song.id)}
                          className="w-full py-1.5 px-3 rounded-xl bg-[#19202B] hover:bg-[#C94A4A]/20 hover:text-[#E88D8D] hover:border-[#C94A4A]/50 border border-[#232B38] text-[#D4D8DF] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                        >
                          <Plus className="w-3.5 h-3.5" /> Aggiungi a Setlist
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'proposte' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <div>
                <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#C8A252]" />
                  Nuove proposte ({proposals.length} brani)
                </h2>
                <p className="text-xs text-[#9BA3B0] mt-0.5">
                  Vota come <strong className={currentMemberObj.text}>{activeMember}</strong> (Sì / Forse / No) e promuovi i brani pronti nel Repertorio.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center bg-[#08090C] p-1 rounded-xl border border-[#232B38]">
                  <button
                    type="button"
                    onClick={() => setPropViewMode('list')}
                    title="Vista Lista semplice (Titolo e Artista)"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      propViewMode === 'list'
                        ? 'bg-[#C8A252] text-[#08090C] shadow'
                        : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    <List className="w-4 h-4" />
                    <span>Lista</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPropViewMode('grid')}
                    title="Vista Griglia dettagliata"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      propViewMode === 'grid'
                        ? 'bg-[#C8A252] text-[#08090C] shadow'
                        : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Griglia</span>
                  </button>
                </div>

                <button
                  onClick={() => setIsPropModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#C8A252] hover:bg-[#D6B265] text-[#08090C] text-sm font-black flex items-center gap-2 shadow-lg transition"
                >
                  <Plus className="w-4 h-4" /> Proponi Brano
                </button>
              </div>
            </div>

            {propViewMode === 'list' ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                {proposals.map((prop, idx) => {
                  const votes = prop.votes || {};
                  const yesCount = Object.values(votes).filter(v => v === 'yes').length;
                  const isPromoted = prop.status === 'Promossa a Repertorio';

                  return (
                    <div
                      key={prop.id}
                      onClick={() => setSelectedPropModal(prop)}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#19202B] transition cursor-pointer group"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="text-xs font-bold text-[#697485] w-6 text-right shrink-0">
                          {idx + 1}.
                        </span>
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 truncate">
                          <span className="font-black text-sm md:text-base text-[#F5F2EB] group-hover:text-[#C8A252] transition truncate">
                            {prop.title}
                          </span>
                          {prop.artist && (
                            <>
                              <span className="hidden sm:inline text-[#4E7D96]">—</span>
                              <span className="text-xs md:text-sm font-medium text-[#9BA3B0] truncate">
                                {prop.artist}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-[#8EC0DB] bg-[#4E7D96]/15 border border-[#4E7D96]/35 px-2 py-0.5 rounded-lg">
                          👍 {yesCount} 
                        </span>
                        {isPromoted && (
                          <span className="hidden sm:inline-block text-[11px] font-bold text-[#DFBE75] bg-[#C8A252]/20 px-2 py-0.5 rounded-lg">
                            In Repertorio
                          </span>
                        )}
						<button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteProposal(prop);
                          }}
                          title="Elimina proposta"
                          className="p-1.5 rounded-lg text-[#697485] hover:text-[#C94A4A] hover:bg-[#1D2430] transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {proposals.map((prop, index) => {
                  const votes = prop.votes || {};
                  const yesCount = Object.values(votes).filter(v => v === 'yes').length;
                  const maybeCount = Object.values(votes).filter(v => v === 'maybe').length;
                  const noCount = Object.values(votes).filter(v => v === 'no').length;
                  const myVote = votes[activeMember];
                  const isPromoted = prop.status === 'Promossa a Repertorio';

                  return (
                    <div
                      key={prop.id}
                      className={`rounded-2xl p-5 border transition flex flex-col justify-between ${
                        isPromoted
                          ? 'bg-[#18262E]/70 border-[#4E7D96]/50'
                          : 'bg-[#13171F] border-[#232B38]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-black text-[#697485]">#{index + 1}</span>
                              <h3 className="text-lg font-black text-[#F5F2EB]">{prop.title}</h3>
                              {prop.key && (
                                <span className="px-2 py-0.5 text-xs font-bold rounded bg-[#1A202C] text-[#C8A252] border border-[#2A3444]">
                                  Ton: {prop.key}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-[#9BA3B0] font-semibold">
                              {prop.artist || <span className="italic text-[#697485]">Artista non specificato</span>}
                              {prop.proposedBy && (
                                <span className="ml-2 text-xs text-[#697485]">• Proposta da {prop.proposedBy}</span>
                              )}
                            </p>
                          </div>

                          <select
                            value={prop.status}
                            onChange={(e) => handleUpdateProposalStatus(prop, e.target.value)}
                            className={`text-xs font-bold px-2.5 py-1.5 rounded-xl border outline-none ${
                              prop.status === 'In prova'
                                ? 'bg-[#C8A252]/20 text-[#DFBE75] border-[#C8A252]/40'
                                : isPromoted
                                ? 'bg-[#4E7D96]/25 text-[#8EC0DB] border-[#4E7D96]/45'
                                : 'bg-[#1A202C] text-[#D4D8DF] border-[#2A3444]'
                            }`}
                          >
                            <option value="Da provare">Da provare</option>
                            <option value="In prova">In prova</option>
                            <option value="Promossa a Repertorio">Promossa a Repertorio</option>
                          </select>
                        </div>

                        {prop.link && (
                          <div className="mt-2">
                            <a
                              href={prop.link}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-[#C94A4A] hover:underline inline-flex items-center gap-1 font-bold"
                            >
                              Ascolta riferimento <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}

                        <div className="mt-4 bg-[#08090C]/70 p-3 rounded-xl border border-[#1D2430]">
                          <div className="flex items-center justify-between text-xs mb-2">
                            <span className="text-[#9BA3B0] font-semibold">Voti della band:</span>
                            <div className="flex items-center gap-2 font-bold">
                              <span className="text-[#8EC0DB]">👍 {yesCount}</span>
                              <span className="text-[#C8A252]">🤔 {maybeCount}</span>
                              <span className="text-[#E88D8D]">👎 {noCount}</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {BAND_MEMBERS.map(m => {
                              const v = votes[m.id];
                              return (
                                <span
                                  key={m.id}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                                    v === 'yes'
                                      ? 'bg-[#4E7D96]/25 border-[#4E7D96]/50 text-[#9AD0EC]'
                                      : v === 'maybe'
                                      ? 'bg-[#C8A252]/20 border-[#C8A252]/45 text-[#E6C77E]'
                                      : v === 'no'
                                      ? 'bg-[#C94A4A]/20 border-[#C94A4A]/45 text-[#E88D8D]'
                                      : 'bg-[#13171F] border-[#232B38] text-[#697485]'
                                  }`}
                                >
                                  {m.name}
                                  {v === 'yes' && ' ✓'}
                                  {v === 'maybe' && ' ?'}
                                  {v === 'no' && ' ✕'}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#1D2430] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleVoteProposal(prop, 'yes')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                              myVote === 'yes'
                                ? 'bg-[#4E7D96] border-[#8EC0DB] text-[#F5F2EB]'
                                : 'bg-[#19202B] border-[#232B38] text-[#D4D8DF] hover:bg-[#232C3B]'
                            }`}
                          >
                            👍 Sì
                          </button>
                          <button
                            onClick={() => handleVoteProposal(prop, 'maybe')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                              myVote === 'maybe'
                                ? 'bg-[#C8A252] border-[#E6C77E] text-[#08090C]'
                                : 'bg-[#19202B] border-[#232B38] text-[#D4D8DF] hover:bg-[#232C3B]'
                            }`}
                          >
                            🤔 Forse
                          </button>
                          <button
                            onClick={() => handleVoteProposal(prop, 'no')}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                              myVote === 'no'
                                ? 'bg-[#C94A4A] border-[#E88D8D] text-[#F5F2EB]'
                                : 'bg-[#19202B] border-[#232B38] text-[#D4D8DF] hover:bg-[#232C3B]'
                            }`}
                          >
                            👎 No
                          </button>
                        </div>

                        {!isPromoted && (
                          <button
                            onClick={() => handlePromoteProposal(prop)}
                            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#C94A4A] to-[#C8A252] hover:opacity-95 text-[#F5F2EB] text-xs font-black flex items-center gap-1.5 shadow"
                          >
                            <Award className="w-3.5 h-3.5" /> Promuovi in Repertorio
                          </button>
                        )}
						<button
                          type="button"
                          onClick={() => handleDeleteProposal(prop)}
                          title="Elimina proposta"
                          className="p-2 rounded-xl bg-[#19202B] hover:bg-[#C94A4A]/20 border border-[#232B38] hover:border-[#C94A4A]/50 text-[#9BA3B0] hover:text-[#C94A4A] transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'setlist' && (
          <div className="space-y-5">
            <div className="bg-[#13171F] p-4 rounded-2xl border border-[#232B38] flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                <div className="flex items-center gap-2">
                  <ListMusic className="w-5 h-5 text-[#C94A4A] shrink-0" />
                  <span className="text-sm font-bold text-[#D4D8DF]">Scaletta:</span>
                </div>
                <select
                  value={activeSetlist?.id || ''}
                  onChange={(e) => setSelectedSetlistId(e.target.value)}
                  className="bg-[#08090C] border border-[#232B38] text-[#F5F2EB] text-sm font-bold rounded-xl px-3.5 py-2.5 outline-none focus:border-[#C94A4A] flex-1 max-w-lg"
                >
                  {setlists.map(sl => (
                    <option key={sl.id} value={sl.id}>
                      {sl.name} ({sl.items?.length || 0} brani)
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setIsNewSetlistModalOpen(true)}
                  className="px-3 py-2.5 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] text-xs font-bold flex items-center gap-1.5 border border-[#232B38]"
                >
                  <Plus className="w-4 h-4 text-[#C8A252]" /> Nuova Scaletta
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setIsPrintModalOpen(true)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] text-xs font-bold flex items-center gap-2 border border-[#232B38]"
                >
                  <Printer className="w-4 h-4 text-[#C8A252]" /> Stampa / PDF
                </button>
                <button
                  onClick={() => {
                    setStageMemberFilter(activeMember);
                    setStageMode(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#C94A4A] to-[#9E3337] hover:from-[#D85B5B] hover:to-[#B53D42] text-[#F5F2EB] text-sm font-black flex items-center gap-2 shadow-lg shadow-[#C94A4A]/25"
                >
                  <Maximize2 className="w-4 h-4" /> Modalità Palco ({activeMember})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
              <span className="text-xs font-bold text-[#9BA3B0] shrink-0">Vista strumento:</span>
              <button
                onClick={() => setStageMemberFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition ${
                  stageMemberFilter === 'ALL'
                    ? 'bg-[#C8A252] text-[#08090C] border-[#E6C77E]'
                    : 'bg-[#13171F] text-[#9BA3B0] border-[#232B38] hover:text-[#F5F2EB]'
                }`}
              >
                Tutti i dettagli
              </button>
              {BAND_MEMBERS.map(m => (
                <button
                  key={m.id}
                  onClick={() => setStageMemberFilter(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition ${
                    stageMemberFilter === m.id
                      ? `${m.color} text-white border-[#F5F2EB]/40`
                      : 'bg-[#13171F] text-[#9BA3B0] border-[#232B38] hover:text-[#F5F2EB]'
                  }`}
                >
                  {m.name} ({m.shortRole})
                </button>
              ))}
            </div>

            
            {activeSetlist && (
              <div className="space-y-2.5 no-print">
                {activeSetlist.items.length === 0 ? (
                  <div className="bg-[#13171F] border border-dashed border-[#232B38] rounded-2xl p-10 text-center text-[#9BA3B0]">
                    Questa scaletta è ancora vuota. Usa il selettore qui sotto per aggiungere brani dal repertorio!
                  </div>
                ) : (
                  activeSetlist.items.map((item, idx) => {
                    const song = songs.find(s => s.id === item.songId);
                    if (!song) return null;
                    const prevItem = idx > 0 ? activeSetlist.items[idx - 1] : null;
                    const showEncoreBanner = item.isEncore && (!prevItem || !prevItem.isEncore);
                    const effectiveType = item.customType || song.type;
                    const effectiveFx = item.customFx || song.vocalFx;

                    return (
                      <React.Fragment key={`${item.songId}_${idx}`}>
                        {showEncoreBanner && (
                          <div className="py-2 flex items-center gap-3">
                            <div className="h-px flex-1 bg-[#C94A4A]/60"></div>
                            <span className="text-xs font-black tracking-widest uppercase text-[#E88D8D] bg-[#3A1D24]/80 border border-[#C94A4A]/50 px-3 py-1 rounded-full">
                              🔥 BIS / ENCORE
                            </span>
                            <div className="h-px flex-1 bg-[#C94A4A]/60"></div>
                          </div>
                        )}

                        <div className={`print-card rounded-2xl p-3.5 md:p-4 border transition flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                          item.isEncore
                            ? 'bg-[#2A151B]/50 border-[#C94A4A]/50'
                            : 'bg-[#13171F] border-[#232B38] hover:border-[#4E7D96]/50'
                        }`}>
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col items-center no-print">
                              <button
                                onClick={() => moveSetlistItem(idx, -1)}
                                disabled={idx === 0}
                                className="p-0.5 text-[#9BA3B0] hover:text-[#F5F2EB] disabled:opacity-20"
                              >
                                <ChevronUp className="w-4 h-4" />
                              </button>
                              <span className="text-sm font-black text-[#9BA3B0] w-6 text-center">{idx + 1}</span>
                              <button
                                onClick={() => moveSetlistItem(idx, 1)}
                                disabled={idx === activeSetlist.items.length - 1}
                                className="p-0.5 text-[#9BA3B0] hover:text-[#F5F2EB] disabled:opacity-20"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                            </div>

                            <span className="hidden print-only font-black text-lg mr-2">{idx + 1}.</span>

                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <TypeBadge type={effectiveType} />
                                <span className="font-black text-base md:text-lg text-[#F5F2EB]">
                                  {song.title}
                                </span>
                                <span className="text-xs text-[#9BA3B0] font-semibold">
                                  — {song.artist}
                                </span>
                              </div>

                              <div className="mt-1.5 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={item.stageNote || ''}
                                  onChange={(e) => updateItemStageNote(idx, e.target.value)}
                                  placeholder="Aggiungi nota palco..."
                                  className="bg-[#08090C] border border-[#232B38] focus:border-[#C8A252] rounded-lg px-2.5 py-1 text-xs text-[#DFBE75] placeholder-[#697485] w-full sm:w-96 outline-none no-print"
                                />
                                {item.stageNote && (
                                  <span className="hidden print-only text-xs italic font-bold">
                                    Note: {item.stageNote}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Gianni') && song.bpm && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#4E7D96]/20 border border-[#4E7D96]/45 text-[#8EC0DB] text-xs font-black">
                                  🥁 {song.bpm} BPM
                                </span>
                              )}
                              {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Francesco' || stageMemberFilter === 'Tiziano') && (song.key || song.chords) && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#C8A252]/15 border border-[#C8A252]/40 text-[#DFBE75] text-xs font-black">
                                  🎸 Ton: {song.key || '-'} {song.chords ? `| Acc: ${song.chords}` : ''}
                                </span>
                              )}
                              {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Tiziano') && song.acoustic && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#A88234] text-[#F5F2EB] text-xs font-black">
                                  🪕 ACUSTICA FRISE
                                </span>
                              )}
                              {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Piranha') && song.bass2 && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#33566B] text-[#F5F2EB] text-xs font-black">
                                  🎸 BASSO 2
                                </span>
                              )}
                              {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Carlotta' || stageMemberFilter === 'Marco') && song.totta && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#9E3337] text-[#F5F2EB] text-xs font-black">
                                  🎤 VOCE TOTTA
                                </span>
                              )}
                              {(stageMemberFilter === 'ALL' || stageMemberFilter === 'Marco') && effectiveFx && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#C94A4A]/20 border border-[#C94A4A]/45 text-[#E88D8D] text-xs font-bold">
                                  🎙️ {effectiveFx}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 no-print">
                              <button
                                onClick={() => toggleItemEncore(idx)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-black border transition ${
                                  item.isEncore
                                    ? 'bg-[#C94A4A] border-[#E88D8D] text-[#F5F2EB]'
                                    : 'bg-[#19202B] border-[#232B38] text-[#9BA3B0] hover:text-[#F5F2EB]'
                                }`}
                              >
                                BIS
                              </button>
                              <button
                                onClick={() => removeSetlistItem(idx)}
                                className="p-1.5 rounded-lg text-[#697485] hover:text-[#C94A4A] hover:bg-[#19202B]"
                                title="Rimuovi dalla scaletta"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}

                <div className="pt-3 no-print">
                  <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-3 flex flex-col sm:flex-row items-center gap-3">
                    <span className="text-xs font-bold text-[#9BA3B0] whitespace-nowrap">
                      + Inserisci brano in scaletta:
                    </span>
                    <select
                      className="w-full sm:flex-1 bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-[#F5F2EB] outline-none focus:border-[#C94A4A]"
                      defaultValue=""
                      onChange={(e) => {
                        const s = songs.find(x => x.id === e.target.value);
                        if (s) {
                          handleAddSongToSetlist(s, activeSetlist.id);
                          e.target.value = '';
                        }
                      }}
                    >
                      <option value="" disabled>Seleziona dal repertorio ({songs.length} brani)...</option>
                      {songs.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.title} — {s.artist} {s.key ? `[${s.key}]` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'concerti' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <div>
                <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
                  <Mic2 className="w-5 h-5 text-[#4E7D96]" />
                  Concerti ({concerts.length} live)
                </h2>
                <p className="text-xs text-[#9BA3B0] mt-0.5">
                  Tutte le 18 date ufficiali dal 04/06/24 (Piazza Savonarola) al 19/12/26 (The Stellar), con formazione storica e attuale.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center bg-[#08090C] p-1 rounded-xl border border-[#232B38]">
                  <button
                    type="button"
                    onClick={() => setConcertViewMode('list')}
                    title="Vista Lista semplice"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      concertViewMode === 'list'
                        ? 'bg-[#4E7D96] text-[#F5F2EB] shadow'
                        : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    <List className="w-4 h-4" />
                    <span>Lista</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConcertViewMode('grid')}
                    title="Vista Griglia dettagliata"
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      concertViewMode === 'grid'
                        ? 'bg-[#4E7D96] text-[#F5F2EB] shadow'
                        : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Griglia</span>
                  </button>
                </div>

                <button
                  onClick={() => setIsConcertModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#4E7D96] hover:bg-[#5E92AE] text-[#F5F2EB] text-sm font-bold flex items-center gap-2 shadow-lg"
                >
                  <Plus className="w-4 h-4" /> Nuovo Concerto
                </button>
              </div>
            </div>

            {concertViewMode === 'list' ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                {concerts.map((concert, idx) => {
                  const isUpcoming = concert.status === 'Prossimo';
                  const formattedDate = new Date(`${concert.date}T12:00:00`).toLocaleDateString('it-IT', {
                    day: '2-digit', month: '2-digit', year: 'numeric'
                  });
                  const linkedSetlist = setlists.find(s => s.concertId === concert.id);

                  return (
                    <div
                      key={concert.id}
                      onClick={() => setSelectedConcertDetail(concert)}
                      className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#19202B] transition cursor-pointer group"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span className="text-xs font-bold text-[#697485] w-6 text-right shrink-0">
                          {concerts.length - idx}.
                        </span>
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2.5 truncate">
                          <span className="text-xs md:text-sm font-black text-[#C8A252] shrink-0">
                            {formattedDate}
                          </span>
                          <span className="hidden sm:inline text-[#4E7D96]">—</span>
                          <span className="font-black text-sm md:text-base text-[#F5F2EB] group-hover:text-[#C8A252] transition truncate">
                            {concert.venue}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isUpcoming && (
                          <span className="px-2 py-0.5 rounded-full bg-[#C94A4A] text-[#F5F2EB] text-[10px] font-black uppercase animate-pulse">
                            Prossimo
                          </span>
                        )}
                        {linkedSetlist && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSetlistId(linkedSetlist.id);
                              setActiveTab('setlist');
                            }}
                            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#19202B] hover:bg-[#C94A4A] text-[#D4D8DF] hover:text-[#F5F2EB] text-xs font-bold transition"
                          >
                            <ListMusic className="w-3.5 h-3.5" /> Scaletta
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {concerts.map(concert => {
                  const linkedSetlist = setlists.find(s => s.concertId === concert.id);
                  const isUpcoming = concert.status === 'Prossimo';
                  const formattedDate = new Date(`${concert.date}T12:00:00`).toLocaleDateString('it-IT', {
                    day: '2-digit', month: '2-digit', year: 'numeric'
                  });

                  return (
                    <div
                      key={concert.id}
                      className={`rounded-2xl p-5 border transition flex flex-col justify-between ${
                        isUpcoming
                          ? 'bg-gradient-to-br from-[#2A151B]/80 via-[#13171F] to-[#13171F] border-[#C94A4A]/60 shadow-lg shadow-[#C94A4A]/10'
                          : 'bg-[#13171F] border-[#232B38]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                                isUpcoming
                                  ? 'bg-[#C94A4A] text-[#F5F2EB] animate-pulse'
                                  : 'bg-[#1A202C] text-[#9BA3B0]'
                              }`}>
                                {concert.status}
                              </span>
                              <span className="text-xs font-bold text-[#C8A252] flex items-center gap-1">
                                <CalendarIcon className="w-3.5 h-3.5" /> {formattedDate}
                              </span>
                            </div>
                            <h3 className="text-lg font-black text-[#F5F2EB] mt-1.5">{concert.venue}</h3>
                            <p className="text-xs text-[#9BA3B0] flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-[#C94A4A]" /> {concert.city}
                            </p>
                          </div>

                          {concert.cachet > 0 && (
                            <span className="px-2.5 py-1 rounded-xl bg-[#4E7D96]/20 border border-[#4E7D96]/40 text-[#8EC0DB] text-xs font-black">
                              € {concert.cachet}
                            </span>
                          )}
                        </div>

                        {concert.notes && (
                          <p className="mt-3 text-xs text-[#D4D8DF] bg-[#08090C]/70 p-2.5 rounded-xl border border-[#1D2430]">
                            {concert.notes}
                          </p>
                        )}

                        <div className="mt-4">
                          <span className="text-[11px] font-bold text-[#697485] uppercase tracking-wider block mb-1.5">
                            Presenti ({concert.lineup?.length || 0}):
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(concert.lineup || []).map(memberId => (
                              <span
                                key={memberId}
                                className={`inline-flex items-center gap-1.5 border px-2 py-1 rounded-lg text-xs ${
                                  memberId === 'Leonardo'
                                    ? 'bg-[#19202B] border-[#C8A252]/40 text-[#DFBE75]'
                                    : 'bg-[#08090C] border-[#232B38] text-[#D4D8DF]'
                                }`}
                              >
                                <MemberAvatar memberId={memberId} size="sm" />
                                <span>{memberId}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#1D2430] flex items-center justify-between">
                        {linkedSetlist ? (
                          <button
                            onClick={() => {
                              setSelectedSetlistId(linkedSetlist.id);
                              setActiveTab('setlist');
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-[#C94A4A]/20 hover:bg-[#C94A4A] text-[#E88D8D] hover:text-[#F5F2EB] border border-[#C94A4A]/45 text-xs font-black flex items-center justify-center gap-2 transition"
                          >
                            <ListMusic className="w-4 h-4" /> Apri {linkedSetlist.name}
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setNewSetlistForm({ name: `Scaletta ${concert.venue}`, concertId: concert.id });
                              setIsNewSetlistModalOpen(true);
                              setActiveTab('setlist');
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#9BA3B0] hover:text-[#F5F2EB] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                          >
                            <Plus className="w-3.5 h-3.5" /> Crea Scaletta per questo Live
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'calendario' && (
          <div className="space-y-5">
            <div className="bg-[#13171F] p-4 rounded-2xl border border-[#232B38] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-[#4E7D96]" />
                  Calendario — Disponibilità e Promemoria
                </h2>
                <p className="text-xs text-[#9BA3B0] mt-0.5">
                  Segna le tue assenze <strong className="text-[#C94A4A]">(X)</strong>, fissa Prove/Concerti e attiva la <strong className="text-[#C8A252]">Campanellina 🔔</strong> per inviare una notifica in app a tutta la band.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-[#08090C] p-1 rounded-xl border border-[#232B38]">
                  {[2026, 2027].map(y => (
                    <button
                      key={y}
                      onClick={() => setCalYear(y)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition ${
                        calYear === y ? 'bg-[#C94A4A] text-[#F5F2EB]' : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>

                <div className="flex bg-[#08090C] p-1 rounded-xl border border-[#232B38]">
                  <button
                    onClick={() => setCalViewMode('month')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      calViewMode === 'month' ? 'bg-[#4E7D96] text-[#F5F2EB]' : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    Mensile
                  </button>
                  <button
                    onClick={() => setCalViewMode('year')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      calViewMode === 'year' ? 'bg-[#4E7D96] text-[#F5F2EB]' : 'text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    Annuale
                  </button>
                </div>
              </div>
            </div>

            {calViewMode === 'month' ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-[#13171F] border border-[#232B38] rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-4">
                    <button
                      onClick={() => {
                        if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); }
                        else setCalMonth(m => m - 1);
                      }}
                      className="p-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB]"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <h3 className="text-lg font-black uppercase tracking-wide text-[#C8A252]">
                      {new Date(calYear, calMonth, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}
                    </h3>
                    <button
                      onClick={() => {
                        if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); }
                        else setCalMonth(m => m + 1);
                      }}
                      className="p-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB]"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#697485] mb-2">
                    {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(d => (
                      <div key={d} className="py-1">{d}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {(() => {
                      const firstDay = new Date(calYear, calMonth, 1).getDay();
                      const startOffset = firstDay === 0 ? 6 : firstDay - 1;
                      const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
                      const cells = [];

                      for (let i = 0; i < startOffset; i++) {
                        cells.push(<div key={`empty_${i}`} className="h-20 md:h-24 rounded-xl bg-[#08090C]/40" />);
                      }

                      for (let d = 1; d <= daysInMonth; d++) {
                        const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                        const ev = calendarEvents.find(x => x.date === dateStr);
                        const isSelected = selectedDayStr === dateStr;
                        const unavList = ev?.unavailable || [];

                        cells.push(
                          <button
                            key={dateStr}
                            onClick={() => {
                              setSelectedDayStr(dateStr);
                              setDayEventForm({
                                type: ev?.type || 'P',
                                title: ev?.title || '',
                                notes: ev?.notes || '',
                                notifyEnabled: Boolean(ev?.notifyEnabled)
                              });
                            }}
                            className={`h-20 md:h-24 rounded-xl p-1.5 border text-left flex flex-col justify-between transition relative ${
                              isSelected
                                ? 'ring-2 ring-[#C8A252] border-[#C8A252] bg-[#1D2430]'
                                : ev?.type === 'C'
                                ? 'bg-[#3A1D24]/60 border-[#C94A4A]/60 hover:border-[#C94A4A]'
                                : ev?.type === 'P'
                                ? 'bg-[#1A2E3B]/70 border-[#4E7D96]/55 hover:border-[#4E7D96]'
                                : unavList.length > 0
                                ? 'bg-[#161B24] border-[#C8A252]/35'
                                : 'bg-[#08090C]/75 border-[#1D2430] hover:border-[#2E3849]'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className={`text-xs font-black ${isSelected ? 'text-[#C8A252]' : 'text-[#D4D8DF]'}`}>
                                {d}
                              </span>
                              <div className="flex items-center gap-1">
                                {ev?.notifyEnabled && (
                                  <BellRing className="w-3 h-3 text-[#C8A252] shrink-0" title="Notifica attiva" />
                                )}
                                {ev?.type === 'C' && (
                                  <span className="px-1.5 py-0.2 rounded bg-[#C94A4A] text-[#F5F2EB] text-[10px] font-black">C</span>
                                )}
                                {ev?.type === 'P' && (
                                  <span className="px-1.5 py-0.2 rounded bg-[#4E7D96] text-[#F5F2EB] text-[10px] font-black">P</span>
                                )}
                                {ev?.type === 'X' && unavList.length > 0 && (
                                  <span className="px-1.5 py-0.2 rounded bg-[#C8A252] text-[#08090C] text-[10px] font-black">X</span>
                                )}
                              </div>
                            </div>

                            {ev?.title && ev.type !== 'X' && (
                              <p className="text-[10px] font-bold text-[#F5F2EB] line-clamp-2 leading-tight">
                                {ev.title}
                              </p>
                            )}

                            {unavList.length > 0 && (
                              <div className="flex items-center gap-0.5 flex-wrap">
                                {unavList.map(mId => (
                                  <span
                                    key={mId}
                                    title={`Non ci sono (X): ${mId}`}
                                    className="w-2 h-2 rounded-full bg-[#C94A4A]"
                                  />
                                ))}
                                <span className="text-[9px] text-[#E88D8D] font-bold ml-0.5">
                                  X:{unavList.length}
                                </span>
                              </div>
                            )}
                          </button>
                        );
                      }
                      return cells;
                    })()}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#1D2430] flex flex-wrap items-center gap-4 text-xs text-[#9BA3B0]">
                    <span className="flex items-center gap-1.5"><span className="px-1.5 py-0.5 rounded bg-[#C94A4A] text-[#F5F2EB] font-black text-[10px]">C</span> Concerto</span>
                    <span className="flex items-center gap-1.5"><span className="px-1.5 py-0.5 rounded bg-[#4E7D96] text-[#F5F2EB] font-black text-[10px]">P</span> Prova Band</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C94A4A] inline-block"></span> Non ci sono (X)</span>
                    <span className="flex items-center gap-1.5 text-[#C8A252]"><BellRing className="w-3.5 h-3.5" /> Promemoria notifiche attivo</span>
                  </div>
                </div>

                <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5 flex flex-col justify-between space-y-5">
                  <div>
                    <div className="flex items-start justify-between gap-2 border-b border-[#1D2430] pb-3">
                      <div>
                        <span className="text-xs font-bold text-[#9BA3B0] uppercase">Dettaglio Giorno</span>
                        <h3 className="text-lg font-black text-[#C8A252]">
                          {new Date(`${selectedDayStr}T12:00:00`).toLocaleDateString('it-IT', {
                            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                          })}
                        </h3>
                      </div>

                      {(() => {
                        const ev = selectedDayEvents[0];
                        const isBellOn = Boolean(ev?.notifyEnabled);
                        return (
                          <button
                            type="button"
                            onClick={() => handleToggleEventBell(selectedDayStr, ev)}
                            title={isBellOn ? 'Disattiva notifica per questo evento' : 'Attiva notifica su app per questo evento'}
                            className={`px-3 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 transition shrink-0 ${
                              isBellOn
                                ? 'bg-[#C8A252]/20 border-[#C8A252] text-[#DFBE75] shadow-md shadow-[#C8A252]/10'
                                : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0] hover:text-[#F5F2EB] hover:border-[#C8A252]/50'
                            }`}
                          >
                            {isBellOn ? (
                              <>
                                <BellRing className="w-4 h-4 text-[#C8A252] animate-bounce" />
                                <span>Notifica ON</span>
                              </>
                            ) : (
                              <>
                                <BellOff className="w-4 h-4" />
                                <span>Notifica OFF</span>
                              </>
                            )}
                          </button>
                        );
                      })()}
                    </div>

                    {(() => {
                      const ev = selectedDayEvents[0];
                      const unav = ev?.unavailable || [];
                      const amIUnavailable = unav.includes(activeMember);
                      const presentMembers = BAND_MEMBERS.filter(m => !unav.includes(m.id));

                      return (
                        <div className="mt-4 space-y-4">
                          <button
                            onClick={() => toggleMyUnavailability(selectedDayStr)}
                            className={`w-full py-3 px-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 border transition ${
                              amIUnavailable
                                ? 'bg-[#4E7D96]/25 border-[#4E7D96] text-[#9AD0EC] hover:bg-[#4E7D96]/35'
                                : 'bg-[#C94A4A]/20 border-[#C94A4A] text-[#E88D8D] hover:bg-[#C94A4A]/30'
                            }`}
                          >
                            {amIUnavailable ? (
                              <>
                                <CheckCircle2 className="w-5 h-5" /> Segnami PRESENTE ({activeMember})
                              </>
                            ) : (
                              <>
                                <X className="w-5 h-5" /> Segna &quot;NON CI SONO (X)&quot; ({activeMember})
                              </>
                            )}
                          </button>

                          <div className="bg-[#08090C]/75 p-3.5 rounded-xl border border-[#1D2430] space-y-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-[#D4D8DF]">Disponibilità Band:</span>
                              <span className={`font-black px-2 py-0.5 rounded ${
                                presentMembers.length === 7
                                  ? 'bg-[#4E7D96]/25 text-[#8EC0DB]'
                                  : 'bg-[#C8A252]/20 text-[#DFBE75]'
                              }`}>
                                {presentMembers.length}/7 Presenti
                              </span>
                            </div>

                            {unav.length > 0 && (
                              <div className="text-xs text-[#E88D8D] flex items-start gap-1.5 bg-[#3A1D24]/50 p-2 rounded-lg border border-[#C94A4A]/40">
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C94A4A]" />
                                <div>
                                  <strong>Non ci sono (X):</strong> {unav.join(', ')}
                                </div>
                              </div>
                            )}

                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {BAND_MEMBERS.map(m => {
                                const absent = unav.includes(m.id);
                                return (
                                  <span
                                    key={m.id}
                                    className={`px-2 py-1 rounded-lg text-xs font-bold border ${
                                      absent
                                        ? 'bg-[#3A1D24]/50 border-[#C94A4A]/40 text-[#E88D8D] line-through'
                                        : 'bg-[#13171F] border-[#2A3444] text-[#8EC0DB]'
                                    }`}
                                  >
                                    {m.name}
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          <form onSubmit={handleSaveDayEvent} className="space-y-3 pt-2 border-t border-[#1D2430]">
                            <span className="text-xs font-black uppercase text-[#9BA3B0] block">
                              Fissa Prova / Concerto in questa data:
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { val: 'P', label: 'Prova (P)', activeClass: 'bg-[#4E7D96] text-[#F5F2EB] border-[#8EC0DB]' },
                                { val: 'C', label: 'Concerto (C)', activeClass: 'bg-[#C94A4A] text-[#F5F2EB] border-[#E88D8D]' },
                                { val: 'X', label: 'Assenze (X)', activeClass: 'bg-[#C8A252] text-[#08090C] border-[#E6C77E]' },
                              ].map(opt => (
                                <button
                                  type="button"
                                  key={opt.val}
                                  onClick={() => setDayEventForm(f => ({ ...f, type: opt.val }))}
                                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                                    dayEventForm.type === opt.val
                                      ? opt.activeClass
                                      : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0]'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>

                            <input
                              type="text"
                              placeholder="Titolo (es. Prova Time Twisters, Concerto...)"
                              value={dayEventForm.title}
                              onChange={(e) => setDayEventForm(f => ({ ...f, title: e.target.value }))}
                              className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-xs text-[#F5F2EB] outline-none focus:border-[#C8A252]"
                            />
                            <input
                              type="text"
                              placeholder="Note..."
                              value={dayEventForm.notes}
                              onChange={(e) => setDayEventForm(f => ({ ...f, notes: e.target.value }))}
                              className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-xs text-[#F5F2EB] outline-none focus:border-[#C8A252]"
                            />

                            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                              <span className="text-xs font-bold text-[#D4D8DF] flex items-center gap-2">
                                <BellRing className="w-4 h-4 text-[#C8A252]" />
                                Invia notifica su app alla band
                              </span>
                              <input
                                type="checkbox"
                                checked={Boolean(dayEventForm.notifyEnabled)}
                                onChange={(e) => setDayEventForm(f => ({ ...f, notifyEnabled: e.target.checked }))}
                                className="accent-[#C8A252] w-4 h-4"
                              />
                            </label>

                            <div className="flex items-center gap-2">
                              <button
                                type="submit"
                                className="flex-1 py-2.5 rounded-xl bg-[#C8A252] hover:bg-[#D6B265] text-[#08090C] text-xs font-black"
                              >
                                Salva Evento
                              </button>
                              {ev && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDayEvent(ev.id)}
                                  className="p-2.5 rounded-xl bg-[#19202B] hover:bg-[#C94A4A]/20 text-[#9BA3B0] hover:text-[#C94A4A]"
                                  title="Elimina evento"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </form>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 12 }).map((_, mIdx) => {
                  const monthEvents = calendarEvents.filter(ev => {
                    const d = new Date(`${ev.date}T12:00:00`);
                    return d.getFullYear() === calYear && d.getMonth() === mIdx;
                  });
                  return (
                    <div
                      key={mIdx}
                      className="bg-[#13171F] border border-[#232B38] hover:border-[#C8A252]/40 rounded-2xl p-4 transition"
                    >
                      <div
                        onClick={() => { setCalMonth(mIdx); setCalViewMode('month'); }}
                        className="flex items-center justify-between mb-2 cursor-pointer"
                      >
                        <h4 className="font-black text-sm uppercase text-[#C8A252] hover:underline">
                          {new Date(calYear, mIdx, 1).toLocaleDateString('it-IT', { month: 'long' })}
                        </h4>
                        <span className="text-xs text-[#697485] font-bold">{monthEvents.length} gg</span>
                      </div>
                      {monthEvents.length === 0 ? (
                        <p className="text-xs text-[#697485] italic">Nessun evento segnato</p>
                      ) : (
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {monthEvents.sort((a, b) => a.date.localeCompare(b.date)).map(ev => (
                            <div key={ev.id} className="text-xs flex items-center justify-between bg-[#08090C]/75 px-2 py-1.5 rounded-lg gap-1.5">
                              <span
                                onClick={() => {
                                  setCalMonth(mIdx);
                                  setSelectedDayStr(ev.date);
                                  setCalViewMode('month');
                                }}
                                className="truncate font-semibold text-[#D4D8DF] cursor-pointer hover:text-[#F5F2EB] flex-1"
                              >
                                {new Date(`${ev.date}T12:00:00`).getDate()}/{mIdx + 1} - {ev.type === 'X' ? `X (${ev.unavailable?.length || 0})` : ev.title}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleToggleEventBell(ev.date, ev)}
                                  title={ev.notifyEnabled ? 'Notifica attiva (clicca per disattivare)' : 'Attiva notifica su app'}
                                  className={`p-1 rounded transition ${
                                    ev.notifyEnabled ? 'text-[#C8A252] bg-[#C8A252]/15' : 'text-[#697485] hover:text-[#D4D8DF]'
                                  }`}
                                >
                                  {ev.notifyEnabled ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                                </button>
                                <span className={`px-1.5 rounded text-[10px] font-black ${
                                  ev.type === 'C' ? 'bg-[#C94A4A] text-[#F5F2EB]' : ev.type === 'P' ? 'bg-[#4E7D96] text-[#F5F2EB]' : 'bg-[#C8A252] text-[#08090C]'
                                }`}>
                                  {ev.type}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'cassa' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-[#13171F] to-[#08090C] border border-[#C8A252]/45 rounded-2xl p-5 shadow-lg">
                <span className="text-xs font-bold uppercase tracking-wider text-[#9BA3B0]">
                  Saldo Cassa Comune
                </span>
                <div className="text-3xl md:text-4xl font-black text-[#C8A252] mt-1">
                  € {financeStats.balance.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-xs text-[#9BA3B0] mt-2">
                  Saldo 2025: <strong className="text-[#F5F2EB]">€ {(financeStats.in2025 - financeStats.out2025).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</strong> • Saldo 2026: <strong className="text-[#F5F2EB]">€ {(financeStats.in2026 - financeStats.out2026).toLocaleString('it-IT', { minimumFractionDigits: 2 })}</strong>
                </p>
              </div>

              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9BA3B0]">Totale Entrate</span>
                  <ArrowUpRight className="w-5 h-5 text-[#4E7D96]" />
                </div>
                <div className="text-2xl md:text-3xl font-black text-[#8EC0DB] mt-1">
                  + € {financeStats.totalIn.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-xs text-[#9BA3B0] mt-2">
                  2025: € {financeStats.in2025.toLocaleString('it-IT', { minimumFractionDigits: 2 })} • 2026: € {financeStats.in2026.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </p>
              </div>

              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9BA3B0]">Totale Uscite</span>
                  <ArrowDownRight className="w-5 h-5 text-[#C94A4A]" />
                </div>
                <div className="text-2xl md:text-3xl font-black text-[#E88D8D] mt-1">
                  - € {financeStats.totalOut.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </div>
                <p className="text-xs text-[#9BA3B0] mt-2">
                  2025: € {financeStats.out2025.toLocaleString('it-IT', { minimumFractionDigits: 2 })} • 2026: € {financeStats.out2026.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-[#9BA3B0]">Anno:</span>
                {['ALL', '2025', '2026'].map(yr => (
                  <button
                    key={yr}
                    onClick={() => setFinanceYearFilter(yr)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      financeYearFilter === yr
                        ? 'bg-[#C94A4A] border-[#D85B5B] text-[#F5F2EB]'
                        : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0] hover:text-[#F5F2EB]'
                    }`}
                  >
                    {yr === 'ALL' ? `Tutti (${finances.length} movimenti)` : yr}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden lg:inline-flex items-center gap-1.5 text-xs text-[#C8A252] font-semibold">
                  <BellRing className="w-3.5 h-3.5" /> Notifica push automatica a tutti
                </span>
                <button
                  onClick={() => setIsFinanceModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#4E7D96] hover:bg-[#5E92AE] text-[#F5F2EB] text-sm font-bold flex items-center gap-2 shadow-lg"
                >
                  <Plus className="w-4 h-4" /> Nuovo Movimento
                </button>
              </div>
            </div>

            <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#08090C] border-b border-[#232B38] text-xs font-bold uppercase text-[#9BA3B0]">
                      <th className="py-3.5 px-4">#</th>
                      <th className="py-3.5 px-4">Data</th>
                      <th className="py-3.5 px-4">Descrizione</th>
                      <th className="py-3.5 px-4 hidden sm:table-cell">Tipo</th>
                      <th className="py-3.5 px-4 hidden md:table-cell">Note</th>
                      <th className="py-3.5 px-4 text-right">Importo</th>
                      <th className="py-3.5 px-4 text-right">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D2430] text-sm">
                    {financeStats.filtered.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-[#19202B] transition">
                        <td className="py-3.5 px-4 text-xs font-bold text-[#697485]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#9BA3B0] whitespace-nowrap">
                          {new Date(`${item.date}T12:00:00`).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#F5F2EB]">
                          {item.description}
                          {item.notes && (
                            <span className="block md:hidden text-xs font-normal text-[#C8A252] mt-0.5">
                              {item.notes}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 hidden sm:table-cell">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            item.type === 'in'
                              ? 'bg-[#4E7D96]/20 text-[#8EC0DB] border border-[#4E7D96]/40'
                              : 'bg-[#C94A4A]/20 text-[#E88D8D] border border-[#C94A4A]/40'
                          }`}>
                            {item.type === 'in' ? 'Entrata' : 'Uscita'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#DFBE75] hidden md:table-cell">
                          {item.notes || '-'}
                        </td>
                        <td className={`py-3.5 px-4 text-right font-black whitespace-nowrap ${
                          item.type === 'in' ? 'text-[#8EC0DB]' : 'text-[#E88D8D]'
                        }`}>
                          {item.type === 'in' ? '+' : '-'} € {Number(item.amount).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleDeleteFinance(item.id)}
                            className="p-1.5 rounded-lg text-[#697485] hover:text-[#C94A4A] hover:bg-[#19202B]"
                            title="Elimina movimento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODALS & NOTIFICATION DRAWER */}
      {isNotifPanelOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end">
          <div className="bg-[#13171F] border-l border-[#232B38] w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="p-4 border-b border-[#232B38] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className="w-5 h-5 text-[#C8A252]" />
                <h3 className="text-base font-black text-[#F5F2EB]">Notifiche Time Twisters</h3>
              </div>
              <div className="flex items-center gap-2">
                {unreadNotifsCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-xs font-bold text-[#C8A252] hover:underline flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Segna lette
                  </button>
                )}
                <button
                  onClick={() => setIsNotifPanelOpen(false)}
                  className="p-1.5 rounded-lg text-[#9BA3B0] hover:text-[#F5F2EB] hover:bg-[#19202B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {notifications.length === 0 ? (
                <div className="text-center text-sm text-[#697485] py-10">
                  Nessuna notifica presente.
                </div>
              ) : (
                notifications.map(notif => {
                  const isRead = (notif.readBy || []).includes(activeMember);
                  return (
                    <div
                      key={notif.id}
                      onClick={() => {
                        markNotificationAsRead(notif);
                        if (notif.targetTab) {
                          setActiveTab(notif.targetTab);
                          setIsNotifPanelOpen(false);
                        }
                      }}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                        isRead
                          ? 'bg-[#08090C]/70 border-[#1D2430] opacity-80'
                          : 'bg-[#19202B] border-[#C8A252]/55 shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-black text-[#F5F2EB]">{notif.title}</span>
                        {!isRead && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#C94A4A] shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-xs text-[#D4D8DF] mt-1 leading-relaxed">{notif.message}</p>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-[#697485]">
                        <span>Da: {notif.author}</span>
                        <span>
                          {notif.createdAt
                            ? new Date(notif.createdAt).toLocaleString('it-IT', {
                                day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                              })
                            : ''}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {selectedPropModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-white">{selectedPropModal.title}</h3>
                <p className="text-xs text-zinc-400">
                  {selectedPropModal.artist || 'Artista non specificato'} • Proposta da {selectedPropModal.proposedBy}
                </p>
              </div>
              <button onClick={() => setSelectedPropModal(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-zinc-400 block">Vota come {activeMember}:</span>
              <div className="flex items-center gap-2">
                {['yes', 'maybe', 'no'].map(val => {
                  const active = (selectedPropModal.votes || {})[activeMember] === val;
                  return (
                    <button
                      key={val}
                      onClick={() => handleVoteProposal(selectedPropModal, val)}
                      className={`flex-1 py-2 rounded-xl text-xs font-black border transition ${
                        active
                          ? val === 'yes' ? 'bg-emerald-600 border-emerald-400 text-white'
                            : val === 'maybe' ? 'bg-amber-600 border-amber-400 text-white'
                            : 'bg-red-600 border-red-400 text-white'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      {val === 'yes' ? '👍 Sì' : val === 'maybe' ? '🤔 Forse' : '👎 No'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2">
              {BAND_MEMBERS.map(m => {
                const v = (selectedPropModal.votes || {})[m.id];
                return (
                  <span key={m.id} className="px-2 py-1 rounded-lg text-xs bg-zinc-950 border border-zinc-800 text-zinc-300">
                    {m.name}: {v === 'yes' ? '👍' : v === 'maybe' ? '🤔' : v === 'no' ? '👎' : '-'}
                  </span>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
              {selectedPropModal.status !== 'Promossa a Repertorio' && (
                <button
                  onClick={() => handlePromoteProposal(selectedPropModal)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 text-white text-xs font-black"
                >
                  Promuovi in Repertorio
                </button>
              )}
              <button
                onClick={() => setSelectedPropModal(null)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedConcertDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3">
              <div>
                <span className="text-xs font-black text-amber-400">
                  {new Date(`${selectedConcertDetail.date}T12:00:00`).toLocaleDateString('it-IT', {
                    day: '2-digit', month: 'long', year: 'numeric'
                  })}
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">{selectedConcertDetail.venue}</h3>
              </div>
              <button onClick={() => setSelectedConcertDetail(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedConcertDetail.notes && (
              <p className="text-xs text-zinc-300 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                {selectedConcertDetail.notes}
              </p>
            )}

            <div>
              <span className="text-xs font-bold text-zinc-400 block mb-2">
                Formazione Presente ({selectedConcertDetail.lineup?.length || 0}):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(selectedConcertDetail.lineup || []).map(memberId => (
                  <span key={memberId} className="inline-flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg text-xs text-zinc-200">
                    <MemberAvatar memberId={memberId} size="sm" />
                    <span>{memberId}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
              <button
                onClick={() => setSelectedConcertDetail(null)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}

      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-amber-500/50 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400 mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-black text-white">Ripristina dati da Excel?</h3>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Questa azione sovrascriverà i dati attuali nel database condiviso riportando tutte le tabelle (30 brani, 13 proposte, 18 concerti, scalette storiche + The Stellar, calendario 2026/27 e cassa comune) esattamente ai valori originali del file <strong>TimeTwisters Scaletta.xlsx</strong>.
            </p>
            <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-zinc-800">
              <button
                type="button"
                disabled={isSeeding}
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-bold"
              >
                Annulla
              </button>
              <button
                type="button"
                disabled={isSeeding}
                onClick={() => seedInitialData(true)}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-black flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isSeeding ? 'animate-spin' : ''}`} />
                {isSeeding ? 'Ripristino in corso...' : 'Sì, ripristina Excel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isSongModalOpen && editingSong && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-white">
                {editingSong.id ? 'Modifica Brano' : 'Aggiungi Nuovo Brano'}
              </h3>
              <button onClick={() => setIsSongModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSong} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Titolo Canzone *</label>
                  <input
                    required
                    type="text"
                    value={editingSong.title}
                    onChange={e => setEditingSong({ ...editingSong, title: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Artista / Versione *</label>
                  <input
                    required
                    type="text"
                    value={editingSong.artist}
                    onChange={e => setEditingSong({ ...editingSong, artist: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Tipo</label>
                  <select
                    value={editingSong.type}
                    onChange={e => setEditingSong({ ...editingSong, type: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="V">V (Veloce)</option>
                    <option value="M">M (Medio)</option>
                    <option value="L">L (Lento)</option>
                    <option value="">Nessuno</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">BPM</label>
                  <input
                    type="number"
                    placeholder="es. 120"
                    value={editingSong.bpm}
                    onChange={e => setEditingSong({ ...editingSong, bpm: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Tonalità</label>
                  <input
                    type="text"
                    placeholder="es. MIb"
                    value={editingSong.key}
                    onChange={e => setEditingSong({ ...editingSong, key: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Accordi Eseguiti</label>
                  <input
                    type="text"
                    placeholder="es. MI"
                    value={editingSong.chords}
                    onChange={e => setEditingSong({ ...editingSong, chords: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                <label className="flex items-center gap-2 text-xs font-bold text-emerald-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingSong.bass2}
                    onChange={e => setEditingSong({ ...editingSong, bass2: e.target.checked })}
                    className="rounded accent-emerald-500"
                  />
                  Basso 2 (Piranha)
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-amber-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingSong.acoustic}
                    onChange={e => setEditingSong({ ...editingSong, acoustic: e.target.checked })}
                    className="rounded accent-amber-500"
                  />
                  Acustica Frise (Tiziano)
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-pink-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingSong.totta}
                    onChange={e => setEditingSong({ ...editingSong, totta: e.target.checked })}
                    className="rounded accent-pink-500"
                  />
                  Voce Solista Totta (Carlotta)
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Effetti Voce</label>
                  <input
                    type="text"
                    placeholder="es. Echo, Megaphone, Chatedral"
                    value={editingSong.vocalFx}
                    onChange={e => setEditingSong({ ...editingSong, vocalFx: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Note</label>
                  <input
                    type="text"
                    placeholder="es. Inizio Totta, Strofe alternate con Pippo..."
                    value={editingSong.notes}
                    onChange={e => setEditingSong({ ...editingSong, notes: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsSongModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-sm font-bold"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-black"
                >
                  Salva Brano
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPropModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-white">Nuova Proposta ({activeMember})</h3>
              <button onClick={() => setIsPropModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddProposal} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1">Titolo Brano *</label>
                <input
                  required
                  type="text"
                  value={newProp.title}
                  onChange={e => setNewProp({ ...newProp, title: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Artista</label>
                  <input
                    type="text"
                    value={newProp.artist}
                    onChange={e => setNewProp({ ...newProp, artist: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Tonalità indicativa</label>
                  <input
                    type="text"
                    placeholder="es. MI-"
                    value={newProp.key}
                    onChange={e => setNewProp({ ...newProp, key: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1">Link YouTube / Spotify (opzionale)</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={newProp.link}
                  onChange={e => setNewProp({ ...newProp, link: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button type="button" onClick={() => setIsPropModalOpen(false)} className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-sm font-bold">
                  Annulla
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-black">
                  Inserisci Proposta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewSetlistModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-white">Crea Nuova Scaletta</h3>
              <button onClick={() => setIsNewSetlistModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSetlist} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1">Nome Scaletta *</label>
                <input
                  required
                  type="text"
                  placeholder="es. Scaletta_2027"
                  value={newSetlistForm.name}
                  onChange={e => setNewSetlistForm({ ...newSetlistForm, name: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1">Collega a Concerto (opzionale)</label>
                <select
                  value={newSetlistForm.concertId}
                  onChange={e => setNewSetlistForm({ ...newSetlistForm, concertId: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                >
                  <option value="">Nessun concerto collegato</option>
                  {concerts.map(c => (
                    <option key={c.id} value={c.id}>{c.date} - {c.venue}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button type="button" onClick={() => setIsNewSetlistModalOpen(false)} className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-sm font-bold">
                  Annulla
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-black">
                  Crea Scaletta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isConcertModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <h3 className="text-lg font-black text-white">Aggiungi Nuovo Concerto</h3>
              <button onClick={() => setIsConcertModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddConcert} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Data Concerto *</label>
                  <input
                    required
                    type="date"
                    value={newConcert.date}
                    onChange={e => setNewConcert({ ...newConcert, date: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Stato</label>
                  <select
                    value={newConcert.status}
                    onChange={e => setNewConcert({ ...newConcert, status: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="Prossimo">Prossimo</option>
                    <option value="Completato">Completato</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Locale / Evento *</label>
                  <input
                    required
                    type="text"
                    placeholder="es. The Stellar (FI)"
                    value={newConcert.venue}
                    onChange={e => setNewConcert({ ...newConcert, venue: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 block mb-1">Cachet (€)</label>
                  <input
                    type="number"
                    value={newConcert.cachet}
                    onChange={e => setNewConcert({ ...newConcert, cachet: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1.5">Formazione Presente:</label>
                <div className="flex flex-wrap gap-2">
                  {BAND_MEMBERS.map(m => {
                    const checked = newConcert.lineup.includes(m.id);
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => {
                          const next = checked
                            ? newConcert.lineup.filter(x => x !== m.id)
                            : [...newConcert.lineup, m.id];
                          setNewConcert({ ...newConcert, lineup: next });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                          checked
                            ? `${m.color} text-white border-white/40`
                            : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                        }`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1">Note</label>
                <input
                  type="text"
                  placeholder="Scaletta, orari..."
                  value={newConcert.notes}
                  onChange={e => setNewConcert({ ...newConcert, notes: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button type="button" onClick={() => setIsConcertModalOpen(false)} className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-sm font-bold">
                  Annulla
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-black">
                  Salva Concerto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isFinanceModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3 mb-4">
              <h3 className="text-lg font-black text-[#F5F2EB]">Nuovo Movimento Cassa</h3>
              <button onClick={() => setIsFinanceModalOpen(false)} className="text-[#9BA3B0] hover:text-[#F5F2EB]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddFinance} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewFinance({ ...newFinance, type: 'in', category: 'Cachet Live' })}
                  className={`py-2.5 rounded-xl text-xs font-black border ${
                    newFinance.type === 'in'
                      ? 'bg-[#4E7D96] border-[#8EC0DB] text-[#F5F2EB]'
                      : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0]'
                  }`}
                >
                  + ENTRATA
                </button>
                <button
                  type="button"
                  onClick={() => setNewFinance({ ...newFinance, type: 'out', category: 'Noleggio' })}
                  className={`py-2.5 rounded-xl text-xs font-black border ${
                    newFinance.type === 'out'
                      ? 'bg-[#C94A4A] border-[#E88D8D] text-[#F5F2EB]'
                      : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0]'
                  }`}
                >
                  - USCITA
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#9BA3B0] block mb-1">Data *</label>
                  <input
                    required
                    type="date"
                    value={newFinance.date}
                    onChange={e => setNewFinance({ ...newFinance, date: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-[#F5F2EB] outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#9BA3B0] block mb-1">Importo (€) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="es. 200"
                    value={newFinance.amount}
                    onChange={e => setNewFinance({ ...newFinance, amount: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-[#F5F2EB] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#9BA3B0] block mb-1">Descrizione *</label>
                <input
                  required
                  type="text"
                  placeholder="es. The Stellar 19/12/26 / Noleggio..."
                  value={newFinance.description}
                  onChange={e => setNewFinance({ ...newFinance, description: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-[#F5F2EB] outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#9BA3B0] block mb-1">Note (es. bonifici interni)</label>
                <input
                  type="text"
                  value={newFinance.notes}
                  onChange={e => setNewFinance({ ...newFinance, notes: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-[#F5F2EB] outline-none"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-[#C8A252]/10 border border-[#C8A252]/35 text-xs text-[#DFBE75] flex items-center gap-2">
                <BellRing className="w-4 h-4 shrink-0 text-[#C8A252]" />
                <span>Verrà inviata subito una notifica a tutti i 7 componenti.</span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1D2430]">
                <button type="button" onClick={() => setIsFinanceModalOpen(false)} className="px-4 py-2 rounded-xl bg-[#19202B] text-[#9BA3B0] text-sm font-bold">
                  Annulla
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#4E7D96] hover:bg-[#5E92AE] text-[#F5F2EB] text-sm font-black">
                  Registra Movimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
	  {/* Schermata "Chi sei?" al primo avvio (se non ha usato il link ?chi=Nome) */}
{showWelcomePicker && (
  <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
    <div className="bg-[#13171F] border border-[#C8A252]/60 rounded-3xl max-w-md w-full p-6 shadow-2xl text-center space-y-5">
      <div className="flex justify-center">
        <TimeTwistersEmblem className="w-24 h-24" />
      </div>
      <div>
        <h3 className="text-xl font-black text-[#F5F2EB]">Benvenuto nei Time Twisters!</h3>
        <p className="text-xs text-[#9BA3B0] mt-1">
          Tocca il tuo nome una sola volta: il telefono lo ricorderà automaticamente.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {BAND_MEMBERS.map(m => (
          <button
            key={m.id}
            onClick={() => handleSelectMember(m.id)}
            className="p-3 rounded-2xl bg-[#08090C] hover:bg-[#1C222E] border border-[#232B38] hover:border-[#C8A252] flex items-center gap-2.5 transition text-left"
          >
            <MemberAvatar memberId={m.id} size="md" />
            <div>
              <div className="text-sm font-black text-[#F5F2EB]">{m.name}</div>
              <div className="text-[10px] text-[#9BA3B0]">{m.shortRole}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  </div>
)}
	
	{/* Modal Configurazione Stampa Dinamica A4 */}
      {isPrintModalOpen && activeSetlist && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3">
              <div>
                <h3 className="text-lg font-black text-[#F5F2EB] flex items-center gap-2">
                  <Printer className="w-5 h-5 text-[#C8A252]" /> Configura Stampa Scaletta (A4)
                </h3>
                <p className="text-xs text-[#9BA3B0] mt-0.5">
                  Ordine e Canzone (in grassetto) sono fissi. Scegli quali altre colonne includere:
                </p>
              </div>
              <button onClick={() => setIsPrintModalOpen(false)} className="text-[#9BA3B0] hover:text-[#F5F2EB]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preset rapidi */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9BA3B0] block mb-2">
                Preset rapidi per componente:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrintCols({ artist: false, key: false, chords: false, bpm: false, bass2: false, acoustic: false, vocalFx: false, totta: false })}
                  className="px-2.5 py-1 rounded-lg bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#D4D8DF]"
                >
                  Solo Scaletta (Minima)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintCols({ artist: false, key: false, chords: false, bpm: true, bass2: false, acoustic: false, vocalFx: false, totta: false })}
                  className="px-2.5 py-1 rounded-lg bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#8EC0DB]"
                >
                  Gianni (BPM)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintCols({ artist: false, key: false, chords: true, bpm: false, bass2: false, acoustic: true, vocalFx: false, totta: false })}
                  className="px-2.5 py-1 rounded-lg bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#DFBE75]"
                >
                  Tiziano (Accordi + Acustica)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintCols({ artist: false, key: true, chords: false, bpm: false, bass2: true, acoustic: false, vocalFx: false, totta: false })}
                  className="px-2.5 py-1 rounded-lg bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#8EC0DB]"
                >
                  Piranha (Ton + Basso 2)
                </button>
                <button
                  type="button"
                  onClick={() => setPrintCols({ artist: false, key: false, chords: false, bpm: false, bass2: false, acoustic: false, vocalFx: true, totta: true })}
                  className="px-2.5 py-1 rounded-lg bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#E88D8D]"
                >
                  Marco / Carlotta (FX + Totta)
                </button>
              </div>
            </div>

            {/* Checkbox campi selezionabili */}
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { key: 'artist', label: 'Artista' },
                { key: 'key', label: 'Tonalità' },
                { key: 'chords', label: 'Accordi Eseguiti' },
                { key: 'bpm', label: 'BPM' },
                { key: 'bass2', label: 'Basso 2' },
                { key: 'acoustic', label: 'Acustica Frise' },
                { key: 'vocalFx', label: 'FX Marco' },
                { key: 'totta', label: 'Voce Totta' },
              ].map(col => (
                <label
                  key={col.key}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                    printCols[col.key]
                      ? 'bg-[#C8A252]/15 border-[#C8A252] text-[#F5F2EB]'
                      : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0]'
                  }`}
                >
                  <span className="text-xs font-bold">{col.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(printCols[col.key])}
                    onChange={() => setPrintCols(prev => ({ ...prev, [col.key]: !prev[col.key] }))}
                    className="accent-[#C8A252] w-4 h-4"
                  />
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#1D2430]">
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#19202B] text-[#9BA3B0] text-xs font-bold"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPrintModalOpen(false);
                  handlePrintA4();
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C94A4A] to-[#C8A252] text-[#F5F2EB] text-xs font-black flex items-center gap-2 shadow-lg"
              >
                <Printer className="w-4 h-4" /> Stampa Pagina A4
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}

export default App;