"""Extract actual city roof meshes from the central model, plus surveyed floor plans."""
import numpy as np,gzip,base64,struct,json
from pathlib import Path
src=Path(__file__).resolve().parents[2]/'assets/zurich.js'
buf=gzip.decompress(base64.b64decode(src.read_bytes().split(b"'")[1]))
n,m=struct.unpack_from('<II',buf)
v=np.frombuffer(buf,dtype='<i2',offset=8,count=3*n).reshape(3,n).cumsum(axis=1).T/4
v[:,0]-=680
v[:,1]=-v[:,1]-90
ids=np.frombuffer(buf,dtype='<i2',offset=8+6*n,count=m).cumsum()
# Draw ranges match the Zürich centre's indexed triangles in js/zurich.js.
meshes={}
for name,(start,size) in dict(openai=(1455831,210),eth=(1846866,12351),uzh=(1865826,14205),sph=(4107,1692),google=(759717,3309),anthropic=(739020,1710),apple=(1276617,189),cab=(1677621,1422)).items():
 p=v[ids[start:start+size]].copy()
 p[:,:2]-=(p.max(0)+p.min(0))[:2]/2
 p[:,2]-=p[:,2].min()
 meshes[name]=p

# Simplified AV footprints (LV95, relative to 2684000 E, 1247000 N).
# Heights outside the central roof survey are illustrative except Andreasturm.
import mapbox_earcut as ear
def prism(name,xy,levels):
 xy=np.array(xy,dtype=float)
 xy-=(xy.max(0)+xy.min(0))/2
 faces=[]
 for bottom,top,k in levels:
  poly=xy*k
  for i in ear.triangulate_float64(poly,np.array([len(poly)],dtype=np.uint32)):
   faces.append([*poly[i],top])
  for a,b in zip(poly,np.roll(poly,-1,axis=0)):
   for point,z in [(a,bottom),(b,bottom),(b,top),(a,bottom),(b,top),(a,top)]:
    faces.append([*point,z])
 meshes[name]=np.array(faces)
prism('oat',[(-319,-4979),(-312,-4937),(-352,-4924),(-363,-4934),(-327,-4982)],[(0,12,1),(12,44,.81),(44,80,.92)])
prism('rai',[(-725,-4858),(-766,-4835),(-817,-4921),(-776,-4945)],[(0,28,1)])
prism('meta',[(-2189,1196),(-2203,1202),(-2223,1224),(-2239,1214),(-2219,1191),(-2235,1153),(-2213,1142)],[(0,22,1)])
prism('microsoft',[(-1280,2589),(-1279,2608),(-1297,2603),(-1304,2579),(-1310,2581),(-1314,2564),(-1288,2559)],[(0,16,1)])
prism('disney',[(-586,-1352),(-568,-1312),(-577,-1308),(-580,-1314),(-602,-1304),(-617,-1337),(-605,-1343),(-603,-1338),(-591,-1344),(-593,-1349)],[(0,22,1)])
prism('hub',[(-2295,-2113),(-2263,-2091),(-2318,-2007),(-2344,-2026),(-2339,-2034),(-2345,-2038)],[(0,17,1)])
prism('gallery',[(505,-6315),(573,-6290),(577,-6285),(575,-6278),(589,-6271),
                 (578,-6249),(564,-6256),(557,-6243),(571,-6235),(559,-6214),
                 (546,-6221),(538,-6207),(525,-6214),(532,-6228),(525,-6232),
                 (525,-6228),(512,-6232),(492,-6249),(484,-6234),(468,-6244)],[(0,24,1)])
prism('nvidia',[(-1440,-1139),(-1418,-1116),(-1411,-1131),(-1373,-1120),
                (-1414,-1077),(-1482,-1137),(-1472,-1149)],[(0,24,1)])
# Hangar 3 is the middle bay of the row of hangars on the airfield.
prism('ipz',[(6028,-4236),(6078,-4274),(6090,-4257),(6041,-4219)],[(0,10,1)])
# The Circle's adjacent airport wings share a local origin.
wings=[]
for xy,h in [
    ([(895,-9092),(932,-9089),(939,-9069),(949,-9068),(951,-9022),(972,-9020),
      (971,-9004),(1035,-8990),(1037,-9021),(1058,-9013),(1046,-8959),(929,-9007),(902,-9050)],32),
    ([(1001,-9096),(991,-9043),(1003,-9028),(1030,-9023),(1028,-9002),
      (980,-9011),(981,-9027),(959,-9029),(966,-9077),(950,-9079),(949,-9095)],29),
    ([(1008,-9196),(985,-9150),(991,-9105),(934,-9113),(928,-9132),(936,-9132),
      (944,-9158),(946,-9185),(939,-9191),(946,-9190),(947,-9201)],34),
    ([(932,-9205),(940,-9205),(923,-9103),(895,-9105),(904,-9167)],31)
]:
    prism('circle',xy,[(0,h,1)])
    wing=meshes['circle']
    wing[:,:2]+=(np.max(xy,axis=0)+np.min(xy,axis=0))/2-[976,-9082]
    wings.append(wing)
meshes['circle']=np.concatenate(wings)
data={}
for name,p in meshes.items():
 vertices,index=np.unique(np.rint(p*4).astype('<i2'),axis=0,return_inverse=True)
 data[name]=[base64.b64encode(a.tobytes()).decode() for a in (vertices,index.astype('<u2'))]
src.parent.joinpath('from-below/model/landmarks.json').write_text(json.dumps(data))
