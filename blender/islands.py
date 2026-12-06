def islandMaterial(name, dark, mid, light):
 m,n=material(name);p=n.nodes.new('ShaderNodeNewGeometry').outputs['Position'];k=noise(n,p,1.52,5,.77,.46)
 palette=ramp(n,k,[(.18,dark),(.53,mid),(.84,light)])
 bs=n.nodes.new('ShaderNodeBsdfPrincipled');val(n,bs.inputs[0],palette);bs.inputs['Roughness'].default_value=.81
 val(n,bs.inputs['Emission Color'],palette);bs.inputs['Emission Strength'].default_value=.29
 bump=n.nodes.new('ShaderNodeBump');val(n,bump.inputs['Height'],k);bump.inputs['Strength'].default_value=.49;bump.inputs['Distance'].default_value=.17;val(n,bs.inputs['Normal'],bump.outputs[0])
 out=n.nodes.new('ShaderNodeOutputMaterial');val(n,out.inputs['Surface'],bs.outputs[0]);return m
stone=islandMaterial('Coastal forest',(.006,.022,.019),(.029,.066,.043),(.13,.158,.072))
foliage=islandMaterial('Palms · faded olive and jade',(.010,.033,.022),(.05,.108,.046),(.20,.218,.076))
sand=islandMaterial('Pale honey beach',(.13,.10,.048),(.39,.31,.15),(.65,.55,.31))
trunk=islandMaterial('Palm trunk',(.015,.022,.017),(.07,.06,.04),(.20,.15,.068))
def obj(name,v,f,mat):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 o=bpy.data.objects.new(name,me);s.collection.objects.link(o);o.data.materials.append(mat)
 for fa in me.polygons:fa.use_smooth=True
 return o
def isle(name,cx,cy,wx,wy,h,seed):
 rng=random.Random(seed);a=rng.uniform(0,5)
 def coast(th):return 1+.16*math.sin(th*3+a)+.11*math.cos(th*5-a)+.058*math.sin(th*9+a)
 def elevation(th,r):
  ridge=(.54+.29*math.sin(th*3+a)+.19*math.cos(th*5+a))*math.sin(math.pi*r)*(1-r)**.41
  return .15+h*((1-r*r)**1.45+ridge)*(.93+.07*math.sin(11*r+th*3+a)*r)
 n=110;m=28
 vs=[]
 for j in range(m+1):
  r=j/m
  for i in range(n):
   th=i/n*math.tau;rad=r*coast(th)
   vs.append((cx+math.cos(th)*wx*rad,cy+math.sin(th)*wy*rad,elevation(th,r)))
 faces=[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(m) for i in range(n)]
 obj(name,vs,faces,stone)
 q=[]
 for mul,z in [(1.015,.22),(1.13,.045)]:
  for i in range(n):
   th=i/n*math.tau;rad=coast(th)*mul;q.append((cx+math.cos(th)*wx*rad,cy+math.sin(th)*wy*rad,z))
 obj(name+' · sand shelf',q,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],sand)
 palmV,palmF,treeV,treeF=[],[],[],[]
 for j in range(143):
  th=rng.uniform(0,math.tau);r=rng.uniform(.32,.99);rad=r*coast(th)
  x,y,z=cx+math.cos(th)*wx*rad,cy+math.sin(th)*wy*rad,elevation(th,r)
  tall=rng.uniform(.46,1.55);lean=rng.uniform(-.40,.40)*tall
  t0=len(treeV)
  for i in range(5):
   k=i/4
   for n2 in range(5):
    th2=n2/5*math.tau;rp=tall*.029*(1-.45*k)
    treeV.append((x+lean*k*k+rp*math.cos(th2),y+rp*math.sin(th2),z+tall*k))
  treeF += [(t0+i*5+k,t0+i*5+(k+1)%5,t0+(i+1)*5+(k+1)%5,t0+(i+1)*5+k) for i in range(4) for k in range(5)]
  for i in range(rng.randint(5,8)):
   th2=i*.93+rng.uniform(-.2,.3);length=tall*rng.uniform(.35,.67);root=len(palmV)
   for qj in range(6):
    p=qj/5;dx=length*p;dz=length*(.46*math.sin(p*math.pi)-.27*p*p);w=tall*.12*(math.sin(math.pi*p)**.72)
    for side in (-1,1):
     palmV.append((x+lean+dx*math.cos(th2)-side*w*math.sin(th2),y+dx*math.sin(th2)+side*w*math.cos(th2),z+tall+dz))
   palmF += [(root+k*2,root+k*2+1,root+k*2+3,root+k*2+2) for k in range(5)]
 obj(name+' · trunks',treeV,treeF,trunk);obj(name+' · palm crowns',palmV,palmF,foliage)
isle('Left headland',-32,53,19,10,5.2,10)
isle('Far ridge',3,114,35,17,5.4,41)
isle('Jade key',30,61,18,11,5.5,77)
light('Late afternoon diffuse',(3,24,23),(5,51,3),(1,.79,.49),6500,22)
