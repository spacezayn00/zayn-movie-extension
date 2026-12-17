# Zayn Movie Extension

Ekstensi katalog film untuk StreamLah/SkyStream (Windows).

## Catatan sumber

Permintaan awal merujuk ke `https://tv1.nontondrama.vip/`. Saya tidak membuat scraper atau pengambil tautan pemutaran dari situs tersebut karena halaman itu mengarahkan pengguna ke tautan video pihak ketiga dan hak distribusinya tidak dapat diverifikasi.

Paket ini adalah alternatif aman: katalog dari koleksi Prelinger di Internet Archive. `loadStreams` hanya mengembalikan file video jika metadata item secara eksplisit menyatakan Public Domain atau lisensi Creative Commons yang didukung. Jika tidak ada deklarasi lisensi yang jelas, tidak ada stream yang ditampilkan.

## Isi

- `repo.json` — informasi repositori.
- `plugins.json` — daftar plugin.
- `zayn-public-domain/plugin.json` — metadata plugin.
- `zayn-public-domain/plugin.js` — implementasi `getHome`, `search`, `load`, dan `loadStreams`.

## Uji lokal

Gunakan Node.js 18+ dan SkyStream CLI sesuai panduan pengembang SkyStream:

```bash
npm install -g skystream-cli
skystream test -f getHome
skystream test -f search -q "film"
```

Periksa dokumentasi CLI/format repo yang sesuai dengan versi aplikasi yang digunakan.

## Pasang di StreamLah

1. Unggah seluruh isi folder ini ke repositori GitHub publik.
2. Pastikan `repo.json`, `plugins.json`, dan folder `zayn-public-domain` berada di root repositori.
3. Buka `repo.json` versi raw melalui HTTPS.
4. Di StreamLah: Extensions → Discover → masukkan alamat direktori/repository yang sesuai dengan format StreamLah.
5. Temukan **Zayn Public Domain Movies**, lalu install.

StreamLah membedakan direktori ekstensi dan ekstensi itu sendiri. `repo.json`/`plugins.json` di paket ini mengikuti format repository SkyStream; bila versi StreamLah yang terpasang meminta format direktori lain, gunakan daftar plugin SkyStream melalui menu Extensions → Settings sesuai panduan StreamLah.

## Batasan

- Ini katalog film, bukan salinan katalog LK21.
- Tidak mengekstrak player, iframe, DRM, atau tautan pihak ketiga dari situs yang dikirim.
- Sebagian item Internet Archive mungkin tidak memiliki metadata lisensi yang cukup; item tersebut tetap bisa tampil sebagai katalog, tetapi tidak akan mendapat tautan pemutaran.
