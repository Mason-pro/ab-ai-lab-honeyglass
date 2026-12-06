import bpy, math, random, os
from mathutils import Vector
D=os.path.dirname(os.path.abspath(__file__))
random.seed(123)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=26;s.cycles.use_denoising=False
s.render.resolution_x=1440;s.render.resolution_y=810;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.filepath=D+'/lagoon.png'
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.018,.037,.1,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.4
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-11,2.7));c=bpy.context.object;c.name='TV / 16:9';aim(c,(0,20,2.64));c.data.lens=31;c.data.clip_end=900;s.camera=c
def material(name):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;n.nodes.clear();return m,n
def val(n,s,v):
 if hasattr(v,'node'):n.links.new(v,s)
 else:s.default_value=v
def op(n,k,a,b=0):
 x=n.nodes.new('ShaderNodeMath');x.operation=k;val(n,x.inputs[0],a);val(n,x.inputs[1],b);return x.outputs[0]
def vec(n,x,y,z):
 q=n.nodes.new('ShaderNodeCombineXYZ')
 for i,v in enumerate((x,y,z)):val(n,q.inputs[i],v)
 return q.outputs[0]
def sep(n,v):
 q=n.nodes.new('ShaderNodeSeparateXYZ');val(n,q.inputs[0],v);return q.outputs
def ramp(n,v,pts):
 q=n.nodes.new('ShaderNodeValToRGB');val(n,q.inputs[0],v);r=q.color_ramp;r.interpolation='EASE'
 for i,(p,col) in enumerate(pts):
  e=r.elements[i] if i<2 else r.elements.new(p);e.position=p;e.color=(*col,1)
 return q.outputs[0]
def rgb(n,mode,a,b,f=1):
 q=n.nodes.new('ShaderNodeMixRGB');q.blend_type=mode
 for i,v in enumerate((f,a,b)):val(n,q.inputs[i],v)
 return q.outputs[0]
def noise(n,v,scale,detail,rough=.59,dist=0):
 q=n.nodes.new('ShaderNodeTexNoise');val(n,q.inputs['Vector'],v)
 for k,x in [('Scale',scale),('Detail',detail),('Roughness',rough),('Distortion',dist)]:q.inputs[k].default_value=x
 return q.outputs['Fac']
def emission(n,col,strength=1):
 q=n.nodes.new('ShaderNodeEmission');val(n,q.inputs[0],col);val(n,q.inputs[1],strength);out=n.nodes.new('ShaderNodeOutputMaterial');val(n,out.inputs['Surface'],q.outputs[0])
