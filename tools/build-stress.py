#!/usr/bin/env python3
"""สร้าง js/data/stress-data.js: ตำแหน่ง "พยางค์ที่เน้น" ของคำภาษาอังกฤษ 2 พยางค์ขึ้นไป

ที่มา  ตำแหน่งเน้น: CMU Pronouncing Dictionary (Carnegie Mellon University, BSD) + รายการที่สำเนียงอังกฤษต่างจากอเมริกัน (UK ด้านล่าง เขียนเอง)
       การเลือกคำที่ใช้บ่อย: wordfreq (CC BY-SA 4.0)
วิธีใช้  pip install cmudict wordfreq && python3 tools/build-stress.py
การแบ่งตัวอักษรเป็นพยางค์ทำด้วยการจับคู่ตัวสะกดกับเสียง (ประมาณ) สระที่เน้นมาจากพจนานุกรมเสมอ
"""
import re, sys, os
import cmudict, wordfreq

TOP = 24000
V = {'AA','AE','AH','AO','AW','AY','EH','ER','EY','IH','IY','OW','OY','UH','UW'}
# ตัวสะกด -> เสียง (หนึ่งกลุ่มตัวอักษรต่อ 0-2 เสียง)
G = {}
def add(ph, s):
    for g in s.split(): G.setdefault(g, set()).add(tuple(ph.split()))
add('AA','a o ah au aw ho e ea ow ou'); add('AE','a ai au i ea'); add('AH','a e i o u ou oo ai ia eo ea ie io oe y iou eou ei au ho ha he hi')
add('AO','o a au aw ou oa augh ough oo ho'); add('AW','ou ow ough au'); add('AY','i y ie igh ye eye uy ei ai eigh hi ay ui is')
add('EH','e ea a ai ie eo ay ei ue he u'); add('ER','er ir ur or ear ar our yr re err urr irr orr eur ure r oar ere awer her arr ier olo'); add('EY','a ai ay ei ey ea eigh ee e aigh et ae é ait au')
add('IH','i y e a ee u ui ie ea ai o ei hi ia ey ay'); add('IY','e ee ea ie i y ei ey ay eo ae oe eye uay is agh a'); add('OW','o oa ow oe ough ew ou eau au oh ho oo ot'); add('OY','oi oy uoy')
add('UH','u oo ou o oul eu ue'); add('UW','u oo ou ew ue o ui ough eu wo oe ieu ous ioux hu'); add('Y UW','u ew eu ue iew eau ui yu you'); add('Y UH','u eu'); add('Y AH','u io ia ie iu'); add('Y ER','ur ure ior ier'); add('Y','y i j ll e')
add('W AH','o oi oa ua'); add('W AA','oi ua oire'); add('W','w u wh o'); add('B','b bb pb bu'); add('CH','ch tch t c tt cz ti te che'); add('D','d dd ed ld de dh t'); add('DH','th the'); add('F','f ff ph gh fe pph lf ft')
add('G','g gg gh gu gue x'); add('HH','h wh j'); add('JH','j g dg dj d gg ge dge di gi ch dd'); add('K','c k ck ch cc q qu que cu lk cqu cch kk ke kh che cq x'); add('K S','x cc xc xs xe'); add('G Z','x'); add('K SH','x xi'); add('G ZH','x'); add('K W','qu'); add('L','l ll le lle ln sl'); add('AH L','le l el al il ul ol'); add('AH M','m'); add('AH N','n')
add('M','m mm mb mn me lm gm'); add('N','n nn kn gn pn ne mn nd'); add('NG','n ng ngue nd'); add('NG G','ng'); add('P','p pp ph pe'); add('R','r rr wr rh re rrh rt'); add('S','s ss c sc st ps se ce sse sw z sth sch ts cc'); add('SH','sh ti ci ssi si ch s ss sch ce c sci che xi')
add('T','t tt ed te bt pt th ght ct cht tte d tw'); add('TH','th tth'); add('V','v ve f vv ph w'); add('Z','z s zz se ze x ss cz sp'); add('ZH','s si g z ge ti j zi'); add('T S','z zz ts'); add('HH W','wh'); add('ER AH','r')
add('W ER','or'); add('Y AO','eo'); add('ER','eur ore'); add('AO R','oor our oar or ore ar'); add('SH AH','cie'); add('N Y','gn ñ'); add('F TH','phth')
MAXG = max(map(len, G))
ONSET = {(), *[(c,) for c in 'B CH D DH F G HH JH K L M N P R S SH T TH V W Y Z ZH'.split()]}
for a in 'P B T D K G F TH SH'.split(): ONSET.add((a,'R'))
for a in 'P B K G F S'.split(): ONSET.add((a,'L'))
for a in 'T D K G S TH HH'.split(): ONSET.add((a,'W'))
for a in 'P T K M N F'.split(): ONSET.add(('S',a))
for a in 'P B K G F V M HH T D N L S TH'.split(): ONSET.add((a,'Y'))
for t in ['S P R','S P L','S T R','S K R','S K W','S P Y','S K Y','S T Y']: ONSET.add(tuple(t.split()))
CHECKED = {'IH','EH','AE','AH','UH'}

