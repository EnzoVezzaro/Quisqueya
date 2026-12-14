"""Draw the original 64px museum tiles. Run at repository root with Pillow.
No photographs, fonts or external assets are embedded in the sprites.
IDs correspond to src/museo.js.
"""
from PIL import Image, ImageDraw, ImageFilter
import math, random
atlas=Image.new("RGBA",(640,384))
ink="#20162c"; deep="#483143"; edge="#955536"; mid="#d29558"; pale="#ffdd92"; sun="#fff7d3"
red="#b03532"; light="#ff7650"; sea="#358690"; aqua="#91efd8"; navy="#153255"; silver="#a6b8c4"
def box(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),c)
def line(seq,c,w=1):d.line(seq,c,w)
def poly(seq,c):d.polygon(seq,c)
def oval(x,y,a,b,c):d.ellipse((x-a,y-b,x+a,y+b),c)
def disk(x,y,r,c):oval(x,y,r,r,c)
def star(x,y,r,c):
 line([x-r,y,x+r,y],c);line([x,y-r,x,y+r],c)
def label(x,y,s,c,z=1):
 digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717','11244','44447','75222','57775','24725','75755','74717','65556']
 for k in s:
  for j,v in enumerate(digits['0123456789/LTMKASD'.index(k)]):
   for i in range(3):
    if int(v)&(4>>i):box(x+i*z,y+j*z,z,z,c)
  x+=4*z
def coat(x,y):
 box(x-6,y-4,13,8,navy);poly([x-6,y+3,x,y+8,x+6,y+3],red)
 box(x-6,y+1,6,3,red);box(x+1,y-4,6,4,red)
 box(x-6,y-1,13,2,sun);box(x-1,y-4,2,10,sun)
 for i in (-1,1):
  line([x+i*9,y-2,x+i*8,y+4,x+i*3,y+8],sea,2)
 box(x-7,y-7,15,2,navy)
