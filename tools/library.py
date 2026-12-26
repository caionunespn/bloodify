# Builds assets/library.json from MusicBrainz (core data is CC0): python tools/library.py
# One song per line: title, artist, album, year, genre number, seconds, with tabs between
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request

GOAL = 10000
CACHE = sys.argv[1] if len(sys.argv) > 1 else '.library-cache'
ARTISTS = {
    1: 'Caetano Veloso|Gilberto Gil|Gal Costa|Maria Bethânia|Chico Buarque|Elis Regina|Milton Nascimento|Djavan|Ivan Lins|João Bosco|Lô Borges|Beto Guedes|Toquinho|Vinicius de Moraes|Antônio Carlos Jobim|João Gilberto|Nara Leão|Edu Lobo|Dori Caymmi|Dorival Caymmi|Nana Caymmi|Alceu Valença|Geraldo Azevedo|Zé Ramalho|Elba Ramalho|Belchior|Fagner|Ednardo|Simone|Fafá de Belém|Zizi Possi|Ney Matogrosso|Marisa Monte|Adriana Calcanhotto|Vanessa da Mata|Ana Carolina|Zélia Duncan|Lenine|Chico César|Zeca Baleiro|Guilherme Arantes|Flávio Venturini|Boca Livre|14 Bis|Tom Zé|Jards Macalé|Luiz Melodia|Marina Lima|Maria Rita|Roberta Sá|Mônica Salmaso|Joyce|Roberto Carlos|Erasmo Carlos|Wanderléa|Luiz Gonzaga|Gonzaguinha|Dominguinhos|Hermeto Pascoal|Egberto Gismonti',
    2: 'Cartola|Nelson Cavaquinho|Paulinho da Viola|Martinho da Vila|Beth Carvalho|Alcione|Clara Nunes|Zeca Pagodinho|Jorge Aragão|Arlindo Cruz|Fundo de Quintal|Dona Ivone Lara|Noel Rosa|Adoniran Barbosa|Demônios da Garoa|Jorge Ben Jor|João Nogueira|Diogo Nogueira|Seu Jorge|Teresa Cristina|Leci Brandão|Bezerra da Silva|Agepê|Benito Di Paula|Os Originais do Samba|Elza Soares|Ataulfo Alves|Clementina de Jesus|Candeia|Monarco|Raça Negra|Só Pra Contrariar|Exaltasamba|Grupo Revelação|Wilson Simonal|Elizeth Cardoso|Carmen Miranda',
    3: 'Racionais MC\'s|Emicida|Criolo|Marcelo D2|Planet Hemp|Sabotage|MV Bill|Gabriel o Pensador|Rappin\' Hood|Thaíde & DJ Hum|BK\'|Baco Exu do Blues|Djonga|Rincon Sapiência|Rael|Projota|Rashid|Karol Conká|Flora Matos|Black Alien|Facção Central|RZO|Rodrigo Ogi|Don L|Froid|Filipe Ret|Haikaiss|ConeCrewDiretoria|Quinto Andar|Drik Barbosa',
    4: 'Tim Maia|Cassiano|Hyldon|Sandra de Sá|Ed Motta|Banda Black Rio|Tony Tornado|Gerson King Combo|Claudio Zoli|Liniker|Liniker e os Caramelows|Luedji Luna|Carlos Dafé|Paula Lima|Max de Castro|Wilson Simoninha|Jair Oliveira|Lady Zu|Fat Family',
    5: 'Legião Urbana|Os Mutantes|Rita Lee|Raul Seixas|Secos & Molhados|Titãs|Os Paralamas do Sucesso|Barão Vermelho|Cazuza|Capital Inicial|Engenheiros do Hawaii|Ira!|RPM|Ultraje a Rigor|Kid Abelha|Lulu Santos|Lobão|Biquini Cavadão|Nenhum de Nós|Plebe Rude|Camisa de Vênus|Skank|Jota Quest|Pato Fu|O Rappa|Charlie Brown Jr.|Raimundos|CPM 22|Pitty|Los Hermanos|Sepultura|Angra|Ratos de Porão|Inocentes|Cólera|Mundo Livre S/A|Nação Zumbi|Chico Science & Nação Zumbi|Detonautas|Fresno|NX Zero|Cachorro Grande|Nando Reis|Arnaldo Antunes|Casa das Máquinas|O Terço|A Cor do Som',
    6: 'BaianaSystem|Novos Baianos|Gilsons|Olodum|Ilê Aiyê|Timbalada|Carlinhos Brown|Tribalistas|Daniela Mercury|Ivete Sangalo|Margareth Menezes|Banda Eva|Chiclete com Banana|Moraes Moreira|Pepeu Gomes|Baby do Brasil|Metá Metá|Céu|Tulipa Ruiz|O Terno|Tim Bernardes|Boogarins|Mallu Magalhães|Marcelo Camelo|Silva|Rubel|Cícero|Curumin|Otto|Siba|Bixiga 70|Russo Passapusso|Anelis Assumpção|Tiê|5 a Seco|Marcelo Jeneci|Anavitória|Letrux|Natiruts|Cidade Negra|Edson Gomes|Virgínia Rodrigues|Mariene de Castro|Francisco, el Hombre|Terno Rei|Scalene|Selvagens à Procura de Lei|Mombojó|Cordel do Fogo Encantado|Móveis Coloniais de Acaju',
}

