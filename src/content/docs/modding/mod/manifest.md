---
title: "mod.toml keys"
description: "This page gives each key of the mod.toml file with its type and its effect."
kind: reference
area: modding
sidebar:
  order: 20
---

`mod.toml` is the file in the folder of a mod that gives the contents of the mod. The engine reads it before it loads the mod. The macros of the SDK also read it when you make the code of the mod.

A mod can have two halves of code: a server half and a client half. Each half is a `.wasm` file.

This page uses four words for the parts of the file:

| Word | Part of the file |
|---|---|
| table | A group that starts with `[name]`, for example `[mod]` |
| block | A group that starts with `[[name]]`, for example `[[needs]]` |
| key | A line `key = value` |
| record | A value `{ ... }` in a list |

## The smallest manifest

`ironlark-cli mod create` writes this manifest:

```toml
[mod]
version = "0.1.0"
```

For a mod that has only code, no more keys are necessary.

## An example manifest

This manifest declares a model, a sound, an archetype that a player can use, and one input hook of the client half.

```toml
[mod]
version = "0.1.0"
description = "A container that a player can use."

[[declares.model]]
id = "container"
file.path = "container.glb"

[[declares.sound]]
id = "open-lid"
file.path = "open-lid.wav"

[[declares.archetype]]
id = "container"
model = "container"
interact = true

[declares.client]
input-hooks = [
  { id = "show-hint", default-bindings = ["key:h"] },
]
```

| Key or group | Effect |
|---|---|
| `version = "0.1.0"` | The version of the mod. |
| `description` | Text for persons. The engine does not use it. |
| `[[declares.model]]` | The model `container`, from the file `container.glb` in the folder of the mod. |
| `[[declares.sound]]` | The sound `open-lid`, from the file `open-lid.wav`. |
| `[[declares.archetype]]` | A type of entity with the `id` `container`. It shows the model `container`. |
| `interact = true` | When a player uses an entity of this type, the engine starts the function `on_interact` in the server half of this mod. |
| `[declares.client]` | The table of the client half. |
| `input-hooks` | The input hook `show-hint`. The engine starts the function `show_hint` in the client half when the player pushes the control `key:h` and when that push ends. |

## Where the hooks are

A manifest does not contain a list of hooks. The engine does not load a mod with a `hooks` key in `[declares.server]` or `[declares.client]`. For `[declares.server]`, the cause in the log is "its manifest is invalid: [declares.server] has a hooks list, which a manifest does not have now; remove the line: ironlark::server::hooks!(..) in the code of the half names its hooks".

The code of each half gives its hooks in a macro:

```rust
ironlark::server::hooks!(init, on_interact);
ironlark::client::hooks!(init, show_hint);
```

The macro writes the engine hooks of the half, for example `init` and `on_interact`, into a part of the `.wasm` file with the name `ironlark-hooks`. The engine reads them from that part. The input hooks of a client half come from `[declares.client]`.

## An incorrect manifest

The engine examines the manifest at three times:

| When | Parts that the engine examines | If a part is not correct |
|---|---|---|
| When it finds the mod | All tables, blocks, keys and records, but not the parts in the next two rows | The engine does not load the mod. |
| When a session starts | The states, state machines, animations and input hooks that an archetype gives, against the enabled mods | The engine does not use that archetype. The message in the log ends with "it is not indexed". |
| When a session starts | Each record of `start-values` | The engine does not use that record. It uses the other parts of the archetype. |

When the engine does not load the mod, it writes this message in the log at the level `ERROR`:

```text
skipping mod <author>:<mod>: <cause>; none of the mod's content or code will be available (manifest <path>)
```

The cause tells which key or value is not correct. These are seven causes:

