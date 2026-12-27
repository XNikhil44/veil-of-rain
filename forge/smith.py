"""Run with Blender in background mode. Builds the two armour sets from scratch."""
import bpy, runpy, sys
from math import sin,cos,pi
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
palette=[0x121723,0x223347,0x405873,0x8495a1,0xc49651,0xfadd9b,0x7c2324,
         0xce3427,0xff5226,0xede3ce,0x66402d,0x1a202e,0x395c79,0x8b9ba4,0xd7f6ff,
         0x554333,0x9a6a39,0xd6aa65,0x33455a,0x16212b,0x8c2621,0x401625]
materials=[]
for i,rgb in enumerate(palette):
    mat=bpy.data.materials.new('Lacquer %02d'%i)
    mat.diffuse_color=tuple(((rgb>>shift&255)/255)**2.2 for shift in (16,8,0))+(1,)
    mat.metallic=.55 if i in [3,4,5,13,14] else .08
    mat.roughness=.32
    materials.append(mat)

# Local axes in the game are X across, Y up, Z forward.
def blender(p):return (p[0],-p[2],p[1])
pieces={}
def start(name):
    global vertices, faces, colours, ids, label
    vertices=[];faces=[];colours=[];ids={};label=name
def poly(k,*pts):
    indices=[]
    for p in pts:
        key=tuple(round(v,5) for v in p)
        if key not in ids:
            ids[key]=len(vertices);vertices.append(blender(key))
        indices.append(ids[key])
    if len(set(indices))>=3:
        faces.append(indices);colours.append(k)
def ring(y,a,b,l,w,k,n=10,x=0,z=0):
    def pt(j,level,r,d):
        t=(j+.5)*2*pi/n
        return (x+sin(t)*r,level,z+cos(t)*d)
    for j in range(n):
        u,v=pt(j,y,a,a*b),pt(j+1,y,a,a*b)
        q,r=pt(j,l,w,w*b),pt(j+1,l,w,w*b)
        poly(k,u,v,r,q)
        if w:poly(k,q,r,(x,l,z))
def bar(p,q,a,b,k,n=5):
    p,q=Vector(p),Vector(q)
    t=(q-p).normalized()
    u=t.cross(Vector((0,1,0)) if abs(t.y)<.97 else Vector((1,0,0))).normalized()
    v=t.cross(u)
    for i in range(n+1):
        ray=u*cos(i*2*pi/n)+v*sin(i*2*pi/n)
        A=p+a*ray;B=q+b*ray
        if i:
            poly(k,U,A,B,V)
            if b:poly(k,V,B,q)
        U,V=A,B
def end():
    m=bpy.data.meshes.new(label)
    m.from_pydata(vertices,[],faces);m.validate();m.update()
    for mat in materials:m.materials.append(mat)
    for f,k in zip(m.polygons,colours):f.material_index=k
    m.calc_loop_triangles()
    pieces[label]=m

start('cuirass')
ring(.79,.175,.78,1.25,.263,12)
ring(1.25,.261,.76,1.353,.138,1)
for j in range(5):
    y=.89+j*.068;r=.222+j*.012
    ring(y,r,.819,y+.065,r-.008,18 if j%2 else 12)
    ring(y,r+.002,.82,y+.012,r+.001,3 if j%2 else 4)
for side in [-1,1]:
    for j in range(5):
        x=side*(.124+j*.006);y=.915+j*.068
        bar((x,y,.157+j*.006),(x,y+.036,.165+j*.006),.013,.012,7,4)
    bar((side*.16,1.333,.06),(side*.115,1.167,.201),.033,.025,1)
ring(.782,.219,.87,.879,.215,0)
ring(.828,.226,.85,.855,.223,7)
for i in range(2):
    r=.066-.027*i
    poly(4 if not i else 0,(0,.846+r,.197+i*.002),(r,.846,.197+i*.002),(0,.846-r,.197+i*.002),(-r,.846,.197+i*.002))
ring(1.327,.185,.92,1.398,.157,7)
ring(1.364,.187,.91,1.389,.169,8)
end()

start('mask')
ring(1.379,.104,.95,1.58,.157,0)
ring(1.58,.162,.96,1.707,.139,1)
for d in [-1,1]:
    poly(5,(.015*d,1.535,.153),(.117*d,1.566,.114),(.082*d,1.53,.143),(.021*d,1.52,.154))
    poly(2,(0,1.52,.174),(.077*d,1.517,.149),(.131*d,1.537,.098),(.11*d,1.461,.12))
    poly(1,(0,1.52,.174),(.109*d,1.461,.12),(.067*d,1.401,.134),(0,1.4,.16))
    bar((.017*d,1.557,.156),(.132*d,1.593,.10),.011,.018,4,4)
    for i in range(3):
        bar((d*(.018+i*.024),1.471,.168-i*.008),(d*(.016+i*.021),1.432,.159-i*.006),.006,.005,13,4)
    bar((.14*d,1.57,0),(.128*d,1.22,-.12),.043,.023,0)
end()
start('kasa')
ring(1.644,.429,1,1.673,.447,10,20)
ring(1.673,.447,1,1.697,.438,17,20)
ring(1.697,.438,1,1.83,.201,16,20)
ring(1.83,.203,1,1.905,.075,17,20)
for i in range(24):
    x=sin(i*pi/12);z=cos(i*pi/12)
    poly(5 if i%3==1 else 17,(x*.452,1.687,z*.452),(x*.45+z*.027,1.688,z*.45-x*.027),
         (x*.071,1.914,z*.071))
