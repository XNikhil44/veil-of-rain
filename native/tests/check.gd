extends SceneTree

const Duel = preload("res://game/duel.gd")
var failed = 0
var checks = 0

func check(value, title):
    checks += 1
    if not value:
        failed += 1
        push_error(title)
    else:
        print("PASS  ", title)

func _initialize():
    run.call_deferred()

func key(code, pressed = true):
    var event = InputEventKey.new()
    event.keycode = code
    event.pressed = pressed
    Input.parse_input_event(event)
    Input.flush_buffered_events()

func tap(code):
    key(code)
    key(code,false)

func frames(n):
    for i in n: await physics_frame

func run():
    var sim = Duel.new()
    sim.tick(1,1.9)
    sim.act("guard")
    sim.tick(.17,1.9)
    check(not sim.act("guard"),"guard mashing does not extend window")
    sim.tick(.63,1.9)
    check(sim.hp==80,"early parry takes a hit")
    sim = Duel.new()
    sim.tick(1,1.9)
    sim.tick(.67,1.9)
    sim.act("dodge")
    sim.tick(.12,1.9)
    check(sim.hp==100 and sim.stamina==74,"dodge avoids damage and consumes stamina")
    sim = Duel.new()
    sim.act("cut")
    sim.tick(.12,4)
    check(sim.enemy_hp==150,"sword cannot hit outside reach")
    var game = preload("res://CedarHollow.tscn").instantiate()
    root.add_child(game)
    await frames(4)
    check(game.page=="title" and game.hero.is_inside_tree(),"native scene boots")
    tap(KEY_2)
    await frames(2)
    check(game.get_node("Sound").layers.all(func(layer): return layer.playing and layer.stream.loop),"three looping audio beds")
    check(game.peaceful and game.page=="play","peaceful keyboard start")
    tap(KEY_R)
    check(game.listening,"listen mode")
    key(KEY_W)
    await frames(90)
    check(not game.listening and game.hero.position.z<8,"walking wakes the player")
    key(KEY_W,false)
    game.hero.position = Vector3(3,0,6.1)
    key(KEY_W)
    await frames(75)
    check(game.hero.position.z>5.3,"bank blocks entry into water")
    game.hero.position = Vector3(0,0,6.1)
    await frames(365)
    key(KEY_W,false)
    check(game.hero.position.z < -8,"bridge and north path traversable")
    tap(KEY_E)
    check(game.awakened and game.page=="won" and game.duel==null,"peaceful ending without a fight")
    game.menu("home")
    tap(KEY_1)
    game.hero.position = Vector3(0,0,-9)
    tap(KEY_E)
    check(game.duel!=null and game.ronin.visible,"journey starts a duel")
    if game.duel==null:
        quit(1)
        return
    tap(KEY_ESCAPE)
    var timer = game.duel.timer
    await frames(36)
    check(game.page=="pause" and timer==game.duel.timer,"pause stops combat")
    tap(KEY_ESCAPE)
    tap(KEY_E)
    check(game.duel==null and not game.ronin.visible,"retreat")
    game.hero.position = Vector3(0,0,-9)
    tap(KEY_E)
    for i in 2400:
        if game.page=="fallen": break
        await physics_frame
    check(game.page=="fallen","damage leads to retry")
    game.menu("journey")
    check(game.duel!=null and game.duel.hp==100,"retry restores health")
    for i in 2400:
        var d = game.duel
        if not d: break
        if d.phase=="wind" and d.timer<.095 and d.guard==0: tap(KEY_K)
        if d.counter>0: tap(KEY_J)
        await physics_frame
    check(game.page=="won" and game.awakened,"parry and counter defeat the guardian")
    game.menu("journey")
    check(game.page=="play" and not game.ronin.visible,"exploration continues")
    await game.get_node("Sound").stop()
    game.queue_free()
    await process_frame
    print(checks," native checks, ",failed," failures")
    quit(1 if failed else 0)
