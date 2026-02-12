import React, { useEffect, useState } from 'react';
import { Swords, Download } from 'lucide-react';
import TimeDisplay from './components/TimeDisplay';
import AlarmWidget from './components/AlarmWidget';

const App: React.FC = () => {
  const [notificationStatus, setNotificationStatus] = useState<NotificationPermission>('default');
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    // Check current permission
    if ('Notification' in window) {
      setNotificationStatus(Notification.permission);
      
      // Request permission immediately on load if not already granted/denied
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          setNotificationStatus(permission);
        });
      }
    }

    // PWA Install Prompt Listener
    const handleInstallPrompt = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, []);

  const requestPermissionManual = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        setNotificationStatus(permission);
      });
    }
  };

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    // Show the install prompt
    installPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-slate-100 font-['Cairo'] text-slate-900 selection:bg-blue-200">
      
      {/* Background Ambience */}
      <div className="absolute top-[-20%] left-[-20%] w-[70vw] h-[70vw] rounded-full bg-blue-200/40 blur-[100px] pointer-events-none mix-blend-multiply animate-pulse" style={{ animationDuration: '8s' }}></div>
      <div className="absolute bottom-[-20%] right-[-20%] w-[60vw] h-[60vw] rounded-full bg-indigo-200/40 blur-[120px] pointer-events-none mix-blend-multiply"></div>
      <div className="absolute top-[30%] left-[30%] w-[40vw] h-[40vw] rounded-full bg-white/60 blur-[80px] pointer-events-none"></div>

      {/* Main Container */}
      <div className="relative z-10 flex flex-col min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
        
        {/* Header Area: Grid Layout for better responsiveness */}
        <header className="grid grid-cols-2 md:grid-cols-3 w-full mb-6 md:mb-12 gap-y-6 md:gap-y-0 items-start">
          
          {/* Global Time */}
          <div className="order-2 md:order-1 flex justify-start">
            <TimeDisplay 
              label="التوقيت العالمي" 
              timeZone="UTC" 
              align="right" 
            />
          </div>

          {/* Center Logo & Title */}
          <div className="order-1 md:order-2 col-span-2 md:col-span-1 flex flex-col items-center justify-start pt-2">
            <div 
              className="relative group cursor-pointer" 
              onClick={requestPermissionManual}
              title={notificationStatus === 'granted' ? "الإشعارات مفعلة" : "اضغط لتفعيل الإشعارات"}
            >
              {/* Logo Glow - Red if no permission, Black/Blue if granted */}
              <div className={`absolute inset-0 blur-2xl opacity-20 group-hover:opacity-40 transition-all duration-500 rounded-full ${notificationStatus === 'granted' ? 'bg-slate-800' : 'bg-red-600'}`}></div>
              
              {/* Swords Icon Container */}
              <div className={`relative bg-gradient-to-b p-4 md:p-5 rounded-[1.5rem] md:rounded-[2rem] shadow-2xl border-b-4 transform group-hover:scale-105 transition-all duration-300 ${
                notificationStatus === 'granted' 
                  ? 'from-slate-800 to-slate-950 border-slate-700' 
                  : 'from-red-800 to-red-900 border-red-950'
              }`}>
                {/* The Icon itself */}
                <Swords 
                  size={36} 
                  className={`md:hidden transition-colors duration-300 ${notificationStatus === 'granted' ? 'text-slate-200' : 'text-red-100'}`} 
                  strokeWidth={1.5} 
                />
                <Swords 
                  size={48} 
                  className={`hidden md:block transition-colors duration-300 ${notificationStatus === 'granted' ? 'text-slate-200' : 'text-red-100'}`} 
                  strokeWidth={1.5} 
                />
              </div>
            </div>
            
            <div className="mt-4 md:mt-6 text-center">
              <h1 className="text-2xl md:text-4xl font-black text-slate-800 tracking-tight leading-tight drop-shadow-sm">
                ملوك البقاء
              </h1>
              <p className={`font-bold text-[10px] md:text-sm tracking-[0.2em] uppercase mt-1 font-sans opacity-80 transition-colors ${notificationStatus === 'granted' ? 'text-slate-600' : 'text-red-500'}`}>
                {notificationStatus === 'granted' ? 'Kings of Survival' : 'تفعيل الإشعارات'}
              </p>
              
              {/* Install Button (Visible only if installable) */}
              {installPrompt && (
                <button 
                  onClick={handleInstallClick}
                  className="mt-3 flex items-center gap-2 mx-auto bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-1.5 px-4 rounded-full shadow-lg shadow-blue-200 transition-all animate-bounce"
                >
                  <Download size={14} />
                  تثبيت التطبيق
                </button>
              )}
            </div>
          </div>

          {/* Iraqi Time */}
          <div className="order-3 md:order-3 flex justify-end">
             <TimeDisplay 
              label="توقيت العراق" 
              timeZone="Asia/Baghdad" 
              align="left" 
            />
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col items-center justify-end md:justify-center w-full">
           <div className="w-full max-w-2xl text-center mb-6 hidden md:block opacity-60">
             <p className="text-slate-500 text-lg font-medium">نظام إدارة العمليات والوقت</p>
           </div>
           
           <AlarmWidget notificationPermission={notificationStatus} />
        </main>

        {/* Footer */}
        <footer className="w-full text-center py-4">
          <p className="text-[10px] text-slate-400 font-medium">
            &copy; 2024 Kings of Survival System. All rights reserved.
          </p>
        </footer>

      </div>
    </div>
  );
};

export default App;