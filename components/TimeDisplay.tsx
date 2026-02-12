import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface TimeDisplayProps {
  label: string;
  timeZone: string;
  align: 'left' | 'right';
}

const TimeDisplay: React.FC<TimeDisplayProps> = ({ label, timeZone, align }) => {
  const [time, setTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const timeString = time.toLocaleTimeString('ar-IQ', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const dateString = time.toLocaleDateString('ar-IQ', {
    timeZone,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className={`flex flex-col ${align === 'right' ? 'items-start' : 'items-end'} z-10 w-full`}>
      <div className="bg-white/40 backdrop-blur-md border border-white/50 shadow-sm rounded-2xl p-2.5 md:p-3 min-w-[110px] md:min-w-[140px] w-full max-w-[160px]">
        <div className="flex items-center gap-1.5 md:gap-2 mb-1 text-blue-900/70 text-[10px] md:text-xs font-bold uppercase tracking-wider">
          <Clock size={12} className="md:hidden" />
          <Clock size={14} className="hidden md:block" />
          <span className="truncate">{label}</span>
        </div>
        <div className="text-lg md:text-2xl font-black text-slate-800 tabular-nums leading-none mb-1">
          {timeString}
        </div>
        <div className="text-[9px] md:text-xs text-slate-600 font-medium opacity-80 truncate">
          {dateString}
        </div>
      </div>
    </div>
  );
};

export default TimeDisplay;