# Kelime Zinciri

Günlük Türkçe kelime oyunu. Her gün herkese aynı 7 harf verilir; oyuncunun 60 saniyesi vardır ve bu
harflerle bulabildiği kadar Türkçe kelime yazar. Uzun kelimeler çok daha fazla puan getirir.

- **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4.** Ayrı bir backend yok; tüm sunucu mantığı
  `app/api` altındaki route handler'larda çalışır.
- **Upstash Redis** (`@upstash/redis`) ile veri saklama, **`@upstash/ratelimit`** ile IP başına rate limit.
- **Vitest** ile saf oyun mantığı testleri.
- **Vercel'e** deploy edilecek şekilde hazırlanmıştır.

## Kurallar

| Kelime uzunluğu | Puan |
| --- | --- |
| 3 harf | 1 |
| 4 harf | 2 |
| 5 harf | 4 |
| 6 harf | 7 |
| 7 harf (harflerin tamamı) | 12 |

- Her harf, kelimede verildiği kadar kullanılabilir.
- Kelime en az 3 harfli olmalı ve kelime listesinde bulunmalı. Aynı kelime iki kez sayılmaz.
- Listede sözlükteki yalın kelimeler, mastarlar ve fiil kökleri (emir kipi) vardır: `kedi`, `gelmek`, `gel`
  geçerlidir. Ekli haller (`kediler`, `evde`, `geldi`) geçerli değildir; bu kural ana ekranda da yazar.
- Gün, Türkiye saatiyle (Europe/Istanbul) 00:00'da değişir.
- Bir nickname günde bir kez oynayabilir. Nickname'ler büyük/küçük harf duyarsızdır ve Türkçe
  kurallarla karşılaştırılır: `ALİ` ile `ali` aynı kişidir, `ALI` (→ `alı`) ise farklıdır.

## Proje yapısı

```
app/
  page.tsx, layout.tsx, globals.css   tek sayfalık arayüz, tema betiği, İznik çinisi paleti
  api/
    daily/route.ts                    GET  günün harfleri
    game/start/route.ts               POST oyun başlat
    game/[id]/route.ts                GET  oyun durumu (sayfa yenilenince devam)
    game/[id]/word/route.ts           POST kelime gönder
    game/[id]/finish/route.ts         POST oyunu bitir
    leaderboard/route.ts              GET  liderlik tablosu
components/                           GameApp (ekran akışı), GameBoard, Home, Leaderboard,
                                      ResultView, SettingsDialog, NicknameForm, ShareButton, DayCountdown
lib/
  game/        saf oyun mantığı + testleri (*.test.ts)
               turkish, letters, scoring, prng, daily, date, nickname, validate, dictionary, keyboard, share
  blocked-words.ts   nickname küfür/argo listesi (genişletilebilir)
  server/      redis, dictionary, daily-store, game-store (Lua script'leri), ratelimit, http
  client/      api istemcisi, localStorage, tema
  api-types.ts istemci/sunucu ortak tipler
data/words_tr.txt          kelime listesi (her satırda bir kelime, küçük harf)
scripts/clean-wordlist.mjs ham kelime listesini temizleme script'i
docker-compose.yml         yalnızca yerel geliştirme: Redis + Upstash REST emülatörü
```

## Yerelde çalıştırma

Gerekenler: Node.js 20.9+ (24 önerilir) ve bir Redis. Redis için iki seçenek var:

