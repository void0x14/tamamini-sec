# Evrim — kronolojik, ölçümlerle, yanlış teşhislerle birlikte

Bu dosya betiğin ilk satırından nihai sürüme kadar bütün ölçümleri ve
**yanlış teşhisleri** olduğu gibi içerir. Kısaltma yok.

Hedef: Google Fotoğraflar ızgarasındaki bütün **gün grubu** onay kutularını
en hızlı ve hatasız şekilde seçmek.

---

## 0. Başlangıç — verilen DOM

```html
<div role="checkbox" jsaction="click:eWXOff"
     aria-label="Çekilme zamanı şu olan tüm fotoğrafları seç: 25 May 2021 Sal"
     aria-checked="false" class="QcpS9c R4HkWb" tabindex="0" jslog="25457; track:click;">
```

İlk tahmin: `document.querySelectorAll('[role=checkbox][aria-checked="false"]')`
→ hepsine `click()` → bitti. **Yanlış.** Sayfa sanallaştırılmış; DOM'da aynı anda
30–110 kutu var, geri kalanı yok.

---

## 1. v1 — 21500 ms · toggle hatası

- `quiet = 120ms` sabit bekleme
- `clickAndVerify`: `el.click()` → 120ms bekle → `aria-checked` hâlâ `false` ise
  `pointerdown/mousedown/pointerup/mouseup/click` zinciri
- **Hata:** o zincirin içinde ikinci bir `click` var. Tıkla → seçildi → 120ms sonra
  kontrol → henüz güncellenmemiş → tekrar tıkla → **seçimi geri al**. Sonra
  `aria-checked` yine `false` → sonraki turda tekrar. Sonsuz toggle.

Ölçüm (dry): 156 tur, **21500 ms**.

---

## 2. v2 — 11800 ms · rAF yüklemi

Sabit uyku yerine kare tabanlı bekleme, sıçrama `fwd + 450`.

Ölçüm (dry): 122 tur, **11800 ms**.

---

## 3. v3 — 7200 ms · sıçrama `fwd + 800`

Ölçülen pencere: ileri ~1700px, geri 661–2083px. Sıçrama `fwd + 800` + boşluk onarımı.

Ölçüm (dry): 124 tur, **7200 ms**.

---

## 4. v4 — 2300 ms · dipte boşuna beklenen 8 saniye

Tur süresi dağılımı:

```
p10: 13.3ms · medyan: 17.8ms · p90: 29.2ms · max: 2680ms
son 10 tur: [13.6, 15, 15.6, 15.4, 10.9, 22.8, 344.6, 2667.3, 2665.1, 2680.6]
```

Listenin dibinde `scrollTop` gitmiyor; 1500ms'lik timeout 3 kez boşuna bekleniyordu.
**8 saniye, hiçbir şey yapmadan.**

Düzeltme: `scrollTop` değişmediyse bekleme döngüsüne hiç girme.
Ölçüm (dry): 123 tur, **2300–2800 ms**.

---

## 5. İlk gerçek koşu — 21077 ms · toggle fırtınası

```
iters: 252 · clicks: 7970 · ms: 21077 · 4587 fotoğraf seçildi
```

`aria-checked` tıklamadan **~21ms** sonra güncelleniyor; betik **13.4ms** sonra
(1 kare) tekrar tarıyor → aynı düğüme tekrar tıklıyor.

Ölçüm: eski mantık 3 turda aynı düğüme **3 kez** tıkladı (`clickCounts: [3, 3]`).

---

## 6. WeakSet — 24781 ms · daha kötü

Tıklanan düğümü `WeakSet`'e aldım. Toggle kesildi ama:

```
clicks: 4098 · iters: 307 · ms: 24781 · counter: 4577 → 3797  (negDelta −780)
```

Script **seçili olanları deselect etti**. Sebep ölçüldü: toplu tıklamada
`aria-checked` güncellenmiyor, tek tıklamada güncelleniyor.

---

## 7. KÖK SEBEP — iki tür onay kutusu

```
GRUP : DIV.QcpS9c.R4HkWb  > DIV.K0a18          > DIV.I9QCXd
FOTO : DIV.QcpS9c.ckGgle  > DIV.rtIMgb.nV0gYe  > DIV.I9QCXd
```

| tür | aria-label | etkisi |
|---|---|---|
| `R4HkWb` | `Çekilme zamanı şu olan tüm fotoğrafları seç: 16 Nis 2021 Cum` | günün tamamını seçer (delta +4, +9, +13) |
| `ckGgle` | `Fotoğraf - Dikey - 16 Nis 2021 20:41:25` | tek fotoğraf (delta ±1) |

Script ikisine de tıklıyordu: grup tıklaması 13 fotoğrafı seçiyor, hemen ardından
aynı penceredeki tek-fotoğraf kutularına tıklayınca tek tek deselect ediyordu.

