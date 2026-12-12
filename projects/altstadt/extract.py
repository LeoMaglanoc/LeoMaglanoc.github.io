"""Convert an OSM XML extract into game coordinates. © OpenStreetMap contributors, ODbL 1.0."""
import sys,json
from shapely import Point, constrained_delaunay_triangles
import xml.etree.ElementTree as ET
root=ET.parse(sys.argv[1])
nd={n.get('id'):(round((float(n.get('lon'))-11.57549)*74430,1),round((48.13716-float(n.get('lat')))*111200,1)) for n in root.findall('node')}
def tags(w):return {t.get('k'):t.get('v') for t in w.findall('tag')}
ways={w.get('id'):([nd[n.get('ref')] for n in w.findall('nd')],tags(w)) for w in root.findall('way')}
from shapely.geometry import Polygon,LineString
buildings=[]
roads=[]
for r in root.findall('relation'):
 t=tags(r)
 if t.get('building'):
  for m in r.findall('member'):
   if m.get('role')=='outer' and m.get('ref') in ways:ways[m.get('ref')][1].update(t)
for i,(p,t) in ways.items():
 if t.get('building') and t['building'] not in ['bridge','elevator','construction'] and t.get('location')!='underground' and len(p)>3 and p[0]==p[-1]:
  poly=Polygon(p).buffer(0).simplify(.55)
  if poly.area<10 or poly.geom_type!='Polygon':continue
  h=float(t.get('height',0) or 0) or float(t.get('building:levels',0) or 0)*3.5
  if not poly.intersects(Polygon([(-355,-260),(360,-260),(360,270),(-355,270)])): continue
  # Triangulate a sloped perimeter around a flat roof deck.
  inner=poly.buffer(-min(4,poly.minimum_rotated_rectangle.length/18),join_style=2)
  tris=[]
  for part in (poly.difference(inner),inner):
   for tri in constrained_delaunay_triangles(part).geoms:
    for x,z in list(tri.exterior.coords)[:3]:
     tris.extend([round(x,2),round(z,2),round(poly.boundary.distance(Point(x,z)),1)])
  buildings.append([int(i),round(h,1),list(poly.exterior.coords)[:-1],tris])
 if t.get('highway') in ('pedestrian','residential','service') and t.get('area')!='yes' and not t.get('tunnel') and t.get('layer','0')=='0':
  roads.append([t['highway'],t.get('name',''),list(LineString(p).simplify(.6).coords)])
trees=[nd[n.get('id')] for n in root.findall('node') if tags(n).get('natural')=='tree']
json.dump(dict(buildings=buildings,roads=roads,trees=trees),open('munich.json','w'),separators=(',',':'))