def align(word, ph):
    """คืนช่วงตัวอักษร (a,b) ของทุกเสียง หรือ None"""
    n, m = len(word), len(ph); INF = 1e9
    best = [[INF]*(m+1) for _ in range(n+1)]; back = [[None]*(m+1) for _ in range(n+1)]; best[0][0] = 0
    for i in range(n+1):
        for j in range(m+1):
            c = best[i][j]
            if c >= INF: continue
            def go(i2, j2, cost):
                if c+cost < best[i2][j2]: best[i2][j2] = c+cost; back[i2][j2] = (i, j)
            for L in range(1, min(MAXG, n-i)+1):
                g = word[i:i+L]
                for seq in G.get(g, ()):
                    k = len(seq)
                    if tuple(ph[j:j+k]) != seq: continue
                    if k == 2 and seq[0] == 'AH' and seq[1] in 'LMN' and j+k < m and ph[j+k] in V: continue   # el/le = พยางค์เดียวเฉพาะเมื่อไม่มีสระตาม
                    if g in ('ed', 'ld') and i+L < n: continue
                    pen = 0.9 if len(g) > 1 and g[-1] == 'e' and seq[-1] not in V and i+L < n else 0            # พยัญชนะ + e กลางคำ มักเป็นคนละเสียง
                    if seq == ('SH',) and g in ('s', 'c', 'ss'): pen += 0.7
                    go(i+L, j+k, 1.0 + (0.3 if k > 1 else 0) + (0.15 if L > 2 else 0) + pen)
            if i < n: go(i+1, j, 1.6 if word[i] in 'eghutw' else 2.6)      # ตัวอักษรไม่ออกเสียง
            if j < m and i > 0: go(i, j+1, 5.0)
    if best[n][m] >= INF: return None, INF
    spans = [None]*m; i, j = n, m
    while i or j:
        pi, pj = back[i][j]
        if pj == j:                      # เงียบ: ติดไปกับเสียงก่อนหน้า (ถ้ามี)
            if j > 0: spans[j-1] = ('ext', i)
        else:
            for q in range(pj, j):
                e = spans[q][1] if spans[q] and spans[q][0] == 'ext' else i
                spans[q] = (pi if q == pj else i, e if q == j-1 else i) if j-pj == 1 or q == pj else (i, e)
        i, j = pi, pj
    # แก้ ext ที่ค้าง (เงียบหลายตัวติดกัน)
    fixed = []
    for q, s in enumerate(spans):
        if s is None or s[0] == 'ext': return None, INF
        fixed.append(s)
    return fixed, best[n][m]

