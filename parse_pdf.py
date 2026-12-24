"""Rebuild offline vocabulary: python parse_pdf.py PATH_TO_PDF (requires pdfplumber)."""
import json,re,sys,unicodedata
from pathlib import Path
import pdfplumber

def parsePDF(path):
    entries=[]; skipped=[]; count=0
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            for left,right in [(0,page.width/2),(page.width/2,page.width)]:
                column=page.crop((left,0,right,page.height))
                starts=[w for w in column.extract_words() if re.fullmatch(r'\d+\.',w['text']) and w['x0'] < left+40]
                for index,start in enumerate(starts):
                    count+=1
                    top=start['top']-3
                    bottom=starts[index+1]['top']-3 if index+1<len(starts) else page.height
                    band=column.crop((left,top,right,bottom))
                    raw=band.filter(lambda c:c.get('object_type')=='char' and 'Georgia-Bold' in c.get('fontname','')).extract_text() or ''
                    definition=band.filter(lambda c:c.get('object_type')=='char' and c.get('fontname','').endswith('+Georgia')).extract_text() or ''
                    raw=re.sub(r'\s+',' ',raw).strip()
                    definition=re.sub(r'\s+',' ',definition).strip().replace('\ufffd','é')
                    raw=raw.replace('na\ufffdve','naïve').replace('pr\ufffdcis','précis')
                    for word in re.split(r'\s+or\s+',raw):
                        word=''.join(c for c in unicodedata.normalize('NFKD',word) if not unicodedata.combining(c)).lower()
                        if re.fullmatch('[a-z]+',word) and definition:
                            entries.append({'word':word,'definition':definition})
                        else: skipped.append({'source':raw,'number':start['text']})
    assert len({e['word'] for e in entries})==len(entries),'Duplicate words'
    print('Source entries:',count,'Playable words:',len(entries),'Skipped:',skipped)
    return entries

if __name__=='__main__':
    words=parsePDF(sys.argv[1])
    Path('words.json').write_text(json.dumps(words,ensure_ascii=False,indent=2),encoding='utf-8')
    Path('words.js').write_text('/* Extracted from the supplied Manhattan Prep PDF. */\nconst WORDS = '+json.dumps(words,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
