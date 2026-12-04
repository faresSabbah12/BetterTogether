# نور ثلاثية الأبعاد | Noor's 3D model

**نور اليوم صورة واحدة:** `noor-photo.jpg` (598×566، صورة واقعية
من الرأس إلى الخصر). يعرضها `src/components/assistant/NoorAvatar.tsx`
بكل الأحجام، ويقرّب على الوجه في الأحجام الصغيرة.

**Noor today is one image:** `noor-photo.jpg` (598×566, a realistic
photo, head to waist). `src/components/assistant/NoorAvatar.tsx` shows it at
every size, zooming on her face when small. To change her look, replace that
file with another near-square portrait, face in the upper middle (the small
avatar crop in NoorAvatar assumes it).

هذا الملف يصف النموذج ثلاثي الأبعاد المتحرّك الذي قد يحلّ محلّ الصورة لاحقًا.
This file specifies the rigged 3D model that could replace the portrait later.

---

## 1. الملف المطلوب | The file to deliver

|                         |                                                                                |
| ----------------------- | ------------------------------------------------------------------------------ |
| **المسار / Path**       | `client/public/media/noor/noor.glb`                                            |
| **الصيغة / Format**     | glTF 2.0 binary (`.glb`) — ملف واحد بخامات مدمجة / one file, textures embedded |
| **الحجم / Size budget** | ≤ 5 MB (أقلّ ما يمكن / as small as possible)                                   |

المسار مُعرَّف مسبقًا في الكود باسم `NOOR_MODEL_URL` في `src/lib/noor.ts`.
The path is already declared in code as `NOOR_MODEL_URL` in `src/lib/noor.ts`.

> `.gltf` + ملفات منفصلة مقبولة لكنها أبطأ (عدّة طلبات شبكة). الأفضل `.glb`.
> A `.gltf` plus loose files works but costs extra requests. Prefer `.glb`.

---

## 2. الشكل | What she must look like

نور **صدريّة** (رأس وكتفان)، تواجه الكاميرا مباشرة، بتعبير هادئ ودود.
Noor is a **bust** — head and shoulders — facing the camera, calm and friendly.

- امرأة بالغة، مهنية المظهر، دافئة.
  An adult woman, professional, warm.
- رسم ثلاثي الأبعاد مصقول أو شبه واقعي. **ليست** أنمي، ولا كرتونًا طفوليًا.
  Polished 3D or semi-realistic. **Not** anime, not childish cartoon.
- ملابس محتشمة بسيطة بألوان الموقع الهادئة.
  Modest, simple clothing in the site's soft palette.

### ممنوع | Forbidden

هذان القيدان ليسا تفضيلًا جماليًا — نصّ المساعد يَعِد الزائرات بهما:
These two are not taste; they are promises the assistant's copy makes:

1. **ألّا تبدو إنسانة حقيقية بعينها.** لا مسح ضوئي لوجه شخص، ولا واقعية فوتوغرافية
   تجعل الزائرة تظنّ أنها تحادث إنسانة.
   **She must not look like a real, identifiable person.** No face scans, no
   photoreal rendering that could make a visitor think she is human.
2. **ألّا تبدو كادرًا طبيًا.** لا معطف أبيض، ولا ملابس عمليات، ولا سمّاعة طبيب،
   ولا بطاقة تعريف، ولا شارة صليب/هلال.
   **She must not look like clinical staff.** No white coat, no scrubs, no
   stethoscope, no ID badge, no medical cross or crescent.

> نور ليست الممرضة الرقمية في الفيديو الترحيبي، وليست ممرضة ولا طبيبة.
> Noor is not the digital nurse of the welcome video, and not a nurse or doctor.

---

## 3. المواصفات التقنية | Technical specification

### الهندسة | Geometry

| البند / Item             | المطلوب / Required                                           |
| ------------------------ | ------------------------------------------------------------ |
| عدد المثلثات / Triangles | 15,000 – 30,000 (صدريّة فقط / bust only)                     |
| المقياس / Scale          | بالأمتار، ارتفاع الرأس ≈ 0.23 م / metres, head ≈ 0.23 m tall |
| الاتجاه / Orientation    | Y لأعلى، الوجه نحو +Z / Y-up, facing +Z                      |
| نقطة الأصل / Origin      | بين عظمتي الترقوة / between the collarbones                  |
| القصّ / Crop             | أسفل الصدر مباشرة / just below the chest                     |

### الخامات | Textures

PBR metallic-roughness، 1024×1024 أو 2048×2048، بصيغة WebP أو PNG:
PBR metallic-roughness, 1024² or 2048², as WebP or PNG:

- `baseColor` — مطلوبة / required
- `normal` — مطلوبة للبشرة والقماش / required, for skin and fabric
- `occlusionRoughnessMetallic` (ORM، قناة واحدة مدمجة) — مطلوبة / required, packed
- خريطة منفصلة للشعر مع ألفا / a separate hair map with alpha, if hair uses cards

### العظام | Rig

الحدّ الأدنى — لا حاجة لهيكل كامل:
The minimum — no full-body skeleton is needed:

```
Root
└── Spine
    └── Neck
        └── Head
            ├── Eye.L
            └── Eye.R
```

---

## 4. حركات مطلوبة | Required animations

مقاطع منفصلة داخل الملف، بهذه الأسماء بالضبط — الكود يناديها بها:
Separate clips inside the file, named **exactly** this — the code calls them by name:

| الاسم / Clip | الوصف / What it does                                                                           | الطول / Length |
| ------------ | ---------------------------------------------------------------------------------------------- | -------------- |
| `idle`       | تنفّس خفيف وحركة رأس دقيقة، حلقة متصلة / gentle breathing and micro head motion, seamless loop | 4–8 ث / s      |
| `listening`  | ميل رأس طفيف للأمام، انتباه / slight forward head tilt, attentive                              | 2–4 ث / s      |
| `thinking`   | نظرة جانبية قصيرة ثم عودة / brief glance aside and back                                        | 2–3 ث / s      |
| `speaking`   | إيماءات رأس خفيفة مصاحبة للكلام / light head gestures that accompany speech                    | 3–5 ث / s      |
| `attention`  | رفع الحاجبين، تعبير مركّز / raised brows, a focused expression                                 | 2 ث / s        |

الأسماء نفسها هي قيم `NoorAvatarState` في `src/lib/noor.ts`.
Those names are exactly the values of `NoorAvatarState` in `src/lib/noor.ts`.

---

## 5. أشكال المزج للتزامن الشفهي | Blend shapes for lip sync

**هذا أهمّ جزء في المواصفة.** بدونه لا يمكن تحريك الشفاه لاحقًا، وإعادة تصدير
النموذج أغلى كثيرًا من إضافتها الآن.

**This is the most important part of the specification.** Without it, real lip
sync is impossible later, and re-exporting the model costs far more than adding
these now.

مطلوب **مجموعة Oculus/Ready Player Me القياسية للـ visemes** (15 شكلًا)، بهذه
الأسماء حرفيًا:
Required: the **standard Oculus / Ready Player Me viseme set** (15 shapes), named
literally:

```
viseme_sil   viseme_PP   viseme_FF   viseme_TH   viseme_DD
viseme_kk    viseme_CH   viseme_SS   viseme_nn   viseme_RR
viseme_aa    viseme_E    viseme_I    viseme_O    viseme_U
```

بالإضافة إلى / plus:

```
eyeBlinkLeft   eyeBlinkRight   browInnerUp   browDownLeft   browDownRight
mouthSmile     jawOpen
```

كل شكل يتراوح بين 0 و1، و0 هو الوجه المحايد.
Each morph target ranges 0 → 1, with 0 as the neutral face.

> **أسهل مصدر:** أفاتار نصفيّ من [Ready Player Me](https://readyplayer.me) يُصدَّر
> `.glb` مع هذه الأشكال جاهزة. يصلح كنقطة بداية ثم يُعدَّل فنيًا.
> **Easiest source:** a half-body [Ready Player Me](https://readyplayer.me)
> avatar exports a `.glb` with this exact set already in place. It is a good
> starting point to then art-direct.

---

## 6. ماذا يحدث بعد التسليم | What happens once it is delivered

1. يُوضع الملف هنا باسم `noor.glb`.
   Drop the file here as `noor.glb`.
2. يُضاف مُحمِّل ثلاثي الأبعاد داخل `NoorAvatar.tsx` فقط — لا شيء آخر يتغيّر،
   لأن بقية الموقع لا تعرف عن نور سوى `state` و`size`.
   A 3D loader goes inside `NoorAvatar.tsx` and nowhere else: the rest of the
   site knows nothing about Noor beyond `state` and `size`.
3. تبقى الصورة كبديل للأجهزة الضعيفة ولحالات فشل التحميل.
   The portrait stays as the fallback for weak devices and failed loads.

التفاصيل الكاملة في / Full detail in
[`Docs/06-noor-ai-assistant.md`](../../../../Docs/06-noor-ai-assistant.md).