def spans_of(word, ph):
    a, cost = align(word, ph)
    if a is None: return None, cost
    # ทำให้ช่วงต่อเนื่องกัน: เริ่มเสียงถัดไป = จบเสียงก่อนหน้า
    out = [list(x) for x in a]
    out[0][0] = 0
    for q in range(1, len(out)): out[q][0] = max(out[q][0], out[q-1][0])
    for q in range(len(out)-1): out[q][1] = max(out[q][1], out[q+1][0]) if out[q+1][0] >= out[q][0] else out[q][1]
    out[-1][1] = len(word)
    return out, cost

def syllables(word, phones):
    """คืน (รายการพยางค์เป็นช่วงตัวอักษร, ดัชนีพยางค์เน้น, cost)"""
    ph = [re.sub(r'\d', '', p) for p in phones]
    vs = [i for i, p in enumerate(phones) if p[-1].isdigit()]
    prim = [i for i in vs if phones[i].endswith('1')]
    if len(vs) < 2 or not prim: return None
    st = prim[-1] if word.endswith(('teen','self','selves')) else prim[0]
    sp, cost = spans_of(word, ph)
    if sp is None: return None
    cuts = []
    for a, b in zip(vs, vs[1:]):
        cons = list(range(a+1, b))
        k = 0
        while tuple(ph[c] for c in cons[k:]) not in ONSET: k += 1
        stressed = phones[a].endswith('1') or (phones[a].endswith('2') and ph[a] != 'IH')
        next_main = phones[b].endswith('1')
        short = ph[a] in CHECKED or (ph[a] in ('AA','AO') and word[sp[a][0]:sp[a][1]] in ('o', 'ho'))
        soft = bool(cons) and ph[cons[0]] in ('SH', 'ZH', 'CH', 'JH') and word[sp[cons[0]][0]:sp[cons[0]][1]] not in ('sh', 'ch', 'tch', 'dg', 'g', 'j', 'ss')
        if k == 0 and cons and stressed and short and not soft: k = 1                 # สระสั้นที่เน้นต้องมีตัวสะกด: prov-ince, stud-ent
        if k == 0 and cons and ph[cons[0]] == 'S' and len(cons) > 1 and short and not (next_main and word[sp[a][0]:sp[a][1]] == 'e'): k = 1   # in-dus-try, sys-tem
        if not cons and ph[a] == 'ER' and word[sp[a][1]-1] == 'r' and sp[a][1] - sp[a][0] > 1: cuts.append(sp[a][1]-1); continue   # a-round, a-rrange
        # ตัวพยัญชนะซ้ำแบ่งคนละพยางค์: com-mit-tee
        q = cons[k-1] if k > 0 else (cons[0] if cons else None)
        if q is not None:
            s, e = sp[q]; g = word[s:e]
            if len(g) == 2 and (g[0] == g[1] and g[0] not in 'aeiou' or g == 'cq'): cuts.append(s+1); continue
        cuts.append(sp[cons[k]][0] if k < len(cons) else sp[b][0] if k == len(cons) and sp[b][0] >= sp[b-1][0] else sp[b-1][1])
    bounds = [0, *cuts, len(word)]
    syl = [(bounds[i], bounds[i+1]) for i in range(len(bounds)-1)]
    if any(b <= a for a, b in syl): return None
    return syl, vs.index(st), cost

