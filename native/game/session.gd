extends Node3D
const Duel = preload("res://game/duel.gd")
const Warrior = preload("res://art/warrior.gd")
const START = Vector3(0,0,10.5)
const SHRINE = Vector3(0,0,-10.8)
const OFFSET = Vector3(0,13,13)
var hero
var ronin
var duel
var peaceful = false
var listening = false
var awakened = false
var page = "title"
var focus = START
var facing = Vector3.FORWARD
var dodge_dir = Vector3.FORWARD
var foot_time = 0.0
var notice = ""
var remaining = 0.0
var spark = OmniLight3D.new()

func actor(enemy):
    var body = CharacterBody3D.new()
    body.name = "AshRonin" if enemy else "Traveller"
    body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
    body.collision_layer = 2
    body.collision_mask = 1
    add_child(body)
    var shape = CollisionShape3D.new()
    shape.shape = CapsuleShape3D.new()
    shape.shape.radius = .29
    shape.shape.height = 1.7
    shape.position.y = .89
    body.add_child(shape)
    var rig = Warrior.new()
    body.add_child(rig)
    rig.name = "Rig"
    rig.build(enemy)
    return body

func _ready():
    get_tree().auto_accept_quit = false
    hero = actor(false)
    ronin = actor(true)
    add_child(spark)
    spark.light_energy = 0
    spark.omni_range = 2.8
    $HUD.selected.connect(menu)
    $HUD.levels.connect(func(a,b):
        $Sound.ambient = a
        $Sound.fx = b)
    reset()
    follow(0,true)

func reset():
    duel = null
    peaceful = false
    awakened = false
    listening = false
    hero.position = START
    hero.rotation.y = PI
    hero.velocity = Vector3.ZERO
    facing = Vector3.FORWARD
    hero.get_node("Rig").animate(1.0,0)
    ronin.hide()
    remaining = 0
    show_page("title")

func show_page(mode):
    page = mode
    $HUD.show_page(page)

func menu(action):
    if action=="home":
        reset()
    elif page=="title":
        $Sound.start()
        peaceful = action=="quiet"
        show_page("play")
    elif page=="fallen":
        engage()
    elif page=="won" or page=="pause":
        show_page("play")
    follow(0,true)

func engage():
    listening = false
    duel = Duel.new()
    duel.cue.connect(cue)
    hero.position = Vector3(0,0,-5.4)
    ronin.position = Vector3(0,0,-9.3)
    ronin.show()
    ronin.rotation.y = 0
    hero.rotation.y = PI
    show_page("play")
    $Sound.cue("bell")
    remaining = 0

func ring():
    awakened = true
    duel = null
    ronin.hide()
    $Sound.cue("bell")
    show_page("won")

func cue(event):
    $Sound.cue(event)
    if event in ["parry","hit","wound"]:
        spark.position = (hero.position+ronin.position)*.5+Vector3.UP*1.2
        spark.light_color = Color("7dfaff") if event=="parry" else Color("ff883d")
        spark.light_energy = 6
        if event=="parry":
            notice = "Perfect parry   /   J to counter"
            remaining = .78

func movement():
    var dir = Vector3(
        int(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-int(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT)),
        0,
        int(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))-int(Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP)))
    return dir.normalized()

func act(key):
    if page!="play": return
    if key=="listen" and not duel:
        listening = not listening
        return
    if key=="use":
        listening = false
        if duel:
            duel = null
            ronin.hide()
            remaining = 0
        elif hero.position.distance_to(SHRINE)<3.45:
            if peaceful:
                if awakened: $Sound.cue("bell")
                else: ring()
            else: engage()
        return
    if duel and duel.act(key) and key=="dodge":
        var dir = movement()
        dodge_dir = dir if dir.length_squared()>.1 else -hero.position.direction_to(ronin.position)

func _unhandled_input(event):
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_M: $Sound.toggle_mute()
            KEY_ESCAPE:
                if page=="play": show_page("pause")
                elif page=="pause": show_page("play")
            KEY_1:
                if page=="title": menu("journey")
            KEY_2:
                if page=="title": menu("quiet")
            KEY_E: act("use")
            KEY_R: act("listen")
            KEY_SPACE: act("dodge")
            KEY_J: act("cut")
            KEY_K: act("guard")
    if event is InputEventMouseButton and event.pressed:
        if event.button_index==MOUSE_BUTTON_LEFT: act("cut")
        if event.button_index==MOUSE_BUTTON_RIGHT: act("guard")

var quitting = false

