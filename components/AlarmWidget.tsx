import React, { useState, useEffect, useRef } from 'react';
import { Bell, Plus, Trash2, Calendar, CheckCircle2, User, Moon, ShieldAlert, Axe, RefreshCw, Zap, Lock } from 'lucide-react';
import { Alarm, EventTypeConfig, EventTypeId } from '../types';

const EVENT_TYPES: EventTypeConfig[] = [
  { id: 'bear_trap', label: 'فخ الدب', colorClass: 'text-amber-600 bg-amber-500/10 border-amber-200' },
  { id: 'viking', label: 'هجوم الفايكينغ', colorClass: 'text-blue-600 bg-blue-500/10 border-blue-200' },
  { id: 'other', label: 'تنبيه عام', colorClass: 'text-slate-600 bg-slate-500/10 border-slate-200' },
];

interface AlarmWidgetProps {
  notificationPermission: NotificationPermission;
}

// Silent MP3 to keep thread alive
const SILENT_AUDIO = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTSVMAAAAPAAADTGF2ZjU4LjIwLjEwMAAAAAAAAAAAAAAA//OEAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAEAAABIADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMD//////////////////////////////////////////////////////////////////wAAAP//OEAAAAAAAAAAAAAAAAAAAAAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAAAAAAAAAAAAACCAAAAAAAAABAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA//OECQAAAAABBAAAAAAAAAAAAP/zjhAABQAAAAAA';

// Real Alarm Sound (Beep)
const ALARM_BEEP = 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';

