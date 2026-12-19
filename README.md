# tamamını seç

Google Fotoğraflar'da **tümünü seç** düğmesi yok. Bu depo, o düğmenin yerine geçen
betiği ve ona nasıl ulaştığımızın eksiksiz ölçüm kaydını içerir.

---

# TAMAMINI SEÇ BUTONU EKLEMEYEN GOOGLE'U GÖTÜNDEN BAĞIRTA ÇAĞIRTA SİKEYİM

---

## Ne yapıyor

`tamamini-sec.js` — Google Fotoğraflar ızgarasındaki **bütün** onay kutularına bir kez tıklar:
gün grubu (`R4HkWb`) ve tek-fotoğraf günü (`ckGgle`, patlama grupları dahil). Hiçbirini ikinci
kez tıklamaz, hiçbirini atlamaz.

```js
// DevTools > Console'a yapıştır, Enter.
```

Ölçülen:

| sürüm | kapsam | iters | clicks | groups | photos | counter | negDelta | ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `0acd10b` | 489 gün grubu | 158 | 489 | 489/489 | — | 6521 | 0 | 15482 |
| `946be2a` | 60 tek-fotoğraf günü | 8 | 60 | 0 | 60 | 60 | 0 | 376 |

İkinci koşu (`0acd10b`, `verifyMode`): `restored 286`, sayaç 6521'de sabit.
`946be2a` kimliği `jslog` medya kimliğine bağlar: `aria-checked="true"` olan kutu atlanır,
aynı kimlik ikinci kez tıklanmaz.

## Neden bu kadar uzun bir betik

Çünkü sayfa buna izin vermiyor. Ölçülen gerçekler:

| Ne | Ölçüm |
|---|---|
| Onay kutusu türü | **İki tane.** `R4HkWb` = gün grubu ("…tüm fotoğrafları seç: 16 Nis 2021 Cum"), `ckGgle` = tek fotoğraf ("Fotoğraf - Dikey - … 20:41:25") |
| Grup etiketi tekilliği | 489 etiket, **0 tekrar** — ama seçim modunda etiket `Seç` oluyor → kimlik **değil** |
| Kalıcı kimlik | `div.rtIMgb` `jslog` içindeki medya kimliği: `8:AF1Qip…` |
| Kaydırma kapsayıcısı | `<c-wiz class="yDSiEe…">`, `overflowY: auto`. `document.scrollingElement` **değil** |
| Liste | Tamamen sanallaştırılmış. `scrollHeight` ~245–272 bin px, DOM'da aynı anda 30–110 kutu |
| Render penceresi | İleri ~1700px, geri 661–2083px |
| `aria-checked` | Tek tıklamada 21ms'de güncellenir. **Toplu tıklamada hiç güncellenmez** |
| Gerçek durum kaynağı | `div.IT4Wo` → `"N fotoğraf seçildi"` sayacı |
| Render takılması | Sıçramadan sonra %20 turda render **20–30 kare boyunca eski pencerede takılır** (`mx = -300` sabit) |
| rAF | 13.4ms (75Hz). Sekme arka plandayken **rAF hiç ateşlenmez** → sanal liste donar |

## Kullanım

1. Google Fotoğraflar'ı aç, ızgaranın yüklendiğinden emin ol.
2. F12 → Console → `tamamini-sec.js` içeriğini yapıştır → Enter.
3. Sekme **önde** kalmalı. Arka plana alırsan rAF durur, liste render etmez.
4. Bitince konsola şunu yazar: `{ iters, clicks, groups, photos, negDelta, stuck, ms, counter, seen }`.
5. `counter` ile sayfadaki "N fotoğraf seçildi" sayacı eşleşiyorsa iş tamamdır.

## Depo içeriği

- [`tamamini-sec.js`](tamamini-sec.js) — nihai betik
- [`EVOLUTION.md`](EVOLUTION.md) — kronolojik evrim, bütün ölçümler, bütün yanlış teşhisler

## Katkı

Bir hata bulursan ya da Google arayüzü değişirse PR aç. Ölçüm olmadan iddia yok:
her değişiklik `iters / clicks / groups / counter / negDelta / ms` altılısıyla birlikte gelmeli.