Düzeltme: `el.classList.contains('R4HkWb')`.

Ölçüm: 100 tur, 408 click, **3824 ms**, 6351 fotoğraf, negDelta 3.

---

## 8. Etiketler tekil — 18253 ms · 489/489

```
uniqueLabels: 489   duplicateLabels: 0
```

Grup etiketleri tekil olduğu için tıklama takibi `aria-checked`'e değil
**etiket bazlı `Set`**'e taşındı. Aynı gruba ikinci kez tıklamak imkânsız.

Ölçüm (temiz reload): 144 tur, 489 click, **18253 ms**, `counter 6521`,
`groups 489`, `negDelta 0`, `uniqueLabels 489 = 489`.

---

## 9. Idempotency — `verifyMode`

Koşu başında `counter > 0` ise her tıklama sayaç deltasıyla doğrulanır:

```js
const cb = counter();
el.click();
// delta bekle
if (d < 0) { el.click(); restored++; }   // yanlışlıkla seçiliye tıkladıysa geri al
```

Ölçüm (ikinci koşu): `verifyMode: true`, `restored: 286`, `counter` 6521'de sabit.

---

## 10. Hız — yavaş turların kök sebebi

Tur maliyeti ayrıştırıldı:

```
tClick: med 1.5ms   p90 3.4ms    max 7.6ms     (toplam 255ms)
tWait:  med 31.9ms  p90 427.6ms  max 470.4ms   (toplam 17017ms)
frames: med 0 (1 kare)  p90 28   max 31
```

**Tıklamalar masum** — 488 tıklama toplam 255ms, yani sürenin %1.5'i.
Süre `tWait`'te ve iki modlu: medyan 1 kare (32ms), p90 **28 kare (430ms)**.

Yavaş turların izi:

```
it=3:  f=0..18  st=6670   mn=-3545  mx=-300  n=37    ← 20 kare hiç değişmiyor
it=7:  f=0..24  st=13550  mn=-3725  mx=-300  n=38    ← 27 kare
it=13: f=0..24  mx=-300 ... f=30: mx=1351, n=76      ← 30 kare sonra açılıyor
```

`mx = -300` tam olarak `mxBefore - jump` — eski pencerenin yeni konumu.
**Render 20–30 kare boyunca eski pencerede takılı kalıyor.**

`slowCount: 31`, `slowTotalMs: 12969` → 17.0s'nin **13.0 saniyesi** bu 31 takılmadan.

### Nudge

Takılma başlayınca `scrollTop`'u ±1 oynatıp scroll olayını yeniden tetiklemek
render'ı açıyor. Eşik ince ayarı:

| eşik | slowCount | süre |
|---|---:|---:|
| nudge yok | 31 | 17055 ms |
| `f >= 1` | 37 | 30547 ms |
| **`f >= 2`** | — | **15482 ms** |
| `f >= 3` | 31 | 15760 ms |

`f >= 1` iki katı kötü — nudge render'a müdahale ediyor. En iyisi `f >= 2`.

---

## 11. Denenip başarısız olanlar (dürüstçe)

**Uyarlı sıçrama** — `jump = mx + min(-mn, 1200) - 150`:

| varyant | tur | grup | sayaç | ms |
|---|---:|---:|---:|---:|
| uyarlı `back-150` | 112 | 488 | 6518 | 15846 |
| uyarlı + nudge | 111 | 488 | 6518 | 14180 |
| uyarlı `back-250` + nudge | 115 | 485 | 6509 | 14170 |

Hepsi 15s'in altında ama **1–4 grup atlıyor**. Atlanan grup koşudan koşuya değişiyor
(bir koşuda `29 Tem 2013 Pzt` — listenin ortası; bir başka koşuda son iki grup).

**Boşluk onarımı (gap detection)** — dört deneme, hepsinde `repairs: 0`:

1. uyarlı `back-100` + tüm kutuların `mn`'i → 474/489
2. grup-bazlı `mn`/`mx` + settle → 32. turda `jump<=0`
3. uyarlı `back-150` + tüm kutular → 488/489
4. MutationObserver sessizlik + `mn` → 484/489

`absMin = scrollTop + mn > coveredTo` koşulu hiç sağlanmadı.

**Yanlış teşhisler:**

- "`aria-checked` güvenilir" → toplu tıklamada güncellenmiyor.
- "Atlanan gruplar listenin sonunda" → bir koşuda ortada çıktı.
- "Gap detection atlamayı çözer" → 4 deneme, 0 tetiklenme.
- "Tıklama/re-render maliyeti darboğaz" → `tClick` toplam 255ms (%1.5).
- "Büyük sıçrama = hızlı" → tur sayısı 158→112 düştü ama tur maliyeti
  107.6→144.1ms çıktı; net kazanç 1s.
