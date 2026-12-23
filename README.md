# Mürekkep Sahne — Çöp Adam Animasyon Stüdyosu

React + TypeScript + Vite tabanlı dikey kısa animasyon düzenleyicisi.

## Özellikler
- 9:16 çizim tuvali ve canlı çöp adam sahne önizlemesi
- Sahne ekleme, silme, süre, başlık, görsel açıklama ve anlatım düzenleme
- Tarayıcıda otomatik yerel kayıt
- Gemini TTS ile Türkçe anlatım sesi üretme (Google AI Studio API anahtarı gerekir)
- 5 saniyelik canvas video önizlemesi kaydı (tarayıcı desteğine göre MP4 veya WebM)

## Çalıştırma
```bash
npm install
npm run dev
```

Üretim derlemesi: `npm run build`.

## Ses
Ayarlar bölümünden Google AI Studio Gemini API anahtarını ekleyin. Anahtar tarayıcının localStorage alanında tutulur. Gerçek kullanımda API anahtarını istemciye koymak yerine sunucu tarafında proxy kullanılması önerilir.

## Not
Bu ilk sürüm bir stüdyo prototipidir. Dışa aktarma şu an animasyon tuvalinin kısa önizleme kaydını üretir; tüm sahneleri sesle senkronize eden tam bölüm render hattı sonraki geliştirme adımıdır.
