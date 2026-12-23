---
title: "Walking bodies"
description: "The ground group that makes the engine walk, jump and climb a body, the held keys that put it in states such as sprinting or crouched, and the factors those states give its numbers."
kind: explanation
area: modding
sidebar:
  label: "Walking bodies"
  order: 55
---

A **walking body** is an instance of an archetype that writes a `ground`
group. The engine moves it: it walks where its player's keys ask, jumps,
climbs steps, stops at slopes too steep for it, falls and lands. Everything it
can do on the ground is a number in that group, and your code does nothing per
frame for any of it.

An archetype with no `ground` group is not moved by the engine at all, **even
when a player controls it**: the player's keys reach nothing. Write the group
on every body kind a player is meant to walk with.

## A body that walks

The bundled `ironlark:freeroam` mod's mannequin, with only what walking needs:

```toml
[mod]
version = "0.1.0"

[[needs]]
mod = "ironlark:std"
version = "^0.1"

[[declares.model]]
id = "mannequin"
file.path = "mannequin.glb"
rig-spec = "ironlark:std/rig-spec/humanoid"

[[declares.archetype]]
id = "mannequin"
model = "mannequin"
shape.kind = "capsule"
shape.radius = 0.3
shape.height = 1.8
ground.speed = 4.5
ground.acceleration = 40.0
ground.braking = 20.0
ground.turn-speed = 720.0
ground.jump-height = 1.28
ground.step-height = 0.3
ground.slope-limit = 45.0
ground.backward-factor = 0.7
```

The `shape` is what the body collides and walks with, so a walking body needs
one. An archetype that writes a `ground` group and no `shape` is not moved,
and the session log says so when the mod loads:

```text
registry: '<author>:<mod>' archetype '<id>' writes a ground group and no shape to walk with, so nothing moves its bodies
```

A walking body nobody controls is still under the engine: it falls, lands
and stands where it came to rest, and it keeps the facing it has.

## The `ground` group

