# ملفات الوسائط | Media files

ضعي ملفاتك هنا لتظهر في الموقع تلقائيًا. الأسماء المتوقّعة:

| الملف | يظهر في |
|---|---|
| `nurse.png` | صورة الممرضة الرقمية في الصفحة الرئيسية |
| `welcome.mp4` + `welcome.ar.vtt` | الفيديو الترحيبي |
| `hot-flashes.mp4` | فيديو الهبّات الساخنة |
| `booklet-better-together.pdf` | الكتيّب التثقيفي |
| `conversation-guide.pdf` | دليل الحوار |
| `comfort-plan.pdf` | ورقة خطة الراحة |
| `clinic-questions.pdf` | أسئلتي قبل زيارة العيادة |
| `symptom-log.pdf` | سجلّ الأعراض الورقي |

بعد إضافة أي ملف: افتحي `src/locales/ar/resources.json` واضبطي `"placeholder": false`
للعنصر المقابل، وأضيفي تاريخ المراجعة الطبية في `"reviewed"`.
