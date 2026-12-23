"""Build the Zürich disk from LV95 AV ground cover tiles downloaded by fetch.py."""
from pathlib import Path
import math, json, gzip, struct, random
import shapely as shp
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter,maximum_filter
from mapbox_earcut import triangulate_float64
random.seed(31)
R=6900
X,Y=2684150,1250000
S=3072
out=Path('output')
out.mkdir(exist_ok=True)
land=Image.new('L',(S,S),105)
draw=ImageDraw.Draw(land)
codes={'fliessendes Gewässer':28,'stehendes Gewässer':28,'Trottoir':165,'Strasse, Weg':185,'Bahngebiet':81,'Gartenanlage':116,'geschlossener Wald':75,'humusierte Fläche':128,'Gebäude':48,'bestockte Fläche':84,'Acker, Wiese, Weide':121}
seen=set()
blocks=[]
for tile in sorted(Path('.').glob('26*.json')):
 data=json.loads(tile.read_bytes())
 assert len(data['features'])==data['numberMatched']
 for f in data['features']:
    p=f['properties']
    if p['objectid'] in seen:continue
    seen.add(p['objectid'])
    art=p['art']
    if art not in codes:continue
    g=f['geometry']
    for poly in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        for i,ring in enumerate(poly):
            if not i:draw.polygon([((x-X+R)*S/(2*R),(Y-y+R)*S/(2*R)) for x,y in ring],fill=codes[art])
        if art!='Gebäude':continue
        shape=shp.Polygon(poly[0])
        if shape.area<76:continue
        x,y=shape.centroid.coords[0]
        if math.hypot(x-X,y-Y)>R-12:continue
        coords=np.array(shape.simplify(2.6).exterior.coords[:-1])-np.array([X,Y])
        if len(coords)<3:continue
        coords[:,1]*=-1
        roof=triangulate_float64(coords,np.array([len(coords)],dtype='uint32'))
        h=min(57,int(5+math.sqrt(shape.area)*random.uniform(.26,.65)))
        blocks.append((int(y),h,coords.round().astype(int).tolist(),roof))
print(len(blocks),flush=True)
with gzip.open(out/'city.bin.gz','wb',compresslevel=6) as f:
 for _,h,coords,roof in sorted(blocks,key=lambda b:b[0]):
    # Six bytes per vertex. Horizontal metres relative to the centre, height and luminance.
    light=random.randrange(206,255)
    for i in roof:f.write(struct.pack('<hhBB',*coords[i],h,light))
    for (x,y),(u,v) in zip(coords,coords[1:]+coords[:1]):
        d=math.hypot(u-x,v-y) or 1
        shade=int(128+53*((x-u)*.6+(y-v)*.8)/d)
        for a,b,z in [(x,y,0),(x,y,h),(u,v,h),(u,v,h),(u,v,0),(x,y,0)]:
            f.write(struct.pack('<hhBB',a,b,z,shade))
a=np.array(land)
water=a==28
shadow=gaussian_filter((a==48).astype(float),2)
luma=a*(1-.65*np.roll(shadow,(3,1),axis=(0,1)))
luma[water]=np.where(maximum_filter(~water,3)[water],174,37)
Image.fromarray(luma.astype('uint8')).save(out/'ground.webp',quality=84)