| Key | Unit | Required | Meaning |
|---|---|---|---|
| `ground.speed` | metres a second | **yes** | The speed the body moves at when its keys ask it to move. |
| `ground.acceleration` | metres a second, each second | **yes** | How fast it gains speed toward the speed asked. |
| `ground.braking` | metres a second, each second | no | How fast it loses speed when less is asked. Left out, it is the same as `acceleration`. |
| `ground.turn-speed` | degrees a second | **yes** | How fast the body turns, for every turn but the one described [below](#which-way-a-body-faces). |
| `ground.jump-height` | metres | **yes** | How high a jump lifts the body. |
| `ground.step-height` | metres | **yes** | The tallest step it walks up without a jump. |
| `ground.slope-limit` | degrees | **yes** | The steepest slope it can walk up. |
| `ground.backward-factor` | share of `speed`, 0 to 1 | no | The share of its speed the body keeps moving backward. Left out, it is 1: backward is as fast as forward. |
| `ground.sideways-factor` | share of `speed`, 0 to 1 | no | The share of its speed the body keeps moving to its side. Left out, it is 1. |

A body moving between forward and sideways, or between backward and sideways,
gets a share between the two.

What the group refuses, each with the message the log prints, takes the whole
manifest with it:

- **A required key left out.** Every key but `braking` and the two factors
  must be written:
  `archetype 'mannequin' writes a ground group without ground.jump-height, ground.slope-limit; a ground group writes every key but braking and the factors`
- **A number below zero.**
  `archetype 'mannequin' writes ground.speed = -4.5, below zero; write a number of zero or more`
- **A number that is not finite**, such as `inf` or `nan`.
  `archetype 'mannequin' writes ground.speed as no finite number; write a number of zero or more`
- **A factor above 1.**
  `archetype 'mannequin' writes ground.backward-factor = 1.5, above 1; a factor is a share of speed, from 0 to 1`
- **A key the group does not hold**, such as a misspelt one.

## Which way a body faces

A body its player controls faces exactly the way the player's camera looks,
however fast the camera turns. `ground.turn-speed` does not slow that turn; it
is the rate of every other turn the engine makes the body. A body nobody
controls keeps the facing it has.

The movement keys are relative to the camera, and so to the body's facing:
the key that moves backward moves the body at `ground.speed` times
`ground.backward-factor`.

## Held keys put a body in states

A body kind can carry [state machines](/modding/mod/archetypes/#a-body-that-animates-from-its-movement):
named sets of states a body is in one of at a time. `held-inputs` moves a
machine by the keys the controlling player holds down, and `state-factors`
changes the body's numbers while it is in some states. Together they make a
body walk slowly, sprint or crouch.

`ironlark:std` declares the pieces every body can share:

| Declared | Named in full | What it is |
|---|---|---|
| state machine `pace` | `ironlark:std/state-machine/pace` | States `slow`, `normal` and `fast`; it starts in `normal`, and any state can follow any other. |
| state machine `stance` | `ironlark:std/state-machine/stance` | States `upright` and `lowered`; it starts in `upright`, and either can follow the other. |
| input hook `walk` | `ironlark:std/hook/walk` | Left and right Ctrl by default. |
| input hook `sprint` | `ironlark:std/hook/sprint` | Left and right Shift by default. |
| input hook `crouch` | `ironlark:std/hook/crouch` | C by default. |

They are ordinary declarations: the three hooks are in the player's controls
menu with every other mod's, and the player rebinds them there. An input hook
needs no code behind it; `ironlark:std` has none, and a hook a body reads
through `held-inputs` needs none either (see [Input hooks](/modding/presentation/input/)).

The freeroam mannequin carries both machines and moves them by the three
hooks. Added to the archetype block above:

```toml
state-machines = [
  "ironlark:std/state-machine/movement",
  "ironlark:std/state-machine/pace",
  "ironlark:std/state-machine/stance",
]
held-inputs = [
  { input = "ironlark:std/hook/sprint", to = "fast" },
  { input = "ironlark:std/hook/walk", to = "slow" },
  { input = "ironlark:std/hook/crouch", to = "lowered" },
]
state-factors = [
  { states = ["slow", "upright"], speed = 0.31111111 },
  { states = ["fast", "upright"], speed = 1.42222222 },
  { states = ["lowered"], speed = 0.33, height = 0.80 },
]
```

Upright, the mannequin walks at 4.5 times 0.31111111, which is 1.4 metres a
second, and sprints at 4.5 times 1.42222222, which is 6.4. Crouched, it moves
at 4.5 times 0.33 whatever its pace, because the two pace records hold only
while it is upright.

### `held-inputs`

Each record says: while this input is held, put its machine in this state.

| Key | Meaning |
|---|---|
| `input` | An input hook, in full as `author:mod/hook/<id>`, or by its bare id when your own mod declares it. An input counts as held while any of the controls bound to it is down. |
| `to` | A state of one of the machines the archetype carries. The machine is the one that has this state. May be left out; see below. |

A record without `to` moves nothing. While its input is held, that input
counts as not held for every record written after it, so an earlier record
switches a key off for the records below it:

```toml
held-inputs = [
  { input = "ironlark:std/hook/crouch" },
  { input = "ironlark:std/hook/sprint", to = "fast" },
  { input = "ironlark:std/hook/crouch", to = "lowered" },
]
```

Here crouch never puts `stance` in `lowered`: the first record takes it out
before the third is read. Sprint is not affected.

How the states follow the keys:

- **The first record wins.** When several held inputs ask one machine for a
  state, the record written first decides. The mannequin lists sprint before
  walk, so holding both sprints, and letting go of sprint walks.
- **Nothing held, the machine goes back to the state it starts in.** Releasing
  crouch puts `stance` back in `upright`; releasing sprint and walk puts `pace`
  back in `normal`.
- **A body does not grow into a wall.** A move to a state that makes the body
  taller waits until the taller body fits where it stands. A mannequin
  crouched under a low beam stays `lowered` after crouch is released, and
  stands up on its own once it has walked out from under.
- **Only while a player controls the body.** A body nobody controls stays in
  the states it was left in.

`held-inputs` may name at most 16 different inputs and move at most 8
machines. What it refuses, by message:

- `archetype 'mannequin' names 17 inputs in held-inputs; it may name at most 16`
  takes the whole manifest with it.
- `archetype 'mannequin' names input 'ironlark:std/hook/run' in held-inputs, which no enabled mod declares as an input hook`
- `archetype 'mannequin' puts input 'ironlark:std/hook/crouch' to 'crouched' in held-inputs, which is no state of a machine it carries`
- `archetype 'mannequin' moves 9 state machines by held-inputs; it may move at most 8`

The last three are checked when the session starts, against every enabled
mod; the archetype is then left out of the session, and the rest of the mod
loads.

### `state-factors`

Each record multiplies the body's `ground` numbers while the body is in
every one of its `states`.

| Key | Required | Meaning |
|---|---|---|
| `states` | **yes** | States of the machines the archetype carries; the record holds while the body is in all of them. At most one state per machine. |
| `speed` | no | Multiplies `ground.speed`. |
| `acceleration` | no | Multiplies `ground.acceleration`. |
| `braking` | no | Multiplies `ground.braking`. |
| `turn-speed` | no | Multiplies `ground.turn-speed`. |
| `jump-height` | no | Multiplies `ground.jump-height`. |
| `height` | no | Multiplies the height of the body's `shape`, measured from its feet: what it collides and walks with. What it looks like comes from its animations, [below](#showing-the-states). |

Each factor is a plain number of zero or more; a factor left out is 1, which
changes nothing. `ground.step-height`, `ground.slope-limit` and the two
direction factors are the kind's own and no state changes them.

**When several records hold at once, their factors multiply.** A body in two
states that each have a record with `speed = 0.5` moves at a quarter of its
speed. Write the records so that the ones meant to exclude each other name
states that cannot hold together, as the mannequin's pace records name
`upright`.

What it refuses, by message:

- `archetype 'mannequin' writes speed = -0.33 in the state-factors record of 'lowered'; a factor is a finite number of zero or more`
  takes the whole manifest with it.
- `archetype 'mannequin' names state 'crouched' in state-factors, which is no state of a machine it carries`
- `archetype 'mannequin' names 'slow' and 'fast' in one state-factors record, both states of 'ironlark:std/state-machine/pace', which is in one state at a time`

The last two leave the archetype out of the session when it starts.

## Showing the states

`state-animations` picks what a body shows from the states it is in, and a
record may name states of several machines. The mannequin's states `still`,
`moving` and `airborne` belong to `ironlark:std/state-machine/movement`, which
the engine's own events move, as on
[Archetypes](/modding/mod/archetypes/#a-body-that-animates-from-its-movement);
`lowered` belongs to `stance`. Its records:

```toml
state-animations = [
  { states = ["still"], animations = ["ironlark:action-adventure/animation/idle"] },
  { states = ["moving"], animations = ["ironlark:action-adventure/animation/idle", "ironlark:action-adventure/animation/walking", "ironlark:action-adventure/animation/running", "sprinting"] },
  { states = ["airborne"], animations = ["ironlark:action-adventure/animation/falling"] },
  { states = ["still", "lowered"], animations = ["ironlark:action-adventure/animation/crouch-idle"] },
  { states = ["moving", "lowered"], animations = ["ironlark:action-adventure/animation/crouch-idle", "ironlark:action-adventure/animation/crouch-walk"] },
]
```

Of the records whose states all hold, the body shows **the one naming the
most states**, and on a tie the one written earlier. A crouched mannequin
standing still is in `still` and in `lowered`: both the `still` record and the
`still` and `lowered` record hold, and the second names more states, so it
shows the crouch idle. Upright, only the `still` record holds. A record needs
no state of every machine: the `moving` record shows whatever the pace.

A record naming several states is refused when it names two states of one
machine, since it would never show, and when it writes `at-end`, since only a
record naming one state may say how its animation ends:

- `archetype 'mannequin' names 'still' and 'moving' in one state-animations record, both states of 'ironlark:std/state-machine/movement', which is in one state at a time, so the record would never show`
- `archetype 'mannequin' writes at-end in the state-animations record of 'still', 'lowered'; a record naming several states loops, so write at-end only in a record naming one state`

Two records naming the same states are refused too, since the later would
never show. How the animations of one record blend by speed is on
[Archetypes](/modding/mod/archetypes/#a-body-that-animates-from-its-movement).

## What walking bodies collide with

A walking body is stopped by every shape archetype that is `solid`, which is
the default: `solid` alone makes its instances block movement, with or
without `interact` or `contact`. A shape written `solid = false` lets bodies
pass through. `solid` acts through the `shape`, so write one on any archetype
whose instances should block. The
freeroam mod's low beam, which the crouched mannequin passes under, is a plain
solid box:

```toml
[[declares.archetype]]
id = "beam"
shape = { kind = "box", size = [3.0, 0.4, 3.0] }
material = { color = "#8a8f99" }
replication = "static"
```

Every key on this page is also listed with the rest of the archetype block in
[the manifest reference](/modding/mod/manifest/#declaresarchetype).