# A camera-facing optical sky plate, with procedural clouds, stars and thin atmosphere.
m,n=material('Atmosphere · ultraviolet clouds and cyan moon')
tc=n.nodes.new('ShaderNodeTexCoord');x,y,_=sep(n,tc.outputs['Window'])
base=ramp(n,y,[(0.43,(.081,.103,.072)),(.50,(.21,.24,.15)),(.59,(.095,.19,.19)),(.80,(.038,.122,.166)),(1,(.019,.075,.119))])
n1=noise(n,vec(n,op(n,'MULTIPLY',x,5.5),op(n,'MULTIPLY',y,12),.3),1,5,.61,.23)
n2=noise(n,vec(n,op(n,'MULTIPLY',x,9),op(n,'MULTIPLY',y,21),1.2),1,3)
field=op(n,'ADD',n1,op(n,'MULTIPLY',n2,.20))
strata=ramp(n,field,[(.42,(0,0,0)),(.52,(.016,.003,.027)),(.59,(.052,.013,.046)),(.63,(.16,.061,.077)),(.68,(.29,.15,.115)),(.74,(.10,.07,.095)),(.81,(.03,.02,.06))])
cloudMask=op(n,'MULTIPLY',op(n,'MINIMUM',1,op(n,'MAXIMUM',0,op(n,'MULTIPLY',op(n,'SUBTRACT',y,.467),25))),op(n,'MINIMUM',1,op(n,'MAXIMUM',0,op(n,'MULTIPLY',op(n,'SUBTRACT',.96,y),4))))
base=rgb(n,'ADD',base,strata,cloudMask)
stars=noise(n,vec(n,op(n,'MULTIPLY',x,720),op(n,'MULTIPLY',y,405),2),1,0)
star=op(n,'MULTIPLY',op(n,'GREATER_THAN',stars,.892),op(n,'GREATER_THAN',y,.56));base=rgb(n,'ADD',base,(.38,.60,.90,1),star)
dx=op(n,'MULTIPLY',op(n,'SUBTRACT',x,.72),1.7778);dy=op(n,'SUBTRACT',y,.707)
r=op(n,'SQRT',op(n,'ADD',op(n,'MULTIPLY',dx,dx),op(n,'MULTIPLY',dy,dy)))
glow=op(n,'POWER',op(n,'MAXIMUM',0,op(n,'SUBTRACT',1,op(n,'MULTIPLY',r,6))),3)
base=rgb(n,'ADD',base,(.045,.38,.75,1),glow)
moonTex=n.nodes.new('ShaderNodeTexImage');moonTex.image=bpy.data.images.load(D+'/moon.png');moonTex.image.pack();moonTex.extension='CLIP'
val(n,moonTex.inputs[0],vec(n,op(n,'ADD',op(n,'MULTIPLY',dx,6.8),.5),op(n,'ADD',op(n,'MULTIPLY',dy,6.8),.5),0))
mark=rgb(n,'ADD',moonTex.outputs['Color'],(.17,.38,.8,1),.35)
base=rgb(n,'MIX',base,mark,moonTex.outputs['Alpha'])
LightRing=op(n,'MAXIMUM',0,op(n,'SUBTRACT',1,op(n,'MULTIPLY',op(n,'ABSOLUTE',op(n,'SUBTRACT',r,.082)),400)))
base=rgb(n,'ADD',base,(.1,.28,.5,1),op(n,'MULTIPLY',LightRing,.35))
emission(n,base)
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,220,12),rotation=(math.pi/2,0,0));o=bpy.context.object;o.name='Procedural neon sky';o.scale=(460,270,1);o.data.materials.append(m)
# Real displaced ocean surface, with independent wave trains and rough cap foam.
m,n=material('Tidal water · sea glass and foam')
geo=n.nodes.new('ShaderNodeNewGeometry');p=geo.outputs['Position'];x,y,z=sep(n,p)
grain=noise(n,p,9,3)
foamfield=op(n,'ADD',z,op(n,'MULTIPLY',grain,.29))
foam=ramp(n,foamfield,[(.34,(.003,.013,.029)),(.50,(.004,.029,.053)),(.62,(.008,.086,.122)),(.75,(.026,.24,.32)),(.94,(.20,.58,.66)),(1,(.43,.8,.86))])
pr=n.nodes.new('ShaderNodeBsdfPrincipled')
val(n,pr.inputs['Base Color'],foam);pr.inputs['Metallic'].default_value=.37;pr.inputs['Roughness'].default_value=.26
val(n,pr.inputs['Emission Color'],foam);pr.inputs['Emission Strength'].default_value=.42
b=n.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.38;b.inputs['Distance'].default_value=.15;val(n,b.inputs['Height'],grain);val(n,pr.inputs['Normal'],b.outputs[0])
out=n.nodes.new('ShaderNodeOutputMaterial');val(n,out.inputs['Surface'],pr.outputs[0])
nx,ny=260,250
verts=[]
for j in range(ny):
 t=j/(ny-1); Y=-10+200*t**2
 for i in range(nx):
  X=(i/(nx-1)-.5)*(34+Y*1.35+18)
  damp=1/(1+max(0,Y)*.013)
  a=(.38*math.sin(.94*Y+.30*X+.35*math.sin(.7*X))+.23*math.sin(1.68*Y-.65*X)+.13*math.sin(2.54*Y+.46*X)+.095*math.sin(3.8*Y+2.1*X)) * damp
  verts.append((X,Y,a))