def fold(text):
    return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', text.replace('’', ' ')).encode('ascii', 'ignore').decode().lower()).strip()

def get(name, path):
    file = os.path.join(CACHE, name + '.json')
    if os.path.exists(file):
        return json.load(open(file, encoding='utf-8'))
    # One request a second is what MusicBrainz allows, and what it asks for when it is busy
    for wait in (1.1,) * 12 + (10, 30):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request('https://musicbrainz.org/ws/2/' + path, headers={'User-Agent': 'catalog-builder/1.0'}), timeout=30) as answer:
                body = json.load(answer)
            if 'error' not in body:
                json.dump(body, open(file, 'w', encoding='utf-8'))
                return body
        except Exception as error:
            last = error
    print('  gave up:', name, last, flush=True)
    return {}

def songs(artist, genre, pages):
    name = fold(artist).replace(' ', '_')
    who = get(name, 'artist?' + urllib.parse.urlencode({'fmt': 'json', 'limit': 5, 'query': f'artist:"{artist}"'})).get('artists', [])
    # Some go by a longer name there, such as Grupo Fundo de Quintal
    who = [a for a in who if fold(a['name']) == fold(artist)] or [a for a in who if a.get('score', 0) >= 90 and a.get('country') == 'BR']
    who = [a for a in who if a.get('country') == 'BR'] or who[:1]
    if not who:
        print('  not found:', artist, flush=True)
        return []
    releases, offset = [], 0
    for page in range(pages):
        body = get(f'{name}_{page}', f'release?artist={who[0]["id"]}&status=official&type=album&inc=recordings+release-groups&limit=100&offset={offset}&fmt=json')
        got = body.get('releases', [])
        releases += got
        offset += len(got)
        if not got or offset >= body['release-count']: break
    seen, found = set(), []
    # The oldest album first, so that a song keeps the album it came out on
    for r in sorted(releases, key=lambda r: r['release-group'].get('first-release-date') or '9'):
        year = (r['release-group'].get('first-release-date') or '')[:4]
        if not year.isdigit(): continue
        for t in (t for m in r.get('media', []) for t in m.get('tracks', [])):
            title = re.sub(r'\s+', ' ', t['title']).strip()
            key = fold(re.sub(r'[\(\[].*', '', title))
            if not key or key in seen or re.search(r'[/•]', title) or not 60000 <= (t.get('length') or 0) <= 900000 or len(title) > 70: continue
            if re.search(r'\b(intro|vinheta|faixa|untitled|interview|entrevista|medley|pot pourri|karaoke|playback|data track)\b', key): continue
            seen.add(key)
            found.append((title, artist, re.sub(r'\s+', ' ', r['title']), int(year), genre, t['length'] // 1000))
    return found

if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    todo = [(a, g) for g, names in ARTISTS.items() for a in names.split('|')]
    for pages in (1, 2, 4, 8):
        lists, seen = [], set()
        for a, g in todo:
            lists.append(songs(a, g, pages))
        total = len({(fold(s[0]), fold(s[1])) for l in lists for s in l})
        print('pages', pages, 'songs', total, flush=True)
        if total >= GOAL: break
    # A song of each artist in turn, so that a cut at the goal leaves out nobody
    out = []
    for i in range(max(map(len, lists))):
        for l in lists:
            if i < len(l) and len(out) < GOAL and (key := (fold(l[i][0]), fold(l[i][1]))) not in seen:
                seen.add(key)
                out.append(l[i])
    out.sort(key=lambda s: (s[1], s[3], s[2], s[0]))
    text = '\n'.join('\t'.join(str(x).replace('\t', ' ') for x in s) for s in out)
    json.dump(text, open('assets/library.json', 'w', encoding='utf-8', newline=''), ensure_ascii=False)
    print('written', len(out), 'songs of', len({s[1] for s in out}), 'artists', len(text.encode()), 'bytes', flush=True)
