# Regenerates src/lib/hadith40.ts from the HadeethEnc API. Run: python scripts/build-hadith40.py src/lib/hadith40.ts
import json,sys,urllib.request,time
tagged={1:66511,3:66512,4:66513,5:66514,6:66515,7:66516,9:66517,10:66518,11:66519,12:65255,13:66520,17:66521,18:4302,19:66522,20:66523,21:66524,22:66525,23:66526,26:66527,27:66540,28:66529,29:66530,30:66510,31:4307,32:66531,33:66532,37:66533,38:66534,39:4216}
matched={2:4563,8:4211,14:4714,15:5437,16:4709,24:4810,25:4558,34:65001,35:4706,36:4801,40:4704}
ids={**tagged,**matched}; assert sorted(ids)==list(range(1,41)),sorted(ids)
LANGS=["en","ur","fr","es","id","tr","bn"]
def api(lang,i):
    import os
    f=f'api/{lang}_{i}.json'
    if os.path.exists(f) and os.path.getsize(f)>200: return json.load(open(f,encoding='utf8'))
    err=None
    for k in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(f"https://hadeethenc.com/api/v1/hadeeths/one/?language={lang}&id={i}",headers={"User-Agent":"Mozilla/5.0"}),timeout=30))
        except Exception as e: err=e; time.sleep(2*(k+1))
    raise err
items=[]
for n in range(1,41):
    i=ids[n]; e=api("en",i)
    it={"n":n,"id":str(i),"ar":e["hadeeth_ar"].strip(),"text":{},"grade":{"ar":e["grade_ar"].strip()},"source":{"ar":e["attribution_ar"].strip()}}
    for l in LANGS:
        if l not in e["translations"]: continue
        d=e if l=="en" else api(l,i)
        if not d.get("hadeeth"): continue
        it["text"][l]=d["hadeeth"].strip(); it["grade"][l]=d["grade"].strip(); it["source"][l]=d["attribution"].strip()
    assert it["ar"] and "en" in it["text"] and "ur" in it["text"], (n,i,list(it["text"]))
    items.append(it); print(n,i,sorted(it["text"]),flush=True)
TAIL='''
/** The hadith for a 0-based day of the challenge, clamped to the 40. */\nexport const hadithFor = (day: number) => HADITH40[Math.min(Math.max(day, 0), HADITH40.length - 1)];\n'''
src='''// Generated from HadeethEnc.com (https://hadeethenc.com): Imam an-Nawawi's forty hadith, numbered as in his book.
// Texts, grades and sources are HadeethEnc's, unchanged. Their terms let free apps keep them offline with credit
// to HadeethEnc.com. Do not edit by hand; regenerate with scripts/build-hadith40.py.
// HadeethEnc tags 29 of these as Al-Arba'oon An-Nawawiyyah; 2, 8, 14, 15, 16, 24, 25, 34, 35, 36 and 40 were matched
// by their Arabic text and narrator, and some may be a shorter wording of the same hadith.
export type Hadith = {
  n: number;
  id: string;
  ar: string;
  text: Record<string, string>;
  grade: Record<string, string>;
  source: Record<string, string>;
};

export const HADITH40: Hadith[] = '''+json.dumps(items,ensure_ascii=False,indent=2)+";\n"+TAIL
open(sys.argv[1],"w",encoding="utf8").write(src)
