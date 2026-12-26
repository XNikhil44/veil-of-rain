extends Node3D
# The motion bench and this rig use identical local mount points.
const Curves = preload("res://art/motion.gd")
const kit = preload("res://art/kit.gd").DATA
var tracks = {}
var figure
var step_clock = 0.0
var weight = 0.0

func build(enemy):
    for key in ["stride","cut","follow","heavy","dodge"]:
        tracks[key] = Curves.clip(key)
    figure = person(enemy)
    figure.root.rotation.y = 0
    animate(0.0, 0.0)

func part(parent,geometry,colour=null):
    var piece=MeshInstance3D.new()
    piece.mesh=geometry
    parent.add_child(piece)
    if colour!=null:
        var mat=StandardMaterial3D.new()
        mat.albedo_color=colour
        piece.material_override=mat
    return piece

func equipment(parent,key,enemy):
    var data=kit[key]
    var builder=SurfaceTool.new()
    builder.begin(Mesh.PRIMITIVE_TRIANGLES)
    for face in data[1]:
        var idx=int(face[3])
        var rgb=0xaa2a24 if idx==12 and enemy else int(kit.palette[idx])
        builder.set_color(Color.hex((rgb<<8)|255))
        for i in range(3):
            var p=data[0][int(face[i])]
            builder.add_vertex(Vector3(p[0],p[1],p[2]))
    builder.generate_normals()
    var mat=StandardMaterial3D.new()
    mat.vertex_color_use_as_albedo=true
    mat.cull_mode=BaseMaterial3D.CULL_DISABLED
    mat.roughness=.54
    builder.set_material(mat)
    return part(parent,builder.commit())

func tube(parent,radius,colour):
    var geo=CylinderMesh.new()
    geo.top_radius=radius
    geo.bottom_radius=radius*.85
    geo.radial_segments=8
    geo.height=1.0
    return part(parent,geo,colour)

func link(piece,a,b):
    var y=(b-a).normalized()
    var x=y.cross(Vector3.FORWARD if abs(y.z)<.95 else Vector3.RIGHT).normalized()
    piece.transform=Transform3D(Basis(x,b-a,x.cross(y)),(a+b)*.5)

func person(enemy):
    var root=Node3D.new()
    add_child(root)
    root.rotation.y=-PI/2 if enemy else PI/2
    if enemy: root.scale=Vector3.ONE*1.09
    var body=Node3D.new()
    root.add_child(body)
    for item in ["cuirass","mask","kabuto" if enemy else "kasa","pauldron"]:
        equipment(body,item,enemy)
    equipment(body,"pauldron",enemy).scale.x=-1
    var tone=Color("932924") if enemy else Color("2c4563")
    var skirt=tube(body,.31,tone)
    skirt.mesh.bottom_radius=.37
    skirt.mesh.top_radius=.19
    skirt.scale.y=.48
    skirt.position.y=.61
    var limbs=[]
    for j in [-1,1]:
        for r in [.124,.082,.102,.073,.084]:
            limbs.append(tube(root,r,tone if r>.1 else Color("161e31")))
    return {"root":root,"body":body,"blade":equipment(root,"katana",enemy),"limbs":limbs}

func joint(a,b,pole,length):
    var axis=(b-a).normalized()
    return (a+b)*.5+pole.slide(axis).normalized()*sqrt(maxf(0,length*length-a.distance_squared_to(b)*.25))

# A two-bone solution connects each wrist to the hilt and each foot to the ground.
func animate(dt, speed, wind = 0.0, follow = 0.0, dodge = 0.0, guard = false, stun = 0.0, heavy = false):
    var f = figure
    weight = move_toward(weight, minf(speed/4.0,1.0), dt*9.0)
    step_clock = fmod(step_clock + dt*speed*.43,1.0)
    var stride = Curves.value(tracks.stride,step_clock)*weight
    var duck = Curves.value(tracks.dodge,dodge)
    var pose = Vector3(1.08,-.21,0)
    if wind > 0:
        pose = Curves.value(tracks.heavy if heavy else tracks.cut,wind)
    elif follow > 0:
        pose = Curves.value(tracks.follow,follow)
    elif guard:
        pose = Vector3(-1.1,.58,-.3)
    var drop = duck.y + .2*stun - stride.z
    var lean = weight*.13 + duck.x + stun*.48
    var basis3 = Basis(Vector3.RIGHT,lean)*Basis(Vector3.UP,pose.z)
    f.body.transform = Transform3D(basis3,Vector3.UP*(.81-drop)-basis3.y*.81)
    var grip = f.body.transform*Vector3(.16,1.28 if guard else 1.06,.43)
    var steel = Vector3(sin(pose.x)*cos(pose.y),sin(pose.y),cos(pose.x)*cos(pose.y))
    f.blade.transform = Transform3D(Basis.looking_at(steel,Vector3.UP,true),grip)
    var idx = 0
    for j in [-1,1]:
        var hip = Vector3(.13*j,.83-drop,0)
        var ankle = Vector3(.15*j,.08+maxf(0,j*cos(step_clock*TAU))*.15*weight,j*(stride.x+.09))
        var knee = joint(hip,ankle,Vector3(.24*j,0,1),.446)
        var shoulder = f.body.transform*Vector3(.27*j,1.24,0)
        var wrist = grip if j==1 else grip-steel*.16
        var elbow = joint(shoulder,wrist,Vector3(.76*j,-1,-.26),.367)
        link(f.limbs[idx],hip,knee)
        link(f.limbs[idx+1],knee,ankle)
        link(f.limbs[idx+2],shoulder,elbow)
        link(f.limbs[idx+3],elbow,wrist)
        link(f.limbs[idx+4],ankle,ankle+Vector3(0,-.02,.18))
        idx += 5
