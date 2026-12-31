<p align="center"><img src="docs/capa.jpg" alt="Bloodify: o player de vinil e a tela inicial" width="100%"></p>

<p align="center">
  <a href="https://blood-lang.org"><img src="docs/selos/blood.svg" alt="Blood 0.0.28"></a>
  <a href="https://github.com/erkamyaman/blood-native"><img src="docs/selos/blood-native.pt-BR.svg" alt="Blood Native 0.2.3"></a>
  <a href="https://github.com/caionunespn/rubro"><img src="docs/selos/rubro.pt-BR.svg" alt="Rubro: 18 componentes"></a>
  <img src="docs/selos/expo.svg" alt="Expo 58">
  <a href="LICENSE"><img src="docs/selos/license.pt-BR.svg" alt="Licença MIT"></a>
</p>

<p align="center"><a href="https://caionunes.vercel.app/blog/blood-native-react-native"><img src="docs/artigo.pt-BR.svg" alt="Leia o artigo: Blood Native x React Native, o exame de sangue" height="48"></a></p>

<p align="center"><a href="README.md">English</a> · <b>Português</b></p>

O Bloodify é um app de música escrito em [Blood](https://blood-lang.org), uma linguagem compilada bem nova, desenhado com views reais de iOS e Android pelo [Blood Native](https://github.com/erkamyaman/blood-native) e construído com componentes do [Rubro](https://github.com/caionunespn/rubro). Fiz o app para comparar o Blood Native com o React Native, então também escrevi [o mesmo app em React Native](react-native) e medi os dois no mesmo celular.

<p align="center"><img src="docs/bloodify.gif" alt="Início, player e busca rodando num Galaxy A07" width="100%"></p>

## O exame de sangue

Builds de release num Samsung Galaxy A07, React Native 0.88.2, dezembro de 2026. Medianas de 8 a 10 rodadas. O Blood Native é o branch `main` de 25 de dezembro.

<p align="center"><img src="docs/numeros.pt-BR.svg" alt="Gráficos de barras: busca, tempo até a lista nova, player animado e abertura, também na tabela abaixo" width="100%"></p>

- **A busca fica com o Blood.** O código que filtra e monta a lista é compilado para código de máquina e gasta 5 vezes menos CPU que o JavaScript no Hermes, ou 2,9 vezes contando o app inteiro.
- **A animação fica com o React Native.** O native driver anima na UI thread, enquanto o Blood Native ainda roda o `draw` e o diff a cada quadro. Sem o native driver, os dois ficam próximos.

<details>
<summary><b>Todos os números</b></summary>

| | Blood Native | React Native | React Native sem o native driver |
|---|---:|---:|---:|
| Busca em 10 mil músicas, thread do código, por letra | **14,2 ms** | 70,5 ms | |
| Busca em 10 mil músicas, app inteiro, por letra | **55,8 ms** | 159,7 ms | |
| Da letra na tela até a lista nova | **48 ms** | 148 ms | |
| Abertura até a tela inicial aparecer | 1,07 s | **0,92 s** | |
| Player com o vídeo, CPU | 116% | **102%** | 121% |
| Player com o vinil, CPU | 114% | **94%** | 116% |
| Memória (PSS) | 388 MB | **343 MB** | 341 MB |

100% de CPU é um núcleo inteiro. Os dois apps seguram 60 fps.

</details>

<table>
  <tr>
    <td><img src="docs/vinil.gif" alt="O player de vinil em Blood Native, à esquerda, e em React Native, à direita"></td>
    <td><img src="docs/busca.gif" alt="A mesma busca em Blood Native, à esquerda, e em React Native, à direita"></td>
  </tr>
</table>

Blood Native à esquerda, React Native à direita. Na busca, os dois digitam a mesma palavra com o mesmo erro. Os scripts, os dados brutos e o que ainda difere entre os dois apps estão em [`bench/`](bench/README.pt-BR.md).

## O que ele faz

<p align="center"><img src="docs/telas.jpg" alt="Playlist, busca, biblioteca e sound deck" width="100%"></p>

| | |
|---|---|
| **Player** | Vídeo Canvas em loop full-bleed, vinil giratório, capa ou letra sincronizada — com layout em 2 colunas no modo paisagem e mini-player dispensável no arraste |
| **Busca** | Cerca de 10 mil músicas brasileiras no próprio celular. Perdoa acento e uma letra errada |
| **Biblioteca** | Playlists, fila, curtidas e telemetria ao vivo da engine |
| **Sound deck** | Bottom sheet nativa com slider de rotação (`0,75x` a `1,5x`), presets de RPM e equalizador |
| **Rubro UI** | 18 componentes acessíveis copiados via [`rubro`](https://github.com/caionunespn/rubro) (`button`, `chip`, `tabs`, `search`, `sheet`, `slider`, `card`, `group`, `item`, `badge`, `banner`, `empty`, `skeleton`, `progress`, `toast`, `icon`, `theme`, `tone`) e adaptados à identidade visual dark-crimson do Bloodify |
| **Widget** | Widget responsivo na tela inicial do Android (5 layouts adaptativos) |
| **Idiomas** | Inglês e português (troca instantânea) |

## Como rodar

Precisa do [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28), do Node 22.13 ou mais novo e do NDK do Android Studio.

O Blood Native `0.2.3` (`origin/main`, com suporte a Windows e Blood `0.0.28`) vem empacotado em `vendor/`, então não há mais nada para instalar. Os números históricos de benchmark acima foram medidos na build da `main` de 25 de dezembro (`Blood 0.0.23`), e os dados brutos continuam em [`bench/`](bench/README.pt-BR.md).

```sh
npm install
npm run web        # no navegador, na porta 4800
npm start          # no celular, com o Expo Go
npm test
npm run doctor     # confere o que falta neste computador
```

A versão do navegador não tem vídeo e só traz 32 músicas na lista local. O widget e a lista completa precisam do celular.

O release de Android:

```sh
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

O app em React Native compila do mesmo jeito, dentro de `react-native/`, depois do `npm install` dele.

> [!WARNING]
> O widget foi escrito à mão dentro de `android/`, nos dois apps, então não rode `expo prebuild --clean`: ele apaga o widget.

> [!NOTE]
> No Windows, o `npm test` precisa das ferramentas de C++ do Visual Studio e do LLVM (`C:\Program Files\LLVM\bin` antes do MinGW no `PATH`, com `clang` e `lld-link`). Sem isso ele para em `program not executable`.

## Como o código é organizado

```
src/
  main.blood          State, Msg, on e draw
  main_tests.blood
  features/
    home/             home, playlist
    player/           player, fila, sound deck, letras
    search.blood
    collection.blood  a aba Biblioteca
  ui/                 componentes do Rubro (theme, button, chip, tabs, search, sheet, slider,
                      card, group, item, badge, banner, empty, skeleton, progress, toast,
                      icon, tone) + palette, ícones próprios, capa, mini-player e barra de abas
  data/               músicas, playlists, busca e respostas do iTunes
react-native/         o mesmo app em React Native
bench/                scripts e dados das medições
```

O que só uma tela usa fica com ela. O que uma segunda tela precisa sobe para `ui/` ou `data/`. Os arquivos do app dividem o namespace `app`, enquanto os componentes do Rubro ficam em `app.rubro` e podem ser acompanhados com `npx rubro diff`.

## De onde vêm as músicas

A lista de músicas vem do [MusicBrainz](https://musicbrainz.org) (CC0), as capas e as prévias de 30 segundos da API de busca do iTunes, e as letras do [LRCLIB](https://lrclib.net). Este é um projeto de estudo, sem uso comercial.

## Licença

O código está sob a [licença MIT](LICENSE). A fonte Anton tem a dela, a [SIL Open Font License](assets/Anton-OFL.txt). Músicas, capas e letras são dos seus donos, e nenhuma das duas licenças vale para elas.

Feito por [Caio Nunes](https://caionunes.vercel.app).
