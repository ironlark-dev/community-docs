---
title: "mod.toml reference"
description: "Every key a mod manifest may carry, with the refusal each mistake earns. It is short on purpose: a manifest declares only what the install path cannot."
kind: reference
area: modding
sidebar:
  label: "mod.toml"
  order: 20
---

The manifest is how a mod tells the host what it is. Unknown keys under
`[declares]` are **rejected**, not skipped — a silently ignored typo is a
declaration that never applied with nothing saying so — and a manifest that
fails takes its whole mod out, loudly, naming the file and the mistake.

Two real manifests, from the bundled mods. `ironlark:echo`, the smallest mod
with both halves:

```toml
[mod]
version = "0.1.0"
description = "Client-realm smoke test: proves a round trip through the host."

# Its signal and its request are declared in protocol.proto beside this file.
# What is left here is the hook the player presses, because the binding is
# operator-and-player-facing configuration.
[declares.server]
hooks = ["on_join"]

[declares.client]
input-hooks = [
  { id = "echo", default-bindings = ["key:f"] },
]
```

And `ironlark:watchman`, a mod with a dependency and two archetypes:

```toml
[mod]
version = "0.1.0"
description = "A statue that glows while it has line of sight to any player."

[[needs]]
mod = "ironlark:freeroam"
version = "^0.1"

[[declares.model]]
id = "watchman"
file.path = "watchman.glb"

[[declares.model]]
id = "wall"
file.path = "wall.glb"

[[declares.archetype]]
id = "watchman"
model = "watchman"
replication = "static"

[[declares.archetype]]
id = "wall"
model = "wall"
replication = "static"
contact = true

[declares.server]
hooks = ["on_tick"]
```

## `[mod]`

| Key | Required | Meaning |
|---|---|---|
| `version` | **yes** | The mod's own semantic version (`1.2.3`). Self-reported, so never evidence of what the bytes are — but it **is** what other mods' `[[needs]]` ranges are matched against, so a version that is not semver refuses the manifest. |
| `kind` | no | Absent means an ordinary mod. The one other value is `"pack"` — a mod that is only pins; see [Dependencies](/modding/mod/dependencies/). An unknown value refuses. |
| `description` | no | Free text for humans and launchers; the engine ignores it. |
| `roles` | no | Session roles this mod can fill. `["gamemode"]` is the only role implemented; an unknown role name refuses the manifest rather than being ignored. A role is a statement of capability — the server still names the one holder per session, and unselected candidates stay unloaded. |
| `body-permissions` | no | The decoration rows this mod writes on player bodies — today exactly `label`. Declaring one is the whole permission: enabling the mod appoints it, and the session-start log is the receipt. A row the host does not classify as decoration refuses the manifest. See [Body decoration](/modding/presentation/body-decoration/). |

**There is no `name` key, and adding one does nothing.** A mod's name is its
directory and its namespace is the directory above:
[identity is the install path](/modding/mod/identity/). `[mod]` is the one
table where unknown keys are tolerated, because it carries documentation the
host has no use for.

## `[[needs]]`

One block per mod this one requires: `mod` is the full id, `version` a semver
range.

```toml
[[needs]]
mod = "ironlark:freeroam"
version = "^0.1"
```

A `mod` that is not an `author:mod` id, or a `version` that is not a version
requirement, refuses the manifest. A mod that needs itself refuses. The whole
grammar — ranges, load order, packs — is
[Dependencies](/modding/mod/dependencies/).

## `[declares]`

Optional as a whole: a mod that declares nothing parses fine. Everything a mod
claims a name for lives under this one word, and what you declare here is
addressable as `author:mod/<kind>/<name>` — the table of all the kinds is
[Declarations](/modding/mod/declarations/). Signals and requests are **not**
declared here: they live in `protocol.proto` beside the manifest (see
[The protocol schema](/modding/mod/protocol-schema/)).

