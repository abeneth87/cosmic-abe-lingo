# Cosmic Abe Lingo

A small, Duolingo-style language app. Learn with Abe and his planet friends, who appear as 3D characters.

| Course | Levels | Voice |
|---|---|---|
| Japanese | JLPT N5 and N4, 50 units, plus hiragana, katakana and kanji | Your browser's Japanese voice |
| German | CEFR A1 and A2, 50 units, plus the alphabet and special sounds | Your browser's German voice |
| Malayalam | A1 and A2, 50 units, plus vowels, consonants and vowel signs | Recordings included (`audio/ml/`) |
| Hindi | A1 and A2, 50 units, plus vowels, consonants and vowel signs | Your browser's Hindi voice |

Hearts are always unlimited. No pressure, just happy learning.

## Put it on GitHub Pages

1. Make a new repository on GitHub, for example `cosmic-abe-lingo`. Make it **Public**; GitHub Pages is free for public repositories.
2. Upload everything **inside** this folder to the top of the repository, keeping the `abe`, `audio` and `img` folders.
   - In the browser: open the repository, click **Add file → Upload files**, drag in the contents of this folder, then click **Commit changes**.
   - Or with git:
     ```bash
     cd cosmic-abe-lingo
     git init
     git add .
     git commit -m "Cosmic Abe Lingo"
     git branch -M main
     git remote add origin https://github.com/YOUR-NAME/cosmic-abe-lingo.git
     git push -u origin main
     ```
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to *Deploy from a branch*. Set **Branch** to `main` with the `/ (root)` folder, then click **Save**.
4. After a minute or two, the app is live at
   `https://YOUR-NAME.github.io/cosmic-abe-lingo/`

## Use it everywhere

- **Phone or tablet:** open the link, then choose **Add to Home Screen** (Safari: the Share button; Chrome: the ⋮ menu). It opens full-screen like an app.
- **Voices:** Japanese, German and Hindi use the voices built into your browser. Chrome on a computer has Google voices for all three. On a phone, the voices come from the phone's own text-to-speech settings. Malayalam uses the recordings in this folder, so it works everywhere.
- **Progress** is saved in each browser on each device. Progress on your laptop and on your phone is kept separately.
- An internet connection is needed for the fonts and the 3D library (three.js from cdn.jsdelivr.net).

## Files

| File | What it is |
|---|---|
| `index.html` | The app |
| `course-ja.js`, `course-de.js`, `course-ml.js`, `course-hi.js` | The course words, sentences and tips |
| `chars3d.js`, `abe/` | The 3D planet friends and Abe |
| `write.js`, `strokes.json` | Handwriting practice |
| `audio/ml/` | Malayalam recordings: one sound file per unit, plus `index.js`, which says where each word starts |
| `img/` | Character pictures and app icons |
| `manifest.webmanifest` | Lets phones add the app to the home screen |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Credits

- Japanese stroke data from **KanjiVG** by Ulrich Apel, used under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) (`strokes.json`).
- Malayalam voice recordings were generated with **AI4Bharat Indic-TTS** ([MIT licence](https://github.com/AI4Bharat/Indic-TTS)).
- 3D rendering by **three.js** (MIT). Fonts are Fredoka and Noto Sans from Google Fonts (SIL Open Font License).
