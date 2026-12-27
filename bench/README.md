# Bloodify in Blood Native and the same app in React Native

**English** · [Português](README.pt-BR.md)

Samsung SM-A075M (60 Hz screen), arm64 releases, React Native 0.88.2, December 26, 2026. Both have the same screens and features; the React Native app is in `../react-native`. 100% of CPU is one core. Medians.

| | Blood Native | React Native | RN without the native driver |
|---|---|---|---|
| Search in 10,000 songs, app code thread, per letter | 14.2 ms | 70.5 ms | |
| Search in 10,000 songs, whole app, per letter | 55.8 ms | 159.7 ms | |
| From the letter on screen to the new list | 48 ms | 148 ms | |
| Start until Home shows | 1.07 s | 0.92 s | |
| Home while playing, CPU | 78% | 59% | 57% |
| Home while scrolling, CPU | 79% | 74% | 74% |
| Player with the video, CPU | 116% | 102% | 121% |
| Player with the vinyl, CPU | 114% | 94% | 116% |
| Memory (PSS) | 388 MB | 343 MB | 341 MB |

- `digitacao.py` (typing): 10 runs of 5 searches, with the music paused and the idle use taken out. `_ms` is CPU time and `_mc` is millions of cycles, which takes out changes of clock speed.
- `espera.py` (waiting): 10 runs that record the screen. It is precise to one frame, and letters that don't change the list are left out.
- `telas.py` (screens): 8 runs. `rnjs` is React Native without the native driver, turned on by holding the app's name on Home.
- `resumo.py` (summary): medians, minimums, maximums and confidence intervals.
- What still differs: the color transition when the song changes exists only in Blood Native, the focused search field has a border only in React Native, and the pinned widget was 4x1 in Bloodify and 4x2 in the other.
- The songs come from MusicBrainz (CC0), through `tools/library.py`.
- `antes/` (before, in Portuguese): earlier measurements, with fewer runs and a React Native app that did less.

## Run it again

Install both releases on an Android phone with USB debugging on, and run these inside `bench/`. You need Python 3 and `adb`; `espera.py` also uses `numpy`, `ffmpeg` and `ffprobe`. With more than one phone connected, put the serial number in `CELULAR`.

```sh
python digitacao.py 10 new-typing.jsonl
python espera.py 10 new-wait.jsonl
python telas.py 8 new-screens.jsonl
python resumo.py                          # sums up the data that comes with the repository
```

The taps use fixed positions on the 720x1600 screen of the A07. On another screen, change the numbers of `tap` and the crops in `espera.py`.