| Manifest | Cause in the log |
|---|---|
| A `name` key in `[mod]` | `its manifest is invalid:`, the line and the column in the file, and "unknown field `name`, expected one of `version`, `kind`, `description`, `roles`, `body-permissions`" |
| A `hooks` key in `[declares.server]` | "its manifest is invalid: [declares.server] has a hooks list, which a manifest does not have now; remove the line: ironlark::server::hooks!(..) in the code of the half names its hooks" |
| `id = "open_lid"` in `[[declares.sound]]` | `its manifest is invalid:`, the line and the column in the file, and "a sound is named 'open_lid'; a declared id is lowercase letters and digits in words joined by single '-', starting with a letter: 'm4-carbine'" |
| A `state-animations` record of an archetype that names one state two times | `its manifest is invalid:`, the line and the column in the file, and "archetype '<id>' names state '<state>' twice in one state-animations record; write each state once" |
| A `state-animations` record of an archetype that names one animation two times | `its manifest is invalid:`, the line and the column in the file, and "archetype '<id>' names animation '<animation>' twice in one state-animations record; write each animation once" |
| Two `state-animations` records of an archetype with the same states | `its manifest is invalid:`, the line and the column in the file, and "archetype '<id>' names '<state>', '<state>' in two state-animations records, so the later never shows; take one of them out" |
| `at-end` in a `state-animations` record with more than one state | `its manifest is invalid:`, the line and the column in the file, and "archetype '<id>' writes at-end in the state-animations record of '<state>', '<state>'; a record naming several states loops, so write at-end only in a record naming one state" |

