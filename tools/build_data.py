import json,re
PRE={'a':'42a924cae7f88','b':'433924cae7f88','c':'438924cae7f88'}
def pid(s): return PRE[s[0]]+s[1:]
regs={}
for l in open('regions.tsv',encoding='utf-8'):
    c=l.rstrip('\n').split('\t'); c+=['']*(9-len(c)); assert len(c)==9,(len(c),l)
    m=re.match(r'(.+?)(?: \((.+)\))?$',c[2])
    regs[c[0]]=dict(id=pid(c[1]),n=m[1],th=m[2] or '',c=c[3],gov=c[4],lead=c[5],cap=c[6],eco=c[7],rail=c[8])
P=[]
for f in('places1.tsv','places2.tsv'):
    for l in open(f,encoding='utf-8'):
        o,i,nm,t,d=l.rstrip('\n').split('\t'); m=re.match(r'(.+?) \((.+)\)$',nm); assert m,nm
        assert len(pid(i))==32 and o[:2] in regs,(o,i)
        P.append(dict(o=int(o),id=pid(i),n=m[1],th=m[2],t=t,r=o[:2],d=d))
assert len({p['id'] for p in P})==len(P)
W={'burgs':{},'markers':{}}
def coords(tag):
    out={}
    for b in json.load(open(f'{tag}_burgs.json')):
        if b and not b.get('removed'): out[b['name']]=(b['x'],b['y'])
    for m in json.load(open(f'{tag}_markers.json')): out[m['name']]=(m['x'],m['y'])
    for l in json.load(open(f'{tag}_labels.json')): out.setdefault(l['label']['text'],(l['x'],l['y']))
    return out
cw,cr=coords('world'),coords('reach')
bur={t:{b['name'] for b in json.load(open(f'{t}_burgs.json')) if b and not b.get('removed')} for t in('world','reach')}
names=set()
AREA={'The Spraymire','The Willowrun','Hollowstep Wood','The Breaks','The Rattle Coulees','Cottonwood Bottoms','Elmshade Wood'}
for p in P:
    names.add(p['n'])
    if p['n'] in cw: p['w']=[round(v,1) for v in cw[p['n']]]
    if p['n'] in cr: p['m']=[round(v,1) for v in cr[p['n']]]
    if p['n'] in AREA: p['area']=1
# Automarath: capital, its region page is the place page
P.append(dict(o=5100,id=regs['51']['id'],n='Automarath',th='ออโตมาราธ',t='C',r='51',d='เมืองหลวงของสหพันธรัฐ Novia อยู่ฝั่งเหนือของแม่น้ำ Thundermere ติดน้ำตก',w=[round(v,1) for v in cw['Automarath']],m=[round(v,1) for v in cr['Automarath']]))
names.add('Automarath')
print('no position:',[p['n'] for p in P if 'w' not in p and 'm' not in p])
print('burgs without notion:',sorted((bur['world']|bur['reach'])-names))
extra=[]
cont=lambda x,y:'Primordia' if x>1300 and y>560 else 'Novia' if y>600 and x>500 else 'Hesperia' if x<560 and y<300 else 'Calidora' if x<400 else 'Orientia'
for m in json.load(open('world_markers.json')):
    if m['name'] not in names: extra.append(m['name']); P.append(dict(o=9000+len(extra),id='',n=m['name'],th='',t='S',r='',c=cont(m['x'],m['y']),d=(m.get('note') or '').replace('ช่างเหล็กสการ์ดิก','ช่างเหล็กชาว Skardheim'),w=[round(m['x'],1),round(m['y'],1)],**({'m':[round(v,1) for v in cr[m['name']]]} if m['name'] in cr else {})))
print('extra markers:',extra)
labels={'world':[dict(n=l['label']['text'],p=[l['x'],l['y']]) for l in json.load(open('world_labels.json'))],'reach':[]}
states=[dict(n=s['name'],p=s['pole']) for s in json.load(open('world_states.json')) if s['i'] and not s.get('removed')]
prov=[dict(n=p['name'],p=p['pole']) for p in json.load(open('world_provinces.json')) if p and not p.get('removed')]
for s in states+prov:
    s['r']=next((k for k,v in regs.items() if v['n']==s['n']),'')
print([ (s['n'],s['r']) for s in states+prov])
rail=[dict(n=r['name'],pts=[[round(a[0],1),round(a[1],1)] for a in r['points']]) for r in json.load(open('reach_routes.json')) if r['group']=='searoutes']
data=dict(regions=regs,places=P,states=states,provinces=prov,geo=labels)
P.sort(key=lambda p:p['o'])
s='// ข้อมูลสถานที่ของ Atlas: ชื่อและคำอธิบายจาก Notion (25 ธ.ค. 2026) พิกัดจากไฟล์แผนที่ Azgaar\n// w = พิกัดบนแผนที่โลก, m = พิกัดบนแผนที่ The Thundermere Reach, t: C เมืองหลวง M เมืองเอก T เมือง R ถิ่นฐาน Ruunkai S สถานที่สำคัญ\nwindow.ATLAS={\nregions:{\n'+',\n'.join(f'{json.dumps(k)}:{json.dumps(v,ensure_ascii=False)}' for k,v in regs.items())+'\n},\nplaces:[\n'+',\n'.join(json.dumps(p,ensure_ascii=False) for p in P)+'\n],\nstates:'+json.dumps(states,ensure_ascii=False)+',\nprovinces:'+json.dumps(prov,ensure_ascii=False)+',\ngeo:'+json.dumps(labels,ensure_ascii=False)+'\n};\n'
open('../data/places.js','w',encoding='utf-8').write(s); print(len(P),len(s))