| Key | Meaning |
|---|---|
| `rig-spec` | Repeated `[[declares.rig-spec]]` blocks: a skeleton the engine knows by name; [below](#declaresrig-spec). |
| `bone-map` | Repeated `[[declares.bone-map]]` blocks: a table of a rig's bone names as one kind of file spells them; [below](#declaresbone-map). |
| `model` | Repeated `[[declares.model]]` blocks; [below](#declaresmodel). |
| `animation` | Repeated `[[declares.animation]]` blocks; [below](#declaresanimation). |
| `sound` | Repeated `[[declares.sound]]` blocks: one sound the mod ships. The envelope is enforced when the session admits the sound: at most 4 MiB per file, 15 seconds decoded, 48 kHz, 2 channels — a declared sound that is missing or outside it takes the mod out of the session. See [Sound](/modding/presentation/sound/). |
| `archetype` | Repeated `[[declares.archetype]]` blocks; the table below. |
| `server`, `client` | One section per half; the next heading. |

Declared content names — sounds, models, animations, archetype ids, hook ids — are
lowercase letters and digits in words joined by single hyphens, starting with a letter:
`m4-carbine`. **No underscores**, which is the one that
bites: `door_open` refuses the manifest. That applies to the filenames you
declare too, so ship `door-open.wav`, not `door_open.wav`. Uppercase is
rejected, not folded.

## `[declares.server]` and `[declares.client]`

One section per half. **The section existing is the statement that the half
exists** — that its component ships and its `init` runs. A section with no
`hooks` key, or an empty list, is a half that answers to `init` and nothing
else. A manifest with no `[declares.client]` section ships no client half.

```toml
[declares.server]
hooks = ["on_join", "on_leave", "on_tick"]
```

Each entry of `hooks` is one of two shapes, in the Cargo dependency idiom:

**A bare string names an engine hook.** The words a server half may list:
`on_join`, `on_leave`, `on_tick`, `on_interact`, `on_contact`,
`on_control_changed`. A client half
may list `on_tick`. Everything else refuses, each mistake by name:

- `init` — mandatory, so declaring it says nothing.
- `on_signal`, `on_request` — the schema declares them: a subscription or an
  owned request in `protocol.proto` is the statement, not a listed word.
- a hook the other half is called on, a word no hook is spelled with, or the
  same word twice.

**One record in `input-hooks` declares a hook of the mod's own** — an input
hook the player can press, reaching the client half's handler of the same name:

```toml
[declares.client]
input-hooks = [
  { id = "echo", default-bindings = ["key:f"] },
]
```

| Key | Meaning |
|---|---|
| `id` | The hook's name, written like every declared name, with `-` between words; the client half's handler is the same name with `_`, so `id = "switch-model"` reaches `switch_model`. An `id` with `_` refuses, naming the spelling to write. It may not shadow an engine hook's name, and one id is declared once. |
| `default-bindings` | The controls that reach it until the player rebinds: `"<device>:<control>"`, device one of `key`, `pad`, `mouse`. A control the host does not serve refuses, naming it. Optional: a hook without it waits for the player to bind it, and so does an empty list. |

Input is the client realm's: declaring `input-hooks` under `[declares.server]`
refuses — a server half has no player at a keyboard. See
[Input](/modding/presentation/input/).

## `[[declares.rig-spec]]`

A skeleton the engine knows by name. A mod that declares one carries the glTF file that holds its rest pose.

```toml
[[declares.rig-spec]]
id = "humanoid"
file.path = "humanoid.glb"
required-bones = ["hips", "spine", "head", "leftFoot", "rightFoot"]
bones-touching-ground = ["leftFoot", "rightFoot"]
```

| Key | Required | Meaning |
|---|---|---|
| `id` | **yes** | Name within this mod; a model, an animation or a bone map names it as `rig-spec`. |
| `file.path` | **yes** | glTF/`.glb` file beside `mod.toml`. |
| `required-bones` | no | The bones a model must map for this rig to accept it. |
| `bones-touching-ground` | no | The bones a body walks on; the first one written starts each step. |

## `[[declares.bone-map]]`

A table of a rig's bone names as one kind of file spells them, so every file of that kind maps without anyone describing it. The engine detects a file's bone map by its names.

```toml
[[declares.bone-map]]
id = "mixamo"
rig-spec = "humanoid"
bones = [
  { bone = "head", original = "mixamorig:Head" },
  { bone = "hips", original = "mixamorig:Hips" },
]
```

| Key | Required | Meaning |
|---|---|---|
| `id` | **yes** | Name within this mod. |
| `rig-spec` | one of | The rig this table maps onto. |
| `bone-map` | one of | Another bone map to build on; the rig comes with it. A block naming neither, or both, refuses. |
| `bones` | no | Records of `bone`, the rig's bone, and `original`, its name in the file. A bone listed twice refuses. |

## `[[declares.model]]`

One block per model file. Archetypes show it by its `id`; every archetype
showing one model shares one load.

```toml
[[declares.model]]
id = "mannequin"
file.path = "mannequin.glb"
rig-spec = "ironlark:std/rig-spec/humanoid"
```

| Key | Required | Meaning |
|---|---|---|
| `id` | **yes** | Name within this mod; an archetype's `model` names it. Two blocks with one `id` refuse the manifest. |
| `file.path` | **yes** | glTF/`.glb` file beside `mod.toml`. |
| `rig-spec` | no | The rig the file's skeleton maps onto, in full (`author:mod/rig-spec/<id>`) when it is another mod's. The engine detects which bone map of that rig's mod fits the file's names. A model naming neither `rig-spec` nor `bone-map` is shown as it is, with no rig. |
| `bone-map` | no | The one line naming the file's bone map, when the engine should not detect it. Never beside `rig-spec`. |
| `bones` | no | Records of `bone` and `original`, for a bone whose name in the file differs from the rig's. Refused when the block names no `rig-spec` or `bone-map` for them to map onto. |

**Bones are read from the file by default, and nobody has to describe them.**
The `bones` list is an option for a bone whose name in the file differs from the
rig's. Every block naming one file shares one mapping, and the file is read
once. A model declares no animation: every animation is its own block.

An archetype naming a model no block declares refuses the manifest.

## `[[declares.animation]]`

One block per animation. Mod code plays it by `id`, and another mod names it
`author:mod/animation/<id>`.

```toml
[[declares.animation]]
id = "sprinting"
file.path = "mannequin.glb"
file.animation = "sprinting"
velocity-forward = 7.7
```

| Key | Required | Meaning |
|---|---|---|
| `id` | **yes** | Name within this mod. |
| `file.path` | **yes** | glTF/`.glb` file beside `mod.toml`. |
| `file.animation` | no | The animation's name inside the file; a file that holds one animation needs no line. |
| `rig-spec`, `bone-map`, `bones` | no | What the file's bones map onto, written as on a model block, when no other block of the same file states it. |
| `velocity-forward` | no | The forward speed, in metres per second, the animation was made for. |

## `[[declares.archetype]]`

One block per entity recipe this mod publishes. What each flag does in play is
[Archetypes](/modding/mod/archetypes/).

An archetype's content is a `model`, a `shape`, or both: beside a model, the
shape is what it collides with and the model what it looks like. Declaring
neither refuses the manifest.

| Key | Required | Default | Meaning |
|---|---|---|---|
| `id` | **yes** | — | Name within this mod. Your own code spawns it by this bare name; another mod spawns it as `author:mod/archetype/<id>`. |
| `model` | one of | — | The `id` of a `[[declares.model]]` block in this manifest. |
| `shape` | one of | — | A host-built primitive; the table below. |
| `visible` | no | `true` | Shapes only: `false` keeps the collision and the touch events but renders nothing. Refused beside a `model` — that flag is for shapes. |
| `material` | no | neutral grey | Shapes only: `{ color = "#rrggbb" }` or `"#rrggbbaa"`, hex only. Refused beside a `model` — a model carries its own. |
| `replication` | no | `dynamic` | `static`, `dynamic` or `high-frequency`. |
| `interact` | no | `false` | Use-presses on instances reach this mod's `on_interact`. |
| `contact` | no | `false` | Touch edges on instances reach this mod's `on_contact`. |
| `solid` | no | `true` | On a shape, makes instances block movement, with or without `interact` or `contact`; `false` makes a pass-through trigger volume. |
| `ground.*` | no | — | What the engine needs to walk the archetype's bodies: `speed`, `acceleration`, `braking`, `turn-speed`, `jump-height`, `step-height`, `slope-limit`, `backward-factor`, `sideways-factor`. Left out, the engine does not move its bodies, even when a player controls one. Units, defaults and refusals: [Walking bodies](/modding/mod/walking-bodies/#the-ground-group). |
| `held-inputs` | no | — | Records of `input` and `to`: while the controlling player holds the input hook, its machine is put in the state `to`. See [Walking bodies](/modding/mod/walking-bodies/#held-inputs). |
| `state-factors` | no | — | Records of `states` and any of `speed`, `acceleration`, `braking`, `turn-speed`, `jump-height`, `height`: factors on the `ground` numbers and the shape's height while the body is in all of `states`. Records that hold together multiply. See [Walking bodies](/modding/mod/walking-bodies/#state-factors). |

### `shape`

One inline table naming a `kind` and its dimensions. The set is closed; an
unknown kind refuses.

| Kind | Dimensions | Example |
|---|---|---|
| `box` | `size = [x, y, z]` | `shape = { kind = "box", size = [4.0, 3.0, 4.0] }` |
| `sphere` | `radius` | `shape = { kind = "sphere", radius = 0.7 }` |
| `capsule` | `radius`, `height` | `shape = { kind = "capsule", radius = 0.4, height = 1.9 }` |
| `cylinder` | `radius`, `height` | `shape = { kind = "cylinder", radius = 0.5, height = 1.3 }` |

Every length is a **full extent** in meters, and every dimension must be a
positive finite number. `capsule.height` is the full height with both caps, as
in Unity and Godot, so a capsule copied from either keeps its size.

The same numbers build the visual mesh and the collider, so what you see is
exactly what collides. A `material` colour with alpha below `ff` renders the
shape translucent and double-sided, so a player inside the volume still sees
it.

## Packs

`kind = "pack"` under `[mod]` makes the manifest only pins: a suite an author
ships and tests together.

```toml
[mod]
version = "2.3.0"
kind = "pack"

[[needs]]
mod = "username:ak12"
version = "=1.4.1"
```

A pack declares nothing — any `[declares]` content refuses — and every need
must pin exactly (`=x.y.z`): a range there would freeze whatever the range
happened to resolve to. See [Dependencies](/modding/mod/dependencies/).

## What is not in here

The manifest does not carry the mod's name
([the install path does](/modding/mod/identity/)), its signals or requests
([the schema does](/modding/mod/protocol-schema/)), permissions
([the server's grants do](/server/grants/)), or settings. A manifest still
written against the previous declaration grammar is refused by name, each dead
key saying where its declarations went; see
[Troubleshooting](/modding/troubleshooting/).