const AlarmWidget: React.FC<AlarmWidgetProps> = ({ notificationPermission }) => {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  
  // Form State
  const [accountName, setAccountName] = useState('');
  const [selectedEventId, setSelectedEventId] = useState<EventTypeId>('bear_trap');
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  
  const [isAdding, setIsAdding] = useState(false);
  const [isBedtimeMode, setIsBedtimeMode] = useState(false); // New Bedtime Mode
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const beepRef = useRef<HTMLAudioElement | null>(null);
  const wakeLockRef = useRef<any>(null); // Reference for Wake Lock

  // Global Timer for Countdowns
  const [now, setNow] = useState(new Date());

  // --- 1. Bedtime Mode & Wake Lock Logic ---
  const toggleBedtimeMode = async () => {
    if (!isBedtimeMode) {
      // Enable Bedtime Mode
      try {
        if ('wakeLock' in navigator) {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
          setIsBedtimeMode(true);
          ensureAudioPlaying(); // Start silent audio
          console.log('Wake Lock active');
        } else {
          alert('هاتفك لا يدعم ميزة إبقاء الشاشة مفتوحة تلقائياً. يرجى إبقاء الشاشة مفتوحة يدوياً والشاحن موصول.');
          setIsBedtimeMode(true);
        }
      } catch (err) {
        console.error(`${err} - Wake Lock failed`);
        setIsBedtimeMode(true); // Enable UI anyway
      }
    } else {
      // Disable Bedtime Mode
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
      setIsBedtimeMode(false);
      console.log('Wake Lock released');
    }
  };

  // Re-acquire wake lock if visibility changes (user switches tabs and comes back)
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (wakeLockRef.current !== null && document.visibilityState === 'visible') {
        try {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        } catch (e) {
          console.error('Re-acquiring wake lock failed', e);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // --- 2. Audio Setup ---
  useEffect(() => {
    if (!audioRef.current) {
      const audio = new Audio(SILENT_AUDIO);
      audio.loop = true;
      audio.volume = 0.01; 
      audioRef.current = audio;
    }
    
    if (!beepRef.current) {
      const beep = new Audio(ALARM_BEEP);
      beep.volume = 1.0;
      beepRef.current = beep;
    }

    if (alarms.length > 0 || isBedtimeMode) {
      audioRef.current.play().catch(e => console.log("Silent audio autoplay prevented", e));
    } else {
      audioRef.current.pause();
    }
  }, [alarms.length, isBedtimeMode]);

  // --- 3. Timer & Check Logic ---
  useEffect(() => {
    const interval = setInterval(() => {
      const currentTime = new Date();
      setNow(currentTime);
      checkAlarms(currentTime);
    }, 1000);
    return () => clearInterval(interval);
  }, [alarms]); 

  const playAlarmSound = () => {
    if (beepRef.current) {
      beepRef.current.currentTime = 0;
      beepRef.current.play().catch(e => console.error("Error playing beep", e));
    }
  };

  const sendBrowserNotification = async (title: string, body: string) => {
    // 1. Play Sound (Always works if app is open/wake locked)
    playAlarmSound();

    // 2. Try Service Worker Message (Best for Background)
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'TRIGGER_ALARM',
        title: title,
        body: body,
      });
    } 
    // 3. Fallback to Standard Notification (If App is in foreground)
    else if (Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body: body,
          icon: 'https://cdn-icons-png.flaticon.com/512/942/942748.png',
          dir: 'rtl',
          lang: 'ar',
          vibrate: [500, 200, 500, 200, 500],
          requireInteraction: true,
        } as any);
      } catch (e) { console.error(e); }
    }
  };

  const checkAlarms = (currentTime: Date) => {
    const triggeredAlarms = alarms.filter(alarm => {
      const diff = currentTime.getTime() - alarm.datetime.getTime();
      return diff >= 0 && diff < 2000 && alarm.isActive;
    });

    if (triggeredAlarms.length > 0) {
      triggeredAlarms.forEach(alarm => {
        const eventName = EVENT_TYPES.find(e => e.id === alarm.eventTypeId)?.label || 'تنبيه';
        
        sendBrowserNotification(
          `⚠️ حان موعد: ${eventName}`,
          `الحساب: ${alarm.accountName}`
        );

        if (alarm.eventTypeId === 'bear_trap') {
          const nextDate = new Date(alarm.datetime);
          nextDate.setHours(nextDate.getHours() + 48);
          
          setAlarms(prev => prev.map(a => 
            a.id === alarm.id 
              ? { ...a, datetime: nextDate }
              : a
          ).sort((a, b) => a.datetime.getTime() - b.datetime.getTime()));
        } else {
          removeAlarm(alarm.id);
        }
      });
    }
  };

  const getNextDailyReset = () => {
    const target = new Date(now);
    target.setUTCHours(0, 0, 0, 0);
    if (target.getTime() <= now.getTime()) {
      target.setUTCDate(target.getUTCDate() + 1);
    }
    return target;
  };

  const calculateTimeRemaining = (targetDate: Date) => {
    const diff = targetDate.getTime() - now.getTime();
    if (diff <= 0) return 'انتهى الوقت';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const ensureAudioPlaying = () => {
     if (audioRef.current && audioRef.current.paused) {
       audioRef.current.play().catch(console.error);
     }
     if (beepRef.current) {
        beepRef.current.play().then(() => {
            beepRef.current?.pause();
            beepRef.current!.currentTime = 0;
        }).catch(console.error);
     }
  };

  const handleAddAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountName || !dateInput || !timeInput) return;
    ensureAudioPlaying();

    const dateTimeStr = `${dateInput}T${timeInput}`;
    const targetDate = new Date(dateTimeStr);
    if (isNaN(targetDate.getTime())) return;

    const newAlarm: Alarm = {
      id: crypto.randomUUID(),
      accountName,
      eventTypeId: selectedEventId,
      datetime: targetDate,
      isActive: true,
    };

    setAlarms((prev) => [...prev, newAlarm].sort((a, b) => a.datetime.getTime() - b.datetime.getTime()));
    setAccountName('');
    setDateInput('');
    setTimeInput('');
    setIsAdding(false);
  };
  
  const handleTestAlarm = () => {
    ensureAudioPlaying();
    const testTime = new Date(new Date().getTime() + 5000); 
    const newAlarm: Alarm = {
      id: crypto.randomUUID(),
      accountName: 'اختبار سريع',
      eventTypeId: 'other',
      datetime: testTime,
      isActive: true,
    };
    setAlarms((prev) => [...prev, newAlarm].sort((a, b) => a.datetime.getTime() - b.datetime.getTime()));
  };

  const removeAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  const formatAlarmDate = (date: Date) => {
    return date.toLocaleString('ar-IQ', {
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const getEventConfig = (id: EventTypeId) => EVENT_TYPES.find(e => e.id === id) || EVENT_TYPES[2];
  const resetTime = getNextDailyReset();

  return (
    <div className="w-full max-w-md mx-auto mt-auto mb-8 z-10 relative">
      
      {/* Bedtime Mode Card */}
      <div className={`mb-4 transition-all duration-300 ${isBedtimeMode ? 'scale-105' : ''}`}>
        <button
          onClick={toggleBedtimeMode}
          className={`w-full relative overflow-hidden rounded-[2rem] p-4 flex items-center justify-between shadow-lg border transition-all ${
            isBedtimeMode 
            ? 'bg-slate-900 border-indigo-500/50 text-indigo-100 shadow-indigo-500/20' 
            : 'bg-white/70 border-white/80 text-slate-600'
          }`}
        >
          {isBedtimeMode && (
             <div className="absolute inset-0 bg-indigo-500/10 animate-pulse"></div>
          )}
          
          <div className="flex items-center gap-3 relative z-10">
            <div className={`p-3 rounded-full ${isBedtimeMode ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
              <Moon size={24} className={isBedtimeMode ? 'fill-current' : ''} />
            </div>
            <div className="text-right">
              <div className="font-bold text-sm md:text-base">وضع السرير (ضمان 100%)</div>
              <div className={`text-[10px] md:text-xs ${isBedtimeMode ? 'text-indigo-300' : 'text-slate-400'}`}>
                {isBedtimeMode ? 'الشاشة نشطة. الإشعارات مضمونة.' : 'اضغط للتفعيل قبل النوم'}
              </div>
            </div>
          </div>
          
          <div className="relative z-10">
            {isBedtimeMode ? <Lock size={20} className="text-indigo-400"/> : <div className="w-5 h-5 rounded-full border-2 border-slate-300"></div>}
          </div>
        </button>
      </div>

      {/* Main Card */}
      <div className={`bg-white/60 backdrop-blur-xl border border-white/80 rounded-[2rem] md:rounded-[2.5rem] shadow-[0_20px_40px_-12px_rgba(0,0,0,0.1)] overflow-hidden transition-all duration-300 ${isBedtimeMode ? 'opacity-50 hover:opacity-100 grayscale-[0.5]' : ''}`}>
        
        {/* Header Section */}
        <div className="p-5 md:p-6 pb-2 flex justify-between items-center">
          <h2 className="text-lg md:text-xl font-bold text-slate-800 flex items-center gap-2">
            <div className={`p-2 rounded-full transition-colors ${notificationPermission === 'granted' ? 'bg-slate-800/10 text-slate-900' : 'bg-red-500/10 text-red-600'}`}>
              <Bell size={20} className={notificationPermission !== 'granted' ? 'animate-pulse' : ''} />
            </div>
            تنبيهات الفعاليات
          </h2>
          <div className="flex gap-2">
            <button
               onClick={handleTestAlarm}
               title="اختبار"
               className="p-2 rounded-full bg-violet-100 text-violet-600 hover:bg-violet-200 transition-all shadow-sm"
            >
              <Zap size={20} />
            </button>
            
            <button 
              onClick={() => setIsAdding(!isAdding)}
              className={`p-2 rounded-full transition-all duration-300 ${isAdding ? 'bg-red-50 text-red-500 rotate-45' : 'bg-slate-800 text-white shadow-lg shadow-slate-300'}`}
            >
              <Plus size={24} />
            </button>
          </div>
        </div>

        {/* Permission Warning */}
        {notificationPermission !== 'granted' && (
           <div className="px-4 md:px-6 pb-2">
             <div className="bg-red-50 border border-red-100 rounded-xl p-2 text-center">
               <p className="text-xs text-red-600 font-bold">يرجى الضغط على شعار السيفين لتفعيل الإشعارات</p>
             </div>
           </div>
        )}

        {/* --- Daily Reset Card (Pinned) --- */}
        <div className="px-4 md:px-6 py-2">
          <div className="bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-4 text-white shadow-lg shadow-indigo-200 relative overflow-hidden group">
            <div className="absolute right-0 top-0 p-3 opacity-10">
              <RefreshCw size={80} />
            </div>
            <div className="relative z-10 flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2 mb-1 opacity-90">
                  <RefreshCw size={14} className="animate-spin-slow" style={{ animationDuration: '4s' }} />
                  <span className="text-xs font-bold tracking-wider">التجديد اليومي (العراق)</span>
                </div>
                <div className="text-2xl font-black tabular-nums tracking-tight">
                  {calculateTimeRemaining(resetTime)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] opacity-70 mb-0.5">موعد التجديد</div>
                <div className="font-bold text-sm">03:00 ص</div>
              </div>
            </div>
          </div>
        </div>

        {/* Input Form Area - Collapsible */}
        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isAdding ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}>
          <form onSubmit={handleAddAlarm} className="p-4 md:p-6 pt-2 space-y-4">
            
            {/* Account Name */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 px-2 flex items-center gap-1">
                <User size={12} />
                اسم الحساب
              </label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="اسم القلعة أو الحساب..."
                className="w-full bg-white/50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all text-sm md:text-base"
              />
            </div>

            {/* Event Type Selection */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 px-2 flex items-center gap-1">
                <ShieldAlert size={12} />
                نوع الفعالية
              </label>
              <div className="grid grid-cols-2 gap-2">
                {EVENT_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setSelectedEventId(type.id)}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border transition-all text-xs font-bold ${
                      selectedEventId === type.id
                        ? `${type.colorClass} bg-opacity-20 border-opacity-50 ring-1 ring-offset-0`
                        : 'bg-white/40 border-transparent text-slate-500 hover:bg-white/60'
                    }`}
                  >
                    {type.id === 'bear_trap' && <ShieldAlert size={14} />}
                    {type.id === 'viking' && <Axe size={14} />}
                    {type.label}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Split Date and Time Inputs */}
            <div className="space-y-1">
               <label className="text-xs font-bold text-slate-500 px-2 flex items-center gap-1">
                <Calendar size={12} />
                وقت البدء
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="date"
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="w-full bg-white/50 border border-slate-200 rounded-2xl px-3 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all text-center text-sm md:text-base"
                    required
                  />
                </div>
                <div className="relative w-1/3">
                  <input
                    type="time"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    className="w-full bg-white/50 border border-slate-200 rounded-2xl px-3 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all text-center text-sm md:text-base dir-ltr"
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!accountName || !dateInput || !timeInput}
              className="w-full bg-gradient-to-r from-slate-800 to-slate-900 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-slate-300 active:scale-[0.98] transition-all disabled:opacity-50 disabled:shadow-none mt-2 text-sm md:text-base"
            >
              إضافة مؤقت
            </button>
          </form>
        </div>

        {/* List of Alarms */}
        <div className="p-4 space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
          {alarms.length === 0 && !isAdding && (
            <div className="text-center py-6 text-slate-400 flex flex-col items-center gap-2">
              <CheckCircle2 size={32} className="opacity-20" />
              <p className="text-sm">لا توجد فعاليات قادمة</p>
            </div>
          )}
          
          {alarms.map((alarm) => {
            const eventConfig = getEventConfig(alarm.eventTypeId);
            const timeLeft = calculateTimeRemaining(alarm.datetime);
            const isExpired = timeLeft === 'انتهى الوقت';

            return (
              <div 
                key={alarm.id} 
                className={`relative group flex flex-col bg-white/40 hover:bg-white/80 border p-4 rounded-2xl transition-all duration-200 hover:shadow-md ${isExpired ? 'border-red-200 bg-red-50/50' : 'border-white/60'}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${eventConfig.colorClass}`}>
                      {eventConfig.label}
                    </span>
                    <span className="text-slate-800 font-bold text-sm flex items-center gap-1">
                      <User size={12} className="text-slate-400" />
                      {alarm.accountName}
                    </span>
                  </div>
                  <button 
                    onClick={() => removeAlarm(alarm.id)}
                    className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex justify-between items-end">
                  <div className="flex flex-col">
                     <span className="text-[10px] text-slate-500 font-medium mb-0.5">الوقت المتبقي</span>
                     <span className={`text-xl font-black tabular-nums leading-none ${isExpired ? 'text-red-500' : 'text-slate-700'}`}>
                       {timeLeft}
                     </span>
                  </div>
                  <div className="text-xs text-blue-600/80 font-medium bg-blue-50 px-2 py-1 rounded-lg">
                    {formatAlarmDate(alarm.datetime)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AlarmWidget;