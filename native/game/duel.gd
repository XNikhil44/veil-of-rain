extends RefCounted
# All durations in seconds. Only the session moves bodies and plays sound.
signal cue(event: String)
const PARRY = .15
const REACH = 2.65
const SWING = .24
const MOVES = [
    {"name":"Cut", "time":.78, "damage":20, "reach":2.65},
    {"name":"Quick", "time":.51, "damage":14, "reach":2.45},
    {"name":"Heavy", "time":1.18, "damage":34, "reach":3.1}
]
var hp = 100
var enemy_hp = 150
var stamina = 100.0
var delay = 0.0
var cooldown = 0.0
var guard = 0.0
var guard_lock = 0.0
var dodge = 0.0
var dodge_lock = 0.0
var wind = 0.0
var swing = 0.0
var counter = 0.0
var riposte = false
var hurt = 0.0
var phase = "seek"
var timer = .64
var turn = 0
var move = MOVES[0]

func pay(cost):
    stamina = maxf(stamina-cost,0)
    delay = .38

func act(key):
    if hp <= 0 or enemy_hp <= 0 or dodge > 0 or hurt > 0:
        return false
    match key:
        "dodge":
            if dodge_lock > 0 or stamina < 26: return false
            dodge = .22
            dodge_lock = .58
            guard = 0
            wind = 0
            swing = 0
            pay(26)
        "guard":
            if guard_lock > 0: return false
            guard = PARRY
            guard_lock = .34
            wind = 0
            swing = 0
        "cut":
            if guard > 0 or cooldown > 0 or (stamina < 12 and counter <= 0):
                return false
            riposte = counter > 0
            if not riposte: pay(12)
            counter = 0
            wind = .11
            cooldown = .39
        _: return false
    cue.emit(key)
    return true

func tick(dt, distance):
    if hp <= 0 or enemy_hp <= 0: return
    for key in ["delay","cooldown","guard_lock","dodge_lock","counter","swing","hurt"]:
        set(key,maxf(0,get(key)-dt))
    if delay <= 0: stamina = minf(100,stamina+dt*32)
    if wind > 0:
        wind = maxf(0,wind-dt)
        if wind == 0:
            swing = SWING
            if distance <= REACH:
                enemy_hp = maxi(0,enemy_hp-(48 if riposte else 18))
                cue.emit("hit")
                if enemy_hp == 0: return
    timer = maxf(0,timer-dt)
    if timer == 0:
        match phase:
            "seek":
                if distance <= 2.12:
                    move = MOVES[turn % MOVES.size()]
                    turn += 1
                    phase = "wind"
                    timer = move.time
                    cue.emit("warn")
            "wind":
                phase = "swing"
                timer = SWING
                if distance > move.reach or dodge > 0:
                    cue.emit("miss")
                elif guard > 0:
                    phase = "stunned"
                    timer = 1.18
                    counter = .87
                    guard = 0
                    cooldown = 0
                    stamina = minf(100,stamina+26)
                    cue.emit("parry")
                else:
                    hp = maxi(0,hp-move.damage)
                    hurt = .22
                    wind = 0
                    cue.emit("wound")
            _:
                phase = "seek"
                timer = .5
    guard = maxf(0,guard-dt)
    dodge = maxf(0,dodge-dt)