# สำเนียงอังกฤษต่างจากที่ CMU (อเมริกัน) บันทึก: คำ -> พยางค์ที่เน้นนับจาก 1
UK = dict(address=2, addresses=2, adult=1, adults=1, advertisement=2, advertisements=2, ballet=1, brochure=1, brochures=1, cafe=1, cafes=1, debris=1, garage=1, garages=1, massage=1,
  weekend=2, weekends=2, inquiry=2, inquiries=2, enquiry=2, laboratory=2, laboratories=2, magazine=3, magazines=3, cigarette=3, cigarettes=3, donate=2, donated=2, donates=2, donating=2,
  locate=2, located=2, locates=2, locating=2, rotate=2, rotated=2, rotating=2, translate=2, translated=2, translates=2, translating=2, migrate=2, migrated=2, frustrate=2, frustrated=2, frustrating=2,
  dictate=2, dictated=2, vacate=2, narrate=2, narrated=2, premier=1, frontier=1, buffet=1, chauffeur=1, chalet=1, decor=1, salon=1, cliche=1, beret=1, composite=1, resource=2, resources=2,
  detail=1, details=1, detailed=1, research=2, perfume=1, moustache=2, princess=2, corollary=2, pianist=1, television=1, afternoon=3, afternoons=3, understand=3, understands=3, understanding=3,
  cannot=1, ourselves=2, myself=2, yourself=2, themselves=2, himself=2, herself=2, itself=2, without=2, within=2, into=1, onto=1, upon=2, also=1, almost=1, although=2, already=2, always=1,
  sometimes=1, somewhere=1, somehow=1, everything=1, inside=2, outside=2, online=2, offline=2, downtown=2, overseas=3, abroad=2, unknown=2, percent=2, employee=3, employees=3, trainee=2, trainees=2,
  japanese=3, chinese=2, vietnamese=4, portuguese=3, volunteer=3, volunteers=3, engineer=3, engineers=3, engineering=3, career=2, careers=2, routine=2, routines=2, police=2, ideal=2, idea=2, ideas=2,
  cartoon=2, hotel=2, hotels=2, guitar=2, july=2, thirteen=2, fourteen=2, fifteen=2, sixteen=2, seventeen=3, eighteen=2, nineteen=2)

# คำที่เปลี่ยนตำแหน่งเน้นตามชนิดคำ: นาม/คุณศัพท์เน้นพยางค์แรก กริยาเน้นพยางค์ท้าย
SHIFT = ('record present object subject project produce permit increase decrease import export conduct conflict contrast contract progress protest rebel refund reject suspect survey transfer transport update upgrade insult invite '
         'desert extract convert convict escort incline insert perfect segment torment content intern').split()
SHIFT = [w for w in SHIFT if w not in ('reject','survey','invite','incline','escort')]

RUDE = re.compile(r'fuck|shit|fagg|nigg|cunt|bitch|whore|slut|porn|dildo|penis|vagin|retard|rapist|bastard|wank|asshole|pussy|horny|orgasm|masturb')

# คำที่จับคู่ตัวสะกดกับเสียงอัตโนมัติไม่ได้ หรือไม่มีใน CMU: เขียนเอง (ตัวพิมพ์ใหญ่ = เน้น)
MANUAL = '''in-di-VID-u-al in-di-VID-u-als AC-tu-al VIS-u-al GEN-u-ine GEN-u-ine-ly RA-ti-o ne-GO-ti-a-ted e-vac-u-A-tion in-I-ti-a-ted TEN-sions SEN-su-al FLU-en-cy RAIN-wa-ter HOME-room
MO-tor-bike MO-tor-bikes GUEST-house WORK-a-ble TIRED-ness re-PHRA-sing dis-a-GREE-ing com-MU-ni-ca-tive SUM-ma-tive THOUGHT-ful PA-per-work'''.split()

