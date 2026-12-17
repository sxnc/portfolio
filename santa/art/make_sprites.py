#!/usr/bin/env python3
"""Draws every character by hand from shapes and writes ../sprites.png + ../sprites.js.

Run:  python3 make_sprites.py
To change how somebody looks, edit their entry in CAST. No photo data is used."""
import os, math
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=(38,22,26)

# ---- colour ramps: shadow, mid, light, highlight
SKIN=SKIN0=[(176,112,84),(214,152,116),(240,186,150),(252,210,178)]
TAN=[(156,94,62),(194,130,92),(224,164,122),(240,190,150)]
FAIR=[(186,122,98),(224,166,136),(248,200,172),(255,222,200)]
HAIRS={'brown':[(52,31,26),(78,48,36),(108,70,50),(146,100,70)],
 'curls':[(66,40,26),(104,66,38),(142,94,54),(184,130,80)],
 'black':[(22,20,32),(40,38,56),(66,64,88),(104,102,130)],
 'blonde':[(146,98,42),(202,150,70),(234,190,106),(252,222,150)],
 'sand':[(104,74,44),(152,112,68),(190,148,96),(222,184,130)],
 'auburn':[(92,34,22),(142,58,32),(182,86,46),(220,126,74)],
 'dark':[(40,24,24),(62,38,34),(90,58,48),(126,86,68)],
 'ash':[(92,70,46),(134,106,72),(172,142,100),(214,188,144)],
 'brunette':[(46,30,24),(74,50,38),(104,74,54),(140,106,80)],
 'bronze':[(72,50,32),(108,78,50),(142,108,72),(182,148,106)],
 'raven':[(18,14,18),(38,30,32),(64,52,50),(100,84,74)],
 'copper':[(112,50,20),(164,82,34),(204,116,54),(240,166,96)],
 'pepper':[(20,20,26),(38,38,46),(62,62,72),(124,124,134)]}
CLOTH={'beige':[(104,88,66),(150,132,102),(190,172,138),(214,198,166)],
 'moss':[(28,62,42),(42,88,58),(62,120,80),(98,158,112)],
 'teal':[(14,70,78),(22,104,112),(40,142,148),(96,190,190)],
 'navy':[(24,34,74),(38,54,108),(60,80,146),(104,128,194)],
 'mustard':[(130,82,16),(184,124,28),(224,164,50),(248,204,104)],
 'red':[(128,14,32),(180,26,42),(218,48,56),(246,104,96)],
 'purple':[(66,32,92),(98,52,132),(134,82,172),(178,130,212)],
 'green':[(14,74,52),(22,108,70),(44,146,92),(104,192,134)],
 'khaki':[(96,84,60),(138,122,92),(178,160,126),(206,190,156)],
 'black':[(10,10,14),(26,26,33),(42,42,51),(70,70,84)],
 'sky':[(84,116,164),(118,154,204),(158,190,232),(208,226,248)],
 'sage':[(50,58,50),(74,84,74),(100,112,98),(136,148,132)],
 'ink':[(18,20,38),(30,34,58),(46,50,82),(74,80,118)],
 'white':[(168,176,200),(204,210,226),(246,247,252),(255,255,255)]}
JEANS=[(28,40,78),(44,62,112),(66,90,148),(104,130,184)]
GOLD=[(168,112,30),(236,186,72),(255,236,160)]
RED=[(128,14,32),(192,28,44),(228,56,60),(250,110,100)]
FUR=[(190,202,224),(250,250,255)]
TORT=[(44,24,18),(150,82,30),(206,130,50)]
HEART=[(150,10,40),(236,40,70),(255,130,150)]

# Drawn after photos (which stay out of this folder). Rahel is an invented
# stand-in until there is a photo.
CAST={
 'victor':dict(hair='pepper',style='swept',top='ink',wear='tee',glasses='thin',eye=(86,58,40),brows=2,hat=False),
 'miri':  dict(hair='brown',style='long', top='beige',wear='blazer',glasses='tort',hoops=True,eye=(96,124,150)),
 'tatj':  dict(hair='copper',style='waves',top='sage',wear='tank',skin=FAIR,eye=(86,124,124),lips=(204,104,100),dimples=True,chain=True,ink=True),
 'jules': dict(hair='bronze',style='tumble',top='sky',wear='crochet',glasses='black',eye=(96,128,140),hoops='silver',beads=True),
 'naomi': dict(hair='raven',style='ringlets',top='black',wear='offshoulder',skin=TAN,eye=(98,58,34),hoops=True,brows=2,lips=(158,62,56),streak=(178,138,92),liner=True),
 'anina': dict(hair='ash',style='curtain',top='khaki',wear='blouse',skin=FAIR,eye=(92,124,152),freckles=True,hoops=True,lips=(188,88,84)),
 'aurore':dict(hair='brunette',style='sidepart',top='black',wear='tee',eye=(92,122,146)),
 'rahel': dict(hair='dark',style='fringe', top='green',wear='flake'),     # stand-in
}
SILVER=[(120,128,144),(190,198,212),(246,250,255)]
BEADS=[(70,150,200),(250,250,250),(232,120,50),(40,40,50),(236,190,70),(90,180,150)]

def outline(im,col=OUT):
    a=im.getchannel('A'); w,h=im.size; p=a.load(); o=im.copy(); q=o.load()
    for y in range(h):
        for x in range(w):
            if not p[x,y] and any(0<=x+i<w and 0<=y+j<h and p[x+i,y+j] for i,j in((1,0),(-1,0),(0,1),(0,-1))): q[x,y]=col+(255,)
    return o