func close_game():
    if quitting: return
    quitting = true
    set_process(false)
    set_physics_process(false)
    set_process_unhandled_input(false)
    await $Sound.stop()
    get_tree().quit()

func _notification(what):
    if what==NOTIFICATION_WM_CLOSE_REQUEST and is_node_ready():
        close_game()
    if what==NOTIFICATION_APPLICATION_FOCUS_OUT and page=="play" and is_node_ready():
        show_page("pause")

func walk(body,velocity,dir,dt):
    body.velocity = velocity
    body.move_and_slide()
    body.position.y = 0
    if duel:
        body.position.x = clampf(body.position.x,-4.0,4.0)
        body.position.z = clampf(body.position.z,-10.25,-2.6)
    if dir.length_squared()>.001:
        body.rotation.y = lerp_angle(body.rotation.y,atan2(dir.x,dir.z),1-exp(-20*dt))

func battle(dt,dir):
    var toward = hero.position.direction_to(ronin.position)
    var d = hero.position.distance_to(ronin.position)
    var velocity = dir*(2.6 if duel.wind>0 else 4.6)
    if duel.dodge>0: velocity = dodge_dir*11
    elif duel.hurt>0: velocity = -toward*2
    elif d<1.1 and velocity.dot(toward)>0: velocity = velocity.slide(toward)
    walk(hero,velocity,toward,dt)
    var enemy_velocity = Vector3.ZERO
    if d>1.85 and duel.phase=="seek": enemy_velocity = -toward*2.24
    elif d<1: enemy_velocity = toward*2.8
    walk(ronin,enemy_velocity,-toward,dt)
    duel.tick(dt,hero.position.distance_to(ronin.position))
    var wind = 1-duel.timer/duel.move.time if duel.phase=="wind" else 0
    var follow_through = 1-duel.timer/duel.SWING if duel.phase=="swing" else 0
    ronin.get_node("Rig").animate(dt,enemy_velocity.length(),wind,follow_through,0,false,
        minf(1,duel.timer*4) if duel.phase=="stunned" else 0,duel.move.name=="Heavy")
    hero.get_node("Rig").animate(dt,velocity.length(),
        1-duel.wind/.11 if duel.wind>0 else 0,
        1-duel.swing/duel.SWING if duel.swing>0 else 0,
        1-duel.dodge/.22 if duel.dodge>0 else 0,duel.guard>0,duel.hurt*2)
    if duel.enemy_hp<=0:
        hero.get_node("Rig").animate(1,0)
        ring()
    elif duel.hp<=0: show_page("fallen")

func _physics_process(dt):
    if page!="play": return
    remaining -= dt
    var dir = movement()
    if dir!=Vector3.ZERO:
        listening = false
        facing = dir
    if duel:
        battle(dt,dir)
    else:
        walk(hero,dir*4.85,facing,dt)
        hero.get_node("Rig").animate(dt,dir.length()*4.85,0,0,0,false,.58 if listening else 0)
    foot_time -= dt
    if hero.get_real_velocity().length()>1.0 and foot_time<=0:
        $Sound.cue("wood" if absf(hero.position.z-3.5)<1.8 else "foot")
        foot_time = .26

func follow(dt,snap = false):
    var target = hero.position+Vector3.FORWARD*1.95
    if page=="title": target += Vector3(-3,0,-.38)
    if duel: target = (hero.position+ronin.position)*.5+Vector3.UP*.36
    focus = target if snap else focus.lerp(target,1-exp(-8*dt))
    $Camera.position = focus+OFFSET
    $Camera.look_at(focus)
    var zoom = 8.4 if duel else (9.8 if listening or page=="title" else 12.2)
    $Camera.size = zoom if snap else lerpf($Camera.size,zoom,1-exp(-4*dt))

func caption():
    if listening: return ""
    if duel: return notice if remaining>0 else ""
    var near = hero.position.distance_to(SHRINE)<3.45
    if near:
        if peaceful: return "E    Ring the bell"
        return "E    Rematch the Ash Ronin" if awakened else "E    Challenge the Ash Ronin"
    if awakened: return "Cedar Hollow is at peace"
    if hero.position.z>5.2: return "Cross the red bridge"
    return "Follow the lanterns north to the bell"

func _process(dt):
    if page=="play" or page=="title":
        follow(dt)
        $Garden.update(dt,hero.position,awakened)
        spark.light_energy = move_toward(spark.light_energy,0,dt*42)
    $Sound.mix_at(hero.position.z,listening,dt)
    if page=="play":
        $HUD.update(duel,caption(),listening,peaceful,$Sound.muted)