**A) Gerçek Upstash veritabanı** (en kolayı; ücretsiz plan yeterli). Kurulum için aşağıdaki
[Upstash kurulumu](#upstash-kurulumu) bölümüne bak, sonra:

```bash
cp .env.example .env.local   # UPSTASH_REDIS_REST_URL ve UPSTASH_REDIS_REST_TOKEN'ı doldur
npm install
npm run dev                  # http://localhost:3000
```

**B) Docker ile tamamen yerel.** Upstash'in REST API'sini taklit eden
[serverless-redis-http](https://github.com/hiett/serverless-redis-http) bir Redis'in önüne konur.
Kod değişmeden çalışır.

```bash
docker compose up -d
printf 'UPSTASH_REDIS_REST_URL=http://localhost:8079\nUPSTASH_REDIS_REST_TOKEN=local-dev-token\n' > .env.local
npm install
npm run dev
```

Diğer komutlar:

```bash
npm test            # Vitest unit testleri
npm run lint        # ESLint
npm run build       # production build
```

## Ortam değişkenleri

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `UPSTASH_REDIS_REST_URL` | evet | Upstash REST URL'i. `KV_REST_API_URL` de kabul edilir. |
| `UPSTASH_REDIS_REST_TOKEN` | evet | Upstash REST token'ı. `KV_REST_API_TOKEN` de kabul edilir. |
| `RATE_LIMIT_PER_MINUTE` | hayır | IP başına dakikadaki istek sınırı. Varsayılan `60`. |
| `NEXT_PUBLIC_SHARE_DOMAIN` | hayır | Paylaşım metninin sonuna eklenen alan adı. Varsayılan `kelime.gokhankaradev.com`. |

## Kelime listesi

Repodaki `data/words_tr.txt`, [Zemberek-NLP](https://github.com/ahmetaa/zemberek-nlp) sözlüğünden
(© 2018 Ahmet A. Akın, Mehmet D. Akın, Apache 2.0, bkz. `data/LICENSE-zemberek.txt`) aşağıdaki script ile
`--verb-roots` seçeneğiyle üretilmiş 18.241 kelimelik (3–7 harf) listedir. Bu sayıya fiillerin kökleri
(`gelmek` → `gel`) dahildir. Listeyi değiştirmek ya da yeniden üretmek istersen
kullanabileceğin açık lisanslı kaynaklar:

| Kaynak | Lisans | Not |
| --- | --- | --- |
| [Zemberek-NLP sözlüğü](https://github.com/ahmetaa/zemberek-nlp): `morphology/src/main/resources/tr/master-dictionary.dict` | Apache 2.0 | **Önerilen.** Kök kelimeler (ekli halleri yok). Temizlendikten sonra 3–7 harfli ~16.000 kelime kalır. |
| [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords): `content/2018/tr/tr_50k.txt` | CC BY-SA 4.0 | Film altyazılarından sıklık listesi. Ekli halleri ve küçük harfle yazılmış özel isimleri içerir; `--exclude` ile ayıklaman gerekebilir. |

> TDK sözlüğü gibi açık lisanslı olmayan kaynakları repoya koyma. Apache 2.0 lisanslı bir liste kullanırsan
> lisansın atıf koşulunu (ör. README'de kaynak belirtmek) yerine getir.

Temizleme script'i şu satır biçimlerini anlar: düz kelime, `kelime 1234` ve Zemberek'in `kelime [P:Noun]`
biçimi. Ayıkladıkları:
- yorum satırları
- büyük harfle başlayan özel isimler
- çok kelimeli ifadeler
- Türk alfabesi dışı karakter içeren kelimeler (q, w, x, rakam, tire, kesme işareti...)
- uzunluk dışı kelimeler (oyunda 7 harf olduğu için varsayılan aralık 3–7)

Ayrıca kelimeleri Türkçe küçük harfe çevirir, şapkalı harfleri düzleştirir (`kâr` → `kar`), tekrarları atar
ve listeyi sıralar.

`--verb-roots` seçeneği mastarlardan fiil kökünü de ekler (`gelmek` → `gel`, `sevmek` → `sev`). Zemberek'te
fiil satırları `P:` etiketi taşımaz, isimler ise `parmak [P:Noun]` gibi etiketlidir. Bu yüzden isimlerden
kök türetilmez (`parmak` → `par` oluşmaz). Etiketsiz düz listelerde her `-mak/-mek` ile biten kelimeden kök
türetileceği için bu seçeneği orada dikkatli kullan.

```bash
curl -L -o /tmp/zemberek.dict \
  https://raw.githubusercontent.com/ahmetaa/zemberek-nlp/master/morphology/src/main/resources/tr/master-dictionary.dict
node scripts/clean-wordlist.mjs /tmp/zemberek.dict --verb-roots --out data/words_tr.txt
# seçenekler: --min 3 --max 7 --exclude istenmeyenler.txt --keep-proper --verb-roots
```

Liste sunucuda modül seviyesinde bir `Set`'e bir kez yüklenir. Vercel paketine dahil edilmesi
`next.config.ts` içindeki `outputFileTracingIncludes` ile sağlanır.

> Günün harfleri ilk istekte hesaplanıp `daily:{date}` anahtarında 7 gün saklanır. Listeyi gün içinde
> değiştirirsen o günün harfleri değişmez (herkes aynı harfleri görmeye devam eder); yeni liste ertesi
> gün devreye girer. Hemen uygulamak istersen o günün `daily:{date}` anahtarını silebilirsin.

## Günün harfleri nasıl seçilir?

`lib/game/daily.ts` içindeki algoritma tamamen deterministiktir:

1. Seed metni `kelime-zinciri|{tarih}|{deneme}` olur. `cyrb128` ile hash'lenir ve `sfc32` PRNG'sine verilir
   (seedrandom benzeri; her ortamda aynı diziyi üretir).
2. Sözlükten en az 2 sesli harf içeren 6–7 harfli bir "kök" kelime seçilir. 6 harfliyse eksik harf Türkçe
   harf sıklığına göre tamamlanır, ardından harfler karıştırılır.
3. Üç koşul kontrol edilir:
   - en az 2 sesli harf
   - bu harflerle en az 15 geçerli kelime
   - en az bir 6+ harfli kelime

   Biri sağlanmazsa deneme numarası (seed) bir artırılır.
4. 400 denemede de koşullar sağlanmazsa (çok küçük bir listede olabilir), en iyi aday kullanılır ve log'a
   uyarı yazılır.

## API

Tüm yanıtlar JSON'dur. Hatalar `{ "error": "KOD", "message": "Türkçe açıklama" }` biçimindedir. Her istek
IP başına rate limit'ten geçer; limit aşılırsa `429` ve `Retry-After` başlığı döner.

### `GET /api/daily`
```json
{ "date": "2026-12-07", "letters": ["m","i","e","b","k","l","d"], "serverNow": 1796662271958 }
```

### `POST /api/game/start`
İstek: `{ "nickname": "Gökhan_34" }`

`201` yanıtı:
```json
{ "gameId": "uuid", "nickname": "Gökhan_34", "date": "2026-12-07", "letters": ["..."],
  "startedAt": 1796662285990, "serverNow": 1796662285990, "durationMs": 60000,
  "score": 0, "words": [], "finished": false }
```
Hata durumları:
- `409 ALREADY_PLAYED`: Bu nickname bugün oynadı. Yanıt `standing` alanında `{ score, rank, total, wordCount }` içerir.
- `400 NICKNAME_LENGTH`, `400 NICKNAME_CHARS`, `400 NICKNAME_BLOCKED`: Nickname geçersiz.

### `GET /api/game/[id]`
Oyunun güncel durumunu döner (`start` ile aynı biçimde). Sayfa yenilenirse istemci oyuna buradan devam eder.

### `POST /api/game/[id]/word`
İstek: `{ "word": "DİLEK" }`
```json
{ "valid": true,  "word": "dilek", "points": 4, "totalScore": 4 }
{ "valid": false, "word": "ekmek", "reason": "LETTERS", "points": 0, "totalScore": 4 }
```
`reason` alabileceği değerler:
- `TOO_SHORT`: 3 harften kısa
- `INVALID_CHARS`: Türk alfabesi dışı karakter
- `LETTERS`: Bu harflerle yazılamaz
- `NOT_IN_LIST`: Listede yok
- `DUPLICATE`: Zaten bulundu
- `TIME_UP`: Süre doldu

Bitmiş oyuna kelime gönderilirse `409 GAME_FINISHED` döner.

### `POST /api/game/[id]/finish`
Oyunu bitirir ve tekrar çağrılabilir (idempotent).
```json
{ "date": "2026-12-07", "nickname": "Gökhan_34", "score": 22, "wordCount": 10,
  "rank": 1, "total": 6, "words": [{ "word": "dilek", "points": 4 }] }
```

### `GET /api/leaderboard?date=YYYY-MM-DD`
O günün ilk 50 skorunu döner; `date` verilmezse bugün kullanılır. Yalnızca son 3 gün sorgulanabilir.
```json
{ "date": "2026-12-07", "total": 6,
  "entries": [{ "rank": 1, "nickname": "Gökhan_34", "score": 22, "wordCount": 10 }] }
```

## Redis veri yapısı

| Anahtar | Tür | TTL | İçerik |
| --- | --- | --- | --- |
| `daily:{date}` | string (JSON) | 7 gün | `{ date, letters, wordCount }` |
| `game:{id}` | hash | 1 saat | `nickname, nicknameKey, date, startedAt, score, words (JSON), finishedAt` |
| `played:{date}:{nicknameKey}` | string | 2 gün | `{ gameId, nickname }`: oynandı işareti |
| `leaderboard:{date}` | sorted set | 3 gün | member: nickname, score: bileşik puan |
| `leaderboard:{date}:words` | hash | 3 gün | nickname → kelime sayısı |
| `ratelimit:*` | (`@upstash/ratelimit`) | – | kayan pencere sayaçları |

**Eşitlik kuralı:** Sorted set skoru `puan × 10⁸ + (10⁸ − 1 − o puana ulaşılan an)` olarak tutulur. Buradaki
"an", günün başlangıcından itibaren geçen milisaniyedir. Böylece eşit puanda o puana **önce ulaşan** üstte olur.
Gösterilen puan `floor(skor / 10⁸)`.

## Hile önlemleri

- **Doğrulama ve puan sunucuda:** Kelime doğrulama ve puan hesabı yalnızca sunucuda yapılır. İstemci sadece
  kelimeyi gönderir; puan hiçbir zaman istemciden alınmaz.
- **Süre sınırı:** Sunucu `startedAt`'i saklar. `startedAt + 63 sn`'den (60 sn + 3 sn tolerans) sonra gelen
  kelimeler `TIME_UP` ile reddedilir.
- **Günde bir oyun:** `played:{date}:{nick}` anahtarı `SET NX` ile yazılır. Atomik olduğu için aynı anda gelen
  iki başlatma isteğinden yalnızca biri kazanır.
- **Atomik kelime ekleme:** Kelime ekleme ve oyun bitirme birer Lua script'i olarak Redis'te tek adımda çalışır.
  Aynı kelime paralel gönderilse bile bir kez sayılır, puan tutarlı kalır.
- **Kapanan sekme:** Liderlik tablosu her geçerli kelimede güncellenir (`ZADD GT`). Sekmeyi kapatan oyuncunun
  skoru kaybolmaz.
- **Rate limit:** IP başına dakikada 60 istek (`@upstash/ratelimit`, kayan pencere).
- **Nickname filtresi:** `lib/blocked-words.ts` iki liste içerir:
  - Herhangi bir yerde geçerse engellenen kökler.
  - Yalnızca tam parça olarak engellenen kısa kelimeler; bu sayede `Beşiktaş` ya da `götürücü` takılmaz.

  Eşleştirme öncesinde Türkçe karakterler sadeleştirilir, rakamlar harfe çevrilir (`s1kt1r`) ve art arda
  tekrar eden harfler teke indirilir.

### Bilinen sınırlar

- **Nickname'ler hesap değildir.** Spec gereği giriş yok; başkasının nickname'ini bilen biri o gün onun yerine
  oynayabilir. Gerekirse ilk oyunda tarayıcıya gizli bir oyuncu token'ı verilip nickname'e bağlanabilir.
- **Rate limit sıkı olabilir.** Çok hızlı bir oyuncu 60 saniyede 55'ten fazla kelime gönderirse dakikada 60
  istek sınırına yaklaşabilir. Aynı ağdaki (NAT) oyuncular da aynı IP'yi paylaşır. Gerekirse
  `RATE_LIMIT_PER_MINUTE` ile artır.
- **Liderlik tablosu canlıdır.** Oynamakta olan bir oyuncunun skoru da anlık görünür.

## Upstash kurulumu

1. [console.upstash.com](https://console.upstash.com) adresinde hesap aç → **Create Database** (Redis).
2. Bölge olarak Vercel fonksiyonlarına yakın bir yer seç. Örneğin Frankfurt (`eu-central-1`) seçip Vercel'de de
   fonksiyon bölgesini `fra1` yapabilirsin.
3. Veritabanı sayfasındaki **REST API** bölümünden `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN`
   değerlerini kopyala.

Alternatif: Vercel panelinde **Storage → Marketplace → Upstash for Redis** entegrasyonu veritabanını oluşturup
değişkenleri projeye kendisi ekler. `KV_REST_API_*` adlarıyla eklerse de uygulama bunları okur.

## Vercel'e deploy

1. Repoyu GitHub'a gönder.
2. [vercel.com/new](https://vercel.com/new) üzerinden repoyu içe aktar. Framework otomatik olarak Next.js
   algılanır; build ayarlarını değiştirmene gerek yok.
3. **Settings → Environment Variables** altına `UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN`'ı ekle
   (Production, Preview ve Development için).
4. İstersen **Settings → Functions → Function Region** ayarını Upstash bölgesine yakın bir bölge yap (ör. `fra1`).
5. Deploy et. Sonrasında `main` dalına her push otomatik olarak deploy edilir.

### Özel alan adı (ör. `kelime.gokhankaradev.com`)

1. Vercel projesinde **Settings → Domains → Add** → `kelime.gokhankaradev.com`.
2. Alan adını yönettiğin DNS sağlayıcısında Vercel'in gösterdiği kaydı ekle. Bir alt alan adı için bu genelde
   şöyle bir `CNAME` kaydıdır:

   | Tür | Ad | Değer |
   | --- | --- | --- |
   | CNAME | `kelime` | `cname.vercel-dns.com` (Vercel projeye özel bir değer gösterirse onu kullan) |

3. DNS yayıldığında Vercel alan adını doğrular ve SSL sertifikasını kendisi üretir.
4. Paylaşım metnindeki alan adı farklıysa `NEXT_PUBLIC_SHARE_DOMAIN` değişkenini ayarlayıp yeniden deploy et.

## Testler

`lib/game` altındaki saf fonksiyonlar Vitest ile test edilir (`npm test`):

- **Puan hesabı:** Uzunluğa göre puanlar doğru veriliyor, Türkçe harfler tek harf sayılıyor.
- **Harf kullanım kontrolü:** Bir harf verildiğinden fazla kullanılamıyor; `ı`/`i` ve `ö`/`o` ayrımı korunuyor.
- **Türkçe normalize:** `I`→`ı`, `İ`→`i` dönüşümleri, ayrık yazılmış (NFD) `İ` ve şapkalı harfler doğru işleniyor.
- **Seed ve günün harfleri:** Aynı tarih aynı harfleri veriyor, koşullar sağlanıyor, gerektiğinde seed artırılıyor.
- **Tarih:** Gün İstanbul saatiyle 00:00'da (UTC 21:00) değişiyor.
- **Nickname ve küfür filtresi.**
- **Kelime doğrulama, sözlük yükleme, klavye eşlemesi ve paylaşım metni.**