ring(1.904,.083,1,1.94,.054,10)
end()

start('kabuto')
ring(1.565,.208,.91,1.672,.205,11)
ring(1.672,.21,.92,1.77,.11,18)
ring(1.77,.11,.92,1.8,.037,4)
for d in [-1,1]:
    for j in range(3):
        w=.188+j*.026;y=1.595-.057*j
        poly(1,(d*w,y,.078),(d*(w+.04),y-.061,.07),(d*(w+.02),y-.061,-.166),(d*w,y,-.159))
        bar((d*(w+.04),y-.057,.07),(d*(w+.02),y-.057,-.166),.009,.009,4,4)
    bar((0,1.658,.202),(d*.19,1.753,.156),.039,.06,4,6)
    bar((d*.19,1.753,.156),(d*.313,1.89,.132),.061,.042,5,6)
    bar((d*.313,1.89,.132),(d*.348,2.038,.12),.043,.001,4,5)
    poly(6,(.107*d,1.524,.153),(.153*d,1.548,.089),(.125*d,1.438,.107),(.05*d,1.411,.172))
    bar((d*.105,1.446,.144),(d*.104,1.51,.192),.021,0,9,5)
    bar((d*.027,1.529,.16),(d*.118,1.552,.135),.009,.01,8,4)
ring(1.59,.235,1,1.612,.204,4,10)
end()
start('pauldron')
for j in range(3):
    x=.25+j*.024;y=1.296-.064*j
    for d in [-1,1]:
        poly(12,(x-.073,y,d*.14),(x+.076,y+.025,d*.16),(x+.106,y-.047,d*.155),(x-.048,y-.068,d*.141))
    poly(18,(x+.076,y+.025,-.16),(x+.076,y+.025,.16),(x+.106,y-.047,.155),(x+.106,y-.047,-.155))
    bar((x+.106,y-.047,.156),(x+.106,y-.047,-.156),.012,.012,4,4)
    for a in [-.079,.077]:
        bar((x+.094,y+.004,a),(x+.113,y-.024,a),.013,.014,7,4)
poly(1,(.167,1.3,-.158),(.328,1.325,-.16),(.328,1.325,.16),(.167,1.3,.158))
end()

start('katana')
bar((0,0,-.315),(0,0,.104),.027,.028,0,8)
for i in range(10):
    z=-.286+i*.037
    bar((0,0,z),(0,0,z+.011),.031,.031,10 if i%2 else 4,6)
bar((0,0,-.32),(0,0,-.303),.037,.037,4,8)
bar((0,0,.092),(0,0,.125),.091,.089,4,12)
# Lobed tsuba, gold seppa and a pair of brass grip ornaments.
for j in range(8):
    a=j*pi/4
    x=.073*cos(a);y=.073*sin(a)
    bar((x,y,.088),(x,y,.128),.021,.018,0,5)
    bar((x,y,.129),(x,y,.131),.008,.008,5,4)
for k in [-1,1]:
    for j in range(5):
        z=-.244+j*.048
        poly(5,(.032*k,0,z),(.032*k,.012,z+.016),(.032*k,0,z+.032),(.032*k,-.012,z+.016))
bar((0,0,.126),(0,0,.189),.041,.033,5,6)
for j in range(9):
    def section(i):
        t=i/9;v=.08*t*t
        w=.03 if i<9 else .002
        return [(0,v+w,.175+t*1.35),(.013,v,.175+t*1.35),(0,v-w,.175+t*1.35),(-.013,v,.175+t*1.35)]
    A,B=section(j),section(j+1)
    for i in range(4):poly([13,14,14,3][i],A[i],A[(i+1)%4],B[(i+1)%4],B[i])
end()

# The .blend is a pair of editable mannequins with individual equipment meshes.
for j in range(2):
    col=bpy.data.collections.new(['Pilgrim','Sentinel'][j])
    bpy.context.scene.collection.children.link(col)
    def instance(name,mesh):
        obj=bpy.data.objects.new(name,mesh);col.objects.link(obj)
        obj.location.x=j*1.75-.875
        return obj
    for name in ['cuirass','mask','kasa' if j==0 else 'kabuto','pauldron','katana']:
        obj=instance(name,pieces[name])
        if name=='pauldron':instance('pauldron.L',pieces[name]).scale.x=-1
        if name=='katana':
            obj.location+=Vector(blender((.32,.68,.29)))
            obj.rotation_euler[0]=1.29
    start('undergarments'+str(j))
    ring(.434,.32,.81,.799,.193,1)
    for d in [-1,1]:
        bar((d*.262,1.23,0),(d*.35,.94,.074),.112,.085,1)
        bar((d*.35,.94,.074),(d*.32,.68,.29),.089,.057,11)
        bar((d*.135,.8,0),(d*.154,.428,.04),.128,.097,1)
        bar((d*.154,.428,.04),(d*.164,.088,0),.096,.072,11)
        bar((d*.164,.083,0),(d*.164,.074,.172),.079,.069,10)
    end(); instance(label,pieces.pop(label))
if '--' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[-1]).resolve()),compress=True)
runpy.run_path(str(root / 'export_kit.py'))['export'](root / 'armour.js')
