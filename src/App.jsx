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
const TimeTwistersEmblem = ({ className = "w-24 h-24", rounded = true }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#08090C] flex items-center justify-center shrink-0 ${
          rounded ? 'rounded-full ring-2 ring-[#C8A252]/40 shadow-[0_0_24px_rgba(201,74,74,0.28)]' : 'rounded-2xl'
        } ${className}`}
      >
        <img
          src="/logo.png"
          alt="Time Twisters Logo Ufficiale"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain bg-[#08090C] scale-95"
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
      <text x="122" y="112" textAnchor="middle" fill="#F5F2EB" stroke="#2B1418" strokeWidth="5" paintOrder="stroke" fontSize="40" fontWeight="900" fontFamily="Georgia, serif" letterSpacing="1">TIME</text>
      <text x="120" y="152" textAnchor="middle" fill="#F5F2EB" stroke="#1C2E38" strokeWidth="5" paintOrder="stroke" fontSize="37" fontWeight="900" fontFamily="Georgia, serif">Twisters</text>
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
  { id: 'c_2', num: 2, date: '2024-06-21', venue: 'Villa Ruspoli