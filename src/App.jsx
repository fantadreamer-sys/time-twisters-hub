import React, { useState, useEffect, useMemo, useRef } from 'react';
import { signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  arrayUnion
} from 'firebase/firestore';
import {
  Home, Music, Sparkles, ListMusic, Mic2, Calendar as CalendarIcon, Wallet,
  Plus, Search, Edit3, Trash2, Maximize2, Minimize2, Printer, ChevronUp,
  ChevronDown, MapPin, X, RotateCcw, Settings, Download, Upload,
  Bell, BellRing, Check, Flame, ArrowRight, Radio, Speaker, CheckSquare, ExternalLink, Clock, SlidersHorizontal, Link2, ShoppingCart, PackageCheck, CircleAlert
} from 'lucide-react';

import { auth, db, appId, COLL_PREFIX, registerPushTokenForMember } from './config/firebase';
import { BAND_MEMBERS, TimeTwistersEmblem, MemberAvatar, TypeBadge } from './constants/band';
import { printSetlistA4, triggerDeviceNotification, parseDurationToSeconds, formatSecondsToHMS } from './utils/printSetlist';
import CalendarioTab from './components/tabs/CalendarioTab';

const DEFAULT_NOTIF_SETTINGS = {
  masterEnabled: true,
  proposal: true,
  concert: true,
  calendar: true,
  finance: true,
  gear: true
};

const NOTIF_CATEGORIES = [
  { key: 'proposal', label: 'Nuove proposte brani', desc: 'Avvisa quando viene proposto un nuovo brano' },
  { key: 'concert', label: 'Concerti', desc: 'Avvisa quando viene inserito un nuovo live' },
  { key: 'calendar', label: 'Calendario e promemoria', desc: 'Avvisa per prove, eventi e campanelline attivate' },
  { key: 'finance', label: 'Cassa Comune', desc: 'Avvisa alla registrazione di entrate o uscite' },
  { key: 'gear', label: 'Attrezzatura', desc: 'Avvisa per nuovi strumenti o materiale da noleggiare/comprare' }
];

const VIEW_FIELD_OPTIONS = [
  { key: 'duration', label: 'Durata' },
  { key: 'bpm', label: 'BPM' },
  { key: 'key', label: 'Tonalità' },
  { key: 'chords', label: 'Accordi' },
  { key: 'bass2', label: 'Basso 2' },
  { key: 'acoustic', label: 'Acustica Frise' },
  { key: 'totta', label: 'Voce Totta' },
  { key: 'fxMarco', label: 'FX Marco' },
  { key: 'fxTotta', label: 'FX Totta' },
  { key: 'fxPippo', label: 'FX Pippo' }
];

const GEAR_CATEGORIES = [
  'Microfoni',
  'Chitarre & Bassi',
  'Pedaliere & FX',
  'Sistemi IEM',
  'Aste & Supporti',
  'Cavi & Adattatori',
  'Mixer & PA',
  'Tablet & Tech',
  'Batteria & Percussioni',
  'Altro'
];

const GEAR_STATUSES = [
  'Pronto per live',
  'In sala prove',
  'Da revisionare'
];

const GEAR_AVAILABILITY = [
  'Disponibile',
  'Da noleggiare',
  'Da comprare'
];

const GEAR_PRIORITIES = [
  'Alta',
  'Media',
  'Bassa'
];

const createEmptySongForm = () => ({
  title: '',
  artist: '',
  type: 'V',
  key: '',
  chords: '',
  bpm: '',
  duration: '',
  bass2: false,
  acoustic: false,
  totta: false,
  fxMarco: '',
  fxTotta: '',
  fxPippo: '',
  link: '',
  notes: ''
});

const createEmptyProposalForm = (defaultAuthor = 'Marco') => ({
  ...createEmptySongForm(),
  proposedBy: defaultAuthor,
  status: 'Da provare'
});

const normalizeSongToForm = (song) => ({
  ...song,
  title: song.title || '',
  artist: song.artist || '',
  type: song.type ?? 'V',
  bpm: song.bpm || '',
  duration: song.duration || '',
  key: song.key || '',
  chords: song.chords || '',
  bass2: Boolean(song.bass2),
  acoustic: Boolean(song.acoustic),
  totta: Boolean(song.totta),
  fxMarco: song.fxMarco ?? song.vocalFx ?? '',
  fxTotta: song.fxTotta || '',
  fxPippo: song.fxPippo || '',
  link: song.link || song.songLink || '',
  notes: song.notes || ''
});

const createEmptyFinanceForm = () => ({
  date: new Date().toISOString().split('T')[0],
  type: 'in',
  category: 'Cachet Live',
  description: '',
  amount: '',
  notes: ''
});