# =========================== big portraits, 128x112 ===========================
def bust(s,eyes='open',mouth='smile'):
    im=Image.new('RGBA',(128,112)); d=ImageDraw.Draw(im)
    H=HAIRS[s['hair']]; C=CLOTH[s['top']]; st=s['style']; hat=s.get('hat',True); SKIN=s.get('skin',SKIN0); wear=s['wear']
    P=lambda p,c:d.polygon(p,fill=c)
    L=lambda p,c,w=1:d.line(p,fill=c,width=w)
    mir=lambda p:[(128-x,y) for x,y in p]; same=lambda p:p
    def both(f,p,*a): f(p,*a); f(mir(p),*a)
    B=lambda x,y,r,c:d.ellipse((x-r,y-r,x+r,y+r),fill=c)
    def lerp(tab,y):
        for (a,u),(b,v) in zip(tab,tab[1:]):
            if a<=y<=b: return u+(v-u)*(y-a)/(b-a)
        return tab[-1][1] if y>tab[-1][0] else tab[0][1]
    def strand(outer,inner,amp=0,per=5,n=3,flip=False,dark=0):
        # a lock of hair: outer/inner are [(y,x)...]; waves come from amp, shine follows the strand
        for y in range(outer[0][0],outer[-1][0]+1):
            w=amp*math.sin(y/per); a=lerp(outer,y)+w; b=lerp(inner,y)+w*.6
            for x in range(round(a),round(b)+1):
                t=(x-a)/max(1,b-a); v=math.sin(t*n*math.pi+(y/per*.9 if amp else y*.02)+.6)
                i=(3 if v>.86 else 2 if v>.25 else 1 if v>-.8 else 0)-dark; i=max(0,i)
                if t>.9 or y>outer[-1][0]-3: i=min(i,1)
                d.point((127-x if flip else x,y),H[i])
    def curls(pts,cols):
        for x,y,q,k in pts:
            c=cols[k%len(cols)]; d.ellipse((x-q,y-q,x+q,y+q),fill=H[0]); d.arc((x-q,y-q,x+q,y+q),150+k*37%90,400+k*37%60,fill=c); d.arc((x-q+1,y-q+1,x+q-1,y+q-1),190,320,fill=H[1])
    # --- hair behind
    if st=='curtain': both(P,[(64,26),(50,28),(42,38),(39,52),(37,66),(35,80),(37,92),(52,88),(64,86)],H[0])
    if st=='sidepart': both(P,[(64,26),(50,28),(42,36),(39,50),(38,66),(39,82),(50,84),(64,82)],H[0])
    if st=='waves': both(P,[(64,26),(50,28),(41,38),(37,54),(32,72),(27,92),(44,98),(54,88),(64,86)],H[0])
    if st=='tumble': P([(64,26),(50,28),(44,38),(42,52),(40,66),(44,78),(64,80),(90,90),(98,78),(95,58),(88,40),(78,28)],H[0])
    if st=='swept': P([(50,56),(49,66),(52,72),(57,68)],H[0]); P([(78,56),(78,63),(75,67),(72,66)],H[0])
    if st=='ringlets': both(P,[(64,26),(48,28),(40,38),(35,52),(30,68),(28,82),(36,92),(50,90),(64,80)],H[0])
    if st in('long','fringe','wavy'):
        back=[(64,26),(50,28),(42,38),(39,52),(37,66),(33,80),(31,92),(40,96),(52,90),(64,88)]
        both(P,back,H[0])
        if st=='wavy':
            for x,y,r in((38,60,7),(35,72,8),(33,84,9),(37,94,8),(46,94,7)): B(x,y,r,H[0]); B(128-x,y,r,H[0])
    elif st=='bob':
        both(P,[(64,26),(50,28),(41,38),(37,52),(36,66),(39,74),(50,76),(64,76)],H[0])
    elif st=='cloud':
        for x,y,r in((44,36,11),(37,48,12),(34,61,12),(37,73,11),(46,80,9)): B(x,y,r,H[0]); B(128-x,y,r,H[0])
    elif st=='pony':
        P([(84,40),(94,46),(99,60),(98,78),(93,92),(89,84),(88,66),(82,54)],H[0]); P([(88,48),(95,60),(94,78),(92,84),(91,64)],H[2])
    # --- neck and top
    P([(56,62),(72,62),(73,80),(64,86),(55,80)],SKIN[1]); P([(56,66),(72,66),(71,71),(64,75),(57,71)],SKIN[0])
    body=[(54,77),(44,81),(30,85),(22,91),(17,102),(15,112),(64,112),(64,84)]
    if wear in('tank','offshoulder','crochet','blouse'): # shoulders first, then what is worn over them
        both(P,body,SKIN[2]); both(P,[(22,91),(17,102),(15,112),(21,112),(24,100)],SKIN[1])
        both(L,[(58,86),(48,88),(40,87)],SKIN[1])
    if wear=='tank':
        if s.get('ink'): # tattooed arm
            P([(98,86),(106,91),(111,102),(113,112),(96,112),(95,98)],(150,140,140))
            for k in range(46):
                x=98+(k*7)%15; y=89+(k*11)%23
                for e in range(2+k%3):
                    if x+e<128 and im.getpixel((x+e,y))[:3]==(150,140,140): d.point((x+e,y),((70,78,96),(98,106,122),(48,54,70),(190,168,156))[k%4])
        P([(48,83),(54,84),(64,88),(74,87),(82,86),(88,88),(94,98),(97,112),(31,112),(34,98),(40,88)],C[2]); P([(40,88),(34,98),(31,112),(37,112),(40,98),(45,87)],C[1])
        L([(48,83),(54,84),(64,88),(74,87),(82,86)],C[3]); L([(52,96),(66,99),(84,95)],C[1]); L([(46,104),(64,107),(88,103)],C[1])
    if wear=='offshoulder':
        P([(22,92),(36,88),(50,90),(64,92),(80,93),(94,92),(106,90),(111,102),(114,112),(14,112),(17,102)],C[2]); L([(22,92),(36,88),(50,90),(64,92),(80,93),(94,92),(106,90)],C[3]); L([(23,95),(36,91),(50,93),(64,95),(80,96),(94,95),(105,94)],C[1])
        both(L,[(33,98),(30,112)],C[0]); L([(55,80),(60,90),(64,96),(69,90),(73,80)],SILVER[1]); d.rectangle((63,97,65,101),fill=SILVER[2]); d.point((66,101),SILVER[1]); L([(57,80),(62,86),(66,86),(71,80)],GOLD[1])
    if wear=='crochet':
        T=CLOTH['white']; both(P,[(54,77),(44,81),(30,85),(22,91),(17,102),(15,112),(64,112),(64,86)],T[2]); both(P,[(22,91),(17,102),(15,112),(20,112),(24,100)],T[1]); L([(54,78),(58,83),(64,85),(70,83),(74,78)],T[0])
        for y in range(81,112):
            lim=max(0,(104-y)*.75) if y<104 else 0
            for x in range(34,94):
                e=abs(x-64)
                if lim<e<(22 if y<90 else 28):
                    hole=(x+(2 if (y//4)%2 else 0))%5<2 and y%4<2 and e>lim+3
                    d.point((x,y),T[1] if hole else C[3] if e<lim+2 else C[2] if y%4 else C[1])
    if wear=='blouse':
        both(P,body,C[2]); both(L,[(30,94),(27,104),(28,112)],C[1]); P([(52,82),(76,82),(70,88),(58,88)],SKIN[2]); P([(54,80),(74,80),(70,84),(58,84)],SKIN[1])
        for p in([(55,76),(49,80),(46,90),(56,92),(60,87)],[(73,76),(79,80),(82,90),(72,92),(68,87)]): P(p,C[3]); L(p[1:]+p[:1],C[0])
        L([(57,88),(71,88)],C[1]); L([(80,90),(81,112)],C[0])
        for y in(94,101,108): d.rectangle((76,y,78,y+2),fill=(84,64,40)); d.point((77,y),GOLD[2])
    if wear=='blazer':
        T=CLOTH['white']
        P([(54,78),(58,82),(64,84),(70,82),(74,78),(82,112),(46,112)],T[2]); L([(55,80),(59,84),(64,85),(69,84),(73,80)],T[1])
        both(P,[(48,98),(52,90),(53,112),(47,112)],T[1])
        L([(56,80),(60,88),(64,92),(68,88),(72,80)],GOLD[1]); L([(64,92),(64,102)],GOLD[1]); d.point((64,103),GOLD[2])
        both(P,body[:6]+[(50,112),(52,96)],C[2])
    elif wear not in('tank','offshoulder','crochet','blouse'):
        both(P,body,C[2])
    if wear not in('tank','offshoulder','crochet'): both(P,[(22,91),(17,102),(15,112),(21,112),(24,100)],C[1]); both(P,[(30,85),(44,81),(40,84),(28,90)],C[3])
    if wear in('tank','offshoulder','crochet','blouse'): pass
    elif wear=='blazer':
        lap=[(54,76),(48,80),(42,94),(47,95),(44,98),(52,112),(54,98)]; both(P,lap,C[3])
        both(L,[(48,80),(42,94),(47,95),(44,98),(51,112)],C[0]); both(L,[(54,78),(53,97),(54,112)],C[1])
    else:
        both(L,[(33,96),(31,112)],C[1])
        if wear=='tee': P([(54,74),(74,74),(73,80),(64,85),(55,80)],SKIN[1]); P([(57,78),(71,78),(64,84)],SKIN[2]); both(L,[(53,77),(58,84),(64,86)],C[3],2); both(L,[(52,79),(57,86),(64,88)],C[0])
        else: # chunky roll neck
            P([(52,74),(76,74),(78,84),(64,90),(50,84)],C[3]); both(L,[(52,75),(50,84),(64,90)],C[1])
            for x in range(54,76,4): L([(x,77),(x,84)],C[1])
        if s['wear']=='stripe':
            for y in(96,104): d.rectangle((34,y,94,y+2),fill=CLOTH['white'][2]); 
        if s['wear']=='flake':
            w=CLOTH['white'][2]; L([(64,94),(64,108)],w); L([(57,101),(71,101)],w); L([(59,96),(69,106)],w); L([(69,96),(59,106)],w)
            for x in range(26,104,6):
                if abs(x-64)>14: d.point((x,98),w); d.point((x+1,99),w); d.point((x,104),w)
        if s['wear']=='knit':
            for y in range(94,112,6):
                for x in range(36,94,6): d.point((x,y),C[3]); d.point((x+1,y+1),C[1]); d.point((x+2,y),C[3])
    if s.get('scarf'):
        P([(50,74),(78,74),(82,82),(76,90),(64,93),(52,90),(46,82)],RED[1]); P([(50,74),(64,79),(78,74),(80,79),(64,86),(48,79)],RED[2])
        P([(72,86),(82,88),(84,110),(74,110)],RED[1]); 
        for y in(92,98,104): d.rectangle((74,y,83,y+2),fill=FUR[1])
        for x in range(74,85,2): L([(x,110),(x,111)],RED[0])
    if s.get('chain'): L([(55,79),(59,83),(69,83),(73,79)],SILVER[1]); d.point((59,83),SILVER[2]); d.point((69,83),SILVER[2]); L([(56,82),(64,92),(72,82)],SILVER[0]); d.rectangle((63,92,65,94),fill=SILVER[2])
    if s.get('beads'):
        for k in range(13): t=k/12; x=54+20*t; y=77+7*math.sin(t*math.pi); d.rectangle((x,y,x+1,y+1),fill=BEADS[k%6])
        L([(57,84),(62,91),(68,91),(72,84)],GOLD[1])
    # --- hair over the shoulders
    if st=='curtain':
        for f in(0,1): strand([(40,43),(56,39),(70,36),(84,33),(94,36)],[(40,47),(56,47),(70,49),(84,48),(94,42)],.8,9,4,f)
    if st=='waves':
        for f in(0,1): strand([(36,43),(52,37),(68,32),(84,25),(98,23),(108,29)],[(36,47),(52,47),(68,49),(84,50),(98,46),(108,38)],2.4,4.6,3,f)
    if st=='tumble':
        strand([(42,43),(56,40),(70,38),(82,42)],[(42,47),(56,47),(70,47),(82,47)],2,3.6,2)
        strand([(36,42),(50,35),(64,29),(80,25),(96,31)],[(36,46),(50,46),(64,49),(80,50),(96,42)],3.2,3.6,4,True)
    if st in('long','fringe'):
        both(P,[(45,50),(41,58),(38,72),(33,84),(31,95),(36,100),(39,95),(42,99),(46,90),(50,78),(49,64)],H[1])
        for p,c in(([(43,58),(40,74),(36,86),(35,96)],H[2]),([(46,66),(45,78),(41,90)],H[0]),([(42,66),(40,78),(37,88)],H[3]),([(48,70),(47,80),(44,90)],H[2])): both(L,p,c)
    if st=='wavy':
        for x,y,r in((43,56,5),(40,65,6),(38,75,7),(36,86,7),(40,95,6)):
            for q in(x,128-x): B(q,y,r,H[1]); d.arc((q-r+1,y-r+1,q+r-1,y+r-1),150,290,fill=H[3]); d.arc((q-r+2,y-r+2,q+r-2,y+r-2),0,90,fill=H[0])
    # --- face
    P([(48,32),(80,32),(82,46),(81,56),(77,64),(70,70),(64,72),(58,70),(51,64),(47,56),(46,46)],SKIN[2])
    P([(81,46),(81,56),(77,64),(70,70),(64,72),(60,71),(69,67),(75,61),(78,52),(79,44)],SKIN[1])
    P([(54,34),(72,34),(70,40),(58,40)],SKIN[3]); d.rectangle((62,50,64,57),fill=SKIN[3])
    if st in('curly','short','pony','swept','sidepart'): # ears
        for x in((45,) if st=='sidepart' else (45,83)): d.ellipse((x-3,48,x+3,58),fill=SKIN[2]); d.point((x,53),SKIN[0]); d.point((x,52),SKIN[0])
    # --- hair in front
    if st=='curtain':
        both(P,[(65,28),(50,28),(44,36),(42,50),(44,60),(47,56),(48,49),(54,44),(60,38),(64,31)],H[1]); both(L,[(62,32),(57,38),(50,43),(46,50)],H[3]); both(L,[(60,31),(54,37),(47,43),(44,52)],H[2]); both(L,[(63,34),(58,41),(51,46),(48,51)],H[0])
    if st=='waves' or st=='tumble':
        fr=[(66,28),(52,28),(45,34),(42,44),(42,56),(45,60),(47,50),(50,42),(57,36),(66,33)]
        both(P,fr,H[1]); both(L,[(64,31),(55,35),(48,41),(45,52)],H[3]); both(L,[(58,31),(49,36),(44,46),(43,55)],H[2])
        if st=='tumble': d.ellipse((80,49,86,59),fill=SKIN[2]); d.point((83,54),SKIN[0]) # tucked behind the ear
    if st=='sidepart':
        P([(76,28),(46,28),(42,37),(41,49),(45,49),(47,43),(52,39),(61,37),(70,35),(76,31)],H[1]); L([(74,31),(60,34),(50,38),(44,46)],H[3]); L([(62,31),(51,34),(44,41)],H[2]); L([(70,35),(61,37),(52,39),(47,43)],H[0])
        P([(72,28),(82,28),(87,38),(89,54),(88,72),(84,82),(82,70),(82,56),(81,44),(77,35)],H[1]); L([(77,31),(84,42),(86,58),(85,74)],H[3]); L([(81,34),(87,50),(87,68)],H[2])
        strand([(58,40),(70,39),(84,40)],[(58,44),(70,48),(84,47)],0,5,2)
    if st=='swept':
        both(P,[(60,28),(46,28),(41,36),(41,47),(45,50),(48,44),(50,37)],H[1]); both(L,[(44,36),(43,46)],H[3]); both(L,[(46,38),(45,47)],(128,128,138)); both(L,[(47,34),(47,42)],H[2])
        both(P,[(50,28),(43,30),(39,35),(38,41),(40,46),(42,50),(46,50),(48,44),(50,37)],H[1])
        both(L,[(47,33),(42,37),(40,42),(42,47)],H[3]); both(L,[(48,36),(44,40),(43,45)],H[2]); both(L,[(44,32),(40,36)],H[2])
        both(L,[(45,42),(45,50)],(134,134,144)); both(L,[(43,44),(43,50)],(104,104,116)); P([(50,32),(58,32),(54,35),(50,37)],H[1]); P([(70,32),(78,32),(78,36),(74,34)],H[1]); L([(51,34),(55,34)],H[3])
    if st=='ringlets':
        import random; rnd=random.Random(11); pts=[]
        edge_o=[(34,42),(50,35),(66,30),(80,27),(90,33)]; edge_i=[(34,48),(50,46),(66,48),(80,50),(90,44)]
        for y in range(36,92,5):
            a,b=lerp(edge_o,y),lerp(edge_i,y); x=a
            while x<=b: pts.append((round(x+rnd.uniform(-1,1)),y+rnd.randint(-2,2),rnd.choice((3,3,4)),rnd.randrange(100))); x+=5
        cols=[H[2],H[3],s['streak'],H[3],s['streak'],(134,102,72)]
        curls(pts,cols); curls([(128-x+rnd.randint(-1,1),y,q,k+1) for x,y,q,k in pts],cols)
        curls([(50,35,3,1),(56,34,3,5),(62,34,3,2),(68,34,3,3),(74,34,3,7),(79,36,3,4)],cols)
    if st in('long','wavy','pony'):
        fr=[(64,28),(54,28),(46,34),(43,46),(43,62),(46,62),(48,50),(51,42),(57,36),(64,32)]
        if st=='pony': fr=[(64,28),(54,28),(46,34),(44,46),(46,50),(49,43),(56,38),(66,34)]
        both(P,fr,H[1]); both(L,[(62,31),(54,35),(48,42),(46,48)],H[2]); both(L,[(58,31),(50,36),(46,45)],H[3])
    if st in('fringe','bob'):
        P([(44,30),(84,30),(85,48),(82,50),(80,42),(76,44),(70,41),(64,44),(58,41),(52,44),(48,42),(46,50),(43,48)],H[1])
        for x in(50,56,62,68,74,80): L([(x,33),(x-1,41)],H[2 if x%4 else 3])
        if st=='bob': both(P,[(46,42),(41,50),(39,64),(42,74),(48,73),(47,60)],H[1]); both(L,[(43,52),(42,64),(44,71)],H[3])
    if st=='short':
        P([(44,30),(84,30),(85,46),(82,48),(80,40),(70,36),(58,39),(50,40),(47,48),(43,46)],H[1]); L([(50,37),(60,34),(74,34)],H[3]); L([(48,40),(56,37)],H[2])
    if st=='cloud':
        for x,y,r in((50,34,7),(46,43,6),(43,53,6),(58,32,6)):
            for q in(x,128-x): B(q,y,r,H[1]); d.arc((q-r+1,y-r+1,q+r-1,y+r-1),180,300,fill=H[3])
        for x,y in((36,58),(38,70),(34,48)):
            for q in(x,128-x): d.arc((q-4,y-4,q+4,y+4),160,330,fill=H[2])
    if st=='curly':
        for x,y,r in((46,40,7),(44,32,8),(49,22,9),(60,17,10),(73,17,10),(83,24,9),(87,34,8),(84,43,6),(44,46,4)): B(x,y,r,H[1])
        for x,y,r in((52,31,8),(62,28,9),(74,29,8),(80,35,5),(56,36,5)): B(x,y,r,H[1])
        for x,y,r in((46,24,7),(57,15,8),(71,14,8),(83,22,7),(54,30,7),(66,27,8),(77,31,6),(42,35,5),(88,36,5)):
            d.arc((x-r,y-r,x+r,y+r),190,320,fill=H[3]); d.arc((x-r+1,y-r+1,x+r-1,y+r-1),200,310,fill=H[2]); d.arc((x-r+1,y-r+1,x+r-1,y+r-1),20,100,fill=H[0])
        P([(49,10),(53,5),(55,12)],H[1]); P([(84,12),(91,10),(87,18)],H[1])
    if st=='swept' and not hat:
        P([(46,48),(44,43),(43,36),(44,29),(48,24),(53,22),(56,18),(63,17),(70,15),(77,17),(81,21),(84,26),(85,33),(84,42),(82,48),(81,41),(79,36),(73,32),(66,33),(58,31),(52,34),(48,41)],H[1])
        for q in([(47,37),(49,30),(55,25),(62,22)],[(54,32),(58,26),(66,22),(75,23)],[(65,32),(70,27),(77,28),(82,36)]): L(q,H[2])
        for q in([(46,34),(49,27),(56,22)],[(59,29),(64,25),(73,21)],[(74,29),(79,31),(82,38)]): L(q,H[3])
        for q in([(51,33),(54,27),(61,23)],[(62,31),(67,25),(77,25)]): L(q,H[0])
        both(L,[(45,41),(46,46)],H[3])
    # --- brows, eyes
    by=-2 if eyes=='heart' else 0
    if st=='swept': both(L,[(50,42+by),(53,41+by),(59,42+by)],H[0]); both(L,[(52,42+by),(58,42+by)],H[1])
    else: both(L,[(51,43+by),(54,41+by),(59,42+by)],H[0] if s.get('brows') or s['hair'] not in('ash','copper','bronze') else H[1])
    if s.get('brows') and st!='swept': both(L,[(52,42+by),(54,40+by),(58,41+by)],H[0] if s['hair']=='raven' else H[1])
    for cx in(55,73):
        if eyes=='blink': L([(cx-3,51),(cx-1,52),(cx+1,52),(cx+3,51)],OUT)
        elif eyes=='happy': L([(cx-4,52),(cx-2,49),(cx+2,49),(cx+4,52)],OUT,2)
        elif eyes=='heart':
            for r,row in enumerate(('0110110','1111111','1111111','1111111','0111110','0011100','0001000')):
                for q,b in enumerate(row):
                    if b=='1': d.point((cx-3+q,47+r),HEART[2] if (r,q) in((1,1),(1,2),(2,1)) else HEART[0] if r>4 else HEART[1])
        else:
            d.rectangle((cx-3,49,cx+3,51),fill=(244,244,250)); L([(cx-2,52),(cx+2,52)],SKIN[1]); d.rectangle((cx-1,48,cx+1,52),fill=s.get('eye',(98,66,44))); d.rectangle((cx,49,cx,51),fill=(20,24,36))
            d.point((cx-1,49),(255,255,255)); L([(cx-3,48),(cx-1,47),(cx+1,47),(cx+3,48)],OUT)
            if s.get('liner'): o=-1 if cx<64 else 1; L([(cx+o*3,48),(cx+o*5,46)],OUT)
    if s.get('freckles'):
        for x,y in((57,56),(60,54),(62,56),(66,55),(68,56),(71,55),(59,58),(69,58)): d.point((x,y),(214,146,112))
    if s.get('dimples'): d.point((56,62),SKIN[0]); d.point((72,62),SKIN[0]); d.point((56,63),SKIN[0]); d.point((72,63),SKIN[0])
    for x in(51,52,53,75,76,77): d.point((x,61),(240,150,130))
    for x in(50,52,54,74,76,78): d.point((x,60),(240,162,138))
    L([(62,58),(63,59),(65,59),(66,58)],SKIN[0])
    if mouth=='open':
        P([(58,62),(70,62),(69,66),(66,69),(62,69),(59,66)],(130,30,44)); d.rectangle((60,62,68,63),fill=(255,255,255)); d.rectangle((62,67,66,68),fill=(232,96,104))
    else:
        if s.get('lips'): q=s['lips']; L([(61,64),(67,64)],q); L([(62,66),(66,66)],tuple(min(255,v+30) for v in q)); d.point((64,63),q)
        L([(59,63),(60,64),(62,65),(66,65),(68,64),(69,63)],tuple(v*4//5 for v in s['lips']) if s.get('lips') else (190,92,90));
        d.point((58,62),SKIN[1]); d.point((70,62),SKIN[1]); L([(63,67+bool(s.get('lips'))),(65,67+bool(s.get('lips')))],SKIN[1])
    # --- glasses, earrings
    g=s.get('glasses')
    if g=='tort':
        for x0,x1 in((47,61),(67,81)):
            d.rounded_rectangle((x0,44,x1,57),radius=4,outline=TORT[0],width=2)
            for x,y in((x0+4,44),(x0+9,45),(x0,50),(x1,48),(x1-1,53),(x0+5,57),(x0+10,56),(x0+1,54)): d.point((x,y),TORT[1])
            for x,y in((x0+5,44),(x1,49),(x0+6,57)): d.point((x,y),TORT[2])
        d.rectangle((61,48,67,49),fill=TORT[0]); d.rectangle((44,46,47,48),fill=TORT[0]); d.rectangle((81,46,84,48),fill=TORT[0])
    if g=='round':
        for cx in(55,73): d.ellipse((cx-7,43,cx+7,57),outline=OUT); d.arc((cx-6,44,cx+6,56),200,250,fill=(255,255,255))
        L([(62,49),(64,48),(66,49)],OUT); L([(44,48),(48,49)],OUT); L([(80,49),(84,48)],OUT)
    if g=='black':
        for x0,x1 in((47,61),(67,81)): d.rounded_rectangle((x0,44,x1,57),radius=5,outline=(18,16,22),width=2); d.point((x0+3,44),(120,120,134)); d.point((x0+4,44),(120,120,134)); d.point((x1-2,56),(120,74,40))
        d.rectangle((61,48,67,49),fill=(18,16,22)); d.rectangle((44,46,47,47),fill=(18,16,22)); d.rectangle((81,46,84,47),fill=(18,16,22))
    if g=='thin':
        for cx in(55,73): d.ellipse((cx-7,44,cx+7,57),outline=(34,30,30)); d.arc((cx-7,44,cx+7,57),55,125,fill=GOLD[0]); d.point((cx-4,46),(255,255,255))
        L([(62,49),(64,48),(66,49)],GOLD[0]); L([(44,48),(48,49)],GOLD[0]); L([(80,49),(84,48)],GOLD[0])
    if s.get('hoops'):
        GOLD_=SILVER if s['hoops']=='silver' else GOLD
        for x in(43,81): d.ellipse((x,60,x+4,66),outline=GOLD_[1]); d.point((x+1,61),GOLD_[2]); d.point((x+3,65),GOLD_[0])
    # --- santa hat
    if hat:
        P([(45,27),(50,15),(59,7),(70,4),(80,7),(89,15),(94,25),(90,27),(85,20),(84,27)],RED[1])
        P([(50,24),(54,15),(62,9),(70,7),(64,14),(60,25)],RED[2]); L([(54,17),(60,11),(67,8)],RED[3])
        P([(76,26),(79,16),(76,9),(82,11),(90,19),(93,26),(90,27),(85,19),(84,27)],RED[0])
        d.rounded_rectangle((42,24,86,33),radius=4,fill=FUR[1])
        for x in range(44,86,5): d.point((x,31),FUR[0]); d.point((x+1,32),FUR[0]); d.point((x+2,32),FUR[0])
        L([(45,33),(83,33)],FUR[0]); d.ellipse((87,24,97,34),fill=FUR[1]); L([(89,33),(93,34),(96,31)],FUR[0]); d.point((90,27),FUR[0])
    return outline(im)

# =========================== small figures, 40x52, feet at y=50 ===========================
CW,CH=40,52
def mini_hat(d,dx=0,dy=0):
    P=lambda p,c:d.polygon([(x+dx,y+dy) for x,y in p],fill=c)
    P([(11,11),(14,5),(20,2),(27,4),(31,10),(31,13),(28,10),(27,11)],RED[1]); P([(13,10),(16,5),(21,3),(19,10)],RED[2])
    d.rectangle((10+dx,10+dy,29+dx,13+dy),fill=FUR[1]); d.line((11+dx,13+dy,28+dx,13+dy),fill=FUR[0]); d.ellipse((29+dx,12+dy,33+dx,16+dy),fill=FUR[1]); d.point((32+dx,15+dy),FUR[0])
def front(s,pose='idle',eyes='open',mouth='smile'):
    im=Image.new('RGBA',(CW,CH)); d=ImageDraw.Draw(im); H=HAIRS[s['hair']]; C=CLOTH[s['top']]; st=s['style']; SKIN=s.get('skin',SKIN0); wear=s['wear']
    R=lambda x0,y0,x1,y1,c:d.rectangle((x0,y0,x1,y1),fill=c)
    if st in('long','fringe'): d.rounded_rectangle((9,12,31,36),radius=5,fill=H[0]); R(10,20,12,35,H[1]); R(28,20,30,35,H[1]); R(11,22,11,33,H[3])
    if st=='wavy':
        for y in(17,23,29,34): d.ellipse((7,y-4,15,y+4),fill=H[1]); d.ellipse((25,y-4,33,y+4),fill=H[1]); d.arc((8,y-3,14,y+3),170,280,fill=H[3]); d.arc((26,y-3,32,y+3),170,280,fill=H[3])
    if st=='bob': d.rounded_rectangle((9,11,31,30),radius=5,fill=H[1]); R(10,18,10,27,H[3])
    if st=='cloud':
        for x,y in((11,16),(9,22),(11,28),(29,16),(31,22),(29,28)): d.ellipse((x-5,y-5,x+5,y+5),fill=H[1]); d.arc((x-4,y-4,x+4,y+4),180,290,fill=H[3])
    if st=='pony': d.polygon([(28,16),(34,20),(35,30),(32,36),(30,28)],fill=H[1]); d.line((32,22,33,30),fill=H[3])
    if st=='curtain': d.rounded_rectangle((9,12,31,34),radius=5,fill=H[0]); R(9,20,12,33,H[1]); R(28,20,31,33,H[1]); R(10,20,10,31,H[3]); R(30,20,30,31,H[3]); R(11,33,12,34,H[2])
    if st=='sidepart': d.rounded_rectangle((9,12,31,32),radius=5,fill=H[0]); R(10,24,11,31,H[2]); R(28,18,31,30,H[1]); R(30,18,30,29,H[3])
    if st in('waves','tumble'):
        for sg in(0,1):
            n=(23 if sg or st=='waves' else 14)
            for i in range(n):
                y=15+i; w=round(1.5*math.sin(i/2.2)); wide=(6 if st=='waves' else 5 if sg else 3)+(i>8)
                for k in range(wide): x=(9-(i>9)+w+k) if not sg else (31+(i>9)-w-k); d.point((x,y),H[3 if k==1 else 1 if k==0 else 2 if k==3 else 1])
    if st=='ringlets':
        for x,y in((11,16),(9,21),(8,26),(10,31),(29,16),(31,21),(32,26),(30,31)): d.ellipse((x-4,y-4,x+4,y+4),fill=H[0])
        for k,(x,y) in enumerate(((10,15),(7,19),(11,21),(6,24),(9,26),(6,29),(11,30),(9,33),(30,15),(33,19),(29,21),(34,24),(31,26),(34,29),(29,30),(31,33))): d.arc((x-2,y-2,x+2,y+2),150,390,fill=(H[2],H[3],s['streak'],H[2],H[3])[k%5])
    if st=='swept': R(12,27,14,30,H[0])
    up=pose=='cheer'; lift=-1 if up else 0
    # legs
    R(14,40,18,47,JEANS[2]); R(21,40,25,47,JEANS[2]); R(14,40,14,47,JEANS[1]); R(21,40,21,47,JEANS[1]); R(14,40,25,41,JEANS[1])
    R(14,46,18,47,JEANS[3]); R(21,46,25,47,JEANS[3])
    sh=RED if s is CAST['victor'] else [(50,40,44),(84,66,62),(120,96,86)]
    R(12,48,18,50,sh[1]); R(21,48,27,50,sh[1]); R(12,50,18,50,(240,240,246)); R(21,50,27,50,(240,240,246))
    # body
    y=29+lift; d.rounded_rectangle((13,y,26,41),radius=3,fill=C[2]); R(25,y+3,26,40,C[1]); R(14,y+1,16,y+2,C[3])
    if s['wear']=='blazer': R(17,y,22,41,CLOTH['white'][2]); R(16,y,16,41,C[0]); R(23,y,23,41,C[0]); d.line((19,y+3,20,y+5),fill=GOLD[1])
    if wear=='blouse': R(17,y,22,y+1,SKIN[2]); R(15,y,16,y+3,C[3]); R(23,y,24,y+3,C[3]); R(23,y+4,23,41,C[0]); [d.point((22,q),GOLD[2]) for q in(y+5,y+8,y+11)]
    if wear=='tank': R(13,y,14,y+2,SKIN[2]); R(25,y,26,y+2,SKIN[2]); R(17,y,22,y+1,SKIN[2]); d.point((19,y+3),SILVER[2]); d.point((20,y+3),SILVER[2]); R(14,37,25,37,C[1])
    if wear=='offshoulder': R(13,y,26,y+1,SKIN[2]); R(13,y+2,26,y+2,C[3]); d.point((18,y+1),GOLD[1]); d.point((21,y+1),GOLD[1]); R(19,y+2,20,y+5,SILVER[1])
    if wear=='crochet':
        T=CLOTH['white']; R(13,y+1,26,41,C[2]); R(17,y,22,y+3,T[2]); R(18,y+4,21,y+5,T[2]); R(13,y,14,y+2,T[2]); R(25,y,26,y+2,T[2])
        for q in range(y+5,41,3):
            for x in range(14,26,3): d.point((x+(q%2),q),T[2])
        for k in range(6): d.point((17+k,y+(k in(2,3))),BEADS[k])
    if wear=='tee' and not s.get('scarf'): R(17,y,22,y,SKIN[2]); R(17,y+1,22,y+1,C[3])
    if s['wear']=='stripe': R(13,34+lift,26,35+lift,CLOTH['white'][2])
    if s['wear']=='flake': 
        for p in((19,35),(20,35),(18,35),(21,35),(19,33),(20,33),(19,37),(20,37),(19,34),(20,36)): d.point((p[0],p[1]+lift),CLOTH['white'][3])
    # arms
    def arm(sg):
        q=lambda x:x if sg<0 else 39-x
        def rr(x0,y0,x1,y1,c): a,b=sorted((q(x0),q(x1))); R(a,y0,b,y1,c)
        bare=wear in('tee','blouse','tank','offshoulder','crochet'); ink=s.get('ink') and sg>0; low=(120,120,130) if ink else SKIN[2] if bare else C[2]; top=SKIN[2] if wear=='tank' else CLOTH['white'][2] if wear=='crochet' else C[2]
        if ink: top=(120,120,130)
        if wear=='offshoulder': low=C[2] if pose=='idle' else SKIN[2]
        if up:
            rr(8,28,14,31,top); rr(4,19,7,30,low); rr(3,14,7,18,SKIN[2]); rr(4,19,4,29,SKIN[1] if bare else C[1])
        elif pose=='shrug':
            rr(10,30,13,33,top); rr(6,31,10,34,low); rr(3,28,6,32,SKIN[2])
        else:
            rr(10,30,12,33,top); rr(10,34,12,37,low); rr(10,38,12,40,SKIN[2]); rr(10,31,10,37,SKIN[1] if bare else C[1])
        if ink:
            for k in range(9): xx,yy=((5+k%3,19+k) if up else (6+k%4,31+k%4) if pose=='shrug' else (10+k%3,30+k)); rr(xx,yy,xx,yy,((62,70,90),(176,160,152))[k%2])
    arm(-1); arm(1)
    # head
    d.rounded_rectangle((11,10,28,29),radius=6,fill=SKIN[2]); R(27,16,28,24,SKIN[1]); d.line((15,29,25,29),fill=SKIN[1]); 
    if s.get('scarf'): R(13,29,26,32,RED[1]); R(14,29,25,30,RED[2]); R(22,32,25,38,RED[1]); R(22,34,25,35,FUR[1]); R(22,38,25,38,RED[0])
    # hair front
    if st in('long','wavy','pony'): d.polygon([(19,11),(12,11),(10,16),(10,24),(12,22),(13,17),(19,14)],fill=H[1]); d.polygon([(20,11),(27,11),(29,16),(29,24),(27,22),(26,17),(20,14)],fill=H[1]); d.line((12,15,17,13),fill=H[3]); d.line((22,13,27,15),fill=H[2])
    if st=='curtain':
        for sg in(0,1): m=lambda p:[((39-x) if sg else x,y) for x,y in p]; d.polygon(m([(20,11),(12,11),(10,16),(10,23),(12,21),(14,18),(17,16),(19,13)]),fill=H[1]); d.line(m([(18,13),(13,17),(11,21)]),fill=H[3]); d.line(m([(16,13),(12,16)]),fill=H[2])
    if st in('waves','tumble'): d.polygon([(20,11),(12,11),(10,16),(10,22),(12,20),(13,16),(19,14)],fill=H[1]); d.polygon([(19,11),(27,11),(29,16),(29,22),(27,20),(26,16),(20,14)],fill=H[1]); d.line((12,16,17,13),fill=H[3]); d.line((22,13,27,16),fill=H[3])
    if st=='sidepart': d.polygon([(24,11),(12,11),(10,16),(10,20),(13,18),(18,16),(23,13)],fill=H[1]); d.polygon([(23,11),(28,12),(30,18),(30,26),(28,24),(27,17)],fill=H[1]); d.line((12,16,20,13),fill=H[3]); d.line((28,15,29,22),fill=H[2]); R(10,21,10,23,SKIN[1])
    if st=='swept': R(10,13,12,19,H[1]); R(27,13,29,19,H[1]); R(11,15,11,19,H[3]); R(28,15,28,19,H[3]); R(13,13,15,14,H[1]); R(24,13,26,14,H[1]); d.point((13,15),H[1]); d.point((26,15),H[1]); R(10,20,10,23,SKIN[2]); R(29,20,29,23,SKIN[2])
    if st=='ringlets':
        for k,x in enumerate((12,16,20,24,28)): d.ellipse((x-2,12,x+2,16),fill=H[0]); d.arc((x-2,12,x+2,16),160,360,fill=(H[3],s['streak'],H[2])[k%3])
    if st in('fringe','bob'): d.polygon([(11,11),(28,11),(29,20),(27,17),(24,18),(21,17),(18,18),(15,17),(12,18),(10,20)],fill=H[1]); d.line((14,14,14,16),fill=H[3]); d.line((20,14,20,16),fill=H[2])
    if st=='short': d.polygon([(11,11),(28,11),(29,18),(27,18),(26,15),(18,14),(13,16),(12,19),(10,18)],fill=H[1]); d.line((14,14,22,13),fill=H[3])
    if st=='cloud':
        for x in(12,17,22,27): d.ellipse((x-3,11,x+3,17),fill=H[1]); d.point((x-1,13),H[3])
    if st=='curly':
        for x,y,r in((12,12,4),(16,8,4),(22,7,4),(27,10,4),(29,15,3),(10,17,3),(16,12,3),(21,12,4),(26,13,3)): d.ellipse((x-r,y-r,x+r,y+r),fill=H[1])
        for x,y,r in((15,8,3),(21,6,3),(27,9,3),(11,13,3),(19,12,3),(25,12,2)): d.arc((x-r,y-r,x+r,y+r),190,310,fill=H[3]); d.arc((x-r,y-r,x+r,y+r),20,90,fill=H[0])
    if st=='swept' and not s.get('hat',True):
        d.polygon([(10,17),(10,13),(12,10),(16,8),(19,6),(24,6),(27,8),(29,12),(29,17),(27,15),(25,13),(20,13),(16,12),(13,14),(12,17)],fill=H[1])
        d.line([(12,14),(13,11),(17,9)],fill=H[2]); d.line([(18,11),(21,9),(25,10)],fill=H[3]); d.line([(24,12),(27,13)],fill=H[2]); d.point((11,16),H[3]); d.point((28,16),H[3])
    # face
    ey=20
    for cx in(15,24):
        if eyes=='heart':
            for r,row in enumerate(('11011','11111','01110','00100')):
                for q,b in enumerate(row):
                    if b=='1': d.point((cx-2+q,ey-1+r),HEART[2] if(r,q)==(0,0) else HEART[1])
        elif eyes=='blink': R(cx-1,ey+1,cx+1,ey+1,OUT)
        elif eyes=='happy': d.point((cx-1,ey+1),OUT); d.point((cx,ey),OUT); d.point((cx+1,ey+1),OUT); d.point((cx-1,ey),OUT); d.point((cx+1,ey),OUT)
        else: R(cx,ey-1,cx+1,ey+2,OUT); d.point((cx,ey-1),(255,255,255))
    g=s.get('glasses')
    if g:
        c=TORT[0] if g=='tort' else (18,16,22) if g in('black','thin') else OUT
        for cx in(15,24): d.rounded_rectangle((cx-3,ey-3,cx+4,ey+4),radius=2 if g in('tort','black') else 3,outline=c)
        R(19,ey,20,ey,c)
        if g=='tort':
            for cx in(15,24): d.point((cx-3,ey+1),TORT[2]); d.point((cx+1,ey-3),TORT[2]); d.point((cx+2,ey+4),TORT[1])
    R(12,25,13,25,(244,150,134)); R(26,25,27,25,(244,150,134))
    if mouth=='open': R(18,25,21,27,(130,30,44)); R(18,25,21,25,(255,255,255))
    else: e=s.get('lips',(176,84,80)); d.point((17,25),e); R(18,26,21,26,e); d.point((22,25),e)
    if s.get('hoops'): e=SILVER if s['hoops']=='silver' else GOLD; d.point((10,25),e[1]); d.point((29,25),e[1]); d.point((10,26),e[2]); d.point((29,26),e[2])
    if s.get('freckles'): d.point((17,23),(214,146,112)); d.point((22,23),(214,146,112)); d.point((19,22),(214,146,112))
    if s.get('brows'): R(14,17 if not g else 16,16,17 if not g else 16,H[0]); R(24,17 if not g else 16,26,17 if not g else 16,H[0])
    if s.get('hat',True): mini_hat(d)
    return outline(im)

def side(s,frame):
    """Victor facing right. frame: 0 stand, 1-4 walk, 5 jump."""
    im=Image.new('RGBA',(CW,CH)); d=ImageDraw.Draw(im); H=HAIRS[s['hair']]; C=CLOTH[s['top']]
    R=lambda x0,y0,x1,y1,c:d.rectangle((x0,y0,x1,y1),fill=c)
    bob={2:-1,4:-1}.get(frame,0)
    # (hip->foot offset, foot lift) far leg, near leg; arm swing
    legs={0:((1,0),(-1,0)),1:((-6,1),(6,0)),2:((-1,4),(1,0)),3:((6,0),(-6,1)),4:((1,0),(-1,4)),5:((-6,4),(5,6))}[frame]
    swing={0:0,1:-4,2:-1,3:4,4:1,5:5}[frame]
    def leg(off,lift,far):
        j=JEANS[0 if far else 1],JEANS[1 if far else 2]; hx=20; fx=hx+off; fy=47-lift
        d.line([(hx,40+bob),(hx+off//2+(1 if lift else 0),44-lift//2),(fx,fy)],fill=j[1],width=5); d.line([(hx-2,40+bob),(fx-2,fy)],fill=j[0])
        R(fx-2,fy-1,fx+2,fy,JEANS[2 if far else 3]); c=RED[0 if far else 1]; R(fx-2,fy+1,fx+4,fy+3,c); R(fx-2,fy+3,fx+5,fy+3,(206,210,224) if far else (245,245,250)); d.point((fx+3,fy+1),(255,255,255))
    def arm(sw,far):
        c=C[1] if far else C[3]; k=SKIN[1] if far else SKIN[2]; x=20; y=31+bob
        if frame==5: sw=sw if far else 6
        d.line([(x,y),(x+sw//2,y+4)],fill=c,width=4); d.line([(x+sw//2,y+4),(x+sw,y+8)],fill=k,width=3); R(x+sw-1,y+7,x+sw+1,y+9,k)
    arm(-swing,True); leg(*legs[0],True); leg(*legs[1],False)
    y=29+bob; d.rounded_rectangle((15,y,25,41+bob),radius=3,fill=C[2]); R(15,y+2,16,40+bob,C[1]); R(15,41+bob,25,41+bob,JEANS[1])
    # head
    h=bob; d.rounded_rectangle((12,10+h,29,29+h),radius=6,fill=SKIN[2]); R(30,21+h,30,23+h,SKIN[2]); d.line((16,29+h,26,29+h),fill=SKIN[1])
    if not s.get('scarf'): R(17,29+h,24,30+h,SKIN[1]); R(17,31+h,24,31+h,C[3])
    if s.get('scarf'): R(15,29+h,26,32+h,RED[1]); R(16,29+h,26,30+h,RED[2])
    t=-3 if frame in(1,3,5) else 0
    if s.get('scarf'): d.polygon([(15,30+h),(16,33+h),(9+t//2,36+h+t),(7+t//2,33+h+t)],fill=RED[1]); d.line((8+t//2,34+h+t,9+t//2,36+h+t),fill=FUR[1])
    m=lambda p:[(x,y+h) for x,y in p] # swept back, forehead and ear clear, longer at the nape
    d.polygon(m([(29,14),(30,11),(28,7),(23,5),(18,6),(14,9),(12,12),(11,17),(12,22),(14,25),(15,24),(16,20),(16,18),(20,17),(21,14),(25,13)]),fill=H[1])
    d.line(m([(28,11),(25,8),(20,8),(15,12)]),fill=H[2]); d.line(m([(26,11),(21,10),(17,13)]),fill=H[3]); d.line(m([(19,13),(18,16)]),fill=H[3]); d.line(m([(13,15),(13,21)]),fill=H[2]); d.line(m([(15,14),(15,19)]),fill=H[3])
    R(17,20+h,18,23+h,SKIN[1]); d.point((17,21+h),SKIN[0])
    R(25,19+h,26,22+h,OUT); d.point((25,19+h),(255,255,255)); d.rounded_rectangle((22,17+h,29,24+h),radius=3,outline=(18,16,22)); R(18,20+h,22,20+h,GOLD[0]); R(24,15+h,27,15+h,H[0])
    R(24,25+h,25,25+h,(244,150,134))
    if frame==5: R(26,26+h,28,27+h,(130,30,44))
    else: R(26,27+h,28,27+h,(176,84,80)); d.point((29,26+h),(176,84,80))
    arm(swing,False)
    return outline(im)

# =========================== the MiniToo ===========================
BG=[(120,104,90),(176,160,142),(212,198,180),(236,226,210)]; ORG=[(150,40,22),(226,74,44),(250,130,92)]; KEY=[(150,148,134),(188,186,170)]
def minitoo():
    """64x84. The screen hole is x 11-52, y 11-41; the game draws into it."""
    im=Image.new('RGBA',(64,84)); d=ImageDraw.Draw(im); R=lambda x0,y0,x1,y1,c:d.rectangle((x0,y0,x1,y1),fill=c)
    d.rounded_rectangle((2,2,61,53),radius=2,fill=BG[2]); R(2,2,61,6,BG[3]); R(2,7,61,7,BG[1]); R(2,8,3,53,BG[3]); R(60,8,61,53,BG[1])
    d.rounded_rectangle((8,9,55,44),radius=2,fill=BG[1]); R(9,44,55,44,BG[3]); d.rounded_rectangle((10,10,53,42),radius=1,fill=(10,10,16))
    R(3,47,60,47,BG[1]); R(9,49,25,51,(92,90,96)); 
    for x in range(11,24,2): d.point((x,50),(220,216,206))
    R(38,47,54,53,ORG[1]); R(38,47,54,47,ORG[2]); R(38,53,54,53,ORG[0]); 
    for x in range(41,52,2): R(x,49,x,51,ORG[0])
    R(6,54,57,57,BG[1]); R(6,54,57,54,BG[0])
    d.polygon([(4,58),(59,58),(61,74),(61,81),(2,81),(2,74)],fill=BG[2]); R(2,75,61,75,BG[1]); R(2,81,61,81,BG[0]); R(5,58,58,58,BG[3])
    for r in range(2):
        for c in range(3):
            x=7+c*11-r; y=61+r*6; col=(ORG[2],ORG[1]) if r+c==0 else (KEY[1],KEY[0]); R(x,y,x+8,y+4,col[0]); R(x,y+4,x+8,y+4,col[1])
    d.ellipse((42,60,56,73),fill=BG[1]); d.ellipse((44,60,54,69),fill=ORG[1]); d.arc((45,61,53,68),180,300,fill=ORG[2]); R(47,69,51,70,ORG[0])
    for x in range(12,52,2): d.point((x,78),(110,104,104))
    return outline(im)
def minitoo_pack():
    """18x22, worn on the back. Screen hole x 4-13, y 4-10."""
    im=Image.new('RGBA',(18,22)); d=ImageDraw.Draw(im); R=lambda x0,y0,x1,y1,c:d.rectangle((x0,y0,x1,y1),fill=c)
    R(1,1,16,13,BG[2]); R(1,1,16,2,BG[3]); R(16,3,16,13,BG[1]); R(3,3,14,11,(10,10,16)); R(10,12,14,13,ORG[1]); R(2,14,15,14,BG[1]); R(1,15,16,20,BG[2]); R(1,20,16,20,BG[1])
    for x in(3,6,9): R(x,16,x+1,17,KEY[0]); 
    R(3,16,4,17,ORG[1]); R(12,16,14,18,ORG[1]); d.point((12,16),ORG[2])
    return outline(im)

def main():
    S={}
    for n,s in CAST.items():
        S[n+'_bust']=bust(s); S[n+'_blink']=bust(s,'blink'); S[n+'_happy']=bust(s,'happy','open')
        S[n+'_idle']=front(s); S[n+'_idle2']=front(s,'idle','blink'); S[n+'_cheer']=front(s,'cheer','happy','open'); S[n+'_shrug']=front(s,'shrug')
    v=CAST['victor']
    S['victor_love']=bust(v,'heart','open'); S['victor_heart']=front(v,'cheer','heart','open'); S['victor_heart2']=front(v,'idle','heart','open')
    for i in range(6): S['victor_side%d'%i]=side(v,i)
    S['minitoo']=minitoo(); S['pack']=minitoo_pack()
    W=1024; x=y=rowh=0; pos={}
    for n,im in sorted(S.items(),key=lambda t:(-t[1].height,t[0])):
        if x+im.width>W: x=0; y+=rowh+1; rowh=0
        pos[n]=(x,y,im.width,im.height); x+=im.width+1; rowh=max(rowh,im.height)
    sheet=Image.new('RGBA',(W,y+rowh))
    for n,(x,y,w,h) in pos.items(): sheet.paste(S[n],(x,y))
    sheet.save(os.path.join(HERE,'..','sprites.png'),optimize=True)
    with open(os.path.join(HERE,'..','sprites.js'),'w') as f:
        f.write('// made by art/make_sprites.py\nwindow.ATLAS={\n'+',\n'.join('%s:[%d,%d,%d,%d]'%((n,)+p) for n,p in pos.items())+'\n};\n')
    return S
if __name__=='__main__':
    import sys
    S=main()
    if len(sys.argv)>1: # contact sheet for checking
        a=Image.new('RGBA',(128*8,112*2+52*4),(120,160,210,255))
        for i,n in enumerate(CAST):
            a.alpha_composite(S[n+'_bust'],(i*128,0)); a.alpha_composite(S[n+'_happy'],(i*128,112))
            for j,k in enumerate(('_idle','_cheer','_shrug')): a.alpha_composite(S[n+k],(i*128+j*42,226))
        for i in range(6): a.alpha_composite(S['victor_side%d'%i],(i*42,282))
        a.alpha_composite(S['victor_heart'],(260,282)); a.alpha_composite(S['minitoo'],(320,282)); a.alpha_composite(S['pack'],(400,290)); a.alpha_composite(S['victor_love'],(440,282))
        a.resize((a.width*2,a.height*2),0).convert('RGB').save(sys.argv[1])