def main(out):
    D = cmudict.dict()
    words = [w for w in wordfreq.top_n_list('en', TOP) if re.fullmatch('[a-z]{3,}', w)]
    extra = [w for w in open(sys.argv[2]).read().split()] if len(sys.argv) > 2 else []
    words = [w for w in dict.fromkeys(words + extra + list(UK)) if not RUDE.search(w)]
    uk = {}; us = {}; bad = []; full = {}
    alts = {w+'s': w for w in SHIFT}
    for w in words:
        prons = D.get(w)
        if not prons: 
            # สะกดแบบอังกฤษที่ CMU ไม่มี
            for a, b in (('our','or'),('ise','ize'),('isa','iza'),('ising','izing'),('ised','ized'),('ises','izes'),('yse','yze'),('ysing','yzing'),('ysed','yzed'),('tre','ter'),('ence','ense'),('elling','eling'),('elled','eled'),('eller','eler')):
                if a in w and D.get(w.replace(a, b)): prons = D[w.replace(a, b)]; break
        if not prons or w in SHIFT or w in alts: continue
        if all(sum(p[-1].isdigit() for p in q) < 2 for q in prons): continue
        cand = [r for r in (syllables(w, p) for p in prons) if r]
        if all(len(c[0]) == 2 for c in cand) and re.fullmatch(r'[a-z]{0,3}(ire|ires|ired|our|ours|yre)', w) and len(w) <= 5: continue   # our, hour, fire, tired: แทบเป็นพยางค์เดียว
        if not cand: bad.append(w); continue
        syl, st, cost = min(cand, key=lambda r: (r is not cand[0]) * 0.5 + r[2])
        if cost > len(w) * 1.25 + 1.2: bad.append(w); continue
        us_st = st
        if w in UK:
            if UK[w] > len(syl): bad.append(w); continue
            st = UK[w]-1
        full[w] = (syl, st)
        uk[w] = syl[st]
        if us_st != st and w not in ('understanding',): us[w] = syl[us_st]
    for m in MANUAL:
        parts = m.split('-'); w = m.lower().replace('-', ''); i = next(k for k, x in enumerate(parts) if x.isupper()); a = sum(map(len, parts[:i]))
        syl = []; at = 0
        for x in parts: syl.append((at, at+len(x))); at += len(x)
        full[w] = (syl, i); uk[w] = (a, a+len(parts[i]))
    shift = {}
    for w in SHIFT:
        n = v = None
        for p in D[w]:
            r = syllables(w, p)
            if not r: continue
            if r[1] == 0: n = n or r[0][0]
            else: v = v or r[0][r[1]]
        r0 = max((syllables(w, p) for p in D[w] if syllables(w, p)), key=lambda r: -r[2])[0]
        # ขอบพยางค์ของรูปนามกับกริยาต่างกันได้ (rec-ord / re-cord)
        shift[w] = (n or r0[0], v or r0[-1])
    enc = lambda s: '%s%s' % ('0123456789abcdefghijklmnopqrstuvwxyz'[s[0]], '0123456789abcdefghijklmnopqrstuvwxyz'[s[1]])
    body = lambda d: ' '.join(w + enc(s) for w, s in sorted(d.items()))
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// สร้างอัตโนมัติด้วย tools/build-stress.py — อย่าแก้มือ\n')
        f.write('// พยางค์ที่เน้นของคำ 2 พยางค์ขึ้นไป รูปแบบ: คำ + ตัวเริ่ม + ตัวจบ (ฐาน 36) เช่น province04 = "prov"\n')
        f.write('// Stress positions derived from the CMU Pronouncing Dictionary, Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved. (BSD licence: see README)\n')
        f.write('// Word selection by wordfreq (Robyn Speer), CC BY-SA 4.0\n')
        f.write(f"export const STRESS = '{body(uk)}';\n// ตำแหน่งแบบอเมริกันเมื่อต่างจากแบบอังกฤษ\nexport const STRESS_US = '{body(us)}';\n// คำที่เน้นต่างกันตามชนิดคำ: คำ + (นาม) + (กริยา)\nexport const STRESS_SHIFT = '{' '.join(w+enc(a)+enc(b) for w,(a,b) in sorted(shift.items()))}';\n")
    return uk, us, shift, bad, full

if __name__ == '__main__':
    uk, us, shift, bad, full = main(sys.argv[1] if len(sys.argv) > 1 else 'js/data/stress-data.js')
    show = lambda w, s: w[:s[0]] + '[' + w[s[0]:s[1]] + ']' + w[s[1]:]
    print(len(uk), 'words;', len(bad), 'skipped:', ' '.join(bad))
    print('US differs:', ' '.join(show(w, s) for w, s in us.items()))
    print('shift:', ' '.join(show(w, a) + '/' + show(w, b) for w, (a, b) in shift.items()))
    import json; json.dump({w: ['-'.join(w[a:b] for a, b in s), i] for w, (s, i) in full.items()}, open('/tmp/lex/full.json', 'w'))
