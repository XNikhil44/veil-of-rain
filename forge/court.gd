extends Node3D
# Native motion bench. Uses the same bind geometry and clocks as the browser.
const Curves=preload("res://motion.gd")
var kit: Dictionary
var tracks={}
var fighters=[]
var camera=Camera3D.new()
var clock=0.0
var style="draw"
var running=true
var rate=1.0
var hud=Label.new()

func clip(key):
    return Curves.value(tracks[key],clock)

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

func pose(f,enemy):
    var run=clip(style)
    var act=clip("body")
    var victim=clip("victim")
    var edge=clip("blade")
    var feet=clip("lead")
    var settle=clip("settle")
    var bind=smoothstep(.18,.33,clock)*(1-smoothstep(.42,.58,clock))
    var stab=smoothstep(.54,.71,clock)*(1-smoothstep(1.53,1.74,clock))
    var root=f.root
    root.position=Vector3(victim.x,.085,0) if enemy else run+Vector3.UP*.085
    var drop=victim.y if enemy else act.y
    var lean=victim.z if enemy else atan(act.x)
    var yaw=.53*(1-smoothstep(.45,.75,clock))-.44*smoothstep(1.54,1.93,clock) if enemy else act.z
    var basis3=Basis(Vector3.RIGHT,lean)*Basis(Vector3.UP,yaw)
    f.body.transform=Transform3D(basis3,Vector3.UP*(.81-drop)-basis3.y*.81)
    var angle=.72+1.59*smoothstep(.79,1.59,clock) if enemy else edge.x
    var pitch=.85-1.68*smoothstep(.8,1.74,clock) if enemy else edge.y
    var hand=Vector3(.12+.16*sin(angle),1.09,.38) if enemy else Vector3(.14*(1-stab),1.075+.26*bind,edge.z)
    var grip=f.body.transform*hand.lerp(Vector3(.23,1.33 if enemy else .98,.33),bind)
    var steel=Vector3(sin(angle)*cos(pitch),sin(pitch),cos(angle)*cos(pitch))
    var meet=root.to_local(Vector3(-.04,1.43+run.y*.41,0))
    steel=steel.lerp((meet-grip).normalized(),bind).normalized()
    if not enemy:
        var mark=root.to_local(Vector3(victim.x-.283*sin(victim.z),.043+1.09*(.81-victim.y+.26*cos(victim.z)),0))
        steel=steel.lerp((mark-grip).normalized(),stab).normalized()
    var hand_grip=grip
    if enemy:
        var release=clampf(settle.x,0,1)
        grip=grip.lerp(root.to_local(Vector3(.83,.048,.52)),release)
        steel=steel.lerp(Basis(root.global_transform.basis).inverse()*Vector3(.84,0,.54),release).normalized()
    else:
        var sheath=clampf(settle.y,0,1)
        grip=grip.lerp(f.body.transform*Vector3(-.29,.87,.31),sheath)
        steel=steel.lerp(Vector3(-.19,-.29,-.945),sheath).normalized()
    f.blade.transform=Transform3D(Basis.looking_at(steel,Vector3.UP,true),grip)
    var idx=0
    for j in [-1,1]:
        var hip=Vector3(j*.13,.83-drop,0)
        var ankle=Vector3(j*.15,.08,j*(.21 if enemy else .14+.18*smoothstep(.06,.39,clock)-.16*smoothstep(1.41,1.72,clock)))
        if not enemy:
            ankle.z=clampf((feet.x if j==1 else feet.y)-run.x,-.48,.48)
            ankle.y+=maxf(0,feet.z) if j==1 else .08*sin(PI*smoothstep(.77,.98,clock))
        else:
            ankle.z-=.36*smoothstep(1.41,1.86,clock) if j<0 else 0.
        var knee=joint(hip,ankle,Vector3(.24*j,0,1),.446)
        var shoulder=f.body.transform*Vector3(j*.27,1.24,0)
        var wrist=grip if j==1 else grip-.17*steel
        if enemy:
            wrist=hand_grip.lerp(Vector3(.32*j,.52,.32),clampf(settle.x,0,1))
        else:
            wrist=wrist.lerp(Vector3(.31*j,.71,.1),clampf(settle.z,0,1))
        var elbow=joint(shoulder,wrist,Vector3(.76*j,-1,-.26),.367)
        link(f.limbs[idx],hip,knee)
        link(f.limbs[idx+1],knee,ankle)
        link(f.limbs[idx+2],shoulder,elbow)
        link(f.limbs[idx+3],elbow,wrist)
        link(f.limbs[idx+4],ankle,ankle+Vector3(0,-.02,.18))
        idx+=5

func joint(a,b,pole,length):
    var axis=(b-a).normalized()
    return (a+b)*.5+pole.slide(axis).normalized()*sqrt(maxf(0,length*length-a.distance_squared_to(b)*.25))

func box(at,size,colour):
    var geo=BoxMesh.new()
    geo.size=size
    part(self,geo,Color(colour)).position=at

func _ready():
    var raw=FileAccess.get_file_as_string("res://armour.js")
    kit=JSON.parse_string(raw.strip_edges().trim_prefix("const armour=").trim_suffix(";"))
    for key in Curves.TRACKS:
        tracks[key]=Curves.clip(key)
    fighters=[person(false),person(true)]
    box(Vector3(0,-.065,0),Vector3(22,.13,12),"364459")
    for j in [-1,1]:
        box(Vector3(2*j,1.42,-3),Vector3(.25,2.84,.25),"913327")
        var light=OmniLight3D.new()
        add_child(light)
        light.position=Vector3(1.9*j,1.9,-1)
        light.light_color=Color("ff944f")
        light.light_energy=4
    box(Vector3(0,2.75,-3),Vector3(5.36,.24,.3),"b64326")
    box(Vector3(0,3,-3),Vector3(5.9,.25,.48),"1d2538")
    var key=DirectionalLight3D.new()
    add_child(key)
    key.rotation_degrees=Vector3(-45,-25,0)
    key.light_energy=1.8
    add_child(camera)
    camera.fov=38
    camera.current=true
    add_child(hud)
    hud.position=Vector2(12,330)
    hud.add_theme_font_size_override("font_size",12)
    print("Motion bench ready, ",tracks.size()," tracks")

func _process(dt):
    if running: clock=fmod(clock+dt*rate,2.44)
    pose(fighters[0],false)
    pose(fighters[1],true)
    var cam=clip("camera")
    var yaw=cam.z*(-1 if style=="vault" else 1)
    camera.position=Vector3(sin(yaw)*cam.x,cam.y+.49,cos(yaw)*cam.x)
    camera.look_at(Vector3.UP*cam.y)
    hud.text="%s    %.3f s     1 / 2   Take      Space   Pause      Arrows   Step      S   Speed x%.2f      R   Replay" % [style.to_upper(),clock,rate]

func _unhandled_key_input(event):
    if not event.pressed: return
    match event.keycode:
        KEY_SPACE: running=not running
        KEY_1,KEY_2,KEY_R:
            if event.keycode!=KEY_R: style="draw" if event.keycode==KEY_1 else "vault"
            running=true
            clock=0
        KEY_S: rate=.25 if rate==1 else 1.0
        KEY_LEFT,KEY_RIGHT:
            running=false
            clock=clampf(clock+(1 if event.keycode==KEY_RIGHT else -1)/120.0,0,2.44)