faces=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
mesh=bpy.data.meshes.new('Crossing wave trains');mesh.from_pydata(verts,[],faces);mesh.update()
o=bpy.data.objects.new('Swell / displaced ocean',mesh);s.collection.objects.link(o);o.data.materials.append(m)
for f in mesh.polygons:f.use_smooth=True
# Scalloped, raised glass shoreline. Camera-facing edge recedes toward the right.
shore,n=material('Honey glass · amber, molten gold & amber caustic ridges')
p= n.nodes.new('ShaderNodeNewGeometry').outputs['Position']
gold=noise(n,p,2.3,4,.64,.4)
palette=ramp(n,gold,[(.2,(.027,.009,.002)),(.42,(.13,.038,.006)),(.55,(.44,.143,.013)),(.69,(.77,.36,.047)),(.92,(1.0,.7,.20))])
q=n.nodes.new('ShaderNodeBsdfPrincipled');val(n,q.inputs['Base Color'],palette)
q.inputs['Roughness'].default_value=.20;q.inputs['Metallic'].default_value=.27
q.inputs['Coat Weight'].default_value=.81;q.inputs['Coat Roughness'].default_value=.09
q.inputs['Subsurface Weight'].default_value=.08;q.inputs['Transmission Weight'].default_value=.10;q.inputs['IOR'].default_value=1.44
val(n,q.inputs['Emission Color'],palette);q.inputs['Emission Strength'].default_value=.12
b=n.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.27;b.inputs['Distance'].default_value=.16;val(n,b.inputs['Height'],gold);val(n,q.inputs['Normal'],b.outputs[0])
out=n.nodes.new('ShaderNodeOutputMaterial');val(n,out.inputs['Surface'],q.outputs[0])
v=[];cols=170;rows=90
for j in range(rows):
 t=j/(rows-1)
 for i in range(cols):
  x=-19+38*i/(cols-1)
  edge=1.2+x*.95+.65*math.sin(x*.89)+.22*math.sin(x*2.93)
  y=edge-17*t
  q=.18+.58*min(1,t*6)+.15*math.sin(x*.9+y*1.8)+.12*math.sin(y*3.3-x*.39)
  v.append((x,y,q))
f=[(j*cols+i,(j+1)*cols+i,(j+1)*cols+i+1,j*cols+i+1) for j in range(rows-1) for i in range(cols-1)]
me=bpy.data.meshes.new('Scalloped honey-glass shelf');me.from_pydata(v,[],f);me.update();o=bpy.data.objects.new('Honeyglass shore',me);s.collection.objects.link(o);o.data.materials.append(shore)
for f in me.polygons:f.use_smooth=True
def light(name,loc,target,color,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;aim(o,target)
light('Cyan horizon key',(13,27,12),(2,2,0),(.20,.78,.74),8100,26)
light('Violet fill',(-18,14,8),(0,2,0),(.28,.44,.59),3600,20)
light('Teal foreground',(1,-6,9),(0,4,0),(.09,.64,.62),850,13)
light('Gold shore bounce',(4,-6,6),(4,-2,0),(1,.46,.10),2250,11)
exec(open(D+'/islands.py').read())
s.use_nodes=True;n=s.node_tree;n.nodes.clear()
r=n.nodes.new('CompositorNodeRLayers');gl=n.nodes.new('CompositorNodeGlare');gl.glare_type='FOG_GLOW';gl.threshold=.9;gl.quality='HIGH';gl.size=8
out=n.nodes.new('CompositorNodeComposite');n.links.new(r.outputs['Image'],gl.inputs['Image']);n.links.new(gl.outputs['Image'],out.inputs['Image'])
bpy.ops.wm.save_as_mainfile(filepath=D+'/AB-AI-Honeyglass-Lagoon.blend');bpy.ops.render.render(write_still=True)
