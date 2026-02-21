import telebot
import time
import threading
from datetime import datetime, timedelta

# ضع التوكن الخاص بك هنا
API_TOKEN = 'هنا_تخلي_التوكن_اللي_اخذته_من_بوت_فاذر'
bot = telebot.TeleBot(API_TOKEN)

# قاعدة بيانات مؤقتة (تخزن في الذاكرة)
# ملاحظة: عند ريستارت السيرفر ستمسح، للتطوير المستقبلي نستخدم ملف json
reminders = []

@bot.message_handler(commands=['start'])
def start(message):
    msg = "هلا بيك بـ بوت ملوك البقاء 🏰\n\n"
    msg += "لإضافة تنبيه جديد استخدم الأمر بالشكل التالي:\n"
    msg += "/add [اسم الحساب] [الفعالية] [الوقت بالساعات]\n\n"
    msg += "مثال: `/add حسابي_الرئيسي فخ_الدب 48`"
    bot.reply_to(message, msg, parse_mode='Markdown')

@bot.message_handler(commands=['add'])
def add_reminder(message):
    try:
        parts = message.text.split()
        acc_name = parts[1]
        event_name = parts[2]
        hours = int(parts[3])
        
        target_time = datetime.now() + timedelta(hours=hours)
        
        reminders.append({
            'chat_id': message.chat.id,
            'acc': acc_name,
            'event': event_name,
            'interval': hours,
            'next_run': target_time
        })
        
        bot.reply_to(message, f"✅ تم الحفظ!\nالحساب: {acc_name}\nالفعالية: {event_name}\nالتنبيه القادم بعد {hours} ساعة.")
    except:
        bot.reply_to(message, "❌ خطأ! اكتب الأمر هيج: \n /add حسابي فخ_الدب 48")

def check_reminders():
    while True:
        now = datetime.now()
        for r in reminders:
            if now >= r['next_run']:
                bot.send_message(r['chat_id'], f"⏰ **تنبيه ملوك البقاء!**\n\nالحساب: {r['acc']}\nالفعالية: {r['event']}\nحان وقت الفعالية الآن!")
                # تحديث الوقت للمرة القادمة (تكرار تلقائي)
                r['next_run'] = now + timedelta(hours=r['interval'])
        time.sleep(60) # يشيك كل دقيقة

# تشغيل فحص الوقت بخيط منفصل
threading.Thread(target=check_reminders, daemon=True).Start()

bot.infinity_polling()