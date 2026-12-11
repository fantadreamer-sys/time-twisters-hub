import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  BellRing,
  BellOff,
  Edit3,
  Plus,
  X,
  Trash2,
  History
} from 'lucide-react';
import { BAND_MEMBERS } from '../../constants/band';

const getTodayLocalStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const findClosestRehearsalOrConcertDate = (events, todayStr) => {
  const validEvents = (events || []).filter(
    ev => (ev.type === 'P' || ev.type === 'C') && Boolean(ev.date)
  );
  if (validEvents.length === 0) return todayStr;

  const upcoming = validEvents
    .filter(ev => ev.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (upcoming.length > 0) return upcoming[0].date;

  const past = validEvents
    .filter(ev => ev.date < todayStr)
    .sort((a, b) => b.date.localeCompare(a.date));

  return past[0].date;
};

export default function CalendarioTab({
  user,
  activeMember,
  calendarEvents,
  toggleMyUnavailability,
  handleToggleEventBell,
  handleSaveDayEvent,
  handleDeleteDayEvent,
  onImportPastConcerts,
  isImportingPastConcerts = false
}) {
  const todayStr = useMemo(() => getTodayLocalStr(), []);
  const initialDateStr = useMemo(
    () => findClosestRehearsalOrConcertDate(calendarEvents, todayStr),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [calYear, setCalYear] = useState(() => Number(initialDateStr.slice(0, 4)));
  const [calMonth, setCalMonth] = useState(() => Number(initialDateStr.slice(5, 7)) - 1);
  const [selectedDayStr, setSelectedDayStr] = useState(initialDateStr);
  const hasUserNavigatedRef = useRef(false);

  const [isEditingDayEvent, setIsEditingDayEvent] = useState(false);
  const [dayEventForm, setDayEventForm] = useState({
    type: 'P',
    title: '',
    startTime: '',
    endTime: '',
    rehearsalRoom: '',
    soundcheckTime: '',
    venue: '',
    notes: '',
    notifyEnabled: false
  });

  useEffect(() => {
    if (hasUserNavigatedRef.current || calendarEvents.length === 0) return;
    const closestDate = findClosestRehearsalOrConcertDate(calendarEvents, todayStr);
    setSelectedDayStr(closestDate);
    setCalYear(Number(closestDate.slice(0, 4)));
    setCalMonth(Number(closestDate.slice(5, 7)) - 1);
  }, [calendarEvents, todayStr]);

  const shiftMonth = (delta) => {
    hasUserNavigatedRef.current = true;
    const target = new Date(calYear, calMonth + delta, 1);
    setCalYear(target.getFullYear());
    setCalMonth(target.getMonth());
  };

  const shiftYear = (delta) => {
    hasUserNavigatedRef.current = true;
    setCalYear(y => y + delta);
  };

  const handleJumpToday = () => {
    hasUserNavigatedRef.current = true;
    setCalYear(Number(todayStr.slice(0, 4)));
    setCalMonth(Number(todayStr.slice(5, 7)) - 1);
    setSelectedDayStr(todayStr);
    setIsEditingDayEvent(false);
  };

  const selectedDayEvents = useMemo(
    () => calendarEvents.filter(ev => ev.date === selectedDayStr),
    [calendarEvents, selectedDayStr]
  );

  const openDayEventEditor = (ev) => {
    setDayEventForm({
      type: ev?.type && ev.type !== 'X' ? ev.type : 'P',
      title: ev?.type !== 'X' ? (ev?.title || '') : '',
      startTime: ev?.startTime || '',
      endTime: ev?.endTime || '',
      rehearsalRoom: ev?.rehearsalRoom || '',
      soundcheckTime: ev?.soundcheckTime || '',
      venue: ev?.venue || '',
      notes: ev?.notes || '',
      notifyEnabled: Boolean(ev?.notifyEnabled)
    });
    setIsEditingDayEvent(true);
  };

  const onSubmitEvent = async (e) => {
    e.preventDefault();
    if (!user || !selectedDayStr) return;
    const existing = calendarEvents.find(ev => ev.date === selectedDayStr);
    await handleSaveDayEvent({ selectedDayStr, existing, dayEventForm });
    setIsEditingDayEvent(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#13171F] p-4 rounded-2xl border border-[#232B38] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#F5F2EB] flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[#4E7D96]" />
            Calendario — Disponibilità e Promemoria
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {typeof onImportPastConcerts === 'function' && (
            <button
              type="button"
              disabled={!user || isImportingPastConcerts}
              onClick={onImportPastConcerts}
              className="px-3 py-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] border border-emerald-500/40 text-emerald-300 text-xs font-black flex items-center gap-1.5 transition disabled:opacity-40"
            >
              <History className="w-3.5 h-3.5" />
              <span>{isImportingPastConcerts ? 'Importazione...' : 'Importa concerti passati'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleJumpToday}
            className="px-3 py-2 rounded-xl bg-[#08090C] hover:bg-[#19202B] border border-[#232B38] text-xs font-black text-[#E6C77E] transition"
          >
            Oggi
          </button>

          {/* SELETTORE ANNO DINAMICO (PRECEDENTE / SUCCESSIVO) */}
          <div className="flex items-center bg-[#08090C] p-1 rounded-xl border border-[#232B38] gap-1">
            <button
              type="button"
              onClick={() => shiftYear(-1)}
              title="Anno precedente"
              className="p-1.5 rounded-lg hover:bg-[#19202B] text-[#9BA3B0] hover:text-white transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 py-1 text-xs font-black text-[#F5F2EB] select-none">
              {calYear}
            </span>
            <button
              type="button"
              onClick={() => shiftYear(1)}
              title="Anno successivo"
              className="p-1.5 rounded-lg hover:bg-[#19202B] text-[#9BA3B0] hover:text-white transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* GRIGLIA MENSILE */}
        <div className="lg:col-span-2 bg-[#13171F] border border-[#232B38] rounded-2xl p-4">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              title="Mese precedente"
              className="p-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-black uppercase tracking-wide text-[#C8A252]">
              {new Date(calYear, calMonth, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}
            </h3>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              title="Mese successivo"
              className="p-2 rounded-xl bg-[#19202B] hover:bg-[#232C3B] text-[#F5F2EB] transition"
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
                cells.push(<div key={`empty_${i}`} className="h-24 md:h-28 rounded-xl bg-[#08090C]/40" />);
              }

              for (let d = 1; d <= daysInMonth; d++) {
                const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                const ev = calendarEvents.find(x => x.date === dateStr);
                const isSelected = selectedDayStr === dateStr;
                const unavList = ev?.unavailable || [];

                cells.push(
                  <button
                    type="button"
                    key={dateStr}
                    onClick={() => {
                      hasUserNavigatedRef.current = true;
                      setSelectedDayStr(dateStr);
                      setIsEditingDayEvent(false);
                    }}
                    className={`h-24 md:h-28 rounded-xl p-1.5 border text-left flex flex-col justify-between transition relative overflow-hidden ${
                      isSelected
                        ? ev?.type === 'C'
                          ? 'ring-2 ring-[#C8A252] border-emerald-400 bg-emerald-950/75'
                          : 'ring-2 ring-[#C8A252] border-[#C8A252] bg-[#1D2430]'
                        : ev?.type === 'C'
                        ? 'bg-emerald-950/60 border-emerald-500/70'
                        : ev?.type === 'P'
                        ? 'bg-[#1A2E3B]/70 border-[#4E7D96]/55'
                        : 'bg-[#08090C]/75 border-[#1D2430]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-black ${
                          isSelected
                            ? 'text-[#C8A252]'
                            : ev?.type === 'C'
                            ? 'text-emerald-300'
                            : 'text-[#D4D8DF]'
                        }`}
                      >
                        {d}
                      </span>
                      <div className="flex items-center gap-1">
                        {ev?.notifyEnabled && <BellRing className="w-3 h-3 text-[#C8A252]" />}
                        {ev?.type === 'C' && <span className="px-1.5 rounded bg-emerald-600 text-[#F5F2EB] text-[10px] font-black">C</span>}
                        {ev?.type === 'P' && <span className="px-1.5 rounded bg-[#4E7D96] text-[#F5F2EB] text-[10px] font-black">P</span>}
                      </div>
                    </div>

                    <div className="space-y-0.5 w-full">
                      {ev?.title && ev.type !== 'X' && (
                        <p className="text-[10px] font-bold text-[#F5F2EB] line-clamp-2 leading-tight">
                          {ev.title}
                        </p>
                      )}
                      {unavList.length > 0 && (
                        <div
                          title={`Assenti: ${unavList.join(', ')}`}
                          className="px-1 py-0.5 rounded bg-[#3A1D24]/85 border border-[#C94A4A]/45 text-[9px] text-[#F0A3A3] font-extrabold leading-tight line-clamp-2"
                        >
                          X: {unavList.join(', ')}
                        </div>
                      )}
                    </div>
                  </button>
                );
              }
              return cells;
            })()}
          </div>
        </div>

        {/* COLONNA DESTRA: 2 RIQUADRI COMPLETAMENTE SEPARATI */}
        <div className="space-y-4">
          {(() => {
            const ev = selectedDayEvents[0];
            const unav = ev?.unavailable || [];
            const amIUnavailable = unav.includes(activeMember);
            const presentMembers = BAND_MEMBERS.filter(m => !unav.includes(m.id));
            const isBellOn = Boolean(ev?.notifyEnabled);

            return (
              <>
                {/* RIQUADRO 1: SOLO VISUALIZZAZIONE DETTAGLIO GIORNO */}
                <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-5 space-y-4 shadow-lg">
                  <div className="flex items-start justify-between gap-2 border-b border-[#1D2430] pb-3">
                    <div>
                      <span className="text-[11px] font-bold text-[#9BA3B0] uppercase tracking-wider">
                        Dettaglio Giorno
                      </span>
                      <h3 className="text-lg font-black text-[#C8A252] capitalize">
                        {new Date(`${selectedDayStr}T12:00:00`).toLocaleDateString('it-IT', {
                          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                        })}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleEventBell(selectedDayStr, ev, dayEventForm, setDayEventForm)}
                      title={isBellOn ? 'Disattiva notifica' : 'Attiva notifica'}
                      className={`px-3 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 transition shrink-0 ${
                        isBellOn
                          ? 'bg-[#C8A252]/20 border-[#C8A252] text-[#DFBE75]'
                          : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0] hover:text-[#F5F2EB]'
                      }`}
                    >
                      {isBellOn ? <BellRing className="w-4 h-4 text-[#C8A252]" /> : <BellOff className="w-4 h-4" />}
                      <span>{isBellOn ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>

                  {ev && ev.type !== 'X' ? (
                    <div
                      className={`p-3.5 rounded-xl border space-y-2 ${
                        ev.type === 'C'
                          ? 'bg-emerald-950/50 border-emerald-500/55'
                          : 'bg-[#182733]/60 border-[#4E7D96]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                            ev.type === 'C'
                              ? 'bg-emerald-600 text-[#F5F2EB]'
                              : 'bg-[#4E7D96] text-[#F5F2EB]'
                          }`}
                        >
                          {ev.type === 'C' ? '🎸 Concerto Live' : '🥁 Prova Band'}
                        </span>
                      </div>

                      <h4 className="text-base font-black text-[#F5F2EB]">{ev.title}</h4>

                      {ev.type === 'P' && (ev.startTime || ev.endTime || ev.rehearsalRoom) && (
                        <div className="space-y-1 text-xs pt-1 border-t border-white/10">
                          {(ev.startTime || ev.endTime) && (
                            <div className="text-[#8EC0DB] font-bold">
                              🕒 Orario: {ev.startTime || '--:--'} - {ev.endTime || '--:--'}
                            </div>
                          )}
                          {ev.rehearsalRoom && (
                            <div className="text-[#F5F2EB] font-semibold">
                              📍 Sala Prove: {ev.rehearsalRoom}
                            </div>
                          )}
                        </div>
                      )}

                      {ev.type === 'C' && (ev.venue || ev.soundcheckTime || ev.startTime || ev.endTime) && (
                        <div className="space-y-1 text-xs pt-1 border-t border-white/10">
                          {ev.venue && (
                            <div className="text-[#F5F2EB] font-bold">
                              📍 Luogo: {ev.venue}
                            </div>
                          )}
                          <div className="flex flex-wrap gap-3 text-emerald-300 font-bold">
                            {ev.soundcheckTime && <span>🎛️ Soundcheck: {ev.soundcheckTime}</span>}
                            {ev.startTime && <span>🎸 Inizio: {ev.startTime}</span>}
                            {ev.endTime && <span>🏁 Fine: {ev.endTime}</span>}
                          </div>
                        </div>
                      )}

                      {ev.notes && (
                        <p className="text-xs text-[#D4D8DF] italic pt-1">
                          Note: {ev.notes}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#08090C]/70 border border-dashed border-[#232B38] text-center">
                      <p className="text-xs text-[#697485]">
                        Nessuna prova o concerto fissato in questa data.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleMyUnavailability(selectedDayStr)}
                    className={`w-full py-2.5 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 border transition ${
                      amIUnavailable
                        ? 'bg-[#4E7D96]/25 border-[#4E7D96] text-[#9AD0EC] hover:bg-[#4E7D96]/35'
                        : 'bg-[#C94A4A]/20 border-[#C94A4A] text-[#E88D8D] hover:bg-[#C94A4A]/30'
                    }`}
                  >
                    {amIUnavailable
                      ? `✓ Segnami PRESENTE (${activeMember})`
                      : `✕ Segna "NON CI SONO (X)" (${activeMember})`}
                  </button>

                  <div className="bg-[#08090C]/75 p-3.5 rounded-xl border border-[#1D2430] space-y-3">
                    {unav.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-[#3A1D24]/60 border border-[#C94A4A]/50">
                        <div className="text-[11px] font-black uppercase tracking-wider text-[#E88D8D] mb-1">
                          Assenti ({unav.length}):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {unav.map(absentId => (
                            <span
                              key={absentId}
                              className="px-2.5 py-0.5 rounded-lg bg-[#C94A4A] text-[#F5F2EB] text-xs font-black"
                            >
                              ✕ {absentId}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-[#D4D8DF]">Presenti:</span>
                        <span
                          className={`font-black px-2 py-0.5 rounded ${
                            presentMembers.length === 7
                              ? 'bg-[#4E7D96]/25 text-[#8EC0DB]'
                              : 'bg-[#C8A252]/20 text-[#DFBE75]'
                          }`}
                        >
                          {presentMembers.length}/7
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {presentMembers.map(m => (
                          <span
                            key={m.id}
                            className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-[#13171F] border border-[#2A3444] text-[#8EC0DB]"
                          >
                            ✓ {m.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIQUADRO 2: SEPARATO PER INSERIMENTO / MODIFICA EVENTO */}
                <div className="bg-[#13171F] border border-[#232B38] rounded-2xl p-4 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#9BA3B0] uppercase tracking-wider">
                      Gestione Evento
                    </span>
                    {isEditingDayEvent && (
                      <button
                        type="button"
                        onClick={() => setIsEditingDayEvent(false)}
                        className="text-xs text-[#9BA3B0] hover:text-[#F5F2EB] flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Chiudi modulo
                      </button>
                    )}
                  </div>

                  {!isEditingDayEvent ? (
                    <button
                      type="button"
                      onClick={() => openDayEventEditor(ev)}
                      className="mt-3 w-full py-2.5 px-4 rounded-xl bg-[#19202B] hover:bg-[#232C3B] border border-[#2E3849] text-[#C8A252] text-xs font-black flex items-center justify-center gap-2 transition"
                    >
                      {ev && ev.type !== 'X' ? (
                        <>
                          <Edit3 className="w-4 h-4" />
                          <span>Modifica Prova o Concerto</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Inserisci Prova o Concerto</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <form onSubmit={onSubmitEvent} className="mt-3 space-y-3 pt-3 border-t border-[#1D2430]">
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { val: 'P', label: 'Prova (P)', activeClass: 'bg-[#4E7D96] text-[#F5F2EB]' },
                          { val: 'C', label: 'Concerto (C)', activeClass: 'bg-emerald-600 text-[#F5F2EB]' },
                          { val: 'X', label: 'Assenze (X)', activeClass: 'bg-[#C8A252] text-[#08090C]' },
                        ].map(opt => (
                          <button
                            type="button"
                            key={opt.val}
                            onClick={() => setDayEventForm(f => ({ ...f, type: opt.val }))}
                            className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                              dayEventForm.type === opt.val ? opt.activeClass : 'bg-[#08090C] border-[#232B38] text-[#9BA3B0]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <input
                        type="text"
                        placeholder="Titolo evento..."
                        value={dayEventForm.title}
                        onChange={(e) => setDayEventForm(f => ({ ...f, title: e.target.value }))}
                        className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-xs text-[#F5F2EB] outline-none focus:border-[#C8A252]"
                      />

                      {dayEventForm.type === 'P' && (
                        <div className="space-y-2.5 bg-[#08090C]/60 p-3 rounded-xl border border-[#4E7D96]/35">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] font-bold text-[#8EC0DB] block mb-1">Orario inizio</label>
                              <input
                                type="time"
                                value={dayEventForm.startTime}
                                onChange={(e) => setDayEventForm(f => ({ ...f, startTime: e.target.value }))}
                                className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F2EB] outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-[#8EC0DB] block mb-1">Orario fine</label>
                              <input
                                type="time"
                                value={dayEventForm.endTime}
                                onChange={(e) => setDayEventForm(f => ({ ...f, endTime: e.target.value }))}
                                className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2.5 py-1.5 text-xs text-[#F5F2EB] outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-[#8EC0DB] block mb-1">Sala Prove</label>
                            <input
                              type="text"
                              placeholder="Nome sala prove..."
                              value={dayEventForm.rehearsalRoom}
                              onChange={(e) => setDayEventForm(f => ({ ...f, rehearsalRoom: e.target.value }))}
                              className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-1.5 text-xs text-[#F5F2EB] outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {dayEventForm.type === 'C' && (
                        <div className="space-y-2.5 bg-[#08090C]/60 p-3 rounded-xl border border-emerald-500/35">
                          <div>
                            <label className="text-[11px] font-bold text-emerald-300 block mb-1">Luogo</label>
                            <input
                              type="text"
                              placeholder="Locale o luogo concerto..."
                              value={dayEventForm.venue}
                              onChange={(e) => setDayEventForm(f => ({ ...f, venue: e.target.value }))}
                              className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-1.5 text-xs text-[#F5F2EB] outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            <div>
                              <label className="text-[10px] font-bold text-emerald-300 block mb-1">Soundcheck</label>
                              <input
                                type="time"
                                value={dayEventForm.soundcheckTime}
                                onChange={(e) => setDayEventForm(f => ({ ...f, soundcheckTime: e.target.value }))}
                                className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2 py-1.5 text-xs text-[#F5F2EB] outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-emerald-300 block mb-1">Inizio live</label>
                              <input
                                type="time"
                                value={dayEventForm.startTime}
                                onChange={(e) => setDayEventForm(f => ({ ...f, startTime: e.target.value }))}
                                className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2 py-1.5 text-xs text-[#F5F2EB] outline-none"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-emerald-300 block mb-1">Fine live</label>
                              <input
                                type="time"
                                value={dayEventForm.endTime}
                                onChange={(e) => setDayEventForm(f => ({ ...f, endTime: e.target.value }))}
                                className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-2 py-1.5 text-xs text-[#F5F2EB] outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      <input
                        type="text"
                        placeholder="Note aggiuntive..."
                        value={dayEventForm.notes}
                        onChange={(e) => setDayEventForm(f => ({ ...f, notes: e.target.value }))}
                        className="w-full bg-[#08090C] border border-[#232B38] rounded-xl px-3 py-2 text-xs text-[#F5F2EB] outline-none"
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

                      <div className="flex items-center gap-2 pt-1">
                        <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#C8A252] hover:bg-[#D6B265] text-[#08090C] text-xs font-black transition">
                          Salva Evento
                        </button>
                        {ev && (
                          <button
                            type="button"
                            onClick={async () => {
                              await handleDeleteDayEvent(ev.id);
                              setIsEditingDayEvent(false);
                            }}
                            className="p-2.5 rounded-xl bg-[#19202B] hover:bg-[#C94A4A]/20 text-[#9BA3B0] hover:text-[#C94A4A]"
                            title="Elimina evento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}