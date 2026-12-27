# Bloodify em Blood Native x o mesmo app em React Native

[English](README.md) · **Português**

Samsung SM-A075M (tela de 60 Hz), releases arm64, React Native 0.88.2, 26/12/2026. Os dois têm as mesmas telas e funções; o app em React Native está em `../react-native`. CPU de 100% é um núcleo. Medianas.

| | Blood Native | React Native | RN sem native driver |
|---|---|---|---|
| Busca em 10 mil músicas, thread do código, por letra | 14,2 ms | 70,5 ms | |
| Busca em 10 mil músicas, app inteiro, por letra | 55,8 ms | 159,7 ms | |
| Da letra na tela até a lista mudar | 48 ms | 148 ms | |
| Abertura até a Home aparecer | 1,07 s | 0,92 s | |
| Home tocando, CPU | 78% | 59% | 57% |
| Home rolando, CPU | 79% | 74% | 74% |
| Player com vídeo, CPU | 116% | 102% | 121% |
| Player com vinil, CPU | 114% | 94% | 116% |
| Memória (PSS) | 388 MB | 343 MB | 341 MB |

- `digitacao.py`: 10 rodadas de 5 buscas, com a música pausada e sem o consumo em repouso. `_ms` é tempo de CPU e `_mc` são milhões de ciclos, que descontam a mudança de clock.
- `espera.py`: 10 rodadas gravando a tela. A precisão é de um quadro, e letras que não mudam a lista ficam de fora.
- `telas.py`: 8 rodadas. `rnjs` é o React Native sem o native driver, que se liga segurando o nome do app na Home.
- `resumo.py`: medianas, mínimos, máximos e intervalos de confiança.
- Diferenças que sobraram: a transição de cores ao trocar de música só existe no Blood Native, o campo de busca em foco tem borda só no React Native, e o widget fixado era 4x1 no Bloodify e 4x2 no outro.
- As músicas vêm do MusicBrainz (CC0), com `tools/library.py`.
- `antes/`: medições anteriores, com menos rodadas e um app em React Native que fazia menos coisas.

## Como repetir

Instale os dois releases num Android com a depuração USB ligada e rode de dentro de `bench/`. Precisa de Python 3 e `adb`; o `espera.py` também usa `numpy`, `ffmpeg` e `ffprobe`. Com mais de um celular ligado, ponha o número de série em `CELULAR`.

```sh
python digitacao.py 10 new-typing.jsonl
python espera.py 10 new-wait.jsonl
python telas.py 8 new-screens.jsonl
python resumo.py                          # resume os dados que vieram no repositório
```

Os toques usam posições fixas da tela de 720x1600 do A07. Em outra tela, ajuste os números de `tap` e os recortes do `espera.py`.
