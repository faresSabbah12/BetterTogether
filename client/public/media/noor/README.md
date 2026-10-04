# صور نور | Noor's character art

ضعي ملفات نور هنا وتظهر تلقائيًا. قبل إضافتها يظهر رمز بديل، ولا يتعطّل شيء.

Drop Noor's artwork here and it appears automatically. Until then an icon avatar
is shown instead — nothing breaks.

| الملف / File | الحالة / State | متى تظهر / Shown when |
|---|---|---|
| `noor-avatar.png` | `idle` | الحالة العادية / resting state |
| `noor-welcome.png` | `welcome` | الترحيب، وصورتها الكبيرة في الصفحة الرئيسية / greeting, and her large portrait on the home page |
| `noor-thinking.png` | `thinking` | أثناء البحث عن إجابة / while an answer is being fetched |
| `noor-explaining.png` | `explaining` | عند عرض نتيجة من الموقع / when results from the site are shown |
| `noor-success.png` | `success` | عند إتمام خطوة بنجاح / when a flow completes |
| `noor-attention.png` | `attention` | رسائل السلامة والأخطاء / safety messages and errors |

## المواصفات | Specification

- مربّعة (1:1)، 512×512 بكسل على الأقل — square, at least 512×512.
- خلفية شفّافة PNG — transparent PNG.
- الوجه في وسط الإطار؛ تُقصّ الصورة دائريًا في الزرّ العائم.
  Keep the face centred: the launcher crops the image to a circle.
- رسمة ثلاثية الأبعاد أو شبه واقعية، وليست صورة فوتوغرافية ولا أنمي.
  Polished 3D or semi-realistic illustration — not a photograph, not anime.

## تنبيه | Important

نور شخصية رسومية لمساعِد ذكاء اصطناعي. هي ليست الممرضة الرقمية في الفيديو
الترحيبي ولا إنسانًا، ويجب ألّا توحي الصورة بأنها ممرضة أو طبيبة حقيقية — نصّ
المساعد ينصّ على ذلك صراحةً.

Noor is the illustrated face of an AI tool. She is **not** the digital nurse of
the welcome video and not a person. The artwork must not imply she is a real
nurse or doctor; the assistant's own copy states this explicitly.

لتغيير المسارات: `src/lib/noor.ts` — To change the paths: `src/lib/noor.ts`.
