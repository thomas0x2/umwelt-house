import concurrent.futures, subprocess,json,pathlib
def get(t):
 x,y=t
 f=pathlib.Path(f'{x}-{y}.json')
 if not f.exists():
  subprocess.run(['curl','-fsSL','--compressed','--retry','3','--max-time','110','https://maps.zh.ch/wfs/OGDZHWFS?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ms:ogd-0401_arv_basis_avzh_bodenbedeckung_f&SRSNAME=EPSG:2056&OUTPUTFORMAT=geojson&BBOX='+f'{x},{y},{x+2000},{y+2000},EPSG:2056','-o',str(f)])
 a=json.loads(f.read_bytes())
 print(f,len(a['features']),a['numberMatched'],flush=True)
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 list(pool.map(get,[(x,y) for x in range(2676000,2692000,2000) for y in range(1243000,1257000,2000) if (x+1000-2684150)**2+(y+1000-1250000)**2<8400**2]))
