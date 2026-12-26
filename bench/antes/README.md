# Bloodify em Blood Native x o mesmo app em React Native

Samsung SM-A075M (tela de 60 Hz), releases arm64, React Native 0.88.2, 25 e 26/12/2026.
O app em React Native está em `../../react-native`. CPU de 100% é um núcleo. Medianas.

| | Blood Native | React Native |
|---|---|---|
| Busca em 10 mil músicas, thread do código, por letra | 18,9 ms | 69,7 ms |
| Busca em 10 mil músicas, app inteiro, por letra | 88 ms | 171 ms |
| Player com vídeo, CPU | 116% | 100% |
| Player com vinil, CPU | 112% | 89% |
| Home tocando, CPU | 75% | 58% |

- `digitacao.py`: 4 rodadas de 5 buscas, ordem alternada. É tempo de CPU por letra, sem o consumo em repouso, e não o tempo até a tela mudar.
- `telas.py`: 3 rodadas, antes de o app ter as 10 mil músicas. Os dois ficaram sem travadas. `rn-quadros` nos dados é o React Native sem o driver nativo de animação.
- As regras da busca são as mesmas (`src/data/library.blood` e `../../react-native/src/library.js`), cada uma escrita do jeito da sua linguagem.
- O app em React Native não tem playlists, mesa de som nem widget.
- As músicas vêm do MusicBrainz (CC0), com `tools/library.py`. Os resultados da internet só entram 450 ms depois da última letra.