const createEmptyConcertForm = (defaultSetlistId = '') => ({
  venue: '',
  date: '',
  city: 'Firenze',
  status: 'Prossimo',
  cachet: 200,
  soundcheckTime: '',
  startTime: '',
  endTime: '',
  setlistId: defaultSetlistId || '',
  lineup: BAND_MEMBERS.map(m => m.id),
  notes: ''
});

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
      if (saved && BAND_MEMBERS.some(m => m.id === saved)) return saved;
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
    if (typeof window !== 'undefined') localStorage.setItem('tt_active_member', memberId);
    setShowWelcomePicker(false);
  };

  const activeMemberObj = useMemo(
    () => BAND_MEMBERS.find(m => m.id === activeMember) || BAND_MEMBERS[0],
    [activeMember]
  );

  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabFromUrl = params.get('tab');
      const allowedTabs = ['home', 'repertorio', 'proposte', 'setlist', 'concerti', 'attrezzatura', 'calendario', 'cassa'];
      if (tabFromUrl && allowedTabs.includes(tabFromUrl)) {
        return tabFromUrl;
      }
    }
    return 'home';
  });

  const [toast, setToast] = useState(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [notifSettings, setNotifSettings] = useState(DEFAULT_NOTIF_SETTINGS);
  const [isRestoringBackup, setIsRestoringBackup] = useState(false);
  const [isClearingNotifs, setIsClearingNotifs] = useState(false);
  const [isImportingPastConcerts, setIsImportingPastConcerts] = useState(false);
  const backupFileInputRef = useRef(null);

  const [songs, setSongs] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [concerts, setConcerts] = useState([]);
  const [setlists, setSetlists] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [finances, setFinances] = useState([]);
  const [gearItems, setGearItems] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [isNotifPanelOpen, setIsNotifPanelOpen] = useState(false);
  const knownNotifIdsRef = useRef(new Set());
  const isFirstNotifLoadRef = useRef(true);

  // REPERTORIO
  const [songViewMode, setSongViewMode] = useState('list');
  const [songSearch, setSongSearch] = useState('');
  const [songFilter, setSongFilter] = useState('ALL');
  const [editingSong, setEditingSong] = useState(null);
  const [isSongModalOpen, setIsSongModalOpen] = useState(false);
  const [quickAddSong, setQuickAddSong] = useState(null);
  const [repertorioViewFields, setRepertorioViewFields] = useState([]);

  // PROPOSTE
  const [propViewMode, setPropViewMode] = useState('list');
  const [isPropModalOpen, setIsPropModalOpen] = useState(false);
  const [editingProp, setEditingProp] = useState(null);
  const [selectedPropModal, setSelectedPropModal] = useState(null);

  // SETLIST & PALCO
  const [selectedSetlistId, setSelectedSetlistId] = useState('set_191226');
  const [setlistViewMode, setSetlistViewMode] = useState('list');
  const [isEditingSetlistOrder, setIsEditingSetlistOrder] = useState(false);
  const [setlistViewFields, setSetlistViewFields] = useState([]);

  const [stageMode, setStageMode] = useState(false);
  const [stageMemberFilter, setStageMemberFilter] = useState('ALL');
  const [stageViewFields, setStageViewFields] = useState([]);
  const [isStageFieldsPickerOpen, setIsStageFieldsPickerOpen] = useState(false);

  const [isNewSetlistModalOpen, setIsNewSetlistModalOpen] = useState(false);
  const [newSetlistForm, setNewSetlistForm] = useState({ name: '', concertId: '' });

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printCols, setPrintCols] = useState({
    artist: false, key: true, chords: false, bpm: true,
    bass2: false, acoustic: false, vocalFx: false, totta: false,
  });

  // CONCERTI / LIVE
  const [concertViewMode, setConcertViewMode] = useState('grid');
  const [selectedConcertDetail, setSelectedConcertDetail] = useState(null);
  const [isConcertModalOpen, setIsConcertModalOpen] = useState(false);
  const [editingConcert, setEditingConcert] = useState(null);

  // ATTREZZATURA
  const [gearSubView, setGearSubView] = useState('checklist');
  const [gearOwnerFilter, setGearOwnerFilter] = useState('ALL');
  const [gearCategoryFilter, setGearCategoryFilter] = useState('ALL');
  const [gearMissingFilter, setGearMissingFilter] = useState('ALL');
  const [gearSearch, setGearSearch] = useState('');
  const [isGearModalOpen, setIsGearModalOpen] = useState(false);
  const [editingGear, setEditingGear] = useState(null);

  // CASSA
  const [financeYearFilter, setFinanceYearFilter] = useState('ALL');
  const [selectedFinanceDetail, setSelectedFinanceDetail] = useState(null);
  const [isFinanceModalOpen, setIsFinanceModalOpen] = useState(false);
  const [editingFinance, setEditingFinance] = useState(createEmptyFinanceForm());

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const onMessage = (event) => {
      if (event?.data?.type === 'OPEN_TAB' && event.data.tab) {
        setActiveTab(event.data.tab);
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);

  // Resetta la cache delle notifiche viste quando cambia il profilo attivo
  useEffect(() => {
    isFirstNotifLoadRef.current = true;
    knownNotifIdsRef.current = new Set();
  }, [activeMember]);

  const toggleFieldInList = (setter, fieldKey) => {
    if (!fieldKey) return;
    setter(prev => prev.includes(fieldKey) ? prev.filter(k => k !== fieldKey) : [...prev, fieldKey]);
  };

  const renderFieldSelectControl = (selectedFields, setter, optionsList, ariaLabel) => {
    return (
      <select
        aria-label={ariaLabel}
        value=""
        onChange={(e) => {
          const val = e.target.value;
          if (val === '__CLEAR__') {
            setter([]);
          } else if (val) {
            toggleFieldInList(setter, val);
          }
          e.target.value = '';
        }}
        className="bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] focus:border-[#C8A252] rounded-xl px-3 py-2 text-xs font-bold text-[#E6C77E] outline-none cursor-pointer transition max-w-[195px]"
      >
        <option value="">Campi Vista ({selectedFields.length})</option>
        {optionsList.map(opt => {
          const isActive = selectedFields.includes(opt.key);
          return (
            <option key={opt.key} value={opt.key}>
              {isActive ? `✓ ${opt.label}` : `+ ${opt.label}`}
            </option>
          );
        })}
        {selectedFields.length > 0 && (
          <option value="__CLEAR__">✕ Azzera campi</option>
        )}
      </select>
    );
  };

  const renderViewFieldBadges = (song, item, selectedFields, optionsList, compact = false) => {
    const fxMarcoVal = item?.customFx || song?.fxMarco || song?.vocalFx || '';
    const badges = [];

    selectedFields.forEach((key) => {
      if (key === 'bis' && item?.isEncore) {
        badges.push(
          <span
            key="bis"
            className={`rounded-md bg-[#3A1D24] border border-[#C94A4A] text-[#FF7B7B] font-black uppercase whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🔥 BIS
          </span>
        );
      } else if (key === 'duration' && song?.duration) {
        badges.push(
          <span
            key="duration"
            className={`rounded-md bg-[#4E7D96]/20 border border-[#4E7D96]/40 text-[#9AD0EC] font-bold whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            ⏱️ {song.duration}
          </span>
        );
      } else if (key === 'bpm' && song?.bpm) {
        badges.push(
          <span
            key="bpm"
            className={`rounded-md bg-[#182934] border border-[#4E7D96]/60 text-[#8EC0DB] font-black whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🥁 {song.bpm} BPM
          </span>
        );
      } else if (key === 'key' && song?.key) {
        badges.push(
          <span
            key="key"
            className={`rounded-md bg-[#2B2415] border border-[#C8A252]/60 text-[#E6C77E] font-black whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🎸 {song.key}
          </span>
        );
      } else if (key === 'chords' && song?.chords) {
        badges.push(
          <span
            key="chords"
            className={`rounded-md bg-[#19202B] border border-[#C8A252]/40 text-[#E6C77E] font-bold whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            Acc: {song.chords}
          </span>
        );
      } else if (key === 'bass2' && song?.bass2) {
        badges.push(
          <span
            key="bass2"
            className={`rounded-md bg-[#33566B]/35 border border-[#7BB0CC]/50 text-[#8EC0DB] font-black whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🎸 Basso 2
          </span>
        );
      } else if (key === 'acoustic' && song?.acoustic) {
        badges.push(
          <span
            key="acoustic"
            className={`rounded-md bg-[#A88234]/30 border border-[#E6C77E]/50 text-[#E6C77E] font-black whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🪕 Acustica Frise
          </span>
        );
      } else if (key === 'totta' && song?.totta) {
        badges.push(
          <span
            key="totta"
            className={`rounded-md bg-[#9E3337]/40 border border-[#C94A4A] text-[#F5F2EB] font-black whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🎤 Voce Totta
          </span>
        );
      } else if (key === 'fxMarco' && fxMarcoVal) {
        badges.push(
          <span
            key="fxMarco"
            className={`rounded-md bg-[#3A1D24] border border-[#C94A4A]/60 text-[#E88D8D] font-bold whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🎙️ {fxMarcoVal}
          </span>
        );
      } else if (key === 'fxTotta' && song?.fxTotta) {
        badges.push(
          <span
            key="fxTotta"
            className={`rounded-md bg-[#3A1D24]/80 border border-[#9E3337]/60 text-[#F0A3A3] font-bold whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🎙️ Totta: {song.fxTotta}
          </span>
        );
      } else if (key === 'fxPippo' && song?.fxPippo) {
        badges.push(
          <span
            key="fxPippo"
            className={`rounded-md bg-[#182934] border border-[#6594AD]/60 text-[#9AD0EC] font-bold whitespace-nowrap ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
          >
            🎙️ Pippo: {song.fxPippo}
          </span>
        );
      }
    });

    if (badges.length === 0) return null;
    const labelsMap = Object.fromEntries(optionsList.map(o => [o.key, o.label]));
    void labelsMap;

    return (
      <div className="flex items-center justify-end gap-1.5 flex-wrap shrink-0">
        {badges}
      </div>
    );
  };

  // CENTRO NOTIFICHE: le regole salvate da Marco si applicano a tutti i membri
  const isNotificationCategoryEnabled = (type) => {
    if (notifSettings.masterEnabled === false) return false;
    if (!type) return true;
    return notifSettings[type] !== false;
  };

  const broadcastNotification = async ({ type, title, message, targetTab = 'home' }) => {
    if (!user) return;
    if (!isNotificationCategoryEnabled(type)) return;

    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`), {
        type, title, message, targetTab,
        author: activeMember,
        createdAt: new Date().toISOString(),
        readBy: [activeMember],
        dismissedBy: []
      });

      fetch('/api/send-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          body: message,
          targetTab,
          excludeMember: activeMember,
          appId,
          collPrefix: COLL_PREFIX
        })
      }).catch((pushErr) => console.error('Push dispatch error:', pushErr));
    } catch (err) {
      console.error('Broadcast notification error:', err);
    }
  };

  const handleUpdateNotifSetting = async (key, nextValue) => {
    if (activeMember !== 'Marco') {
      showToast('Solo l’account Marco può modificare le regole notifiche della band', 'info');
      return;
    }
    const updated = { ...notifSettings, [key]: nextValue };
    setNotifSettings(updated);
    if (!user) return;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}settings`, 'notifications'),
        { ...updated, updatedBy: 'Marco', updatedAt: new Date().toISOString() },
        { merge: true }
      );
      showToast('Regole notifiche salvate per tutti i membri');
    } catch (err) {
      console.error('Save notification settings error:', err);
      showToast('Errore salvataggio preferenze notifiche', 'error');
    }
  };

  const handleExportBackup = () => {
    const backupPayload = {
      app: 'Time Twisters Hub',
      version: 1,
      exportedAt: new Date().toISOString(),
      exportedBy: activeMember,
      collections: {
        songs,
        proposals,
        concerts,
        setlists,
        calendar: calendarEvents,
        finances,
        gear: gearItems
      }
    };

    const dateTag = new Date().toISOString().split('T')[0];
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `time-twisters-backup-${dateTag}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Backup scaricato (time-twisters-backup-${dateTag}.json)`);
  };

  const handleImportBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setIsRestoringBackup(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const cols = parsed?.collections;
      if (!cols || typeof cols !== 'object') {
        throw new Error('Formato file backup non valido');
      }

      const targetCollections = ['songs', 'proposals', 'concerts', 'setlists', 'calendar', 'finances', 'gear'];
      const entries = [];
      targetCollections.forEach((colName) => {
        const items = Array.isArray(cols[colName]) ? cols[colName] : [];
        items.forEach((item) => {
          if (item && item.id) {
            const { id, ...rest } = item;
            entries.push({ colName, id: String(id), data: rest });
          }
        });
      });

      if (entries.length === 0) {
        throw new Error('Nessun elemento valido trovato nel backup');
      }

      for (let i = 0; i < entries.length; i += 400) {
        const chunk = entries.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(({ colName, id, data }) => {
          batch.set(
            doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}${colName}`, id),
            data,
            { merge: true }
          );
        });
        await batch.commit();
      }

      showToast(`Backup ripristinato con successo (${entries.length} elementi)!`);
    } catch (err) {
      console.error('Backup restore error:', err);
      showToast(err.message || 'Errore durante il ripristino del backup', 'error');
    } finally {
      setIsRestoringBackup(false);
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
        console.error('Auth error:', err);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubNotifSettings = onSnapshot(
      doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}settings`, 'notifications'),
      (snap) => {
        if (snap.exists()) {
          setNotifSettings({ ...DEFAULT_NOTIF_SETTINGS, ...snap.data() });
        }
      }
    );

    const unsubSongs = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
        setSongs(list);
      }
    );

    const unsubProposals = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (parseInt(String(a.id).replace('prop_', ''), 10) || 999) - (parseInt(String(b.id).replace('prop_', ''), 10) || 999));
        setProposals(list);
      }
    );

    const unsubConcerts = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setConcerts(list);
      }
    );

    const unsubSetlists = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`),
      (snap) => setSetlists(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );

    const unsubCalendar = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`),
      (snap) => setCalendarEvents(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );

    const unsubFinances = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}finances`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => ((a.date || '') !== (b.date || '') ? (a.date || '').localeCompare(b.date || '') : (a.seq || 0) - (b.seq || 0)));
        setFinances(list);
      }
    );

    const unsubGear = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const ownerCmp = (a.owner || '').localeCompare(b.owner || '');
          if (ownerCmp !== 0) return ownerCmp;
          return (a.name || '').localeCompare(b.name || '');
        });
        setGearItems(list);
      }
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
            const isDismissedForMe = Array.isArray(n.dismissedBy) && n.dismissedBy.includes(activeMember);
            if (!knownNotifIdsRef.current.has(n.id)) {
              knownNotifIdsRef.current.add(n.id);
              if (!isDismissedForMe && isNotificationCategoryEnabled(n.type)) {
                showToast(`🔔 ${n.title}: ${n.message}`, 'info');
                triggerDeviceNotification(`Time Twisters — ${n.title}`, n.message);
              }
            }
          });
        }
        setNotifications(list);
      }
    );

    return () => {
      unsubNotifSettings();
      unsubSongs(); unsubProposals(); unsubConcerts(); unsubSetlists();
      unsubCalendar(); unsubFinances(); unsubGear(); unsubNotifications();
    };
  }, [user, notifSettings, activeMember]);

  // Notifiche visibili solo per activeMember (esclude quelle nascoste da activeMember)
  const visibleNotifications = useMemo(
    () => notifications.filter(n => {
      if (!isNotificationCategoryEnabled(n.type)) return false;
      const dismissedBy = Array.isArray(n.dismissedBy) ? n.dismissedBy : [];
      return !dismissedBy.includes(activeMember);
    }),
    [notifications, notifSettings, activeMember]
  );

  const unreadNotifsCount = useMemo(
    () => visibleNotifications.filter(n => !(n.readBy || []).includes(activeMember)).length,
    [visibleNotifications, activeMember]
  );

  const markNotificationAsRead = async (notif) => {
    if (!user) return;
    const readBy = notif.readBy || [];
    if (readBy.includes(activeMember)) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`, notif.id), {
      readBy: arrayUnion(activeMember)
    });
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    const unread = visibleNotifications.filter(n => !(n.readBy || []).includes(activeMember));
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    unread.forEach(n => {
      batch.update(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`, n.id), {
        readBy: arrayUnion(activeMember)
      });
    });
    await batch.commit();
    showToast('Tutte le notifiche segnate come lette');
  };

  // Cancella / nasconde le notifiche SOLO per l'utente attivo (activeMember)
  const handleClearAllNotifications = async () => {
    if (!user || isClearingNotifs || visibleNotifications.length === 0) return;
    setIsClearingNotifs(true);
    try {
      for (let i = 0; i < visibleNotifications.length; i += 400) {
        const chunk = visibleNotifications.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach(n => {
          knownNotifIdsRef.current.add(n.id);
          batch.update(
            doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}notifications`, n.id),
            {
              dismissedBy: arrayUnion(activeMember),
              readBy: arrayUnion(activeMember)
            }
          );
        });
        await batch.commit();
      }
      showToast(`Notifiche nascoste per ${activeMember} (restano visibili agli altri membri)`, 'info');
    } catch (err) {
      console.error('Clear notifications error:', err);
      showToast('Errore durante la cancellazione delle notifiche', 'error');
    } finally {
      setIsClearingNotifs(false);
    }
  };

  // REPERTORIO
  const filteredSongs = useMemo(() => {
    return songs.filter(s => {
      const q = songSearch.toLowerCase();
      const songLink = s.link || s.songLink || '';
      const matchSearch =
        (s.title || '').toLowerCase().includes(q) ||
        (s.artist || '').toLowerCase().includes(q) ||
        (s.key && s.key.toLowerCase().includes(q)) ||
        (s.chords && s.chords.toLowerCase().includes(q)) ||
        (s.duration && s.duration.toLowerCase().includes(q)) ||
        (s.fxMarco && s.fxMarco.toLowerCase().includes(q)) ||
        (s.fxTotta && s.fxTotta.toLowerCase().includes(q)) ||
        (s.fxPippo && s.fxPippo.toLowerCase().includes(q)) ||
        (s.vocalFx && s.vocalFx.toLowerCase().includes(q)) ||
        (songLink && songLink.toLowerCase().includes(q)) ||
        (s.notes && s.notes.toLowerCase().includes(q));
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
    setEditingSong(createEmptySongForm());
    setIsSongModalOpen(true);
  };

  const openEditSongModal = (song) => {
    setEditingSong(normalizeSongToForm(song));
    setIsSongModalOpen(true);
  };

  const buildSongPayload = (form) => {
    const cleanLink = (form.link || '').trim();
    return {
      title: (form.title || '').trim(),
      artist: (form.artist || '').trim(),
      type: form.type ?? 'V',
      key: (form.key || '').trim(),
      chords: (form.chords || '').trim(),
      bpm: form.bpm !== '' && form.bpm !== null && form.bpm !== undefined ? Number(form.bpm) : null,
      duration: (form.duration || '').trim(),
      bass2: Boolean(form.bass2),
      acoustic: Boolean(form.acoustic),
      totta: Boolean(form.totta),
      fxMarco: (form.fxMarco || '').trim(),
      fxTotta: (form.fxTotta || '').trim(),
      fxPippo: (form.fxPippo || '').trim(),
      vocalFx: (form.fxMarco || '').trim(),
      link: cleanLink,
      notes: (form.notes || '').trim()
    };
  };

  const handleSaveSong = async (e) => {
    e.preventDefault();
    if (!user || !editingSong?.title?.trim()) return;
    const payload = buildSongPayload(editingSong);
    if (editingSong.id) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`, editingSong.id), payload);
      showToast(`Brano "${payload.title}" aggiornato!`);
    } else {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`), payload);
      showToast(`Brano "${payload.title}" aggiunto al repertorio!`);
    }
    setIsSongModalOpen(false);
    setEditingSong(null);
  };

  const handleDeleteSong = async (song) => {
    if (!user || !song?.id) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`, song.id));
    if (editingSong?.id === song.id) {
      setIsSongModalOpen(false);
      setEditingSong(null);
    }
    showToast(`"${song.title}" eliminato definitivamente dal repertorio`, 'info');
  };

  const handleAddSongToSetlist = async (song, targetSetlistId) => {
    if (!user) return;
    const sl = setlists.find(x => x.id === targetSetlistId);
    if (!sl) return;
    const updatedItems = [...(sl.items || []), { songId: song.id, isEncore: false, stageNote: '' }];
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, sl.id), { items: updatedItems });
    setQuickAddSong(null);
    showToast(`"${song.title}" aggiunta a ${sl.name}!`);
  };

  // PROPOSTE
  const openNewPropModal = () => {
    setEditingProp(createEmptyProposalForm(activeMember));
    setIsPropModalOpen(true);
  };

  const openEditPropModal = (prop) => {
    setEditingProp({
      ...normalizeSongToForm(prop),
      proposedBy: prop.proposedBy || activeMember,
      status: prop.status || 'Da provare',
      votes: prop.votes || {}
    });
    setIsPropModalOpen(true);
  };

  const handleSaveProposal = async (e) => {
    e.preventDefault();
    if (!user || !editingProp?.title?.trim()) return;

    const songFields = buildSongPayload(editingProp);
    const propPayload = {
      ...songFields,
      proposedBy: editingProp.proposedBy || activeMember,
      status: editingProp.status || 'Da provare'
    };

    if (editingProp.id) {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, editingProp.id),
        propPayload
      );
      if (selectedPropModal?.id === editingProp.id) {
        setSelectedPropModal({ ...selectedPropModal, ...propPayload });
      }
      showToast(`Proposta "${propPayload.title}" aggiornata!`);
    } else {
      await addDoc(
        collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`),
        {
          ...propPayload,
          votes: { [activeMember]: 'yes' }
        }
      );
      await broadcastNotification({
        type: 'proposal',
        title: 'Nuova proposta brano',
        message: `${activeMember} ha proposto "${propPayload.title}"${propPayload.artist ? ` (${propPayload.artist})` : ''}.`,
        targetTab: 'proposte'
      });
      showToast('Proposta inserita!');
    }

    setIsPropModalOpen(false);
    setEditingProp(null);
  };

  const handleVoteProposal = async (prop, voteVal) => {
    if (!user) return;
    const currentVotes = { ...(prop.votes || {}) };
    if (currentVotes[activeMember] === voteVal) delete currentVotes[activeMember];
    else currentVotes[activeMember] = voteVal;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, prop.id), { votes: currentVotes });
    if (selectedPropModal?.id === prop.id) setSelectedPropModal({ ...prop, votes: currentVotes });
  };

  const handlePromoteProposal = async (prop) => {
    if (!user || !prop?.id) return;
    const songFields = buildSongPayload(prop);
    const authorLabel = prop.proposedBy || 'Band';
    const noteWithOrigin = songFields.notes
      ? `${songFields.notes} (Promossa da proposta di ${authorLabel})`
      : `Promossa dalle proposte (proposta da ${authorLabel})`;

    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}songs`), {
      ...songFields,
      notes: noteWithOrigin
    });

    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, prop.id));
    if (selectedPropModal?.id === prop.id) setSelectedPropModal(null);
    showToast(`"${songFields.title}" promossa in Repertorio e rimossa dalle Nuove proposte!`);
  };

  const handleDeleteProposal = async (prop) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}proposals`, prop.id));
    if (selectedPropModal?.id === prop.id) setSelectedPropModal(null);
    showToast(`Proposta "${prop.title}" eliminata`, 'info');
  };

  // SETLIST & PALCO
  const activeSetlist = useMemo(
    () => setlists.find(s => s.id === selectedSetlistId) || setlists.find(s => s.id === 'set_191226') || setlists[0] || null,
    [setlists, selectedSetlistId]
  );

  const linkedConcertForActiveSetlist = useMemo(
    () => (activeSetlist?.concertId ? concerts.find(c => c.id === activeSetlist.concertId) || null : null),
    [activeSetlist, concerts]
  );

  const handleLinkSetlistToConcert = async (setlistId, concertId) => {
    if (!user || !setlistId) return;
    const cleanConcertId = concertId || '';
    await updateDoc(
      doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, setlistId),
      { concertId: cleanConcertId }
    );
    if (cleanConcertId) {
      const c = concerts.find(x => x.id === cleanConcertId);
      showToast(`Scaletta collegata al concerto "${c?.venue || 'selezionato'}"!`);
    } else {
      showToast('Collegamento al concerto rimosso', 'info');
    }
  };

  const activeSetlistTotalDuration = useMemo(() => {
    if (!activeSetlist?.items?.length) return '00:00:00';
    const totalSec = activeSetlist.items.reduce((acc, item) => {
      const song = songs.find(s => s.id === item.songId);
      return acc + parseDurationToSeconds(song?.duration);
    }, 0);
    return formatSecondsToHMS(totalSec);
  }, [activeSetlist, songs]);

  const moveSetlistItem = async (index, direction) => {
    if (!user || !activeSetlist) return;
    const items = [...activeSetlist.items];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    [items[index], items[targetIdx]] = [items[targetIdx], items[index]];
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, activeSetlist.id), { items });
  };

  const toggleSetlistItemEncore = async (index) => {
    if (!user || !activeSetlist) return;
    const items = [...(activeSetlist.items || [])];
    const target = items[index];
    if (!target) return;
    const nextVal = !Boolean(target.isEncore);
    items[index] = { ...target, isEncore: nextVal };
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, activeSetlist.id), { items });
    showToast(nextVal ? 'Brano impostato come BIS' : 'BIS rimosso dal brano', 'info');
  };

  const removeSetlistItem = async (index) => {
    if (!user || !activeSetlist) return;
    const items = activeSetlist.items.filter((_, idx) => idx !== index);
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, activeSetlist.id), { items });
    showToast('Elemento rimosso dalla scaletta', 'info');
  };

  const handleCreateSetlist = async (e) => {
    e.preventDefault();
    if (!user || !newSetlistForm.name.trim()) return;
    const ref = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`), {
      name: newSetlistForm.name.trim(),
      concertId: newSetlistForm.concertId || '',
      items: []
    });
    setSelectedSetlistId(ref.id);
    setIsNewSetlistModalOpen(false);
    setNewSetlistForm({ name: '', concertId: '' });
    showToast('Nuova scaletta creata!');
  };

  // CONCERTI / LIVE (condiviso con Calendario)
  const openNewConcertModal = (presetDate = '') => {
    const base = createEmptyConcertForm(setlists[0]?.id || '');
    setEditingConcert({
      ...base,
      date: presetDate || ''
    });
    setIsConcertModalOpen(true);
  };

  const openEditConcertModal = (concert) => {
    const linked = setlists.find(s => s.concertId === concert.id);
    setEditingConcert({
      ...concert,
      venue: concert.venue || '',
      date: concert.date || '',
      city: concert.city || '',
      status: concert.status || 'Prossimo',
      cachet: concert.cachet ?? 200,
      soundcheckTime: concert.soundcheckTime || '',
      startTime: concert.startTime || '',
      endTime: concert.endTime || '',
      setlistId: concert.setlistId || linked?.id || '',
      lineup: Array.isArray(concert.lineup) ? concert.lineup : BAND_MEMBERS.map(m => m.id),
      notes: concert.notes || ''
    });
    setIsConcertModalOpen(true);
  };

  const handleSaveConcert = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!user || !editingConcert?.venue?.trim() || !editingConcert?.date) return;

    const selectedSetlistIdForConcert = editingConcert.setlistId || '';
    const payload = {
      venue: editingConcert.venue.trim(),
      date: editingConcert.date,
      city: (editingConcert.city || '').trim(),
      status: editingConcert.status || 'Prossimo',
      cachet: Number(editingConcert.cachet) || 0,
      soundcheckTime: editingConcert.soundcheckTime || '',
      startTime: editingConcert.startTime || '',
      endTime: editingConcert.endTime || '',
      setlistId: selectedSetlistIdForConcert,
      lineup: Array.isArray(editingConcert.lineup) ? editingConcert.lineup : BAND_MEMBERS.map(m => m.id),
      notes: editingConcert.notes || ''
    };

    let concertId = editingConcert.id;

    if (editingConcert.id) {
      const oldConcert = concerts.find(c => c.id === editingConcert.id);
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`, editingConcert.id),
        payload
      );

      const linkedCal = calendarEvents.find(
        ev => ev.type === 'C' && (
          ev.concertId === editingConcert.id ||
          (oldConcert && ev.date === oldConcert.date && (ev.venue === oldConcert.venue || ev.title === `Concerto ${oldConcert.venue}`))
        )
      );

      const calPayload = {
        concertId: editingConcert.id,
        date: payload.date,
        type: 'C',
        title: `Concerto ${payload.venue}`,
        venue: payload.venue,
        city: payload.city,
        status: payload.status,
        soundcheckTime: payload.soundcheckTime,
        startTime: payload.startTime,
        endTime: payload.endTime,
        setlistId: selectedSetlistIdForConcert,
        notes: payload.notes
      };

      if (linkedCal) {
        await updateDoc(
          doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, linkedCal.id),
          calPayload
        );
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
          ...calPayload,
          unavailable: BAND_MEMBERS.map(m => m.id).filter(id => !payload.lineup.includes(id)),
          notifyEnabled: true
        });
      }

      if (selectedConcertDetail?.id === editingConcert.id) {
        setSelectedConcertDetail({ id: editingConcert.id, ...payload });
      }
      showToast(`Concerto "${payload.venue}" aggiornato su Live e Calendario!`);
    } else {
      const createdRef = await addDoc(
        collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`),
        payload
      );
      concertId = createdRef.id;

      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
        concertId: createdRef.id,
        date: payload.date,
        type: 'C',
        title: `Concerto ${payload.venue}`,
        venue: payload.venue,
        city: payload.city,
        status: payload.status,
        soundcheckTime: payload.soundcheckTime,
        startTime: payload.startTime,
        endTime: payload.endTime,
        setlistId: selectedSetlistIdForConcert,
        unavailable: BAND_MEMBERS.map(m => m.id).filter(id => !payload.lineup.includes(id)),
        notes: payload.notes,
        notifyEnabled: true
      });

      const timeInfo = [
        payload.soundcheckTime ? `SC ${payload.soundcheckTime}` : '',
        payload.startTime ? `Inizio ${payload.startTime}` : '',
        payload.endTime ? `Fine ${payload.endTime}` : ''
      ].filter(Boolean).join(' • ');

      await broadcastNotification({
        type: 'concert',
        title: `Nuovo Concerto: ${payload.venue}`,
        message: `${new Date(`${payload.date}T12:00:00`).toLocaleDateString('it-IT')}${payload.city ? ` (${payload.city})` : ''}${timeInfo ? ` — ${timeInfo}` : ''}.`,
        targetTab: 'concerti'
      });
      showToast('Concerto inserito e sincronizzato su Live e Calendario!');
    }

    if (selectedSetlistIdForConcert && concertId) {
      const targetSl = setlists.find(s => s.id === selectedSetlistIdForConcert);
      if (targetSl && targetSl.concertId !== concertId) {
        await updateDoc(
          doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, targetSl.id),
          { concertId }
        );
      }
    }

    setIsConcertModalOpen(false);
    setEditingConcert(null);
  };

  const handleDeleteConcert = async (concert) => {
    if (!user || !concert?.id) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`, concert.id));

    const linkedCal = calendarEvents.find(
      ev => ev.type === 'C' && (
        ev.concertId === concert.id ||
        (ev.date === concert.date && (ev.venue === concert.venue || ev.title === `Concerto ${concert.venue}`))
      )
    );
    if (linkedCal) {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, linkedCal.id));
    }

    if (selectedConcertDetail?.id === concert.id) {
      setSelectedConcertDetail(null);
    }
    showToast(`Concerto "${concert.venue}" eliminato`, 'info');
  };

  // Sincronizza / importa i concerti esistenti nel Calendario senza duplicati
  const handleSyncPastConcertsToCalendar = async () => {
    if (!user || isImportingPastConcerts) return;
    setIsImportingPastConcerts(true);
    try {
      const candidates = concerts.filter(c => c.date);
      if (candidates.length === 0) {
        showToast('Nessun concerto con data da importare nel calendario.', 'info');
        return;
      }

      const toAdd = candidates.filter((concert) => {
        const alreadyInCalendar = calendarEvents.some(
          ev => ev.type === 'C' && (
            (concert.id && ev.concertId === concert.id) ||
            (ev.date === concert.date && (
              (concert.venue && ev.venue === concert.venue) ||
              (concert.venue && ev.title === `Concerto ${concert.venue}`)
            ))
          )
        );
        return !alreadyInCalendar;
      });

      if (toAdd.length === 0) {
        showToast('Tutti i concerti sono già presenti nel Calendario!', 'info');
        return;
      }

      for (let i = 0; i < toAdd.length; i += 400) {
        const chunk = toAdd.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach((concert) => {
          const calRef = doc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`));
          const lineup = Array.isArray(concert.lineup) ? concert.lineup : BAND_MEMBERS.map(m => m.id);
          batch.set(calRef, {
            concertId: concert.id,
            date: concert.date,
            type: 'C',
            title: `Concerto ${concert.venue || 'Live'}`,
            venue: concert.venue || 'Live',
            city: concert.city || '',
            status: concert.status || 'Effettuato',
            soundcheckTime: concert.soundcheckTime || '',
            startTime: concert.startTime || '',
            endTime: concert.endTime || '',
            setlistId: concert.setlistId || '',
            unavailable: BAND_MEMBERS.map(m => m.id).filter(id => !lineup.includes(id)),
            notes: concert.notes || '',
            notifyEnabled: false
          });
        });
        await batch.commit();
      }

      showToast(`Importati ${toAdd.length} concerti nel Calendario!`);
    } catch (err) {
      console.error('Sync concerts to calendar error:', err);
      showToast('Errore durante l’importazione dei concerti nel calendario', 'error');
    } finally {
      setIsImportingPastConcerts(false);
    }
  };

  // ATTREZZATURA
  const gearSummary = useMemo(() => {
    const available = gearItems.filter(i => (i.availability || 'Disponibile') === 'Disponibile');
    const missing = gearItems.filter(i => i.availability === 'Da noleggiare' || i.availability === 'Da comprare');
    const toRent = missing.filter(i => i.availability === 'Da noleggiare');
    const toBuy = missing.filter(i => i.availability === 'Da comprare');
    const checklist = gearItems.filter(i => Boolean(i.bringToLive));
    const packedCount = checklist.filter(i => Boolean(i.packedForLive)).length;
    const totalPieces = available.reduce((acc, item) => acc + (Number(item.quantity) || 1), 0);
    const livePieces = checklist.reduce((acc, item) => acc + (Number(item.quantity) || 1), 0);
    const estimatedMissingCost = missing.reduce((acc, item) => acc + (Number(item.estimatedCost) || 0), 0);

    return {
      available,
      missing,
      toRent,
      toBuy,
      checklist,
      packedCount,
      totalPieces,
      livePieces,
      estimatedMissingCost
    };
  }, [gearItems]);

  const checklistFilteredGear = useMemo(() => {
    return gearSummary.checklist.filter(item => {
      if (gearOwnerFilter !== 'ALL' && item.owner !== gearOwnerFilter) return false;
      return true;
    });
  }, [gearSummary.checklist, gearOwnerFilter]);

  const missingFilteredGear = useMemo(() => {
    return gearSummary.missing.filter(item => {
      if (gearMissingFilter !== 'ALL' && item.availability !== gearMissingFilter) return false;
      return true;
    });
  }, [gearSummary.missing, gearMissingFilter]);

  const inventoryFilteredGear = useMemo(() => {
    return gearItems.filter(item => {
      if (gearOwnerFilter !== 'ALL' && item.owner !== gearOwnerFilter) return false;
      if (gearCategoryFilter !== 'ALL' && item.category !== gearCategoryFilter) return false;
      if (gearSearch.trim()) {
        const q = gearSearch.toLowerCase();
        const match =
          (item.name || '').toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q) ||
          (item.owner || '').toLowerCase().includes(q) ||
          (item.notes || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [gearItems, gearOwnerFilter, gearCategoryFilter, gearSearch]);

  const openNewGearModal = (defaults = {}) => {
    setEditingGear({
      name: '',
      category: 'Microfoni',
      owner: gearOwnerFilter !== 'ALL' ? gearOwnerFilter : 'BAND',
      quantity: 1,
      availability: defaults.availability || 'Disponibile',
      priority: defaults.priority || 'Media',
      estimatedCost: '',
      status: 'Pronto per live',
      bringToLive: defaults.bringToLive !== undefined ? defaults.bringToLive : true,
      packedForLive: false,
      notes: ''
    });
    setIsGearModalOpen(true);
  };

  const openEditGearModal = (item) => {
    setEditingGear({
      ...item,
      name: item.name || '',
      category: item.category || 'Altro',
      owner: item.owner || 'BAND',
      quantity: item.quantity || 1,
      availability: item.availability || 'Disponibile',
      priority: item.priority || 'Media',
      estimatedCost: item.estimatedCost ?? '',
      status: item.status || 'Pronto per live',
      bringToLive: Boolean(item.bringToLive),
      packedForLive: Boolean(item.packedForLive),
      notes: item.notes || ''
    });
    setIsGearModalOpen(true);
  };

  const handleSaveGear = async (e) => {
    e.preventDefault();
    if (!user || !editingGear?.name?.trim()) return;

    const availability = editingGear.availability || 'Disponibile';
    const payload = {
      name: editingGear.name.trim(),
      category: editingGear.category || 'Altro',
      owner: editingGear.owner || 'BAND',
      quantity: Math.max(1, Number(editingGear.quantity) || 1),
      availability,
      priority: availability === 'Disponibile' ? '' : (editingGear.priority || 'Media'),
      estimatedCost: editingGear.estimatedCost !== '' && editingGear.estimatedCost !== null
        ? Number(editingGear.estimatedCost)
        : null,
      status: editingGear.status || 'Pronto per live',
      bringToLive: Boolean(editingGear.bringToLive),
      packedForLive: Boolean(editingGear.packedForLive),
      notes: (editingGear.notes || '').trim(),
      updatedBy: activeMember,
      updatedAt: new Date().toISOString()
    };

    if (editingGear.id) {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`, editingGear.id),
        payload
      );
      showToast(`"${payload.name}" aggiornato!`);
    } else {
      await addDoc(
        collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`),
        payload
      );
      const ownerLabel = payload.owner === 'BAND' ? 'Band' : payload.owner;
      const actionLabel = availability === 'Disponibile' ? 'aggiunto' : `segnalato (${availability})`;
      await broadcastNotification({
        type: 'gear',
        title: `Attrezzatura (${ownerLabel})`,
        message: `${activeMember} ha ${actionLabel} "${payload.name}"${payload.quantity > 1 ? ` (x${payload.quantity})` : ''}.`,
        targetTab: 'attrezzatura'
      });
      showToast(`"${payload.name}" salvato!`);
    }

    setIsGearModalOpen(false);
    setEditingGear(null);
  };

  const handleToggleGearLive = async (item) => {
    if (!user) return;
    await updateDoc(
      doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`, item.id),
      { bringToLive: !item.bringToLive }
    );
  };

  const handleToggleGearPacked = async (item) => {
    if (!user) return;
    await updateDoc(
      doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`, item.id),
      { packedForLive: !item.packedForLive }
    );
  };

  const handleResetAllPacked = async () => {
    if (!user) return;
    const packed = gearItems.filter(i => i.packedForLive);
    if (packed.length === 0) return;
    const batch = writeBatch(db);
    packed.forEach(item => {
      batch.update(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`, item.id), {
        packedForLive: false
      });
    });
    await batch.commit();
    showToast('Spunte Checklist Live azzerate per il prossimo concerto!', 'info');
  };

  const handleMarkGearAcquired = async (item) => {
    if (!user) return;
    await updateDoc(
      doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`, item.id),
      {
        availability: 'Disponibile',
        status: 'Pronto per live',
        bringToLive: true,
        priority: ''
      }
    );
    showToast(`"${item.name}" spostato tra gli oggetti disponibili!`);
  };

  const handleDeleteGear = async (item) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}gear`, item.id));
    showToast(`"${item.name}" rimosso dall'attrezzatura`, 'info');
  };

  // CALENDARIO HANDLERS
  const toggleMyUnavailability = async (dateStr) => {
    if (!user) return;
    const existing = calendarEvents.find(ev => ev.date === dateStr);
    if (existing) {
      const unav = existing.unavailable || [];
      const nextUnav = unav.includes(activeMember) ? unav.filter(m => m !== activeMember) : [...unav, activeMember];
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, existing.id), { unavailable: nextUnav });
    } else {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
        date: dateStr, type: 'X', title: 'Indisponibilità (X)', unavailable: [activeMember], notes: '', notifyEnabled: false
      });
    }
    showToast(`Disponibilità aggiornata per ${activeMember} (${dateStr})`);
  };

  const handleToggleEventBell = async (dateStr, existingEvent, dayEventForm, setDayEventForm) => {
    if (!user) return;
    const formattedDate = new Date(`${dateStr}T12:00:00`).toLocaleDateString('it-IT', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });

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
        showToast(`Campanellina attivata per il ${formattedDate}`);
      } else {
        showToast(`Notifica disattivata per il ${formattedDate}`, 'info');
      }
    } else {
      const defaultTitle = dayEventForm.title.trim() || 'Promemoria Time Twisters';
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
        date: dateStr, type: dayEventForm.type || 'P', title: defaultTitle,
        unavailable: [], notes: dayEventForm.notes || '', notifyEnabled: true
      });
      setDayEventForm(f => ({ ...f, notifyEnabled: true }));
      await broadcastNotification({
        type: 'calendar',
        title: `🔔 Promemoria Calendario (${formattedDate})`,
        message: `${activeMember} ha attivato la notifica per "${defaultTitle}".`,
        targetTab: 'calendario'
      });
      showToast(`Campanellina attivata per il ${formattedDate}`);
    }
  };

  const handleSaveDayEvent = async ({ selectedDayStr, existing, dayEventForm }) => {
    if (dayEventForm.type === 'C') {
      const concertVenue = (dayEventForm.venue || dayEventForm.title || '').trim() || 'Concerto Live';
      const concertPayload = {
        id: existing?.concertId || undefined,
        venue: concertVenue,
        date: selectedDayStr,
        city: dayEventForm.city || 'Firenze',
        status: dayEventForm.status || 'Prossimo',
        cachet: 200,
        soundcheckTime: dayEventForm.soundcheckTime || '',
        startTime: dayEventForm.startTime || '',
        endTime: dayEventForm.endTime || '',
        setlistId: dayEventForm.setlistId || '',
        lineup: BAND_MEMBERS.map(m => m.id),
        notes: dayEventForm.notes || ''
      };

      let linkedConcertId = existing?.concertId || '';

      if (linkedConcertId) {
        const { id: _ignoreId, ...updateData } = concertPayload;
        await updateDoc(
          doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`, linkedConcertId),
          updateData
        );
      } else {
        const { id: _ignoreId, ...createData } = concertPayload;
        const createdConcertRef = await addDoc(
          collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}concerts`),
          createData
        );
        linkedConcertId = createdConcertRef.id;
      }

      if (dayEventForm.setlistId && linkedConcertId) {
        await updateDoc(
          doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}setlists`, dayEventForm.setlistId),
          { concertId: linkedConcertId }
        );
      }

      const calConcertPayload = {
        concertId: linkedConcertId,
        date: selectedDayStr,
        type: 'C',
        title: `Concerto ${concertVenue}`,
        venue: concertVenue,
        city: concertPayload.city,
        status: concertPayload.status,
        soundcheckTime: concertPayload.soundcheckTime,
        startTime: concertPayload.startTime,
        endTime: concertPayload.endTime,
        setlistId: concertPayload.setlistId,
        notes: concertPayload.notes,
        notifyEnabled: Boolean(dayEventForm.notifyEnabled)
      };

      if (existing) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, existing.id), calConcertPayload);
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
          unavailable: [],
          ...calConcertPayload
        });
      }

      const formattedDate = new Date(`${selectedDayStr}T12:00:00`).toLocaleDateString('it-IT', {
        day: '2-digit', month: '2-digit', year: 'numeric'
      });
      if (dayEventForm.notifyEnabled) {
        await broadcastNotification({
          type: 'concert',
          title: `🎸 Concerto in Calendario (${formattedDate})`,
          message: `${activeMember}: ${concertVenue}${concertPayload.city ? ` (${concertPayload.city})` : ''}${concertPayload.startTime ? ` — inizio ${concertPayload.startTime}` : ''}.`,
          targetTab: 'concerti'
        });
      }
      showToast(`Concerto "${concertVenue}" salvato su Calendario e Live!`);
      return;
    }

    const defaultTitle =
      dayEventForm.type === 'P' ? 'Prova Time Twisters'
      : 'Indisponibilità (X)';
    const finalTitle = dayEventForm.title.trim() || defaultTitle;
    const formattedDate = new Date(`${selectedDayStr}T12:00:00`).toLocaleDateString('it-IT', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });

    const eventPayload = {
      type: dayEventForm.type,
      title: finalTitle,
      startTime: dayEventForm.startTime || '',
      endTime: dayEventForm.endTime || '',
      rehearsalRoom: dayEventForm.type === 'P' ? (dayEventForm.rehearsalRoom || '') : '',
      notes: dayEventForm.notes || '',
      notifyEnabled: Boolean(dayEventForm.notifyEnabled)
    };

    if (existing) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, existing.id), eventPayload);
    } else {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`), {
        date: selectedDayStr, unavailable: [], ...eventPayload
      });
    }

    if (dayEventForm.notifyEnabled) {
      const extraDetails =
        dayEventForm.type === 'P'
          ? [dayEventForm.startTime ? `ore ${dayEventForm.startTime}` : '', dayEventForm.rehearsalRoom ? `c/o ${dayEventForm.rehearsalRoom}` : ''].filter(Boolean).join(' ')
          : '';
      await broadcastNotification({
        type: 'calendar',
        title: `🔔 Evento in Calendario (${formattedDate})`,
        message: `${activeMember}: "${finalTitle}"${extraDetails ? ` — ${extraDetails}` : ''}.`,
        targetTab: 'calendario'
      });
    }
    showToast(`Evento salvato per il ${formattedDate}`);
  };

  const handleDeleteDayEvent = async (evId) => {
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}calendar`, evId));
    showToast('Evento rimosso dal calendario', 'info');
  };

  // CASSA COMUNE
  const financeStats = useMemo(() => {
    const filtered = financeYearFilter === 'ALL'
      ? finances
      : finances.filter(f => String(f.year) === String(financeYearFilter));
    const totalIn = filtered.filter(f => f.type === 'in').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    const totalOut = filtered.filter(f => f.type === 'out').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    const balance = totalIn - totalOut;
    const allIn = finances.filter(f => f.type === 'in').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    const allOut = finances.filter(f => f.type === 'out').reduce((acc, f) => acc + Number(f.amount || 0), 0);
    return { filtered, totalIn, totalOut, balance, overallBalance: allIn - allOut };
  }, [finances, financeYearFilter]);

  const openNewFinanceModal = () => {
    setEditingFinance(createEmptyFinanceForm());
    setIsFinanceModalOpen(true);
  };

  const openEditFinanceModal = (item) => {
    setEditingFinance({
      id: item.id,
      seq: item.seq,
      date: item.date || new Date().toISOString().split('T')[0],
      type: item.type || 'in',
      category: item.category || (item.type === 'out' ? 'Noleggio' : 'Cachet Live'),
      description: item.description || '',
      amount: item.amount ?? '',
      notes: item.notes || ''
    });
    setIsFinanceModalOpen(true);
  };

  const handleSaveFinance = async (e) => {
    e.preventDefault();
    if (!user || !editingFinance?.description?.trim() || editingFinance.amount === '' || editingFinance.amount === null) return;

    const amountNum = Number(editingFinance.amount);
    const year = new Date(`${editingFinance.date}T12:00:00`).getFullYear();
    const isIncome = editingFinance.type === 'in';
    const cleanDescription = editingFinance.description.trim();
    const cleanNotes = (editingFinance.notes || '').trim();

    if (editingFinance.id) {
      const updatedFields = {
        date: editingFinance.date,
        type: editingFinance.type,
        category: editingFinance.category || (isIncome ? 'Cachet Live' : 'Noleggio'),
        description: cleanDescription,
        amount: amountNum,
        year,
        notes: cleanNotes
      };
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}finances`, editingFinance.id),
        updatedFields
      );
      if (selectedFinanceDetail?.id === editingFinance.id) {
        setSelectedFinanceDetail({ ...selectedFinanceDetail, ...updatedFields });
      }
      showToast(`Movimento "${cleanDescription}" aggiornato!`);
    } else {
      const nextBalance = financeStats.overallBalance + (isIncome ? amountNum : -amountNum);

      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}finances`), {
        date: editingFinance.date,
        type: editingFinance.type,
        category: editingFinance.category || (isIncome ? 'Cachet Live' : 'Noleggio'),
        description: cleanDescription,
        notes: cleanNotes,
        seq: finances.length + 1,
        year,
        amount: amountNum
      });

      const formattedAmount = amountNum.toLocaleString('it-IT', { minimumFractionDigits: 2 });
      const formattedBalance = nextBalance.toLocaleString('it-IT', { minimumFractionDigits: 2 });
      const notifTitle = isIncome
        ? `💰 Nuova Entrata in Cassa (+€ ${formattedAmount})`
        : `💸 Nuova Uscita in Cassa (-€ ${formattedAmount})`;
      const notifMsg = `${activeMember} ha registrato "${cleanDescription}". Nuovo saldo cassa: € ${formattedBalance}.`;

      await broadcastNotification({ type: 'finance', title: notifTitle, message: notifMsg, targetTab: 'cassa' });
      if (isNotificationCategoryEnabled('finance')) {
        triggerDeviceNotification(`Time Twisters — ${notifTitle}`, notifMsg);
      }
      showToast('Movimento registrato!');
    }

    setIsFinanceModalOpen(false);
    setEditingFinance(createEmptyFinanceForm());
  };

  const handleDeleteFinance = async (id) => {
    if (!user || !id) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', `${COLL_PREFIX}finances`, id));
    if (selectedFinanceDetail?.id === id) {
      setSelectedFinanceDetail(null);
    }
    showToast('Movimento eliminato', 'info');
  };

  // LIVE STAGE FULLSCREEN
  if (stageMode && activeSetlist) {
    return (
      <div className="fixed inset-0 z-50 bg-[#08090C] text-[#F5F2EB] flex flex-col overflow-hidden select-none">
        <div className="bg-[#0E1218] border-b-2 border-[#C94A4A] px-4 py-3 flex flex-wrap items-center justify-between gap-3 relative">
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
                stageMemberFilter === 'ALL' ? 'bg-[#C8A252] text-[#08090C]' : 'bg-[#19202B] text-[#D4D8DF]'
              }`}
            >
              Vista Completa
            </button>
            {BAND_MEMBERS.map(m => (
              <button
                key={m.id}
                onClick={() => setStageMemberFilter(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${
                  stageMemberFilter === m.id ? `${m.color} text-white ring-2 ring-[#F5F2EB]` : 'bg-[#13171F] text-[#9BA3B0]'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => setIsStageFieldsPickerOpen(v => !v)}
              className="bg-[#19202B] hover:bg-[#232C3B] text-[#E6C77E] px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 border border-[#2E3849]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#C8A252]" />
              <span>Campi Vista ({stageViewFields.length})</span>
            </button>

            <button
              onClick={() => setStageMode(false)}
              className="bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] px-4 py-2 rounded-xl font-bold flex items-center gap-2 border border-[#2E3849]"
            >
              <Minimize2 className="w-5 h-5 text-[#C94A4A]" />
              <span>Esci da Palco</span>
            </button>

            {isStageFieldsPickerOpen && (
              <div className="absolute right-0 top-12 z-50 w-64 bg-[#13171F] border border-[#C8A252]/60 rounded-2xl p-3.5 shadow-2xl space-y-2">
                <div className="flex items-center justify-between border-b border-[#1D2430] pb-2">
                  <span className="text-xs font-black text-[#E6C77E]">Campi Vista</span>
                  <button type="button" onClick={() => setIsStageFieldsPickerOpen(false)} className="text-[#9BA3B0] hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  {[...VIEW_FIELD_OPTIONS, { key: 'bis', label: 'BIS / Encore' }].map(opt => (
                    <label key={opt.key} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#08090C] border border-[#232B38] cursor-pointer text-xs font-bold">
                      <span>{opt.label}</span>
                      <input
                        type="checkbox"
                        checked={stageViewFields.includes(opt.key)}
                        onChange={() => toggleFieldInList(setStageViewFields, opt.key)}
                        className="accent-[#C8A252] w-4 h-4"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 md:p-6 space-y-3">
          {(activeSetlist.items || []).map((item, idx) => {
            const song = songs.find(s => s.id === item.songId);
            if (!song) return null;
            const prevItem = idx > 0 ? activeSetlist.items[idx - 1] : null;
            const showEncoreDivider = item.isEncore && (!prevItem || !prevItem.isEncore);
            const fxMarcoVal = item.customFx || song.fxMarco || song.vocalFx;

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
                  item.isEncore ? 'bg-[#2A151B]/60 border-[#C94A4A]/70' : 'bg-[#13171F] border-[#252E3D]'
                }`}>
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-start md:items-center gap-4 min-w-0">
                      <span className="text-3xl md:text-4xl font-black text-[#697485] w-10 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0">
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
                          {item.stageNote && <span className="ml-3 text-[#C8A252] font-bold">— ⚡ {item.stageNote}</span>}
                          {song.notes && <span className="ml-3 text-[#D4D8DF] font-medium">— 📝 {song.notes}</span>}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pl-14 lg:pl-0">
                      {renderViewFieldBadges(song, item, stageViewFields, [...VIEW_FIELD_OPTIONS, { key: 'bis', label: 'BIS' }], false)}
                      {(stageMemberFilter === 'Francesco' || stageMemberFilter === 'Tiziano') && (song.key || song.chords) && !stageViewFields.includes('key') && (
                        <div className="px-3 py-1.5 rounded-xl border font-black bg-[#2B2415] border-[#C8A252] text-[#E6C77E] text-sm">
                          🎸 {song.key || '-'} {song.chords ? `(${song.chords})` : ''}
                        </div>
                      )}
                      {stageMemberFilter === 'Marco' && fxMarcoVal && !stageViewFields.includes('fxMarco') && (
                        <div className="px-3 py-1.5 rounded-xl border font-black bg-[#3A1D24] border-[#C94A4A] text-[#E88D8D] text-sm">
                          🎙️ {fxMarcoVal}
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

  const nextConcert = concerts.find(c => c.status === 'Prossimo') || concerts[0] || null;
  const activeCalendarReminders = calendarEvents.filter(ev => ev.notifyEnabled).sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  return (
    <div className="min-h-screen bg-[#08090C] text-[#F5F2EB] font-sans selection:bg-[#C94A4A] selection:text-[#F5F2EB] pb-24 md:pb-10">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 flex items-center gap-3 px-4 py-3.5 rounded-2xl shadow-2xl border bg-[#13171F] border-[#C8A252]/70 text-[#F5F2EB]">
          <BellRing className="w-5 h-5 text-[#C8A252] shrink-0" />
          <span className="text-sm font-semibold leading-snug">{toast.msg}</span>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-[#08090C]/95 backdrop-blur-md border-b border-[#232B38]">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          <button type="button" onClick={() => setActiveTab('home')} className="flex items-center gap-2.5 text-left group min-w-0">
            <TimeTwistersEmblem className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 group-hover:scale-105 transition-transform" />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg md:text-xl font-black tracking-tight text-[#F5F2EB] group-hover:text-[#C8A252] transition truncate">
                TIME TWISTERS <span className="text-[#C94A4A]">HUB</span>
              </h1>
              <p className="text-[11px] text-[#9BA3B0] hidden sm:block">App Condivisa Band • Cloud Sync</p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowWelcomePicker(true)}
              title="Cambia utente attivo"
              className="flex items-center gap-2 bg-[#13171F] hover:bg-[#1C222E] pl-2 pr-2.5 py-1.5 rounded-xl border border-[#232B38] hover:border-[#C8A252]/60 transition"
            >
              <MemberAvatar memberId={activeMember} size="sm" />
              <span className={`px-2 py-0.5 rounded-lg text-xs font-black text-white shadow-sm ${activeMemberObj?.color || 'bg-[#C94A4A]'}`}>
                {activeMemberObj?.name || activeMember}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#9BA3B0]" />
            </button>

            <button
              type="button"
              onClick={async () => {
                setIsNotifPanelOpen(true);
                const res = await registerPushTokenForMember(activeMember);
                if (res.ok) {
                  if (isNotificationCategoryEnabled(null)) {
                    await triggerDeviceNotification('Time Twisters Hub', 'Notifiche push attive su questo dispositivo!');
                  }
                } else if (res.reason === 'denied') {
                  showToast('Notifiche bloccate: abilitali dalle impostazioni del telefono/browser.', 'info');
                } else if (res.reason === 'unsupported') {
                  showToast('Su iPhone/Safari apri l’app da "Aggiungi alla schermata Home" per attivare le notifiche.', 'info');
                }
              }}
              className="relative p-2.5 rounded-xl bg-[#13171F] hover:bg-[#1C222E] text-[#F5F2EB] border border-[#232B38] transition"
            >
              <Bell className={`w-4 h-4 ${unreadNotifsCount > 0 ? 'text-[#C8A252]' : 'text-[#9BA3B0]'}`} />
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#C94A4A] text-[#F5F2EB] text-[10px] font-black flex items-center justify-center">
                  {unreadNotifsCount}
                </span>
              )}
            </button>

            {activeMember === 'Marco' && (
              <button
                type="button"
                onClick={() => setIsSettingsModalOpen(true)}
                title="Impostazioni & Centro Controllo"
                className="p-2.5 rounded-xl bg-[#13171F] hover:bg-[#1C222E] text-[#C8A252] border border-[#232B38] hover:border-[#C8A252]/60 transition"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <nav className="max-w-7xl mx-auto px-4 hidden md:flex items-center gap-1 border-t border-[#1D2430] pt-1 overflow-x-auto">
          {[
            { id: 'home', label: 'Home', icon: Home },
            { id: 'repertorio', label: 'Repertorio', icon: Music, count: songs.length },
            { id: 'setlist', label: 'Setlist & Palco', icon: ListMusic, count: setlists.length },
            { id: 'concerti', label: 'Live', icon: Mic2, count: concerts.length },
            { id: 'attrezzatura', label: 'Attrezzatura', icon: Speaker, count: gearSummary.livePieces },
            { id: 'calendario', label: 'Calendario', icon: CalendarIcon },
            { id: 'cassa', label: 'Cassa Comune', icon: Wallet, badge: `€${financeStats.overallBalance}` },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id || (tab.id === 'repertorio' && activeTab === 'proposte');
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                  active ? 'border-[#C94A4A] text-[#F5F2EB] bg-[#13171F]' : 'border-transparent text-[#9BA3B0] hover:text-[#F5F2EB]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#C94A4A]' : ''}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="text-xs px-1.5 py-0.2 rounded-full bg-[#1D2430] text-[#D4D8DF]">{tab.count}</span>
                )}
                {tab.badge && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-[#4E7D96]/20 text-[#8EC0DB] border border-[#4E7D96]/40">{tab.badge}</span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#08090C]/95 backdrop-blur-md border-t border-[#232B38] grid grid-cols-7 py-1.5 px-1">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'repertorio', label: 'Repertorio', icon: Music },
          { id: 'setlist', label: 'Palco', icon: ListMusic },
          { id: 'concerti', label: 'Live', icon: Mic2 },
          { id: 'attrezzatura', label: 'Gear', icon: Speaker },
          { id: 'calendario', label: 'Date', icon: CalendarIcon },
          { id: 'cassa', label: 'Cassa', icon: Wallet },
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id || (tab.id === 'repertorio' && activeTab === 'proposte');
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

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'home' && (
          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#13171F] via-[#08090C] to-[#2A151B]/70 border border-[#232B38] p-6 md:p-8 shadow-2xl">
              <div className="relative flex flex-col md:flex-row items-center gap-6 md:gap-9">
                <TimeTwistersEmblem className="w-28 h-28 md:w-36 md:h-36 shrink-0" />
                <div className="text-center md:text-left flex-1 space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3A1D24]/80 border border-[#C94A4A]/50 text-[#E88D8D] text-xs font-black uppercase tracking-wider">
                    <Radio className="w-3.5 h-3.5 animate-pulse text-[#C94A4A]" />
                    Ciao {activeMember}! • Band Hub Attivo
                  </div>
                  <h2 className="text-3xl md:text-5xl font-black tracking-tight text-[#F5F2EB]">
                    TIME <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C94A4A] via-[#C8A252] to-[#4E7D96]">TWISTERS</span>
                  </h2>
                  {nextConcert && (
                    <div className="pt-2">
                      <button
                        onClick={() => {
                          const linked = setlists.find(s => s.concertId === nextConcert.id || s.id === nextConcert.setlistId);
                          if (linked) setSelectedSetlistId(linked.id);
                          setActiveTab('setlist');
                        }}
                        className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#C94A4A] to-[#9E3337] text-[#F5F2EB] text-xs md:text-sm font-black inline-flex items-center gap-2 shadow-lg"
                      >
                        <Flame className="w-4 h-4 text-[#C8A252]" />
                        <span>Prossimo Live: {nextConcert.venue} ({new Date(`${nextConcert.date}T12:00:00`).toLocaleDateString('it-IT')})</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { id: 'repertorio', title: 'Repertorio', icon: Music, stat: `${songs.length} brani • ${proposals.length} proposte` },
                { id: 'setlist', title: 'Setlist & Palco', icon: ListMusic, stat: `${setlists.length} scalette` },
                { id: 'concerti', title: 'Live', icon: Mic2, stat: `${concerts.length} concerti` },
                { id: 'attrezzatura', title: 'Attrezzatura', icon: Speaker, stat: `${gearSummary.livePieces} live • ${gearSummary.missing.length} da procurare` },
                { id: 'calendario', title: 'Calendario', icon: CalendarIcon, stat: `${activeCalendarReminders.length} promemoria` },
                { id: 'cassa', title: 'Cassa Comune', icon: Wallet, stat: `Saldo € ${financeStats.overallBalance.toLocaleString('it-IT', { minimumFractionDigits: 2 })}` },
              ].map(card => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    onClick={() => setActiveTab(card.id)}
                    className="text-left rounded-2xl p-5 bg-[#13171F] border border-[#232B38] hover:border-[#C8A252] transition flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#19202B] flex items-center justify-center text-[#C8A252]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-black text-[#F5F2EB]">{card.title}</h4>
                        <span className="text-xs text-[#9BA3B0]">{card.stat}</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#9BA3B0]" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* REPERTORIO */}
        {activeTab === 'repertorio' && (
          <div className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
                <Music className="w-5 h-5 text-[#C94A4A]" /> Repertorio ({songs.length})
              </h2>

              <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {songViewMode === 'list' && renderFieldSelectControl(
                    repertorioViewFields,
                    setRepertorioViewFields,
                    VIEW_FIELD_OPTIONS,
                    'Scegli Campi Vista in Repertorio'
                  )}

                  <button
                    type="button"
                    onClick={() => setSongViewMode(m => m === 'list' ? 'grid' : 'list')}
                    className="px-3 py-2 rounded-xl bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#D4D8DF] transition"
                  >
                    {songViewMode === 'list' ? 'Vista Griglia' : 'Vista Lista'}
                  </button>

                  <button
                    type="button"
                    onClick={openNewSongModal}
                    className="px-3.5 py-2 rounded-xl bg-[#C94A4A] hover:bg-[#d85656] text-white text-xs font-black flex items-center gap-1.5 transition"
                  >
                    <Plus className="w-4 h-4" /> Nuovo Brano
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('proposte')}
                  className="px-3.5 py-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#E6C77E] border border-[#C8A252]/50 text-xs font-black flex items-center gap-1.5 transition"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C8A252]" />
                  <span>Proposte</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#C8A252]/20 text-[#E6C77E] text-[11px]">
                    {proposals.length}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#9BA3B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Cerca canzone o artista..."
                  value={songSearch}
                  onChange={(e) => setSongSearch(e.target.value)}
                  className="w-full bg-[#13171F] border border-[#232B38] rounded-xl pl-9 pr-8 py-2.5 text-sm text-[#F5F2EB] outline-none focus:border-[#C8A252]"
                />
                {songSearch && (
                  <button
                    type="button"
                    onClick={() => setSongSearch('')}
                    title="Pulisci ricerca"
                    className="text-[#9BA3B0] hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                aria-label="Filtra repertorio"
                value={songFilter}
                onChange={(e) => setSongFilter(e.target.value)}
                className={`bg-[#13171F] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold outline-none shrink-0 max-w-[155px] sm:max-w-[210px] border transition ${
                  songFilter !== 'ALL'
                    ? 'border-[#C94A4A] text-[#F5F2EB] bg-[#2A151B]/50'
                    : 'border-[#232B38] text-[#D4D8DF]'
                }`}
              >
                <option value="ALL">Tutte ({songs.length})</option>
                <option value="V">Veloci (V)</option>
                <option value="M">Medie (M)</option>
                <option value="L">Lente (L)</option>
                <option value="BASSO2">Basso 2</option>
                <option value="ACUSTICA">Chitarra Acustica</option>
                <option value="TOTTA">Voce Totta</option>
              </select>
            </div>

            {songViewMode === 'list' ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                {filteredSongs.map((song, idx) => (
                  <div
                    key={song.id}
                    onClick={() => openEditSongModal(song)}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#19202B] cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-[#697485] w-6 text-right shrink-0">{idx + 1}.</span>
                      <TypeBadge type={song.type} />
                      <span className="font-black text-sm text-[#F5F2EB] truncate">{song.title}</span>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 shrink-0">
                      {renderViewFieldBadges(song, null, repertorioViewFields, VIEW_FIELD_OPTIONS, true)}
                      <Edit3 className="w-4 h-4 text-[#9BA3B0] shrink-0" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredSongs.map(song => {
                  const songUrl = song.link || song.songLink || '';
                  return (
                    <div key={song.id} className="bg-[#13171F] border border-[#232B38] rounded-2xl p-4 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <TypeBadge type={song.type} />
                              <h3 className="font-black text-base text-[#F5F2EB]">{song.title}</h3>
                            </div>
                            <p className="text-xs text-[#9BA3B0] mt-0.5">{song.artist}</p>
                          </div>
                          <div className="flex gap-1">
                            <button onClick={() => openEditSongModal(song)} className="p-1.5 text-[#9BA3B0] hover:text-white"><Edit3 className="w-4 h-4" /></button>
                          </div>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs font-bold">
                          {song.duration && <span className="px-2 py-0.5 rounded bg-[#4E7D96]/25 text-[#9AD0EC]">⏱️ {song.duration}</span>}
                          {song.bpm && <span className="px-2 py-0.5 rounded bg-[#4E7D96]/20 text-[#8EC0DB]">{song.bpm} BPM</span>}
                          {song.key && <span className="px-2 py-0.5 rounded bg-[#C8A252]/20 text-[#DFBE75]">Ton: {song.key}</span>}
                          {song.chords && <span className="px-2 py-0.5 rounded bg-[#19202B] text-[#E6C77E]">Acc: {song.chords}</span>}
                          {song.bass2 && <span className="px-2 py-0.5 rounded bg-[#33566B]/30 text-[#8EC0DB]">Basso 2</span>}
                          {song.acoustic && <span className="px-2 py-0.5 rounded bg-[#A88234]/30 text-[#E6C77E]">Acustica</span>}
                          {(song.fxMarco || song.vocalFx) && <span className="px-2 py-0.5 rounded bg-[#C94A4A]/20 text-[#E88D8D]">FX Marco: {song.fxMarco || song.vocalFx}</span>}
                          {song.fxTotta && <span className="px-2 py-0.5 rounded bg-[#9E3337]/25 text-[#F0A3A3]">FX Totta: {song.fxTotta}</span>}
                          {song.fxPippo && <span className="px-2 py-0.5 rounded bg-[#6594AD]/20 text-[#9AD0EC]">FX Pippo: {song.fxPippo}</span>}
                        </div>
                        {songUrl && (
                          <a
                            href={songUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#8EC0DB] hover:text-[#E6C77E] underline underline-offset-2"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate max-w-[260px]">Ascolta / Studia brano</span>
                          </a>
                        )}
                        {song.notes && <p className="mt-2 text-xs text-[#9BA3B0] line-clamp-2">{song.notes}</p>}
                      </div>
                      {quickAddSong === song.id ? (
                        <select
                          className="w-full bg-[#08090C] text-xs text-white rounded-lg px-2 py-1.5 border border-[#232B38]"
                          defaultValue=""
                          onChange={(e) => { if (e.target.value) handleAddSongToSetlist(song, e.target.value); }}
                        >
                          <option value="" disabled>Scegli scaletta...</option>
                          {setlists.map(sl => <option key={sl.id} value={sl.id}>{sl.name}</option>)}
                        </select>
                      ) : (
                        <button onClick={() => setQuickAddSong(song.id)} className="w-full py-1.5 rounded-xl bg-[#19202B] text-xs font-bold text-[#D4D8DF]">
                          + Aggiungi a Setlist
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PROPOSTE */}
        {activeTab === 'proposte' && (
          <div className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#C8A252]" /> Nuove proposte ({proposals.length})
              </h2>

              <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPropViewMode(m => m === 'list' ? 'grid' : 'list')}
                    className="px-3 py-2 rounded-xl bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#D4D8DF] transition"
                  >
                    {propViewMode === 'list' ? 'Vista Griglia' : 'Vista Lista'}
                  </button>

                  <button
                    type="button"
                    onClick={openNewPropModal}
                    className="px-3.5 py-2 rounded-xl bg-[#C8A252] hover:bg-[#d8b15e] text-[#08090C] text-xs font-black flex items-center gap-1.5 transition"
                  >
                    <Plus className="w-4 h-4" /> Proponi Brano
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('repertorio')}
                  className="px-3.5 py-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] border border-[#232B38] hover:border-[#C94A4A] text-xs font-black flex items-center gap-1.5 transition"
                >
                  <Music className="w-3.5 h-3.5 text-[#C94A4A]" />
                  <span>Repertorio</span>
                </button>
              </div>
            </div>

            {propViewMode === 'list' ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                {proposals.map((prop, idx) => {
                  const yesCount = Object.values(prop.votes || {}).filter(v => v === 'yes').length;
                  return (
                    <div key={prop.id} onClick={() => setSelectedPropModal(prop)} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#19202B] cursor-pointer">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-bold text-[#697485] w-6 text-right shrink-0">{idx + 1}.</span>
                        <TypeBadge type={prop.type} />
                        <span className="font-black text-sm text-[#F5F2EB] truncate">{prop.title}</span>
                        {prop.artist && <span className="text-xs text-[#9BA3B0] truncate">— {prop.artist}</span>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-[#8EC0DB] bg-[#4E7D96]/15 px-2 py-0.5 rounded-lg">👍 {yesCount}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {proposals.map((prop, idx) => {
                  const yesCount = Object.values(prop.votes || {}).filter(v => v === 'yes').length;
                  const propLink = prop.link || prop.songLink || '';
                  return (
                    <div
                      key={prop.id}
                      onClick={() => setSelectedPropModal(prop)}
                      className="bg-[#13171F] border border-[#232B38] hover:border-[#C8A252] rounded-2xl p-4 flex flex-col justify-between space-y-3 cursor-pointer transition"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <TypeBadge type={prop.type} />
                              <span className="text-[11px] font-bold text-[#697485]">#{idx + 1} • {prop.proposedBy || 'Band'}</span>
                            </div>
                            <h3 className="font-black text-base text-[#F5F2EB] mt-1">{prop.title}</h3>
                            {prop.artist && <p className="text-xs text-[#9BA3B0]">{prop.artist}</p>}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); openEditPropModal(prop); }}
                              title="Modifica proposta"
                              className="p-1.5 text-[#9BA3B0] hover:text-white"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleDeleteProposal(prop); }}
                              title="Elimina proposta"
                              className="p-1.5 text-[#697485] hover:text-[#C94A4A]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        {propLink && (
                          <a
                            href={propLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#8EC0DB] hover:text-[#E6C77E] underline underline-offset-2"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span>Link canzone</span>
                          </a>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#1D2430] text-xs">
                        <span className="font-bold text-[#DFBE75]">{prop.status || 'Da provare'}</span>
                        <span className="font-bold text-[#8EC0DB] bg-[#4E7D96]/15 px-2.5 py-0.5 rounded-lg">👍 {yesCount}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SETLIST & PALCO */}
        {activeTab === 'setlist' && (
          <div className="space-y-5">
            <div className="bg-[#13171F] p-4 rounded-2xl border border-[#232B38] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2 min-w-0">
                  <ListMusic className="w-5 h-5 text-[#C8A252] shrink-0" />
                  <span className="truncate">
                    Scaletta{activeSetlist ? `: ${activeSetlist.name}` : ` (${setlists.length})`}
                  </span>
                </h2>
                {activeSetlist && (
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#08090C] border border-[#232B38] text-[#9BA3B0] shrink-0">
                    {activeSetlist.items?.length || 0} brani
                  </span>
                )}
              </div>

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 flex-wrap">
                  <select
                    value={activeSetlist?.id || ''}
                    onChange={(e) => {
                      setSelectedSetlistId(e.target.value);
                      setIsEditingSetlistOrder(false);
                    }}
                    className="bg-[#08090C] border border-[#232B38] text-white text-sm font-bold rounded-xl px-3.5 py-2.5 flex-1 min-w-[200px] max-w-lg"
                  >
                    {setlists.map(sl => (
                      <option key={sl.id} value={sl.id}>{sl.name} ({sl.items?.length || 0} brani)</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setNewSetlistForm({ name: '', concertId: nextConcert?.id || '' });
                      setIsNewSetlistModalOpen(true);
                    }}
                    className="px-3 py-2.5 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-xs font-bold flex items-center gap-1.5 border border-[#232B38] transition"
                  >
                    <Plus className="w-4 h-4 text-[#C8A252]" /> Nuova Scaletta
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPrintModalOpen(true)}
                    className="px-3 py-2.5 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-xs font-bold flex items-center gap-1.5 border border-[#232B38] transition"
                  >
                    <Printer className="w-4 h-4 text-[#C8A252]" /> Stampa A4
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {setlistViewMode === 'list' && renderFieldSelectControl(
                    setlistViewFields,
                    setSetlistViewFields,
                    [...VIEW_FIELD_OPTIONS, { key: 'bis', label: 'BIS / Encore' }],
                    'Scegli Campi Vista in Scaletta'
                  )}

                  <button
                    type="button"
                    onClick={() => setSetlistViewMode(m => m === 'list' ? 'grid' : 'list')}
                    className="px-3 py-2.5 rounded-xl bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#D4D8DF] transition"
                  >
                    {setlistViewMode === 'list' ? 'Vista Griglia' : 'Vista Lista'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setStageMemberFilter(activeMember); setStageMode(true); }}
                    className="px-4 py-2.5 rounded-xl bg-[#C94A4A] hover:bg-[#d85656] text-white text-sm font-black flex items-center gap-2 transition"
                  >
                    <Maximize2 className="w-4 h-4" /> Palco
                  </button>
                </div>
              </div>

              {activeSetlist && (
                <div className="pt-2.5 border-t border-[#1D2430] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#9BA3B0]">
                    <Link2 className="w-4 h-4 text-[#C8A252] shrink-0" />
                    <span>Concerto collegato:</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap flex-1 sm:max-w-md">
                    <select
                      aria-label="Collega scaletta a concerto"
                      value={activeSetlist.concertId || ''}
                      onChange={(e) => handleLinkSetlistToConcert(activeSetlist.id, e.target.value)}
                      className="bg-[#08090C] border border-[#232B38] focus:border-[#C8A252] text-xs font-bold text-[#F5F2EB] rounded-xl px-3 py-2 flex-1 outline-none"
                    >
                      <option value="">— Nessun concerto collegato —</option>
                      {concerts.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.venue} {c.date ? `(${new Date(`${c.date}T12:00:00`).toLocaleDateString('it-IT')})` : ''}
                        </option>
                      ))}
                    </select>
                    {linkedConcertForActiveSetlist && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedConcertDetail(linkedConcertForActiveSetlist);
                          setActiveTab('concerti');
                        }}
                        className="px-3 py-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] border border-[#232B38] text-[11px] font-black text-[#E6C77E] transition"
                      >
                        Vedi Live
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {activeSetlist && (
              <>
                {setlistViewMode === 'list' ? (
                  <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                    {(activeSetlist.items || []).map((item, idx) => {
                      const song = songs.find(s => s.id === item.songId);
                      const isOrphan = !song || !song.title;
                      return (
                        <div
                          key={`${item.songId || 'empty'}_${idx}`}
                          className={`px-4 py-3 flex items-center justify-between gap-3 transition ${
                            isOrphan
                              ? 'bg-[#3A1D24]/30 hover:bg-[#3A1D24]/45'
                              : item.isEncore
                              ? 'bg-[#2A151B]/35 hover:bg-[#2A151B]/55'
                              : 'hover:bg-[#19202B]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <span className="text-xs font-bold text-[#697485] w-6 text-right shrink-0">
                              {idx + 1}.
                            </span>
                            {isOrphan ? (
                              <span className="text-xs sm:text-sm font-bold text-[#E88D8D] italic truncate">
                                [Voce vuota / brano non trovato — ID: {item.songId || 'nessuno'}]
                              </span>
                            ) : (
                              <span className="font-black text-sm sm:text-base text-[#F5F2EB] truncate">
                                {song.title}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-2 shrink-0">
                            {!isOrphan && renderViewFieldBadges(song, item, setlistViewFields, [...VIEW_FIELD_OPTIONS, { key: 'bis', label: 'BIS' }], true)}

                            {(isEditingSetlistOrder || isOrphan) && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isEditingSetlistOrder && !isOrphan && (
                                  <button
                                    type="button"
                                    onClick={() => toggleSetlistItemEncore(idx)}
                                    title="Segna o togli BIS / Encore"
                                    className={`px-2 py-1 rounded-lg text-[10px] font-black border transition flex items-center gap-1 ${
                                      item.isEncore
                                        ? 'bg-[#C94A4A] text-white border-[#E88D8D]'
                                        : 'bg-[#08090C] text-[#9BA3B0] border-[#232B38] hover:text-[#E88D8D] hover:border-[#C94A4A]/60'
                                    }`}
                                  >
                                    <Flame className="w-3 h-3" />
                                    <span>BIS</span>
                                  </button>
                                )}
                                {isEditingSetlistOrder && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => moveSetlistItem(idx, -1)}
                                      disabled={idx === 0}
                                      title="Sposta su"
                                      className="p-1.5 rounded-lg bg-[#08090C] border border-[#232B38] text-[#D4D8DF] hover:text-white disabled:opacity-25"
                                    >
                                      <ChevronUp className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveSetlistItem(idx, 1)}
                                      disabled={idx === activeSetlist.items.length - 1}
                                      title="Sposta giù"
                                      className="p-1.5 rounded-lg bg-[#08090C] border border-[#232B38] text-[#D4D8DF] hover:text-white disabled:opacity-25"
                                    >
                                      <ChevronDown className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeSetlistItem(idx)}
                                  title="Rimuovi elemento"
                                  className="p-1.5 rounded-lg bg-[#3A1D24]/60 border border-[#C94A4A]/40 text-[#F0A3A3] hover:bg-[#C94A4A] hover:text-white transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {(activeSetlist.items || []).map((item, idx) => {
                      const song = songs.find(s => s.id === item.songId);
                      const isOrphan = !song || !song.title;
                      return (
                        <div
                          key={`${item.songId || 'empty'}_${idx}`}
                          className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                            isOrphan
                              ? 'bg-[#3A1D24]/30 border-[#C94A4A]/50'
                              : item.isEncore
                              ? 'bg-[#2A151B]/45 border-[#C94A4A]/60'
                              : 'bg-[#13171F] border-[#232B38]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="text-xs font-black text-[#C8A252] pt-0.5 shrink-0">
                                {idx + 1}.
                              </span>
                              <div className="min-w-0">
                                {isOrphan ? (
                                  <h3 className="text-sm font-bold text-[#E88D8D] italic leading-snug">
                                    [Voce vuota / brano non trovato — ID: {item.songId || 'nessuno'}]
                                  </h3>
                                ) : (
                                  <>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h3 className="font-black text-base text-[#F5F2EB] leading-snug">
                                        {song.title}
                                      </h3>
                                      {item.isEncore && (
                                        <span className="px-2 py-0.5 rounded-md bg-[#3A1D24] border border-[#C94A4A] text-[#FF7B7B] text-[10px] font-black uppercase">
                                          BIS
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                      {song.bass2 && (
                                        <span className="px-2.5 py-0.5 rounded-lg bg-[#33566B]/35 border border-[#7BB0CC]/40 text-[#8EC0DB] text-xs font-black">
                                          🎸 Basso 2
                                        </span>
                                      )}
                                      {song.acoustic && (
                                        <span className="px-2.5 py-0.5 rounded-lg bg-[#A88234]/30 border border-[#E6C77E]/40 text-[#E6C77E] text-xs font-black">
                                          🪕 Acustica Frise
                                        </span>
                                      )}
                                      {!song.bass2 && !song.acoustic && (
                                        <span className="text-[11px] text-[#697485]">Nessuna nota Basso 2 / Acustica Frise</span>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>

                            {(isEditingSetlistOrder || isOrphan) && (
                              <div className="flex items-center gap-1 shrink-0">
                                {isEditingSetlistOrder && !isOrphan && (
                                  <button
                                    type="button"
                                    onClick={() => toggleSetlistItemEncore(idx)}
                                    title="Segna o togli BIS / Encore"
                                    className={`px-2 py-1 rounded-lg text-[10px] font-black border transition flex items-center gap-1 ${
                                      item.isEncore
                                        ? 'bg-[#C94A4A] text-white border-[#E88D8D]'
                                        : 'bg-[#08090C] text-[#9BA3B0] border-[#232B38] hover:text-[#E88D8D] hover:border-[#C94A4A]/60'
                                    }`}
                                  >
                                    <Flame className="w-3 h-3" />
                                    <span>BIS</span>
                                  </button>
                                )}
                                {isEditingSetlistOrder && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => moveSetlistItem(idx, -1)}
                                      disabled={idx === 0}
                                      className="p-1 rounded-lg bg-[#08090C] border border-[#232B38] disabled:opacity-25"
                                    >
                                      <ChevronUp className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveSetlistItem(idx, 1)}
                                      disabled={idx === activeSetlist.items.length - 1}
                                      className="p-1 rounded-lg bg-[#08090C] border border-[#232B38] disabled:opacity-25"
                                    >
                                      <ChevronDown className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeSetlistItem(idx)}
                                  title="Rimuovi elemento"
                                  className="p-1 rounded-lg bg-[#3A1D24]/60 border border-[#C94A4A]/40 text-[#F0A3A3] hover:bg-[#C94A4A] hover:text-white"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-black text-[#E6C77E]">
                    <Clock className="w-4 h-4 text-[#C8A252] shrink-0" />
                    <span>Durata Totale: ({activeSetlistTotalDuration})</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsEditingSetlistOrder(v => !v)}
                    className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 border transition self-start sm:self-auto ${
                      isEditingSetlistOrder
                        ? 'bg-[#C8A252] text-[#08090C] border-[#E6C77E]'
                        : 'bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] border-[#232B38]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{isEditingSetlistOrder ? 'Fine Modifica Setlist' : 'Modifica Setlist'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* LIVE / CONCERTI */}
        {activeTab === 'concerti' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <h2 className="text-lg sm:text-xl font-black text-[#F5F2EB] flex items-center gap-2 min-w-0 truncate">
                <Mic2 className="w-5 h-5 text-[#4E7D96] shrink-0" />
                <span className="truncate">Live ({concerts.length})</span>
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConcertViewMode(m => m === 'list' ? 'grid' : 'list')}
                  className="px-3 py-2 rounded-xl bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-bold text-[#D4D8DF] whitespace-nowrap transition"
                >
                  {concertViewMode === 'list' ? 'Vista Griglia' : 'Vista Lista'}
                </button>
                <button
                  type="button"
                  onClick={() => openNewConcertModal()}
                  className="px-3 sm:px-4 py-2 rounded-xl bg-[#4E7D96] hover:bg-[#5B90AC] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Nuovo</span>
                  <span className="hidden sm:inline">Concerto</span>
                </button>
              </div>
            </div>

            {concerts.length === 0 ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-8 text-center text-sm text-[#9BA3B0]">
                Nessun concerto registrato.
              </div>
            ) : concertViewMode === 'list' ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                {concerts.map((concert, idx) => {
                  const isNext = concert.status === 'Prossimo';
                  return (
                    <div
                      key={concert.id}
                      onClick={() => setSelectedConcertDetail(concert)}
                      className="px-4 py-3.5 flex items-start sm:items-center justify-between gap-3 hover:bg-[#19202B] cursor-pointer transition"
                    >
                      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <span className="text-xs font-bold text-[#697485] w-5 sm:w-6 text-right shrink-0 pt-0.5 sm:pt-0">
                          {idx + 1}.
                        </span>

                        <div className="sm:hidden min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#C8A252] shrink-0">
                              {new Date(`${concert.date}T12:00:00`).toLocaleDateString('it-IT')}
                            </span>
                            {concert.city && (
                              <span className="text-[#9BA3B0] flex items-center gap-1 truncate">
                                <MapPin className="w-3 h-3 text-[#C94A4A] shrink-0" />
                                <span className="truncate">{concert.city}</span>
                              </span>
                            )}
                          </div>
                          <div className="font-black text-sm text-white mt-0.5 leading-snug">
                            {concert.venue}
                          </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-3 min-w-0 flex-wrap">
                          <span className="text-xs font-bold text-[#C8A252] shrink-0">
                            {new Date(`${concert.date}T12:00:00`).toLocaleDateString('it-IT')}
                          </span>
                          <span className="font-black text-sm text-white truncate">{concert.venue}</span>
                          {concert.city && (
                            <span className="text-xs text-[#9BA3B0] flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#C94A4A] shrink-0" /> {concert.city}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        {isNext && (
                          <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-lg border bg-[#3A1D24] text-[#FF7B7B] border-[#C94A4A] animate-pulse">
                            PROSSIMO
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openEditConcertModal(concert); }}
                          title="Modifica concerto"
                          className="p-1.5 rounded-lg text-[#9BA3B0] hover:text-white hover:bg-[#232C3B] transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {concerts.map(concert => {
                  const isNext = concert.status === 'Prossimo';
                  const linkedSetlist = setlists.find(s => s.concertId === concert.id || s.id === concert.setlistId);
                  return (
                    <div
                      key={concert.id}
                      onClick={() => setSelectedConcertDetail(concert)}
                      className="rounded-2xl p-5 bg-[#13171F] border border-[#232B38] cursor-pointer hover:border-[#4E7D96] transition flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-xs font-bold text-[#C8A252]">
                            {new Date(`${concert.date}T12:00:00`).toLocaleDateString('it-IT')}
                          </span>
                          {isNext && (
                            <span className="text-[11px] font-black uppercase px-2 py-0.5 rounded-md border bg-[#3A1D24] text-[#FF7B7B] border-[#C94A4A] animate-pulse">
                              PROSSIMO
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-black text-white mt-1.5">{concert.venue}</h3>
                        {concert.city && (
                          <p className="text-xs text-[#9BA3B0] flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-[#C94A4A]" /> {concert.city}
                          </p>
                        )}
                        {(concert.soundcheckTime || concert.startTime || concert.endTime) && (
                          <p className="text-[11px] text-[#8EC0DB] font-bold mt-1.5">
                            {[
                              concert.soundcheckTime ? `SC ${concert.soundcheckTime}` : '',
                              concert.startTime ? `Inizio ${concert.startTime}` : '',
                              concert.endTime ? `Fine ${concert.endTime}` : ''
                            ].filter(Boolean).join(' • ')}
                          </p>
                        )}
                        {linkedSetlist && (
                          <p className="text-xs font-bold text-[#E6C77E] flex items-center gap-1.5 mt-2">
                            <ListMusic className="w-3.5 h-3.5 text-[#C8A252]" /> Scaletta: {linkedSetlist.name}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openEditConcertModal(concert); }}
                          title="Modifica concerto"
                          className="p-1.5 rounded-lg text-[#9BA3B0] hover:text-white hover:bg-[#19202B] transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ATTREZZATURA */}
        {activeTab === 'attrezzatura' && (
          <div className="space-y-4">
            <div className="bg-[#13171F] p-4 rounded-2xl border border-[#232B38] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
                  <Speaker className="w-5 h-5 text-[#C8A252] shrink-0" />
                  <span className="truncate">Attrezzatura</span>
                </h2>
                <p className="text-xs text-[#9BA3B0] mt-0.5 truncate">
                  Live: <strong className="text-[#E6C77E]">{gearSummary.livePieces} pz</strong> • Mancanti: <strong className="text-[#E88D8D]">{gearSummary.missing.length}</strong> • Nostri: <strong className="text-[#8EC0DB]">{gearSummary.totalPieces} pz</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => openNewGearModal(gearSubView === 'missing' ? { availability: 'Da noleggiare', bringToLive: true } : {})}
                className="px-3.5 py-2.5 rounded-xl bg-[#C8A252] hover:bg-[#d8b15e] text-[#08090C] text-xs font-black flex items-center gap-1.5 shrink-0 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Aggiungi</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 bg-[#13171F] p-1.5 rounded-2xl border border-[#232B38]">
              <button
                type="button"
                onClick={() => setGearSubView('checklist')}
                className={`py-2.5 px-2 rounded-xl text-xs font-black flex flex-col sm:flex-row items-center justify-center gap-1 transition ${
                  gearSubView === 'checklist'
                    ? 'bg-[#C8A252] text-[#08090C]'
                    : 'text-[#9BA3B0] hover:text-white'
                }`}
              >
                <CheckSquare className="w-4 h-4 shrink-0" />
                <span className="truncate">Checklist Live</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  gearSubView === 'checklist' ? 'bg-[#08090C]/20 text-[#08090C]' : 'bg-[#1D2430] text-[#D4D8DF]'
                }`}>
                  {gearSummary.checklist.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setGearSubView('missing')}
                className={`py-2.5 px-2 rounded-xl text-xs font-black flex flex-col sm:flex-row items-center justify-center gap-1 transition ${
                  gearSubView === 'missing'
                    ? 'bg-[#C94A4A] text-white'
                    : 'text-[#9BA3B0] hover:text-white'
                }`}
              >
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <span className="truncate">Manca / Noleggio</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  gearSubView === 'missing' ? 'bg-black/25 text-white' : 'bg-[#3A1D24] text-[#E88D8D]'
                }`}>
                  {gearSummary.missing.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setGearSubView('inventory')}
                className={`py-2.5 px-2 rounded-xl text-xs font-black flex flex-col sm:flex-row items-center justify-center gap-1 transition ${
                  gearSubView === 'inventory'
                    ? 'bg-[#4E7D96] text-white'
                    : 'text-[#9BA3B0] hover:text-white'
                }`}
              >
                <PackageCheck className="w-4 h-4 shrink-0" />
                <span className="truncate">Inventario</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  gearSubView === 'inventory' ? 'bg-black/25 text-white' : 'bg-[#1D2430] text-[#D4D8DF]'
                }`}>
                  {gearItems.length}
                </span>
              </button>
            </div>

            {gearSubView === 'checklist' && (
              <div className="space-y-3.5">
                <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#F5F2EB]">
                      Pronti / Caricati: <span className="text-[#C8A252]">{gearSummary.packedCount} / {gearSummary.checklist.length}</span>
                    </span>
                    {gearSummary.packedCount > 0 && (
                      <button
                        type="button"
                        onClick={handleResetAllPacked}
                        className="text-[11px] font-bold text-[#9BA3B0] hover:text-[#E6C77E] flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Azzera spunte
                      </button>
                    )}
                  </div>
                  <div className="w-full h-2.5 bg-[#08090C] rounded-full overflow-hidden border border-[#232B38]">
                    <div
                      className="h-full bg-gradient-to-r from-[#4E7D96] to-[#C8A252] transition-all duration-300"
                      style={{
                        width: `${gearSummary.checklist.length > 0 ? Math.round((gearSummary.packedCount / gearSummary.checklist.length) * 100) : 0}%`
                      }}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5">
                    <button
                      type="button"
                      onClick={() => setGearOwnerFilter('ALL')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition ${
                        gearOwnerFilter === 'ALL'
                          ? 'bg-[#F5F2EB] text-[#08090C] border-[#F5F2EB]'
                          : 'bg-[#08090C] text-[#9BA3B0] border-[#232B38]'
                      }`}
                    >
                      Tutti ({gearSummary.checklist.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setGearOwnerFilter('BAND')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition ${
                        gearOwnerFilter === 'BAND'
                          ? 'bg-[#4E7D96] text-white border-[#8EC0DB]'
                          : 'bg-[#08090C] text-[#9BA3B0] border-[#232B38]'
                      }`}
                    >
                      Band ({gearSummary.checklist.filter(i => i.owner === 'BAND').length})
                    </button>
                    {BAND_MEMBERS.map(m => {
                      const count = gearSummary.checklist.filter(i => i.owner === m.id).length;
                      if (count === 0 && gearOwnerFilter !== m.id) return null;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setGearOwnerFilter(m.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap border transition ${
                            gearOwnerFilter === m.id
                              ? `${m.color} text-white border-white/60`
                              : 'bg-[#08090C] text-[#9BA3B0] border-[#232B38]'
                          }`}
                        >
                          {m.name} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {checklistFilteredGear.length === 0 ? (
                  <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-8 text-center space-y-2.5">
                    <CheckSquare className="w-9 h-9 text-[#697485] mx-auto" />
                    <p className="text-sm text-[#9BA3B0]">Nessun oggetto nella Checklist Live per questo filtro.</p>
                    <button
                      type="button"
                      onClick={() => openNewGearModal({ bringToLive: true })}
                      className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold text-[#C8A252] border border-[#232B38]"
                    >
                      + Aggiungi oggetto alla Checklist
                    </button>
                  </div>
                ) : (
                  <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                    {checklistFilteredGear.map(item => {
                      const memberObj = BAND_MEMBERS.find(m => m.id === item.owner);
                      const isBand = item.owner === 'BAND';
                      const isMissingItem = item.availability === 'Da noleggiare' || item.availability === 'Da comprare';
                      const isPacked = Boolean(item.packedForLive);

                      return (
                        <div
                          key={item.id}
                          className={`px-3.5 py-3 flex items-center justify-between gap-3 transition ${
                            isPacked ? 'bg-emerald-950/20' : 'hover:bg-[#19202B]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleGearPacked(item)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left"
                          >
                            <span
                              className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition ${
                                isPacked
                                  ? 'bg-emerald-500 border-emerald-400 text-[#08090C]'
                                  : 'bg-[#08090C] border-[#384357] text-transparent'
                              }`}
                            >
                              <Check className="w-4 h-4 stroke-[3]" />
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`font-black text-sm leading-snug ${isPacked ? 'line-through text-[#9BA3B0]' : 'text-[#F5F2EB]'}`}>
                                  {item.name}
                                </span>
                                {Number(item.quantity) > 1 && (
                                  <span className="text-xs font-black text-[#E6C77E] bg-[#C8A252]/20 px-1.5 py-0.2 rounded">
                                    x{item.quantity}
                                  </span>
                                )}
                                {isBand ? (
                                  <span className="px-2 py-0.5 rounded bg-[#4E7D96]/25 text-[#8EC0DB] text-[10px] font-black uppercase">
                                    BAND
                                  </span>
                                ) : (
                                  <span className={`px-2 py-0.5 rounded text-white text-[10px] font-black uppercase ${memberObj?.color || 'bg-zinc-700'}`}>
                                    {item.owner}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 mt-0.5 text-[11px] flex-wrap">
                                {isMissingItem ? (
                                  <span className="text-[#FF8A8A] font-bold">
                                    ⚠️ {item.availability}
                                  </span>
                                ) : isPacked ? (
                                  <span className="text-emerald-400 font-bold">Pronto / Caricato</span>
                                ) : (
                                  <span className="text-[#C8A252] font-semibold">Da caricare</span>
                                )}
                                {item.notes && (
                                  <span className="text-[#9BA3B0] truncate max-w-[200px]">• {item.notes}</span>
                                )}
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditGearModal(item)}
                            title="Modifica oggetto"
                            className="p-2 rounded-xl text-[#9BA3B0] hover:text-white hover:bg-[#19202B] shrink-0"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {gearSubView === 'missing' && (
              <div className="space-y-3.5">
                <div className="bg-[#2A151B]/60 border border-[#C94A4A]/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-[#F5F2EB]">
                      {gearSummary.toRent.length} Da noleggiare • {gearSummary.toBuy.length} Da comprare
                    </div>
                    <p className="text-xs text-[#E88D8D] mt-0.5">
                      Stima spesa indicativa: <strong>€ {gearSummary.estimatedMissingCost.toLocaleString('it-IT')}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { id: 'ALL', label: `Tutti (${gearSummary.missing.length})` },
                      { id: 'Da noleggiare', label: `Noleggio (${gearSummary.toRent.length})` },
                      { id: 'Da comprare', label: `Acquisto (${gearSummary.toBuy.length})` }
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setGearMissingFilter(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black border transition ${
                          gearMissingFilter === f.id
                            ? 'bg-[#C94A4A] text-white border-[#E88D8D]'
                            : 'bg-[#08090C] text-[#D4D8DF] border-[#232B38]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {missingFilteredGear.length === 0 ? (
                  <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-8 text-center space-y-2.5">
                    <CircleAlert className="w-9 h-9 text-[#697485] mx-auto" />
                    <p className="text-sm text-[#9BA3B0]">Nessun oggetto mancante o da noleggiare al momento.</p>
                    <button
                      type="button"
                      onClick={() => openNewGearModal({ availability: 'Da noleggiare', bringToLive: true })}
                      className="px-4 py-2 rounded-xl bg-[#C94A4A] text-xs font-black text-white"
                    >
                      + Segnala cosa manca per i live
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {missingFilteredGear.map(item => {
                      const isRent = item.availability === 'Da noleggiare';
                      return (
                        <div
                          key={item.id}
                          className="bg-[#13171F] border border-[#232B38] rounded-2xl p-4 flex flex-col gap-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${
                                    isRent
                                      ? 'bg-[#3A1D24] border-[#C94A4A] text-[#FF8A8A]'
                                      : 'bg-[#2B2415] border-[#C8A252] text-[#E6C77E]'
                                  }`}
                                >
                                  {item.availability}
                                </span>
                                {item.priority && (
                                  <span className="text-[11px] font-bold text-[#9BA3B0]">
                                    Priorità: <strong className="text-[#F5F2EB]">{item.priority}</strong>
                                  </span>
                                )}
                                {item.estimatedCost !== null && item.estimatedCost !== undefined && item.estimatedCost !== '' && (
                                  <span className="text-xs font-black text-[#8EC0DB]">
                                    ~€ {Number(item.estimatedCost).toLocaleString('it-IT')}
                                  </span>
                                )}
                              </div>

                              <h3 className="font-black text-base text-[#F5F2EB] mt-1.5">
                                {item.name} {Number(item.quantity) > 1 ? `(x${item.quantity})` : ''}
                              </h3>
                              {item.notes && (
                                <p className="text-xs text-[#9BA3B0] mt-1">{item.notes}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditGearModal(item)}
                                title="Modifica"
                                className="p-1.5 rounded-lg text-[#9BA3B0] hover:text-white hover:bg-[#19202B]"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteGear(item)}
                                title="Elimina"
                                className="p-1.5 rounded-lg text-[#697485] hover:text-[#C94A4A]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-[#1D2430] gap-2">
                            <span className="text-[11px] text-[#9BA3B0]">
                              Assegnato a: <strong className="text-[#F5F2EB]">{item.owner === 'BAND' ? 'Band' : item.owner}</strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleMarkGearAcquired(item)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 text-xs font-black flex items-center gap-1.5 transition"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Segna come Risolto / Preso</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {gearSubView === 'inventory' && (
              <div className="space-y-3.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#9BA3B0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Cerca strumento, cavo, microfono..."
                      value={gearSearch}
                      onChange={(e) => setGearSearch(e.target.value)}
                      className="w-full bg-[#13171F] border border-[#232B38] rounded-xl pl-9 pr-8 py-2.5 text-sm text-[#F5F2EB] outline-none focus:border-[#C8A252]"
                    />
                    {gearSearch && (
                      <button
                        type="button"
                        onClick={() => setGearSearch('')}
                        className="text-[#9BA3B0] hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <select
                      aria-label="Filtra proprietario"
                      value={gearOwnerFilter}
                      onChange={(e) => setGearOwnerFilter(e.target.value)}
                      className="bg-[#13171F] border border-[#232B38] rounded-xl px-3 py-2.5 text-xs font-bold text-[#F5F2EB] flex-1"
                    >
                      <option value="ALL">Chi: Tutti</option>
                      <option value="BAND">Band (Comune)</option>
                      {BAND_MEMBERS.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>

                    <select
                      aria-label="Filtra categoria"
                      value={gearCategoryFilter}
                      onChange={(e) => setGearCategoryFilter(e.target.value)}
                      className="bg-[#13171F] border border-[#232B38] rounded-xl px-3 py-2.5 text-xs font-bold text-[#F5F2EB] flex-1"
                    >
                      <option value="ALL">Categoria: Tutte</option>
                      {GEAR_CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {inventoryFilteredGear.length === 0 ? (
                  <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-8 text-center text-sm text-[#9BA3B0]">
                    Nessun oggetto trovato con questi filtri.
                  </div>
                ) : (
                  <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                    {inventoryFilteredGear.map(item => {
                      const memberObj = BAND_MEMBERS.find(m => m.id === item.owner);
                      const isBand = item.owner === 'BAND';
                      const isMissingItem = item.availability === 'Da noleggiare' || item.availability === 'Da comprare';

                      return (
                        <div
                          key={item.id}
                          onClick={() => openEditGearModal(item)}
                          className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#19202B] cursor-pointer transition"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-sm text-[#F5F2EB] truncate">
                                {item.name}
                              </span>
                              {Number(item.quantity) > 1 && (
                                <span className="text-xs font-black text-[#E6C77E] bg-[#C8A252]/20 px-1.5 py-0.2 rounded">
                                  x{item.quantity}
                                </span>
                              )}
                              {isBand ? (
                                <span className="px-2 py-0.5 rounded bg-[#4E7D96]/25 text-[#8EC0DB] text-[10px] font-black uppercase">
                                  BAND
                                </span>
                              ) : (
                                <span className={`px-2 py-0.5 rounded text-white text-[10px] font-black uppercase ${memberObj?.color || 'bg-zinc-700'}`}>
                                  {item.owner}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#9BA3B0] flex-wrap">
                              <span>{item.category}</span>
                              {isMissingItem ? (
                                <span className="text-[#FF8A8A] font-bold">• {item.availability}</span>
                              ) : (
                                <span className="text-emerald-400">• {item.status || 'Pronto per live'}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleToggleGearLive(item)}
                              title="Includi/Rimuovi dalla Checklist Live"
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition ${
                                item.bringToLive
                                  ? 'bg-[#C8A252]/20 border-[#C8A252]/60 text-[#E6C77E]'
                                  : 'bg-[#08090C] border-[#232B38] text-[#697485]'
                              }`}
                            >
                              {item.bringToLive ? 'Live ✓' : '+ Live'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditGearModal(item)}
                              className="p-1.5 text-[#9BA3B0] hover:text-white"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* CALENDARIO */}
        {activeTab === 'calendario' && (
          <CalendarioTab
            user={user}
            activeMember={activeMember}
            calendarEvents={calendarEvents}
            setlists={setlists}
            toggleMyUnavailability={toggleMyUnavailability}
            handleToggleEventBell={handleToggleEventBell}
            handleSaveDayEvent={handleSaveDayEvent}
            handleDeleteDayEvent={handleDeleteDayEvent}
            handleSyncPastConcertsToCalendar={handleSyncPastConcertsToCalendar}
            isImportingPastConcerts={isImportingPastConcerts}
          />
        )}

        {/* CASSA COMUNE */}
        {activeTab === 'cassa' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[#13171F] border border-[#C8A252]/45 rounded-2xl p-5">
                <span className="text-xs font-bold uppercase text-[#9BA3B0]">Saldo Cassa Comune</span>
                <div className="text-3xl font-black text-[#C8A252] mt-1">€ {financeStats.balance.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</div>
              </div>
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5">
                <span className="text-xs font-bold uppercase text-[#9BA3B0]">Entrate</span>
                <div className="text-2xl font-black text-[#8EC0DB] mt-1">+ € {financeStats.totalIn.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</div>
              </div>
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5">
                <span className="text-xs font-bold uppercase text-[#9BA3B0]">Uscite</span>
                <div className="text-2xl font-black text-[#E88D8D] mt-1">- € {financeStats.totalOut.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 bg-[#13171F] p-4 rounded-2xl border border-[#232B38]">
              <select
                aria-label="Filtra anno cassa"
                value={financeYearFilter}
                onChange={(e) => setFinanceYearFilter(e.target.value)}
                className={`bg-[#08090C] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold outline-none border transition ${
                  financeYearFilter !== 'ALL'
                    ? 'border-[#C94A4A] text-[#F5F2EB] bg-[#2A151B]/50'
                    : 'border-[#232B38] text-[#D4D8DF]'
                }`}
              >
                <option value="ALL">Tutti</option>
                <option value="2025">2025</option>
                <option value="2026">2026</option>
              </select>

              <button onClick={openNewFinanceModal} className="px-4 py-2 rounded-xl bg-[#4E7D96] text-white text-xs font-bold flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Nuovo Movimento
              </button>
            </div>

            {financeStats.filtered.length === 0 ? (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-8 text-center text-sm text-[#9BA3B0]">
                Nessun movimento registrato per questo periodo.
              </div>
            ) : (
              <div className="bg-[#13171F] border border-[#232B38] rounded-2xl overflow-hidden divide-y divide-[#1D2430]">
                {financeStats.filtered.map((item, idx) => {
                  const isIncome = item.type === 'in';
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedFinanceDetail(item)}
                      className="px-4 py-3.5 hover:bg-[#19202B] cursor-pointer transition"
                    >
                      {/* Layout Smartphone: prima riga Data + Categoria + Importo, seconda riga Descrizione completa */}
                      <div className="sm:hidden space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[11px] font-bold text-[#697485] shrink-0">
                              {idx + 1}.
                            </span>
                            <span className="text-xs font-bold text-[#9BA3B0] shrink-0">
                              {new Date(`${item.date}T12:00:00`).toLocaleDateString('it-IT')}
                            </span>
                            {item.category && (
                              <span className="px-2 py-0.5 rounded-md bg-[#08090C] border border-[#232B38] text-[10px] font-bold text-[#D4D8DF] truncate">
                                {item.category}
                              </span>
                            )}
                          </div>

                          <span className={`font-black text-sm whitespace-nowrap shrink-0 ${isIncome ? 'text-[#8EC0DB]' : 'text-[#E88D8D]'}`}>
                            {isIncome ? '+' : '-'} € {Number(item.amount).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                          </span>
                        </div>

                        <div className="text-sm font-black text-[#F5F2EB] leading-snug break-words">
                          {item.description}
                        </div>

                        {item.notes && (
                          <div className="text-[11px] text-[#9BA3B0] line-clamp-1">
                            {item.notes}
                          </div>
                        )}
                      </div>

                      {/* Layout Tablet / Desktop */}
                      <div className="hidden sm:flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs text-[#697485] w-6 text-right shrink-0">{idx + 1}.</span>
                          <span className="text-xs font-bold text-[#9BA3B0] shrink-0">
                            {new Date(`${item.date}T12:00:00`).toLocaleDateString('it-IT')}
                          </span>
                          {item.category && (
                            <span className="px-2 py-0.5 rounded-md bg-[#08090C] border border-[#232B38] text-[11px] font-bold text-[#D4D8DF] shrink-0">
                              {item.category}
                            </span>
                          )}
                          <span className="font-bold text-sm text-white truncate">{item.description}</span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className={`font-black text-sm whitespace-nowrap ${isIncome ? 'text-[#8EC0DB]' : 'text-[#E88D8D]'}`}>
                            {isIncome ? '+' : '-'} € {Number(item.amount).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); openEditFinanceModal(item); }}
                            title="Modifica movimento"
                            className="p-1.5 text-[#9BA3B0] hover:text-white transition"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODALI */}
      {showWelcomePicker && (
        <div
          onClick={() => {
            if (typeof window !== 'undefined' && localStorage.getItem('tt_active_member')) {
              setShowWelcomePicker(false);
            }
          }}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#13171F] border border-[#C8A252]/60 rounded-3xl max-w-md w-full p-6 text-center space-y-5 relative"
          >
            {typeof window !== 'undefined' && localStorage.getItem('tt_active_member') && (
              <button
                type="button"
                onClick={() => setShowWelcomePicker(false)}
                title="Chiudi"
                className="absolute top-4 right-4 p-1.5 rounded-xl text-[#9BA3B0] hover:text-white hover:bg-[#19202B] transition"
              >
                <X className="w-5 h-5" />
              </button>
            )}
            <TimeTwistersEmblem className="w-24 h-24 mx-auto" />
            <div>
              <h3 className="text-xl font-black text-white">Chi sei?</h3>
              <p className="text-xs text-[#9BA3B0] mt-1">Seleziona il tuo profilo Time Twisters</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {BAND_MEMBERS.map(m => {
                const isSelected = activeMember === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => handleSelectMember(m.id)}
                    className={`p-3 rounded-2xl bg-[#08090C] border flex items-center gap-2.5 text-left transition ${
                      isSelected
                        ? 'border-[#C8A252] ring-1 ring-[#C8A252]/50 bg-[#19202B]'
                        : 'border-[#232B38] hover:border-[#C8A252]'
                    }`}
                  >
                    <MemberAvatar memberId={m.id} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white truncate">{m.name}</div>
                      <div className="text-[10px] text-[#9BA3B0] truncate">{m.shortRole}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {isPrintModalOpen && activeSetlist && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex justify-between items-center border-b border-[#1D2430] pb-3">
              <h3 className="text-lg font-black text-white">Stampa Scaletta A4</h3>
              <button onClick={() => setIsPrintModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { key: 'artist', label: 'Artista' },
                { key: 'key', label: 'Tonalità' },
                { key: 'chords', label: 'Accordi' },
                { key: 'bpm', label: 'BPM' },
                { key: 'bass2', label: 'Basso 2' },
                { key: 'acoustic', label: 'Acustica Frise' },
                { key: 'vocalFx', label: 'FX Marco' },
                { key: 'totta', label: 'Voce Totta' },
              ].map(col => (
                <label key={col.key} className="flex items-center justify-between p-3 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                  <span className="text-xs font-bold">{col.label}</span>
                  <input type="checkbox" checked={Boolean(printCols[col.key])} onChange={() => setPrintCols(p => ({ ...p, [col.key]: !p[col.key] }))} />
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsPrintModalOpen(false)} className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold">Annulla</button>
              <button onClick={() => { setIsPrintModalOpen(false); printSetlistA4({ activeSetlist, songs, printCols }); }} className="px-5 py-2.5 rounded-xl bg-[#C94A4A] text-white text-xs font-black">
                Stampa A4
              </button>
            </div>
          </div>
        </div>
      )}

      {isNotifPanelOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex justify-end">
          <div className="bg-[#13171F] border-l border-[#232B38] w-full max-w-md h-full flex flex-col">
            <div className="p-4 border-b border-[#232B38] flex items-center justify-between gap-2">
              <h3 className="font-black text-white flex items-center gap-2 shrink-0">
                <BellRing className="w-5 h-5 text-[#C8A252]" /> Notifiche
              </h3>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                {unreadNotifsCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-bold text-[#C8A252] hover:text-[#E6C77E] flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Segna lette
                  </button>
                )}
                <button
                  type="button"
                  disabled={visibleNotifications.length === 0 || isClearingNotifs}
                  onClick={handleClearAllNotifications}
                  className="px-2.5 py-1.5 rounded-lg bg-[#3A1D24] hover:bg-[#C94A4A] text-[#F0A3A3] hover:text-white border border-[#C94A4A]/50 text-xs font-black flex items-center gap-1 transition disabled:opacity-35 disabled:pointer-events-none"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isClearingNotifs ? 'Cancellazione...' : 'Cancella Notifiche'}</span>
                </button>
                <button type="button" onClick={() => setIsNotifPanelOpen(false)} className="text-[#9BA3B0] hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {visibleNotifications.length === 0 ? (
                <div className="text-center py-12 text-xs text-[#9BA3B0]">
                  Nessuna notifica presente.
                </div>
              ) : (
                visibleNotifications.map(notif => (
                  <div
                    key={notif.id}
                    onClick={() => { markNotificationAsRead(notif); if (notif.targetTab) { setActiveTab(notif.targetTab); setIsNotifPanelOpen(false); } }}
                    className="p-3.5 rounded-2xl bg-[#19202B] border border-[#232B38] cursor-pointer"
                  >
                    <div className="text-xs font-black text-white">{notif.title}</div>
                    <p className="text-xs text-[#D4D8DF] mt-1">{notif.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {selectedPropModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-start gap-2">
              <div>
                <h3 className="text-lg font-black text-white">{selectedPropModal.title}</h3>
                <p className="text-xs text-zinc-400">
                  {selectedPropModal.artist ? `${selectedPropModal.artist} • ` : ''}Proposta da {selectedPropModal.proposedBy || 'Band'} • {selectedPropModal.status || 'Da provare'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPropModal;
                    setSelectedPropModal(null);
                    openEditPropModal(target);
                  }}
                  title="Modifica dettagli proposta"
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button onClick={() => setSelectedPropModal(null)}><X className="w-5 h-5" /></button>
              </div>
            </div>

            {(selectedPropModal.link || selectedPropModal.songLink) && (
              <a
                href={selectedPropModal.link || selectedPropModal.songLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8EC0DB] hover:text-[#E6C77E] underline underline-offset-2"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Apri link canzone per ascoltare / studiare</span>
              </a>
            )}

            <div className="flex gap-2">
              {['yes', 'maybe', 'no'].map(val => (
                <button key={val} onClick={() => handleVoteProposal(selectedPropModal, val)} className={`flex-1 py-2 rounded-xl text-xs font-black border ${(selectedPropModal.votes || {})[activeMember] === val ? 'bg-emerald-600 text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-300'}`}>
                  {val === 'yes' ? '👍 Sì' : val === 'maybe' ? '🤔 Forse' : '👎 No'}
                </button>
              ))}
            </div>
            <div className="flex justify-between pt-3 border-t border-zinc-800">
              <button onClick={() => handleDeleteProposal(selectedPropModal)} className="px-3 py-2 rounded-xl bg-red-950 text-red-300 text-xs font-bold">Elimina</button>
              <div className="flex gap-2">
                <button onClick={() => handlePromoteProposal(selectedPropModal)} className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-black">Promuovi</button>
                <button onClick={() => setSelectedPropModal(null)} className="px-4 py-2 rounded-xl bg-zinc-800 text-xs font-bold">Chiudi</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DETTAGLIO CONCERTO */}
      {selectedConcertDetail && (() => {
        const linkedSetlist = setlists.find(s => s.concertId === selectedConcertDetail.id || s.id === selectedConcertDetail.setlistId);
        return (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-xs font-bold text-[#C8A252]">
                    {new Date(`${selectedConcertDetail.date}T12:00:00`).toLocaleDateString('it-IT', {
                      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </span>
                  <h3 className="text-xl font-black text-white mt-0.5">{selectedConcertDetail.venue}</h3>
                  <p className="text-xs text-[#9BA3B0] flex items-center gap-1.5 mt-1 flex-wrap">
                    {selectedConcertDetail.city && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#C94A4A]" /> {selectedConcertDetail.city}
                      </span>
                    )}
                    {selectedConcertDetail.status && (
                      <span className="px-2 py-0.5 rounded bg-[#19202B] text-[#E6C77E] font-bold text-[10px]">
                        {selectedConcertDetail.status}
                      </span>
                    )}
                  </p>
                </div>
                <button onClick={() => setSelectedConcertDetail(null)} className="text-[#9BA3B0] hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {(selectedConcertDetail.soundcheckTime || selectedConcertDetail.startTime || selectedConcertDetail.endTime) && (
                <div className="grid grid-cols-3 gap-2 bg-[#08090C] border border-[#232B38] p-3 rounded-xl text-center">
                  <div>
                    <span className="text-[10px] text-[#9BA3B0] block">Soundcheck</span>
                    <span className="text-xs font-black text-[#8EC0DB]">{selectedConcertDetail.soundcheckTime || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#9BA3B0] block">Inizio</span>
                    <span className="text-xs font-black text-[#E6C77E]">{selectedConcertDetail.startTime || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#9BA3B0] block">Fine</span>
                    <span className="text-xs font-black text-[#E88D8D]">{selectedConcertDetail.endTime || '—'}</span>
                  </div>
                </div>
              )}

              <div className="bg-[#08090C] border border-[#232B38] p-3 rounded-xl flex items-center justify-between gap-2">
                <div className="text-xs min-w-0">
                  <span className="text-[#9BA3B0] font-bold block">Scaletta collegata</span>
                  {linkedSetlist ? (
                    <span className="text-[#E6C77E] font-black truncate block mt-0.5">
                      {linkedSetlist.name} ({linkedSetlist.items?.length || 0} brani)
                    </span>
                  ) : (
                    <span className="text-[#697485] italic block mt-0.5">Nessuna scaletta collegata</span>
                  )}
                </div>
                {linkedSetlist && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSetlistId(linkedSetlist.id);
                      setSelectedConcertDetail(null);
                      setActiveTab('setlist');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#19202B] hover:bg-[#232C3B] text-xs font-black text-[#E6C77E] border border-[#232B38] shrink-0"
                  >
                    Apri Scaletta
                  </button>
                )}
              </div>

              {selectedConcertDetail.notes && (
                <p className="text-xs text-[#D4D8DF] bg-[#08090C] border border-[#232B38] p-3 rounded-xl">
                  {selectedConcertDetail.notes}
                </p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-[#1D2430]">
                <button
                  type="button"
                  onClick={() => handleDeleteConcert(selectedConcertDetail)}
                  className="px-3.5 py-2 rounded-xl bg-[#3A1D24] hover:bg-[#C94A4A] text-[#F0A3A3] hover:text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Elimina
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedConcertDetail;
                      setSelectedConcertDetail(null);
                      openEditConcertModal(target);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#4E7D96] hover:bg-[#5E91AC] text-white text-xs font-black flex items-center gap-1.5 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Modifica
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedConcertDetail(null)}
                    className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold"
                  >
                    Chiudi
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* DETTAGLIO MOVIMENTO CASSA (con Modifica e Elimina solo qui) */}
      {selectedFinanceDetail && (() => {
        const isIncome = selectedFinanceDetail.type === 'in';
        return (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#C8A252]">
                      {new Date(`${selectedFinanceDetail.date}T12:00:00`).toLocaleDateString('it-IT', {
                        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                      })}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${
                        isIncome
                          ? 'bg-[#182934] border-[#4E7D96] text-[#8EC0DB]'
                          : 'bg-[#3A1D24] border-[#C94A4A] text-[#E88D8D]'
                      }`}
                    >
                      {isIncome ? 'Entrata' : 'Uscita'}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white mt-1.5 leading-snug">
                    {selectedFinanceDetail.description}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFinanceDetail(null)}
                  className="text-[#9BA3B0] hover:text-white shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 bg-[#08090C] border border-[#232B38] p-3.5 rounded-xl">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#9BA3B0] block">Importo</span>
                  <span className={`text-lg font-black mt-0.5 block ${isIncome ? 'text-[#8EC0DB]' : 'text-[#E88D8D]'}`}>
                    {isIncome ? '+' : '-'} € {Number(selectedFinanceDetail.amount).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#9BA3B0] block">Categoria</span>
                  <span className="text-sm font-black text-[#E6C77E] mt-1 block">
                    {selectedFinanceDetail.category || (isIncome ? 'Cachet Live' : 'Uscita')}
                  </span>
                </div>
              </div>

              {selectedFinanceDetail.notes && (
                <div className="bg-[#08090C] border border-[#232B38] p-3 rounded-xl">
                  <span className="text-[10px] font-bold uppercase text-[#9BA3B0] block mb-1">Note</span>
                  <p className="text-xs text-[#D4D8DF] whitespace-pre-wrap">{selectedFinanceDetail.notes}</p>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-[#1D2430]">
                <button
                  type="button"
                  onClick={() => handleDeleteFinance(selectedFinanceDetail.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#3A1D24] hover:bg-[#C94A4A] text-[#F0A3A3] hover:text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Elimina
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedFinanceDetail;
                      setSelectedFinanceDetail(null);
                      openEditFinanceModal(target);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#4E7D96] hover:bg-[#5E91AC] text-white text-xs font-black flex items-center gap-1.5 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Modifica
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedFinanceDetail(null)}
                    className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold"
                  >
                    Chiudi
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CENTRO CONTROLLO & IMPOSTAZIONI (SOLO MARCO) */}
      {activeMember === 'Marco' && isSettingsModalOpen && (
        <div
          onClick={() => setIsSettingsModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#13171F] border border-[#C8A252]/50 rounded-2xl max-w-lg w-full p-6 space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#C8A252]" />
                <span>Centro Controllo & Impostazioni</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsSettingsModalOpen(false)}
                className="text-[#9BA3B0] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-[#C8A252] flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" /> Gestione Notifiche (Valida per tutta la band)
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await registerPushTokenForMember(activeMember);
                    if (res.ok) {
                      showToast('Token push dispositivo aggiornato su Firestore!');
                    } else {
                      showToast(`Stato push: ${res.reason}`, 'info');
                    }
                  }}
                  className="text-[11px] font-bold text-[#8EC0DB] hover:text-white underline underline-offset-2"
                >
                  Aggiorna dispositivo
                </button>
              </div>

              <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                <div>
                  <span className="text-sm font-black text-[#F5F2EB] block">Notifiche attive per tutti i membri</span>
                  <span className="text-[11px] text-[#9BA3B0]">Se disattivato, nessun membro riceverà notifiche</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifSettings.masterEnabled !== false}
                  onChange={(e) => handleUpdateNotifSetting('masterEnabled', e.target.checked)}
                  className="accent-[#C8A252] w-5 h-5"
                />
              </label>

              <div className={`space-y-2 transition-opacity ${notifSettings.masterEnabled === false ? 'opacity-45 pointer-events-none' : ''}`}>
                {NOTIF_CATEGORIES.map((cat) => (
                  <label
                    key={cat.key}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#08090C]/80 border border-[#232B38] hover:border-[#344054] cursor-pointer"
                  >
                    <div className="pr-3">
                      <span className="text-xs font-bold text-[#F5F2EB] block">{cat.label}</span>
                      <span className="text-[11px] text-[#9BA3B0] block">{cat.desc}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifSettings[cat.key] !== false}
                      onChange={(e) => handleUpdateNotifSetting(cat.key, e.target.checked)}
                      className="accent-[#4E7D96] w-4 h-4 shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#1D2430]">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-[#8EC0DB] block">
                  Backup & Ripristino Dati
                </span>
                <p className="text-[11px] text-[#9BA3B0] mt-0.5">
                  Salva una copia completa su file JSON ({songs.length} brani, {proposals.length} proposte, {setlists.length} scalette, {concerts.length} concerti, {gearItems.length} attrezzature, {finances.length} movimenti cassa).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="px-4 py-3 rounded-xl bg-[#4E7D96] hover:bg-[#5E91AC] text-white text-xs font-black flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Scarica Backup (.json)</span>
                </button>

                <button
                  type="button"
                  disabled={isRestoringBackup}
                  onClick={() => backupFileInputRef.current?.click()}
                  className="px-4 py-3 rounded-xl bg-[#19202B] hover:bg-[#232C3B] border border-[#232B38] text-[#E6C77E] text-xs font-black flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>{isRestoringBackup ? 'Ripristino in corso...' : 'Ripristina da Backup'}</span>
                </button>
              </div>

              <input
                ref={backupFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportBackupFile}
                className="hidden"
              />
            </div>

            <div className="flex justify-end pt-2 border-t border-[#1D2430]">
              <button
                type="button"
                onClick={() => setIsSettingsModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-xs font-bold text-[#F5F2EB]"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE BRANO */}
      {isSongModalOpen && editingSong && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-xl w-full p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3">
              <h3 className="text-lg font-black text-white">
                {editingSong.id ? 'Modifica Brano' : 'Nuovo Brano'}
              </h3>
              <button type="button" onClick={() => { setIsSongModalOpen(false); setEditingSong(null); }} className="text-[#9BA3B0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSong} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Titolo *</label>
                  <input
                    required
                    placeholder="Titolo *"
                    value={editingSong.title}
                    onChange={e => setEditingSong({ ...editingSong, title: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Artista *</label>
                  <input
                    required
                    placeholder="Artista *"
                    value={editingSong.artist}
                    onChange={e => setEditingSong({ ...editingSong, artist: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Tipo</label>
                  <select
                    value={editingSong.type}
                    onChange={e => setEditingSong({ ...editingSong, type: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2.5 py-2 text-sm text-white"
                  >
                    <option value="V">V = Veloce</option>
                    <option value="M">M = Media</option>
                    <option value="L">L = Lenta</option>
                    <option value="">- Nessuno</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Tonalità</label>
                  <input
                    placeholder="Tonalità"
                    value={editingSong.key}
                    onChange={e => setEditingSong({ ...editingSong, key: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Accordi</label>
                  <input
                    placeholder="Accordi"
                    value={editingSong.chords}
                    onChange={e => setEditingSong({ ...editingSong, chords: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">BPM</label>
                  <input
                    type="number"
                    placeholder="BPM"
                    value={editingSong.bpm}
                    onChange={e => setEditingSong({ ...editingSong, bpm: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#8EC0DB] mb-1">Durata (mm:ss)</label>
                  <input
                    placeholder="03:45"
                    value={editingSong.duration}
                    onChange={e => setEditingSong({ ...editingSong, duration: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                  <span className="text-xs font-bold text-[#8EC0DB]">🎸 Basso 2</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editingSong.bass2)}
                    onChange={e => setEditingSong({ ...editingSong, bass2: e.target.checked })}
                    className="accent-[#4E7D96] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                  <span className="text-xs font-bold text-[#DFBE75]">🪕 Chitarra Acustica</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editingSong.acoustic)}
                    onChange={e => setEditingSong({ ...editingSong, acoustic: e.target.checked })}
                    className="accent-[#C8A252] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                  <span className="text-xs font-bold text-[#E88D8D]">🎤 Voce Totta</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editingSong.totta)}
                    onChange={e => setEditingSong({ ...editingSong, totta: e.target.checked })}
                    className="accent-[#C94A4A] w-4 h-4"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#E88D8D] mb-1">🎙️ FX Marco</label>
                  <input
                    placeholder="FX Marco"
                    value={editingSong.fxMarco}
                    onChange={e => setEditingSong({ ...editingSong, fxMarco: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#F0A3A3] mb-1">🎙️ FX Totta</label>
                  <input
                    placeholder="FX Totta"
                    value={editingSong.fxTotta}
                    onChange={e => setEditingSong({ ...editingSong, fxTotta: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9AD0EC] mb-1">🎙️ FX Pippo</label>
                  <input
                    placeholder="FX Pippo"
                    value={editingSong.fxPippo}
                    onChange={e => setEditingSong({ ...editingSong, fxPippo: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#8EC0DB] mb-1">🔗 Link Canzone (YouTube, Spotify, ecc.)</label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... oppure link Spotify / tab"
                  value={editingSong.link}
                  onChange={e => setEditingSong({ ...editingSong, link: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Note</label>
                <textarea
                  rows={3}
                  placeholder="Note"
                  value={editingSong.notes}
                  onChange={e => setEditingSong({ ...editingSong, notes: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white resize-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1D2430]">
                {editingSong.id ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteSong(editingSong)}
                    className="px-3.5 py-2 rounded-xl bg-[#3A1D24] hover:bg-[#C94A4A] text-[#F0A3A3] hover:text-white text-xs font-black flex items-center gap-1.5 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Elimina
                  </button>
                ) : <div />}

                <div className="flex gap-2">
                  <button type="button" onClick={() => { setIsSongModalOpen(false); setEditingSong(null); }} className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold">Annulla</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[#C94A4A] text-white text-xs font-black">Salva</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {isPropModalOpen && editingProp && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-xl w-full p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3">
              <h3 className="text-lg font-black text-white">
                {editingProp.id ? 'Modifica Proposta' : `Nuova Proposta (${activeMember})`}
              </h3>
              <button type="button" onClick={() => { setIsPropModalOpen(false); setEditingProp(null); }} className="text-[#9BA3B0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProposal} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Titolo *</label>
                  <input
                    required
                    placeholder="Titolo *"
                    value={editingProp.title}
                    onChange={e => setEditingProp({ ...editingProp, title: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Artista *</label>
                  <input
                    required
                    placeholder="Artista *"
                    value={editingProp.artist}
                    onChange={e => setEditingProp({ ...editingProp, artist: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#DFBE75] mb-1">Proposto da</label>
                  <select
                    value={editingProp.proposedBy || activeMember}
                    onChange={e => setEditingProp({ ...editingProp, proposedBy: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {BAND_MEMBERS.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#DFBE75] mb-1">Stato Proposta</label>
                  <select
                    value={editingProp.status || 'Da provare'}
                    onChange={e => setEditingProp({ ...editingProp, status: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="Da provare">Da provare</option>
                    <option value="In prova">In prova</option>
                    <option value="In stand-by">In stand-by</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Tipo</label>
                  <select
                    value={editingProp.type}
                    onChange={e => setEditingProp({ ...editingProp, type: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2.5 py-2 text-sm text-white"
                  >
                    <option value="V">V = Veloce</option>
                    <option value="M">M = Media</option>
                    <option value="L">L = Lenta</option>
                    <option value="">- Nessuno</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Tonalità</label>
                  <input
                    placeholder="Tonalità"
                    value={editingProp.key}
                    onChange={e => setEditingProp({ ...editingProp, key: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Accordi</label>
                  <input
                    placeholder="Accordi"
                    value={editingProp.chords}
                    onChange={e => setEditingProp({ ...editingProp, chords: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">BPM</label>
                  <input
                    type="number"
                    placeholder="BPM"
                    value={editingProp.bpm}
                    onChange={e => setEditingProp({ ...editingProp, bpm: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#8EC0DB] mb-1">Durata (mm:ss)</label>
                  <input
                    placeholder="03:45"
                    value={editingProp.duration}
                    onChange={e => setEditingProp({ ...editingProp, duration: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                  <span className="text-xs font-bold text-[#8EC0DB]">🎸 Basso 2</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProp.bass2)}
                    onChange={e => setEditingProp({ ...editingProp, bass2: e.target.checked })}
                    className="accent-[#4E7D96] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                  <span className="text-xs font-bold text-[#DFBE75]">🪕 Chitarra Acustica</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProp.acoustic)}
                    onChange={e => setEditingProp({ ...editingProp, acoustic: e.target.checked })}
                    className="accent-[#C8A252] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                  <span className="text-xs font-bold text-[#E88D8D]">🎤 Voce Totta</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editingProp.totta)}
                    onChange={e => setEditingProp({ ...editingProp, totta: e.target.checked })}
                    className="accent-[#C94A4A] w-4 h-4"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#E88D8D] mb-1">🎙️ FX Marco</label>
                  <input
                    placeholder="FX Marco"
                    value={editingProp.fxMarco}
                    onChange={e => setEditingProp({ ...editingProp, fxMarco: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#F0A3A3] mb-1">🎙️ FX Totta</label>
                  <input
                    placeholder="FX Totta"
                    value={editingProp.fxTotta}
                    onChange={e => setEditingProp({ ...editingProp, fxTotta: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9AD0EC] mb-1">🎙️ FX Pippo</label>
                  <input
                    placeholder="FX Pippo"
                    value={editingProp.fxPippo}
                    onChange={e => setEditingProp({ ...editingProp, fxPippo: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#8EC0DB] mb-1">🔗 Link Canzone (YouTube, Spotify, ecc.)</label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... oppure link Spotify / tab"
                  value={editingProp.link}
                  onChange={e => setEditingProp({ ...editingProp, link: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Note</label>
                <textarea
                  rows={3}
                  placeholder="Note"
                  value={editingProp.notes}
                  onChange={e => setEditingProp({ ...editingProp, notes: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1D2430]">
                <button type="button" onClick={() => { setIsPropModalOpen(false); setEditingProp(null); }} className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold">Annulla</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#C8A252] text-[#08090C] text-xs font-black">
                  {editingProp.id ? 'Salva Proposta' : 'Inserisci'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isNewSetlistModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-black text-white">Nuova Scaletta</h3>
            <form onSubmit={handleCreateSetlist} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Nome scaletta *</label>
                <input
                  required
                  placeholder="Es. Scaletta Live 19 Dicembre *"
                  value={newSetlistForm.name}
                  onChange={e => setNewSetlistForm({ ...newSetlistForm, name: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#C8A252] mb-1">Collega a concerto (opzionale)</label>
                <select
                  value={newSetlistForm.concertId}
                  onChange={e => setNewSetlistForm({ ...newSetlistForm, concertId: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option value="">— Nessun concerto —</option>
                  {concerts.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.venue} {c.date ? `(${new Date(`${c.date}T12:00:00`).toLocaleDateString('it-IT')})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsNewSetlistModalOpen(false)} className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold">Annulla</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#C94A4A] text-white text-xs font-black">Crea</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODALE NUOVO / MODIFICA CONCERTO */}
      {isConcertModalOpen && editingConcert && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-lg w-full p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3">
              <h3 className="text-lg font-black text-white">
                {editingConcert.id ? 'Modifica Concerto' : 'Nuovo Concerto'}
              </h3>
              <button
                type="button"
                onClick={() => { setIsConcertModalOpen(false); setEditingConcert(null); }}
                className="text-[#9BA3B0] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveConcert} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Nome concerto *</label>
                <input
                  required
                  placeholder="Nome concerto / locale *"
                  value={editingConcert.venue}
                  onChange={e => setEditingConcert({ ...editingConcert, venue: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Data *</label>
                  <input
                    required
                    type="date"
                    value={editingConcert.date}
                    onChange={e => setEditingConcert({ ...editingConcert, date: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Località *</label>
                  <input
                    required
                    placeholder="Località *"
                    value={editingConcert.city}
                    onChange={e => setEditingConcert({ ...editingConcert, city: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Stato</label>
                  <select
                    value={editingConcert.status}
                    onChange={e => setEditingConcert({ ...editingConcert, status: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="Prossimo">Prossimo</option>
                    <option value="Confermato">Confermato</option>
                    <option value="In trattativa">In trattativa</option>
                    <option value="Effettuato">Effettuato</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#C8A252] mb-1">Scaletta collegata</label>
                  <select
                    value={editingConcert.setlistId || ''}
                    onChange={e => setEditingConcert({ ...editingConcert, setlistId: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="">— Nessuna scaletta —</option>
                    {setlists.map(sl => (
                      <option key={sl.id} value={sl.id}>{sl.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#8EC0DB] mb-1">Soundcheck (hh:mm)</label>
                  <input
                    type="time"
                    value={editingConcert.soundcheckTime || ''}
                    onChange={e => setEditingConcert({ ...editingConcert, soundcheckTime: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#E6C77E] mb-1">Inizio live (hh:mm)</label>
                  <input
                    type="time"
                    value={editingConcert.startTime || ''}
                    onChange={e => setEditingConcert({ ...editingConcert, startTime: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#E88D8D] mb-1">Fine live (hh:mm)</label>
                  <input
                    type="time"
                    value={editingConcert.endTime || ''}
                    onChange={e => setEditingConcert({ ...editingConcert, endTime: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2.5 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Note</label>
                <textarea
                  rows={2}
                  placeholder="Note opzionali..."
                  value={editingConcert.notes}
                  onChange={e => setEditingConcert({ ...editingConcert, notes: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1D2430]">
                <button
                  type="button"
                  onClick={() => { setIsConcertModalOpen(false); setEditingConcert(null); }}
                  className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#C94A4A] text-white text-xs font-black"
                >
                  Salva
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isGearModalOpen && editingGear && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-lg w-full p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3">
              <h3 className="text-lg font-black text-white">
                {editingGear.id ? 'Modifica Attrezzatura' : 'Nuova Attrezzatura'}
              </h3>
              <button
                type="button"
                onClick={() => { setIsGearModalOpen(false); setEditingGear(null); }}
                className="text-[#9BA3B0] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGear} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Oggetto / Strumento *</label>
                <input
                  required
                  placeholder="Es. Shure SM58, Cavi XLR 6m, Mixer PA di riserva..."
                  value={editingGear.name}
                  onChange={e => setEditingGear({ ...editingGear, name: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Disponibilità</label>
                  <select
                    value={editingGear.availability || 'Disponibile'}
                    onChange={e => setEditingGear({ ...editingGear, availability: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {GEAR_AVAILABILITY.map(av => (
                      <option key={av} value={av}>{av}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Proprietario / Responsabile *</label>
                  <select
                    value={editingGear.owner}
                    onChange={e => setEditingGear({ ...editingGear, owner: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="BAND">🎛️ Band (Comune)</option>
                    {BAND_MEMBERS.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.shortRole})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Categoria</label>
                  <select
                    value={editingGear.category}
                    onChange={e => setEditingGear({ ...editingGear, category: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {GEAR_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Quantità</label>
                  <input
                    type="number"
                    min="1"
                    value={editingGear.quantity}
                    onChange={e => setEditingGear({ ...editingGear, quantity: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              {editingGear.availability && editingGear.availability !== 'Disponibile' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#E88D8D] mb-1">Priorità</label>
                    <select
                      value={editingGear.priority || 'Media'}
                      onChange={e => setEditingGear({ ...editingGear, priority: e.target.value })}
                      className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                    >
                      {GEAR_PRIORITIES.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#8EC0DB] mb-1">Costo stimato (€)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Es. 60"
                      value={editingGear.estimatedCost}
                      onChange={e => setEditingGear({ ...editingGear, estimatedCost: e.target.value })}
                      className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Stato attuale</label>
                  <select
                    value={editingGear.status}
                    onChange={e => setEditingGear({ ...editingGear, status: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  >
                    {GEAR_STATUSES.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              )}

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#08090C] border border-[#232B38] cursor-pointer">
                <div>
                  <span className="text-xs font-black text-[#E6C77E] block">✅ Includi nella Checklist Live</span>
                  <span className="text-[11px] text-[#9BA3B0]">Mostra tra le cose da portare ai concerti</span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(editingGear.bringToLive)}
                  onChange={e => setEditingGear({ ...editingGear, bringToLive: e.target.checked })}
                  className="accent-[#C8A252] w-4 h-4"
                />
              </label>

              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Note brevi</label>
                <textarea
                  rows={2}
                  placeholder="Es. Canale mixer, fornitore service, modello, custodia..."
                  value={editingGear.notes}
                  onChange={e => setEditingGear({ ...editingGear, notes: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white resize-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1D2430]">
                {editingGear.id ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = editingGear;
                      setIsGearModalOpen(false);
                      setEditingGear(null);
                      handleDeleteGear(target);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#3A1D24] hover:bg-[#C94A4A] text-[#F0A3A3] hover:text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Elimina
                  </button>
                ) : <div />}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setIsGearModalOpen(false); setEditingGear(null); }}
                    className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold"
                  >
                    Annulla
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[#C8A252] text-[#08090C] text-xs font-black"
                  >
                    Salva
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {isFinanceModalOpen && editingFinance && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#13171F] border border-[#232B38] rounded-2xl max-w-md w-full p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#1D2430] pb-3">
              <h3 className="text-lg font-black text-white">
                {editingFinance.id ? 'Modifica Movimento Cassa' : 'Nuovo Movimento Cassa'}
              </h3>
              <button
                type="button"
                onClick={() => { setIsFinanceModalOpen(false); setEditingFinance(createEmptyFinanceForm()); }}
                className="text-[#9BA3B0] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveFinance} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditingFinance({ ...editingFinance, type: 'in', category: 'Cachet Live' })}
                  className={`py-2 rounded-xl text-xs font-black border ${editingFinance.type === 'in' ? 'bg-[#4E7D96] text-white' : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0]'}`}
                >
                  + ENTRATA
                </button>
                <button
                  type="button"
                  onClick={() => setEditingFinance({ ...editingFinance, type: 'out', category: 'Noleggio' })}
                  className={`py-2 rounded-xl text-xs font-black border ${editingFinance.type === 'out' ? 'bg-[#C94A4A] text-white' : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0]'}`}
                >
                  - USCITA
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Data *</label>
                  <input
                    required
                    type="date"
                    value={editingFinance.date}
                    onChange={e => setEditingFinance({ ...editingFinance, date: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Importo € *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={editingFinance.amount}
                    onChange={e => setEditingFinance({ ...editingFinance, amount: e.target.value })}
                    className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Categoria</label>
                <input
                  placeholder="Es. Cachet Live, Sala Prove, Noleggio, Attrezzatura..."
                  value={editingFinance.category}
                  onChange={e => setEditingFinance({ ...editingFinance, category: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Descrizione *</label>
                <input
                  required
                  placeholder="Descrizione *"
                  value={editingFinance.description}
                  onChange={e => setEditingFinance({ ...editingFinance, description: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#9BA3B0] mb-1">Note</label>
                <textarea
                  rows={2}
                  placeholder="Note opzionali..."
                  value={editingFinance.notes}
                  onChange={e => setEditingFinance({ ...editingFinance, notes: e.target.value })}
                  className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-sm text-white resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#1D2430]">
                <button
                  type="button"
                  onClick={() => { setIsFinanceModalOpen(false); setEditingFinance(createEmptyFinanceForm()); }}
                  className="px-4 py-2 rounded-xl bg-[#19202B] text-xs font-bold"
                >
                  Annulla
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#4E7D96] text-white text-xs font-black">
                  {editingFinance.id ? 'Aggiorna' : 'Registra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;