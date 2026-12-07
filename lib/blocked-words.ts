/**
 * Nickname küfür/argo filtresi listeleri. Genişletmek için buraya ekleme yapman yeterli.
 *
 * Eşleştirmeden önce hem nickname hem bu listeler sadeleştirilir:
 *   - Türkçe küçük harf, Türkçe karakterler ASCII'ye (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u)
 *   - rakamlar harfe (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, 8→b, 9→g)
 *   - alt çizgiler kaldırılır, art arda tekrar eden harfler teke indirilir ("siiiktir" → "siktir")
 * Yani listelere Türkçe karakterli ya da ASCII yazım eklemek fark etmez.
 */

/**
 * Nickname'in HERHANGİ bir yerinde geçerse engellenir.
 * Masum kelimelerin içinde geçebilecek kısa kökleri buraya değil, BLOCKED_TOKENS'a koy
 * (ör. "sik" → "beşiktaş", "göt" → "götür").
 */
export const BLOCKED_SUBSTRINGS: readonly string[] = [
  "orospu",
  "orosbu",
  "siktir",
  "sikerim",
  "sikeyim",
  "sikiş",
  "sikik",
  "sikim",
  "yarrak",
  "dalyarak",
  "amcık",
  "amına",
  "pezevenk",
  "kahpe",
  "gavat",
  "kaltak",
  "sürtük",
  "yavşak",
  "puşt",
  "ibne",
  "götveren",
  "götlek",
  "kodumun",
  "kodugum",
  "şerefsiz",
  "gerizekalı",
  "fuck",
  "shit",
  "bitch",
  "nazi",
  "hitler",
];

/**
 * Yalnızca nickname'in TAMAMI ya da alt çizgi/rakamla ayrılmış bir PARÇASI buysa engellenir
 * ("aq", "aq_123", "kral_aq" engellenir; "akvaryum" engellenmez).
 */
export const BLOCKED_TOKENS: readonly string[] = [
  "aq",
  "amk",
  "amq",
  "aqq",
  "oç",
  "piç",
  "sik",
  "göt",
  "mal",
  "salak",
  "admin",
  "moderator",
];
