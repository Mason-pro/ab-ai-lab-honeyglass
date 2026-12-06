"""Run in the Honeyglass .blend: blender -b source.blend --python export-rig.py -- public/assets/ocean-rig.json"""
import bpy,json,sys,math
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
s=bpy.context.scene
cam=s.camera
def arr(v):
 # Blender Z up → Three Y up, positive Blender Y goes toward the horizon
 return [round(v.x,6),round(v.z,6),round(-v.y,6)]
pos=cam.location
target=pos+cam.rotation_euler.to_matrix()@Vector((0,0,-31))
shore=bpy.data.objects.get("Honeyglass shore")
cols=170
projected=[]
# The outer, slightly submerged lip is row 0. Use row 5 to follow the visible edge of the glass.
for v in list(shore.data.vertices)[5*cols:6*cols]:
 p=world_to_camera_view(s,cam,shore.matrix_world@v.co)
 if p.z>0: projected.append([round(p.x,6),round(1-p.y,6)])
projected.sort()
def sample(x):
 for (ax,ay),(bx,by) in zip(projected,projected[1:]):
  if ax<=x<=bx: return ay+(by-ay)*(x-ax)/(bx-ax)
 return min(projected,key=lambda p:abs(p[0]-x))[1]
out={"camera":{"position":arr(pos),"target":arr(target),"fov":round(math.degrees(2*math.atan(cam.data.sensor_width/(2*cam.data.lens*(s.render.resolution_x/s.render.resolution_y)))),6),"lens":cam.data.lens,"sensorWidth":cam.data.sensor_width,"aspect":s.render.resolution_x/s.render.resolution_y},"shore":[round(sample(i/48),5) for i in range(49)]}
with open(sys.argv[sys.argv.index('--')+1],'w') as f:json.dump(out,f,separators=(',',':'))