- "Darboğaz makine (swap)" → swap zaten kronik doluydu, koşular tutarlıydı.

---

## 12. Nihai — 15482 ms

```
iters: 158 · clicks: 489 · groups: 489 · counter: 6521 · negDelta: 0 · ms: 15482
uniqueLabels: 489 = 489 click
```

| ölçüt | durum |
|---|---|
| doğruluk | 489/489 grup, sayaç 6521, `negDelta 0` |
| idempotency | ikinci koşu `restored 286`, sayaç sabit |
| süre | **15482 ms** (hedef 15000 ms — 482 ms, %3.2 üstünde) |

Kalan 482ms kapanmadı: `slowCount 31` hâlâ duruyor, nudge takılmayı tamamen
kırmıyor sadece kısaltıyor. Takılmanın kendisi (render'ın 20–30 kare neden eski
pencerede kaldığı) çözülmedi.

---

## 13. Seçilmeyen gruplar — 7752 silindi, 12 grup kaldı

Büyük koşudan sonra kullanıcı 7752 öğe sildi ama **12 grup (169 fotoğraf) kaldı**.

```
kalan etiketler: "Bugün" "Dün" "Perşembe"  +  7 Şub 2021 · 24 Oca 2021 · 25 Ara 2020
                 29 Eki 2020 · 21 Tem 2020 · 7 Haz 2020 · 24 May 2020 · 10 May 2020 · 26 Haz 2017
```

Üçü **göreli** etiket: "Bugün" yarın "Dün" olur. Betiğin `done` Set'i etikete bağlı —
göreli etiketler kimlik olarak kullanılamaz.

Ölçülen: `detachedClicks 0` — kopmuş düğüm hipotezi çürüdü.
Sayaç 6521 "fotoğraf" dedi, 7752 öğe silindi (fark 1231 = video; sayaç videoyu saymıyor).

### Düzeltme: iki geçiş

- **Geçiş 1** — etikete göre, hızlı. `done` Set'i + `aria-checked`.
- **Geçiş 2** — `aria-checked="false"` kalan her grup için: tıkla → sayaç deltasını bekle →
  `delta < 0` ise **geri al** (zaten seçiliymiş).

İkinci geçiş, birinci geçişte tıklaması kaydolmamış ya da atlanmış grupları yakalar.
Ölçüm (12 grup, hepsi seçili): `iters 36 · clicks 2 · pass2clicks 1 · restored 0 · counter 169`.

---

## 14. Tek-fotoğraf günleri ve kalıcı kimlik

Kalan liste grup değil **tek-fotoğraf günleriydi**: `R4HkWb 0`, `ckGgle 60`. Eski betik
yalnız grup kutusuna tıklıyordu → tek-fotoğraf günlerine hiç dokunmuyordu. Üçüncü tür:
`Gruplandırılmış Fotoğraf - Dikey - … - art arda 2 fotoğraf` — sınıfı yine `ckGgle`,
tıklayınca patlamayı (burst) seçiyor.

Düzeltme: gün kutusu yoksa (`el.closest('.I9QCXd')` içinde `.R4HkWb` yok) tek-fotoğraf
kutusuna da tıkla.

### `aria-label` kimlik değil

Seçim moduna girince etiket değişiyor (`… - 26 Eyl 2019 …` → `Seç`). `done` Set'i etikete
bağlıyken aynı kutu ikinci kez "yeni" görünüyordu:

```
v3 (etiket anahtarı): iters 11 · clicks 0 · seen 17 · counter 17   ← 17 kutu gördü, hepsini 'done' sandı
```

Kalıcı kimlik: `div.rtIMgb` üzerindeki `jslog` içindeki medya kimliği
(`jslog="6959; track:click; 8:AF1Qip…"` → `8:AF1Qip…`). Grup kutusu için gün başlığı
(`.xA0gfb`) + günün `transform`'u.

### Sıçramadan sonra pencere değişmezse bekle

Sıçrama sonrası render eski pencerede takılıyor; `sig()` (ilk/son kutunun kimliği + sayı)
değişene kadar 120 kareye kadar bekle, `f >= 2` iken `scrollTop ±1` nudge. Değişmezse `stuck++`.

```
v4 (60 tek-fotoğraf): iters 8 · clicks 60 · groups 0 · photos 60 · counter 60 · negDelta 0 · stuck 1 · 376 ms
```

### Geçiş 2 kaldırıldı

Kimlik `jslog` medya kimliğine bağlanınca geçiş 2'nin (tıkla → sayaç deltası → geri al)
yakaladığı "tıklaması kaydolmamış grup" durumu kalmadı: aynı kutu ikinci kez "yeni"
görünmüyor, `aria-checked="true"` olan atlanıyor. Geçiş 2 bu sürümde yok.
