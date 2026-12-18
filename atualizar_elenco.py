"""Atualiza a lista de personagens e as imagens incorporadas no jogo offline."""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FORMATS = {'.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf'}
BEGIN = '/* ELENCO */'
END = '/* FIM DO ELENCO */'
TAG = '<script type="application/json" id="files">'


def encoded(obj):
    return json.dumps(obj, ensure_ascii=False, indent=1, allow_nan=False).replace('<', r'\u003c')


def roster(folder, resources):
    heroes = json.loads((folder / 'elenco.json').read_text(encoding='utf-8'))
    if not isinstance(heroes, list) or not heroes:
        raise ValueError('Inclua pelo menos um personagem no elenco.')
    ids = set()
    for hero in heroes:
        key = hero.get('id', '')
        if not re.fullmatch('[a-z][a-z0-9_-]*', key) or key in ids:
            raise ValueError(f'Identificador inválido ou repetido para {key}.')
        ids.add(key)
        if not all(isinstance(hero.get(k), str) and hero[k].strip() for k in ['name', 'role']):
            raise ValueError(f'Confira o nome e a profissão de {key}.')
        if not re.fullmatch('#[0-9a-fA-F]{6}', hero['color']):
            raise ValueError(f'Use cor hexadecimal com seis dígitos em {key}.')
        for stat in ('hp', 'speed', 'damage'):
            if type(hero.get(stat)) is not int or not 0 < hero[stat] <= 999:
                raise ValueError(f'Use um inteiro positivo de até três algarismos em {stat} de {key}.')
        if hero.get('primary', 'eco') not in ('eco', 'katana', 'pistola', 'espada', 'luvas', 'labareda', 'eclipse', 'ancora', 'dardo'):
            raise ValueError(f'Arma inicial inválida para {key}.')
        bonus = hero.get('hornBonus', 0)
        if type(bonus) is not int or not 0 <= bonus <= 5:
            raise ValueError(f'Confira as cargas extras de sirene de {key}.')
        if not 0.7 <= hero.get('build', 1) <= 1.35:
            raise ValueError(f'Ajuste a escala build de {key} para um valor entre 0.7 e 1.35.')
        for part in ('portrait', 'torso', 'arm', 'forearm'):
            if not resources.get(hero.get(part), '').startswith('data:image/'):
                raise ValueError(f'Imagem ausente em {part} de {key}. Confira a pasta assets.')
    return encoded(heroes)


def replace_block(html, start, end, content):
    if html.count(start) != 1:
        raise ValueError(f'Marca de início ausente ou duplicada em {start}.')
    a = html.index(start) + len(start)
    b = html.index(end, a)
    return html[:a] + content + html[b:]


def main():
    target = ROOT / 'index.html'
    doc = target.read_text(encoding='utf-8')
    resources = {}
    for f in sorted((ROOT / 'assets').iterdir()):
        mime = FORMATS.get(f.suffix.lower())
        if f.is_file() and mime:
            if f.stem in resources:
                raise ValueError(f'Nome de recurso repetido em {f.name}.')
            resources[f.stem] = 'data:' + mime + ';base64,' + base64.b64encode(f.read_bytes()).decode()
    old = json.loads(doc.split(TAG, 1)[1].split('</script>', 1)[0])
    missing = sorted(set(old) - set(resources))
    if missing:
        raise ValueError('Confira os arquivos ausentes em assets/ — ' + ', '.join(missing))
    doc = replace_block(doc, BEGIN, END, roster(ROOT, resources))
    doc = replace_block(doc, TAG, '</script>', '\n' + encoded(resources) + '\n')
    temp = target.with_name('index.html.novo')
    temp.write_text(doc, encoding='utf-8')
    temp.replace(target)
    print('Elenco atualizado. Abra index.html para jogar.')


if __name__ == '__main__':
    main()
