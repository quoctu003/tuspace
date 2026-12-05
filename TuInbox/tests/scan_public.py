"""Verify deployable frontend contains no secret material or inherited product dataset."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
public=root/'site/dist'
bad=[]
for file in public.rglob('*'):
 if not file.is_file() or file.suffix not in ('.js','.json','.html','.css','.webmanifest'):continue
 text=file.read_text(encoding='utf-8')
 if re.search(r'AQ\.[A-Za-z0-9_-]{30,}|AIza[A-Za-z0-9_-]{30,}|sk-(?:proj-)?[A-Za-z0-9_-]{30,}',text):bad.append(file.name+': credential-like literal')
 if re.search(r'techlaptop|Do_AN_TMDT|GioHang\.aspx|stock|originalPrice',text,re.I):bad.append(file.name+': inherited storefront data')
knowledge=json.loads((public/'chatbot-knowledge.json').read_text(encoding='utf-8'))
assert knowledge['site']=='Tú Space' and 'products' not in knowledge
assert not bad,', '.join(bad)
print('Public asset scan passed: no API key literals, inherited brand or product dataset.')