The macros `ironlark::declares!` and `ironlark::client::hooks!` read `mod.toml` when you make the code. They give an error for an unknown key and for an `id` that does not obey the rule. They also give an error for a form that the engine does not accept. For example: "../mod.toml: [mod] writes `name`, which is no key of it; it holds `version`, `kind`, `description`, `roles`, `body-permissions`". They do not examine all values. Thus a manifest can give no error when you make the code, and then the engine does not load the mod (refer to [`[[declares.state-machine]]`](#declaresstate-machine)).

## `[mod]`

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `version` | text | yes | The version of the mod, in the form `"1.2.0"`. The engine compares it with the `[[needs]]` blocks of other mods. |
| `kind` | text | no | The only value is `"pack"`: a mod that only gives a set of other mods, each with one version (refer to [Depend on another mod](/modding/mod/dependencies/)). With no `kind`, the mod is a usual mod. |
| `description` | text | no | Text for persons. The engine does not use it. |
| `roles` | list of text | no | The tasks that this mod can do in a session. The only value is `"gamemode"` (refer to [What a gamemode does](/modding/gamemodes/)). |
| `body-permissions` | list of text | no | The components that this mod can write on the body of each player, for example `"label"`. The engine accepts only the components that it lets a mod write on a body (refer to [Show text above players](/modding/presentation/body-decoration/)). |

There is no `name` key. The folder of the mod gives `<author>:<mod>` (refer to [Mod ID and names](/modding/mod/identity/)).

## `[[needs]]`

One block for each mod that is necessary for this mod.

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `mod` | text | yes | The other mod, `"<author>:<mod>"`. |
| `version` | text | yes | The versions of the other mod that this mod can use, for example `"^0.2"` or `"=1.4.1"`. |

The engine does not load the mod if two blocks give one mod, or if a block gives this same mod. A mod with `kind = "pack"` gives one version in each block (`"=1.4.1"`), and it has no `[declares]`, `roles` or `body-permissions`. Refer to [Depend on another mod](/modding/mod/dependencies/) for the forms of a version range and the sequence of load.

## `[declares]`

`[declares]` holds the blocks of the mod and the tables of the two halves. All of them are optional.

| Group | Contents |
|---|---|
| `[[declares.sound]]` | A sound file |
| `[[declares.model]]` | A model file |
| `[[declares.animation]]` | An animation in a file |
| `[[declares.rig-spec]]` | A standard set of bones |
| `[[declares.bone-map]]` | The names of bones in one type of file |
| `[[declares.state-machine]]` | A set of states and the changes between them |
| `[[declares.component]]` | A component with fields |
| `[[declares.archetype]]` | A type of entity |
| `[declares.server]`, `[declares.client]` | The input hooks of a half |

Signals and requests are not in the manifest. They are in `protocol.proto` (refer to [protocol.proto format](/modding/mod/protocol-schema/)).

These rules apply to all blocks:

- An `id` is "lowercase letters and digits in words joined by single '-', starting with a letter". Each state in `states` and each `id` of a field or an input hook obeys the same rule.
- The engine does not load the mod if two blocks of `sound`, `model`, `animation`, `rig-spec`, `bone-map`, `state-machine` or `component` have one `id`.
- `file.path` is a path in the folder of the mod. It does not start with `/`, and it does not contain `..` or `\`.
- An `id` with no `:` gives a block of this mod. A block of a different mod has the full form `"<author>:<mod>/<kind>/<id>"`, for example `"<author>:<mod>/rig-spec/<id>"`. `<kind>` is the word after `declares.`, or `hook` for an input hook. That mod must be in `[[needs]]`.

## `[[declares.sound]]`

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the sound. Code plays the sound by this `id`. |
| `file.path` | text | yes | The sound file. |

Refer to [Play a sound](/modding/presentation/sound/) for the types of file and their limits.

## `[[declares.model]]`

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the model. The `model` key of an archetype uses it. |
| `file.path` | text | yes | A glTF file: `.glb`, `.gltf` or `.vrm`. A buffer of a `.gltf` file must be a file next to it. The engine does not accept a buffer in a `data:` address. |
| `rig-spec` | text | no | The `rig-spec` that the bones in the file agree with. A bone of the `rig-spec` gets the bone that the VRM list of the file gives. If not, it gets the bone with the same name. A bone of `required-bones` can have no bone of the file after this. Then the engine selects the bone map that names a bone of the file for each such bone. With no `required-bones`, the engine selects the bone map that names a bone of the file for the most remaining bones. It looks only at the bone maps that the mod of the `rig-spec` declares. If two bone maps agree with the file, the file does not load: write `bone-map`. |
| `bone-map` | text | no | The bone map of the file, if the engine must not find it. Not together with `rig-spec`. |
| `bones` | list of records | no | `{ bone = "<bone of the rig-spec>", original = "<its name in the file>" }`, for a bone that has a different name in the file. The block must have `rig-spec` or `bone-map`. A record replaces the result of the names and of the bone map. A bone in two records: the engine does not load the mod. A `bone` that the `rig-spec` does not have, or an `original` that no bone of the file has: the file does not load. |
| `springs` | list of records | no | Bones that the engine moves with the body and pulls back to their positions. Refer to [`springs`](#springs). |
| `bone-shapes` | list of records | no | `{ bone = "<bone>", radius = <value> }`: a shape with that `radius` (`m`) along a bone. The bones of `springs` stay out of it. The `radius` is 0 or more. At most 16. |

With no `rig-spec` and no `bone-map`, the engine shows the model with the bones of its file only. All blocks with one `file.path` use one map for the bones of that file. If two blocks give different maps for one file, the engine does not load the mod.

### `springs`

Each record of `springs` applies to the bones in `chains` and to all the bones below them.

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `chains` | list of text | yes | The first bone of each chain of connected bones. Write each bone one time in all the `chains` of the model. A bone below a bone of `chains` can be in the `chains` of a different record. From that bone, the different record applies. For a model with a `rig-spec`, write the `rig-spec` name of a bone of the `rig-spec`, and the file name of a different bone. |
| `stiffness` | number | yes | The pull that moves the bone back to its position (`1/s^2`). 0 or more. |
| `damping` | number | no | How much the speed of the bone end decreases each second when it moves back to its position (`1/s`). 0 or more. Default 0. |
| `air-drag` | number | no | How much the speed of the bone end decreases each second when the body moves (`1/s`). Thus the bone stays behind the body. 0 or more. Default 0. |
| `gravity-factor` | number | no | The pull down on the bone end. `1` is the full pull of the world, `0` is no pull. A value less than `0` pulls the bone end up. Default 1. |
| `radius` | number | no | The distance between the bone end and the shapes of `bone-shapes` (`m`). 0 or more. Default 0. |
| `limit` | number or table | no | The largest movement of the bone to all sides, `0` to `85` (`degrees`). `limit.back`, `limit.front`, `limit.right`, `limit.left`, `limit.down` and `limit.up` are optional and give one side each. With no `limit`, and for each side that `limit.<side>` does not give, the limit is `85`. `0` stops all movement to that side. Each `limit.<side>` must be a side to which a chain of the record moves. A chain moves to the four sides across its first bone: a first bone that points down moves to `back`, `front`, `right` and `left`. |

When the engine loads the file of the model, it examines the names of `chains` and `bone-shapes` and each `limit.<side>` against the file. If one is not correct, the bodies of that model get no animation, and the engine writes an error in the log.

## `[[declares.animation]]`

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the animation. Code plays the animation by this `id`. |
| `file.path` | text | yes | The glTF file that holds the animation. |
| `file.animation` | text | no | The name of the animation in the file. Not necessary if the file holds one animation. |
| `rig-spec`, `bone-map`, `bones` | | no | Each key has the same effect that it has in a model block. |
| `velocity-forward` | number | no | The forward speed for which the animation was made (`m/s`). |

The engine accepts an animation block only if one of these two conditions is correct:

- A model block of this mod has the same `file.path`.
- A block gives `rig-spec` or `bone-map` for that file.

If not, the engine does not load the mod.

## `[[declares.rig-spec]]`

A `rig-spec` is a standard set of bones. The bones come from its file.

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the `rig-spec`. |
| `file.path` | text | yes | The glTF file with the standard bones. The file must have a `skin` or a VRM list of bones. If not, no file of this `rig-spec` loads. |
| `required-bones` | list of text | no | The bones that each model of this `rig-spec` must map. If the file of the `rig-spec` does not have one of them, no file of this `rig-spec` loads. A model file with no bone for one of them does not load. |
| `bones-touching-ground` | list of text | no | The bones that touch the ground when the body moves. The first bone starts each step. A bone written two times: the engine does not load the mod. If the file of the `rig-spec` does not have one of them, no file of this `rig-spec` loads. |

## `[[declares.bone-map]]`

A bone map gives the names that one type of file uses for the bones of a `rig-spec`. Then no `bones` key is necessary for each file of that type.

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the bone map. |
| `rig-spec` | text | one of the two | The `rig-spec` of the bones. |
| `bone-map` | text | one of the two | A different bone map that this bone map adds to. |
| `bones` | list of records | no | `{ bone = "<bone of the rig-spec>", original = "<its name in the file>" }`. A bone must not be in two records. |

If bone maps of this mod add to each other in a closed sequence by their `id`, the engine does not load the mod. If the closed sequence has a full name, the engine finds it when the session starts. Then each file that names one of these bone maps does not load.

## `[[declares.state-machine]]`

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the state machine. |
| `states` | list of text | yes | The states. One or more. |
| `starts-in` | text | yes | The state of a new entity. |
| `transitions` | list of records | yes | `{ from = [...], to = [...] }`: a change from each state in `from` to each state in `to` is permitted. |
| `inside` | table | no | `inside.state-machine` and `inside.state`: this machine operates only while that machine is in that state. |

If `starts-in` or `transitions` is not in the block, the macros give no error when you make the code. The engine then does not load the mod.

An archetype gives its state machines in `state-machines` (refer to [Declare an entity type](/modding/world/archetypes/)).

## `[[declares.component]]`

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the component. Not `transform`, `material` or `label`, which are components of the engine. |
| `fields` | list of records | yes | `{ id = "<field>", value = <start value>, type = "<type>" }`. 1 to 64 fields. `type` is optional. |

The `type` of a field is `"number"`, `"boolean"`, `"text"`, `"vec3"`, `"quat"` or `"rgba"`. With no `type`, the `value` gives it: a number, `true` or `false`, a text, or a list of three numbers. A list of four numbers must have `type = "quat"` or `type = "rgba"`.

## `[[declares.archetype]]`

An archetype is a type of entity. Refer to [Declare an entity type](/modding/world/archetypes/) for how each key operates.

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the archetype. |
| `model` | text | `model` or `shape` | The `id` of a model block of this mod. |
| `shape` | table | `model` or `shape` | A shape that the engine makes. Refer to [`shape`](#shape). With a `model`, the shape is the collider, and players see the model. |
| `visible` | `true` or `false` | no | Only with a `shape` and no `model`. `false`: players do not see the shape, but it stays a collider. Default `true`. |
| `material.color` | text | no | Only with a `shape` and no `model`. The color of the shape, `"#rrggbb"` or `"#rrggbbaa"`. Default: a neutral color. |
| `replication` | text | no | `"static"`: players get the entity when it starts, and no movement after that. `"dynamic"`: players get its movement while it moves. `"high-frequency"`: players get its movement each time the engine sends data, also when it does not move. Default `"dynamic"`. |
| `interact` | `true` or `false` | no | `true`: when a player uses the entity, the engine starts `on_interact` in the server half of this mod. Default `false`. |
| `contact` | `true` or `false` | no | `true`: the engine sends touches on the entity to `on_contact` in the server half of this mod. Default `false`. |
| `solid` | `true` or `false` | no | `false`: bodies go through the collider of the entity. Default `true`. With a `ground` table, the engine does not read it. Some archetypes have no collider (refer to [Declare an entity type](/modding/world/archetypes/)). |
| `state-machines` | list of text | no | The state machines of each entity. |
| `engine-events` | list of records | no | `{ event = "<value>", from = [...], to = "<state>" }`: when the engine finds the condition in `event`, it moves the machine to `to`. `from` is optional. With `from`, the change occurs only from those states. |
| `state-animations` | list of records | no | `{ states = [...], animations = [...], at-end = "<value>" }`: the animations that the entity shows in those states. `at-end` is optional: `"loop"`, `"finish"` or `"stay"`. Default `"loop"`. |
| `move-animations` | list of records | no | `{ from = [...], to = [...], animations = [...] }`: animations that the entity shows one time when a machine moves. `from` and `to` are optional, but one of them is necessary. With no `from`, the move can start in each state. With no `to`, the move can end in each state. The engine shows the animation that is nearest to the speed of the body. |
| `start-values` | list of records | no | `{ component = "<component>", field = "<field>", value = <value> }`: a different start value for a field of a declared component. |
| `ground` | table | no | The values that let the engine move a body on the ground. With no `ground`, the engine does not move the body. Refer to [Make an entity walk](/modding/world/walking-bodies/). |
| `held-inputs` | list of records | no | `{ input = "<input hook>", to = "<state>" }`: while the player holds a control of the input hook, the machine goes to `to`. `to` is optional. With no `to`, the records after this record do not use this input. At most 16 input hooks. Refer to [Make an entity walk](/modding/world/walking-bodies/). |
| `state-factors` | list of records | no | `{ states = [...], speed = <value>, acceleration = <value>, braking = <value>, turn-speed = <value>, jump-height = <value>, height = <value> }`. Only `states` is necessary. While the body is in all of `states`, the engine multiplies each of these `ground` keys, and the height of the shape, by its value. Refer to [Make an entity walk](/modding/world/walking-bodies/). |

The values of `event` are `started-moving`, `stopped-moving`, `left-ground`, `landed`, `finished`, `started-rising`, `started-falling`, `started-stopping` and `started-going`.

Each value of `state-factors` is a number, 0 or more. `acceleration`, `braking` and `turn-speed` can also be `inf`, which makes the change in one step.

The keys of `ground` are `speed`, `acceleration`, `braking`, `turn-speed`, `jump-height`, `step-height`, `slope-limit`, `backward-factor`, `sideways-factor`, `moving-above` and `still-below`. These keys are necessary: `speed`, `acceleration`, `turn-speed`, `jump-height`, `step-height` and `slope-limit`.

### `shape`

`shape` is one table with a `kind` and its dimensions. All lengths are full lengths (`m`), and each dimension is more than 0.

| `kind` | Dimensions | Example |
|---|---|---|
| `box` | `size = [x, y, z]` | `shape = { kind = "box", size = [4.0, 3.0, 4.0] }` |
| `sphere` | `radius` | `shape = { kind = "sphere", radius = 0.7 }` |
| `capsule` | `radius`, `height` | `shape = { kind = "capsule", radius = 0.4, height = 1.9 }` |
| `cylinder` | `radius`, `height` | `shape = { kind = "cylinder", radius = 0.5, height = 1.3 }` |

The `height` of a `capsule` includes its two ends, thus it must be more than two times the `radius`. The engine makes the shape that players see and the collider from the same values.

## `[declares.client]`

This table has one key, `input-hooks`. Each record of `input-hooks` is one input hook. An input hook is a function in the client half. The engine starts it when the player pushes a `key` control of the hook, and when that push ends. To write that function, refer to [Handle key presses](/modding/presentation/input/).

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `id` | text | yes | The `id` of the input hook. It obeys the rule for an `id` (refer to [`[declares]`](#declares)). The function in the client half is the `id` with `_` and not `-`: `show-hint` starts `show_hint`. It must not be the `id` of an engine hook, for example `on-tick`. |
| `default-bindings` | list of text | no | The controls of the hook. Each control has the form `"<device>:<control>"`, for example `"key:f"` (refer to [The controls of an input hook](#the-controls-of-an-input-hook)). The list has no limit of length. With no `key` control, the engine does not start the hook. |

`[declares.server]` has the same key, but an input hook in `[declares.server]` is a defect.

| Defect | Result |
|---|---|
| An `id` that does not obey the rule, for example with `_` | The macros give an error. The engine does not load the mod. |
| Two records with the same `id` in one table | The macros give an error. The engine does not load the mod. |
| An `id` of an engine hook | The macros give an error. The engine does not load the mod. |
| An input hook in `[declares.server]` | The macros give an error. The engine does not load the mod. |
| A device or a control that is not in [The controls of an input hook](#the-controls-of-an-input-hook) | The macros give no error. The engine does not load the mod. |

### The controls of an input hook

| Device | Controls | Effect |
|---|---|---|
| `key`, the keyboard | `a` to `z`, `0` to `9`, `f1` to `f12`, `escape`, `space`, `enter`, `tab`, `backspace`, `delete`, `up`, `down`, `left`, `right`, `shift-left`, `shift-right`, `ctrl-left`, `ctrl-right`, `alt-left`, `alt-right` | The engine starts the function of the hook when the player pushes the control, and when that push ends. `held-inputs` reads the control. |
| `pad` | `south`, `east`, `north`, `west`, `left-bumper`, `right-bumper`, `left-trigger`, `right-trigger`, `left-thumb`, `right-thumb`, `select`, `start`, `dpad-up`, `dpad-down`, `dpad-left`, `dpad-right` | The engine does not start the function of the hook. Only `held-inputs` reads the control (refer to [`[[declares.archetype]]`](#declaresarchetype)). |
| `mouse` | `left`, `right`, `middle` | The engine does not start the function of the hook. Only `held-inputs` reads the control. |

- One `key` control can start more than one input hook, also the hooks of different mods.
- The tab "Controls" of the menu lists the input hooks with their controls. It lists a hook with no controls as "not bound".