def stone(k):
 shade,base,lit=('#36343f','#737367','#c8bb8b') if k!=2 else ('#643d30','#c68b52','#ffda95')
 if k==1:
  for r,col in [(26,deep),(24,'#8b9092'),(21,'#454353'),(18,ink),(16,(0,0,0,0))]:oval(32,32,r,r-2,col)
  for i in range(15):disk(32+round(math.cos(i*.42)*21),32+round(math.sin(i*.42)*19),1,shade)
  line([11,24,17,16,26,11,37,10],silver,2)
 if k==0:
  poly([19,52,24,30,33,6,42,5,49,13,32,50,22,58],shade)
  poly([19,52,31,12,38,5,45,8,40,24,26,53,22,57],base)
  line([20,51,32,13,37,6],lit,2);line([22,55,28,48,35,29],shade,2)
  oval(38,17,8,11,lit);oval(38,18,7,9,base)
  for x in (34,41):disk(x,16,2,ink)
  line([38,15,36,21,40,21],lit,2);box(34,23,6,2,shade)
 if k==2:
  poly([8,21,13,12,27,6,43,11,52,25,55,46,50,58,19,33],shade)
  poly([11,20,18,11,28,8,42,14,51,27,53,42,48,51,21,31],edge)
  line([13,19,22,11,29,10,41,14,49,26,53,40],mid,2)
  for x,y in [(23,24),(41,19),(47,36)]:
   disk(x,y,4,mid);disk(x,y,3,shade);star(x,y,1,lit)
  oval(33,29,7,5,mid);oval(33,29,5,3,shade);line([28,27,35,30],lit)
  line([24,32,39,41,52,42],mid,2);line([39,45,51,46],lit)
 if k==3:
  poly([10,51,24,15,30,6,35,9,45,27,53,56],shade)
  poly([12,49,29,8,34,10,39,22,50,54],edge)
  poly([19,35,30,9,35,15,42,25,35,30],mid)
  line([21,40,30,35,45,34,48,41,36,39,21,46],pale,2)
  for xx in (28,38):oval(xx,24,4,2,shade)
  line([33,23,31,29,35,29],pale,2);box(30,31,8,2,deep)
  line([24,20,31,10,34,15],pale)
 if k==4:
  poly([5,21,46,16,55,11,59,19,57,37,40,53,22,53],deep)
  poly([7,22,48,17,56,12,57,32,40,50,24,50],edge)
  poly([9,21,44,17,54,13,56,29,41,35,23,31],mid)
  line([11,20,28,20,46,16,53,13,56,19],pale,2)
  line([10,21,26,32,41,35,56,31],deep,4)
  for yy in range(2):line([11,20+yy*3,26,31+yy*3,41,34+yy*3,55,31+yy*3],mid)
  for x in range(27,40,3):box(x,32+(x-27)//4,1,4,pale)
  oval(11,20,7,5,mid);line([5,17,12,17,16,20],pale,2);disk(11,20,2,ink);box(6,23,7,1,deep)
 if k==5:
  poly([7,49,10,25,22,8,42,8,54,25,57,49,45,56,18,56],edge)
  poly([8,47,12,24,23,9,41,9,52,24,56,47,44,54,19,54],lit)
  for side in (-1,1):
   x=32+side*8
   oval(x,24,7,6,mid);oval(x,24,4,4,shade)
   disk(32+side*13,16,3,mid);disk(32+side*13,16,1,deep)
   line([32+side*20,23,x,31,32,31],edge)
   line([32+side*22,39,x,38,x,44,32+side*18,51],mid,2)
  box(23,33,19,5,edge)
  for x in range(24,41,3):box(x,34,2,3,lit)
  line([32,9,32,31],mid);line([32,38,32,53],mid)
 if k==30:
  for x in [26,36]:oval(x,46,5,11,base);oval(x,51,4,4,lit)
  oval(31,34,12,12,lit);oval(32,35,7,10,base);disk(31,35,2,deep)
  oval(31,16,14,12,lit);oval(32,18,11,10,base)
  for x in (19,43):disk(x,20,4,lit);disk(x,20,2,shade)
  for x in (26,36):oval(x,16,3,2,deep)
  box(30,16,3,6,lit);box(27,23,8,2,shade)
def coin(k):
 bronze=k in (8,13,16)
 a,b,c,e=(deep,edge,mid,pale) if bronze else ('#393249','#63647b','#a9aeb3','#fff0c8')
 for y,r,col in [(34,26,a),(32,26,b),(30,26,e),(30,24,c),(30,21,a),(31,20,b),(32,19,c)]:disk(32,y,r,col)
 for i in range(32):
  x=round(32+23*math.cos(i*.19635));y=round(30+23*math.sin(i*.19635));box(x,y,2,2,b)
 if k in (8,13,16):
  if k==8:
   poly([19,21,23,29,40,29,45,20,36,24,32,18,27,24],a)
   for x in (22,39):box(x,31,4,11,a);box(x,31,1,11,e)
   disk(29,35,4,a);disk(29,35,2,c);line([31,37,38,44],a,2);box(34,42,2,3,a)
  elif k==13:
   label(28,15,'SD',a);label(21,24,'1/4',a,2);line([21,21,42,21],a)
   for x in (17,44):line([x,22,x+1,35,30,45],b,2)
  else:label(29,14,'1',a,2);box(19,25,27,2,a);label(29,29,'4',a,2);label(25,41,'1844',a)
 elif k==47:
  coat(32,29);label(25,41,'1963',a)
 else:
  shape=[24,42,28,36,24,35,22,30,19,29,23,24,25,18,31,15,40,17,44,24,39,32,38,36,44,41]
  poly(shape,a);poly([v-1 for v in shape],e)
  oval(35,22,8,7,b);oval(39,28,5,6,b);box(24,24,4,1,a)
  if k==15:line([23,20,28,15,41,17,45,23],a,3);box(24,38,17,3,b)
  if k==46:poly([30,21,36,12,46,16,49,25,37,18],b)
  if k==50:poly([20,21,27,14,41,15,46,23],a);line([18,22,43,22],b,3)
  label(25,43,{15:'1830',46:'1952',50:'1992'}[k],a)
def mapart(k):
 water,land={7:('#93afb1','#ecc783'),10:('#ffdc96','#b6844a'),11:('#99c4bc','#81a968'),32:('#5397ad','#f9d485'),33:('#408888','#92ac54'),36:('#dab877','#fad886')}[k]
 box(3,11,58,43,edge);box(4,10,56,41,pale);box(6,12,52,37,deep);box(7,13,50,35,water)
 for i in range(13,48,7):line([7,i,56,i],'#ae9e74')
 for i in range(10,57,8):line([i,13,i,47],'#ae9e74')
 if k in (7,32):
  if k==7:
   box(7,13,50,35,edge)
   poly([7,20,13,14,23,15,32,20,45,14,54,16,56,22,51,35,38,46,26,46,12,34],water)
   for xx in (27,37):disk(xx,15,4,deep);disk(xx,15,3,land)
   for xx in (7,50):box(xx,39,7,9,pale);box(xx+1,40,5,7,mid)
   poly([12,22,19,18,17,25,23,31,21,39,19,33,15,28],land)
   poly([24,26,33,22,49,18,53,25,46,31,41,29,40,35,37,29,32,44,28,34,23,32],land)
   label(25,42,'1507',deep)
  else:
   poly([7,17,23,15,18,21,12,24,21,29,18,42,15,39,14,30,7,26],land)
   poly([25,23,29,18,47,17,54,23,50,31,45,27,43,33,37,27,34,37,30,42,28,33,23,30],land)
   for xx in (9,20,48):
    box(xx,34,8,11,edge);box(xx+1,35,6,9,pale)
    for j in range(36,44,2):box(xx+2,j,4,1,mid)
   box(22,12,21,6,red);label(25,12,'1516',sun);star(37,40,4,pale)
 elif k==33:
  poly([7,13,56,13,56,23,45,25,32,39,20,37,7,30],land)
  for x in range(12,45,6):
   for y in range(18,31,5):box(x,y,4,3,pale);box(x,y,4,1,red)
  box(7,33,18,12,red);box(8,34,16,10,pale)
  for y in range(35,44,3):box(10,y,11,1,edge)
  poly([37,40,52,40,49,44,40,44],deep);box(44,29,1,12,ink);poly([43,30,37,38,43,38],sun)
 else:
  island=[9,27,20,21,33,22,43,26,53,26,55,31,49,30,39,36,36,33,31,40,28,34,23,29,16,31,9,30,17,28]
  if k==10:island=[v//2+(29 if i%2==0 else 16) for i,v in enumerate(island)];poly([7,21,22,23,32,33,26,33,19,27,12,25],land)
  poly([v+1 for v in island],deep);poly(island,land)
  for i in range(6):disk((33 if k==10 else 20)+i*3,(32 if k==10 else 25)+i%3,1,edge)
  star(14,41,5,deep);star(14,41,3,sun);box(36,14,19,6,red if k==10 else pale);box(39,16,13,2,deep)
  if k==11:box(41,37,14,9,navy);box(42,38,12,7,pale);box(45,40,6,3,red)
  if k==36:box(11,14,15,5,pale);label(11,14,'1758',deep)
 line([5,12,5,50,59,50],sun)
 for x in (23,42):
  for y in range(12,49):
   box(x,y,1,1,tuple(v*4//5 for v in im.getpixel((x,y))[:3]))
def paper(k):
 book=k in (9,29,31,35,37,41,43,45)
 cover={9:edge,29:sea,31:'#9b2e31',35:'#75463b',37:navy,41:'#22595a',43:'#2c4539',45:'#644065'}.get(k)
 x=11+(k%3);y=5;w=64-2*x
 if book:
  box(x-3,6,w+5,54,deep);box(x,53,w+1,5,pale);box(x,55,w,1,edge)
  box(x-3,4,w+5,50,cover);box(x,4,3,50,deep);box(x+3,4,1,50,mid)
  for a in (9,13,43,47):box(x-3,a,6,2,pale)
  box(x+6,7,w-7,44,mid);box(x+7,8,w-9,42,cover)
  if k in (31,41,43,45):
   label(26,14,{31:'1502',41:'1844',43:'1873',45:'1929'}[k],pale)
   if k==41:coat(34,30)
   if k==31:
    poly([22,25,27,29,34,21,41,29,46,25,42,34,26,34],pale);box(26,36,17,2,mid)
   if k==43:
    line([26,39,30,36,32,26,29,22],mid,2)
    for b in range(21,42,4):line([31,25,b,21+abs(b-30)//3,b,29],pale)
   if k==45:
    line([38,21,31,26,36,31,30,35,34,42],sun,2);box(22,24,6,6,red);box(39,34,5,5,navy)
   box(24,44,20,1,pale);return
  if k==29:
   label(26,13,'2026',sun)
   for i in range(4):box(23+i*6,38-i*5,4,6+i*5,[aqua,pale,light,sun][i])
   return
  x+=5;w-=5;y=9
 else:
  box(x+2,y+2,w,53,edge);box(x,y,w,52,mid)
  if k in (17,23,39,44):box(x-3,9,w,50,edge);box(x-2,10,w,48,pale)
 h=42 if book else 51
 paper='#f6ebc8' if k in (18,20,21,23,25,40,44,48,49) else '#f3cd87'
 box(x,y,w,h,paper);box(x,y,2,h,sun);box(x+w-2,y,2,h,mid)
 box(x+3,y+2,w-6,1,edge)
 if k==35:
  for i in range(7):box(x+3,y+3+i*5,2,3,deep);box(x+w-6,y+3+i*5,2,3,deep)
  oval(34,25,10,11,deep);oval(34,25,9,10,pale)
  for j in range(20,31,3):box(27,j,14,1,deep)
  poly([21,41,44,41,40,46,26,46],deep);box(32,34,1,8,ink);return
 if k in (21,25,49):
  coat(32,y+10);top=y+20
 elif k==12:
  box(x+3,10,w-6,10,deep);label(17,10,'1793',pale,2)
  for i,color in enumerate((navy,sun,red)):box(17+i*10,22,10,3,color)
  top=28
 elif k==38:
  poly([21,12,27,15,32,9,37,15,43,12,40,20,24,20],edge)
  box(24,18,17,2,mid);label(25,22,'1813',deep);top=29
 elif k in (18,20,23,48):
  band={18:navy,20:sea,23:red,48:deep}[k]
  box(x+2,8,w-4,9,band);label(24,10,str({18:1907,20:1924,23:1965,48:1965}[k]),sun)
  top=20
 else:
  top=y+6
  if k in (14,17,37,40,44):label(x+4,top,str({14:1821,17:1863,37:1801,40:1835,44:1924}[k]),deep);top+=7
 box(x+5,top,w-10,3,deep);box(x+9,top+5,w-18,1,edge)
 for a in range(top+10,y+h-6,3):
  for b in range(x+4,x+w-6,4):
   if k==49 and b%3==0:continue
   if k in (23,38) and abs(b-32)<3:continue
   if k in (9,34,39,42):line([b,a,b+2,a-2,b+3,a],edge)
   else:box(b,a,r.randint(2,4),1,r.choice([deep,edge]))
 if k==6:
  box(x+2,9,w-4,42,paper)
  for j in range(11,44,2):box(17 if j<21 or j>26 else 24,j,29 if j<21 or j>26 else 22,1,r.choice([edge,deep]))
  disk(20,24,3,deep);disk(20,24,2,pale);box(21,22,3,4,paper)
 if k in (9,18,20,34,39,42,48):
  seal=red if k in (9,34,42) else sea if k in (18,20,48) else edge
  xx=x+9 if k in (20,39,42) else x+w-9
  poly([xx-5,45,xx+6,45,xx+8,60,xx+1,56,xx-7,59],seal);disk(xx,45,8,deep);disk(xx,44,7,seal);disk(xx,44,4,pale);disk(xx,44,3,seal);star(xx,44,2,sun)
 if k in (17,23,44,48):line([19,51,25,46,22,52,35,47,30,51,42,49],navy,2)
 if k==49:
  for xx in [25,37]:box(xx,33,1,20,navy)
 if k in (21,25):
  box(14,41,36,14,navy if k==21 else red)
  label(16,43,'4242' if k==21 else '16',sun,2)
  if k==25:box(31,47,3,2,pale);label(35,43,'94',sun,2)
 if k in (34,39,42):
  line([x+2,21,32,37,x+w-2,21],mid,2)
  box(17,9,30,9,{34:edge,39:deep,42:navy}[k]);label(25,11,str({34:1606,39:1821,42:1864}[k]),pale)
 if k in (14,17,40,44):
  box(x-2,7,5,48,{14:red,17:navy,40:deep,44:sea}[k])
  for yy in [10,49]:box(x-2,yy,5,2,pale)
 if k==12:box(16,46,31,2,red)
def other(k):
 if k==19:
  oval(32,40,28,10,edge);oval(32,38,28,9,pale);oval(32,38,23,7,mid)
  poly([12,36,17,16,22,13,32,16,41,13,46,16,51,36,39,40,24,40],mid)
  poly([14,34,18,17,22,15,31,19,42,15,46,25,44,32],pale)
  line([18,23,22,18,30,21,39,18],sun,2)
  poly([13,28,30,32,49,28,51,36,33,40,13,36],ink);box(35,31,9,7,deep)
  line([6,37,13,42,24,44,35,44],sun,2)
 if k==22:
  for x in (17,44):
   line([x,6,x+3,49],deep,6);line([x-1,6,x+2,49],mid,2);disk(x,7,4,edge)
   line([x-10,49,x+1,55,x+10,54,x+15,50],edge,4)
  box(17,9,29,11,edge);oval(31,15,7,4,deep);poly([31,18,26,11,36,11],pale)
  for x in range(22,44,5):box(x,20,2,14,edge)
  poly([18,32,45,32,54,43,12,43],mid);box(12,41,42,4,deep)
  for x in (12,51):box(x,27,3,14,edge);box(x-2,26,7,3,mid)
 if k in (24,51):
  disk(41,32,20,ink)
  for rr in (10,14,18):d.arc((41-rr,32-rr,41+rr,32+rr),290,410,deep,2)
  disk(41,32,7,pale);disk(41,32,2,ink)
  box(3,11,42,43,deep);box(3,10,42,42,'#617899' if k==24 else '#9d242d')
  label(7,14,'1976' if k==24 else '2008',sun);box(7,21,34,1,pale)
  if k==24:
   box(6,24,19,27,navy);oval(14,36,7,9,deep);box(7,29,15,3,silver);box(6,32,19,2,ink);box(14,41,5,1,pale)
   for i in range(4):box(28,26+i*3,12,1,silver)
  else:
   box(6,25,36,25,ink)
   for x in range(14,35,3):line([x,27,x+3,48],light,2)
   box(8,28,5,20,pale);box(38,28,3,20,pale)
 if k==26:
  box(6,15,52,35,deep);box(9,18,46,28,red)
  for x in range(16,49,4):
   box(x,17,2,30,ink);box(x+2,16,1,32,light)
   box(x,17,3,2,pale);box(x,46,3,1,mid)
  for x in (4,47):
   box(x,11,13,42,edge);box(x+1,12,10,39,pale);box(x+2,14,9,35,mid)
   for y in range(17,48,4):
    for j in (3,7):disk(x+j,y,1,ink);box(x+j-1,y-1,1,1,sun)
 if k==27:
  box(11,11,42,42,edge);box(13,13,38,38,red)
  for x in range(14,48,8):
   line([x,17,x+4,46,x+8,17],sun,2);box(x,29,6,7,deep)
  for y in (13,49):oval(32,y,22,7,deep);oval(32,y-2,22,6,pale)
  oval(32,48,18,4,mid)
  line([50,43,9,58],ink,5);line([50,42,9,57],mid,3)
 if k==52:
  oval(47,31,11,17,silver);oval(47,31,8,13,ink);box(14,10,31,44,'#8394a3');box(18,10,9,44,'#c4d7db');box(39,10,6,44,'#465474')
  for x in range(16,43,4):
   for y in range(15,52,4):box(x,y,2,2,navy);box(x,y,2,1,sun)
  for y in (10,53):oval(29,y,15,4,silver)
  oval(29,10,13,3,deep);line([6,53,40,23],deep,5);line([6,52,38,24],mid,3)
  for j in range(5):line([30,34,43+j,17+j*2],silver)
 if k==28:
  box(11,5,42,55,mid);box(10,4,42,54,navy);box(13,5,1,52,ink)
  for y in [10,13,43]:box(20,y,24,1,pale)
  coat(32,28);box(26,48,12,6,pale);box(27,49,10,4,navy);disk(32,51,1,pale)
 if k in (53,54):
  box(3,14,58,36,navy);box(4,15,56,34,'#c99ac9' if k==53 else '#a4cadb');box(6,17,52,30,'#ebcedf' if k==53 else '#dce8d7')
  if k==53:
   box(8,18,7,28,'#ab82b6');box(21,29,26,11,deep)
   for x in (19,29,39):box(x,23,7,17,navy);oval(x+3,32,2,5,silver);box(x,22,8,2,deep)
   poly([16,26,32,18,49,26],deep);label(44,35,'50',navy,2);label(8,19,'50',sun)
  else:
   oval(17,28,5,6,sea);oval(17,39,9,4,sea)
   for y in [21,26,31,36]:box(29,y,21,2,navy)
   box(27,42,28,2,red);box(47,35,8,6,mid)
for k in range(55):
 r=random.Random(k);im=Image.new('RGBA',(64,64));d=ImageDraw.Draw(im)
 if k<=5 or k==30:stone(k)
 elif k in [8,13,15,16,46,47,50]:coin(k)
 elif k in [7,10,11,32,33,36]:mapart(k)
 elif k in [19,22,24,26,27,28,51,52,53,54]:other(k)
 else:paper(k)
 mask=im.getchannel('A').filter(ImageFilter.MaxFilter(5))
 out=Image.new('RGBA',im.size,ink);out.putalpha(mask);out.alpha_composite(im)
 atlas.alpha_composite(out,(64*(k%10),64*(k//10)))
atlas.save('public/assets/museo.png',optimize=True)
