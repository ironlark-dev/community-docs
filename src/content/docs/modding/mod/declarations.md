---
title: "mod.toml names in Rust"
description: "Lists the Rust names that the macro ironlark::declares! makes from the declarations of a mod, and the errors that stop the macro."
kind: reference
area: modding
sidebar:
  order: 50
---

A declaration is a block in `mod.toml`, the manifest of a mod, that gives a name to one item of the mod. For example, a block gives a name to a sound file. A half is the server half or the client half of a mod. Each half is a crate with a `Cargo.toml` file.

The macro `ironlark::declares!` reads the blocks of `mod.toml` when `cargo` compiles a half. It makes Rust names from these declarations. The keys of each block are in [mod.toml keys](/modding/mod/manifest/).

## The macro line in a half

Each half that uses the names contains this line:

```rust
mod protocol {
    ironlark::declares!();
}
```

| Form | Function |
|---|---|
| `ironlark::declares!()` | The macro reads `../mod.toml`. The path starts at the folder of the `Cargo.toml` of the half. |
| `ironlark::declares!("<path>")` | The macro reads the `mod.toml` file at `<path>`. The path starts at the same folder. |
| `mod protocol { ... }` | The Rust module that gets the names. The examples on this page use the name `protocol`. A different module name is also correct. |

- `ironlark-cli mod create` makes each half in a folder of the mod, `server/` or `client/`. Thus `declares!()` with no path finds `mod.toml`.
- When `mod.toml` changes, `cargo` compiles the half again.
- If the folder of `mod.toml` contains the file `protocol.proto`, the same line also makes the types of the signals and requests of the mod (refer to [protocol.proto format](/modding/mod/protocol-schema/)).
- One Rust module contains one `declares!` line.

## The names of an example mod.toml

This `mod.toml` declares the archetype `door` (a type of entity) and the items that it uses. The state machine `lock` gives the states of each `door` entity. The component `hinge` gives a field with a value on each `door` entity.

```toml
[mod]
version = "0.1.0"

[[declares.sound]]
id = "door-slam"
file.path = "door-slam.wav"

[[declares.model]]
id = "door"
file.path = "door.glb"

[[declares.animation]]
id = "swing"
file.path = "door.glb"

[[declares.state-machine]]
id = "lock"
states = ["locked", "open"]
starts-in = "locked"
transitions = [{ from = ["locked"], to = ["open"] }, { from = ["open"], to = ["locked"] }]

[[declares.component]]
id = "hinge"
fields = [{ id = "open-angle", value = 90.0 }]

[[declares.archetype]]
id = "door"
model = "door"
interact = true
state-machines = ["lock"]
```

`declares!()` makes these names in the module `protocol`. In the last column, `Entity` and `audio` come from `ironlark::server::prelude`.

| Block | Rust name | Rust item | Functions that accept it |
|---|---|---|---|
| sound `door-slam` | `sound::DoorSlam` | A `struct` with no fields | `audio::play` |
| model `door` | `model::Door` | A `struct` with no fields | `Entity::show_model` |
| animation `swing` | `animation::Swing` | A constant of the type `ironlark::protocol::Animation` | `Entity::play_animation` |
| state machine `lock` | `state_machine::Lock` | An `enum` with one value for each state, in the sequence of `states`: `Lock::Locked` and `Lock::Open` | `Entity::enter_state`, `Entity::current_state` |
| component `hinge` | `component::Hinge` | A `struct` with no fields | `Entity::set_component`, `Entity::get_component` |
| component `hinge` | `hinge::Fields` | A `struct` with one Rust field for each field of the block: `open_angle: f32` | `Entity::get_component` gives it |
| component `hinge` | `hinge::OpenAngle` | A constant for the field `open-angle` | `Entity::field`, `Entity::set_field` |
| archetype `door` | `archetype::Door` | A `struct` with no fields | `Entity::spawn` |

The type of a Rust field comes from the `value` of the field in `mod.toml`:

| `value` | Rust type |
|---|---|
| A number | `f32` |
| `true` or `false` | `bool` |
| A text | `String` |
| A list of three numbers | `Vec3` |
| A list of four numbers, with `type = "quat"` | `Quat` |
| A list of four numbers, with `type = "rgba"` | `Rgba` |

The blocks `[[declares.rig-spec]]` and `[[declares.bone-map]]` get no Rust name. The input hooks of `[declares.client]` also get no name from `declares!` (refer to [Handle key presses](/modding/presentation/input/)).

## A server half that uses the names

This server half puts one `door` entity in the world when it starts. When a player uses the entity, it opens, moves and makes a sound.

```rust
use ironlark::server::prelude::*;

// The macro reads `../mod.toml` and makes its names in this module.
mod protocol {
    ironlark::declares!();
}

use protocol::state_machine::Lock;

ironlark::server::hooks!(init, on_interact);

// The server half puts one door in the world when it starts.
async fn init() {
    let at = SpawnPoint {
        position: Vec3::new(0.0, 0.0, 4.0),
        yaw: 0.0,
    };
    if let Err(e) = Entity::spawn(protocol::archetype::Door, at).await {
        log::error!("no door: {e}");
    }
}

// A player uses the door.
async fn on_interact(_ctx: Context, _player: Player, door: Entity, _hit_point: Vec3, _distance: f32) {
    if let Err(e) = door.enter_state(Lock::Open).await {
        log::warn!("the door did not open: {e}");
        return;
    }
    if let Err(e) = door.play_animation(protocol::animation::Swing, AtEnd::Stay).await {
        log::warn!("no swing: {e}");
    }
    if let Err(e) = audio::play(protocol::sound::DoorSlam, SoundBus::Effects).await {
        log::warn!("no sound: {e}");
    }
    match door.field(protocol::hinge::OpenAngle).await {
        Ok(angle) => log::info!("the door opens to {angle} degrees"),
        Err(e) => log::warn!("no angle: {e}"),
    }
}
```

- `Entity`, `SpawnPoint`, `Vec3`, `Context`, `Player`, `AtEnd`, `audio` and `SoundBus` come from `ironlark::server::prelude`.
- `ironlark::server::hooks!` gives the hooks of the half (refer to [mod.toml keys](/modding/mod/manifest/#where-the-hooks-are)).
- `log` is the crate `log`, a dependency in the `Cargo.toml` of the half.
- `interact = true` in the archetype block makes the engine start `on_interact`.

## The rule for Rust names

| Rust item | Rule | Example |
|---|---|---|
| The module of a type of block | `sound`, `model`, `animation`, `state_machine`, `component`, `archetype` | `sound` |
| A `struct`, a constant, an `enum` and a value of an `enum` | Write the first letter of the `id`, and each letter after a `-`, as a capital letter. Then remove each `-`. | `door-slam` gives `DoorSlam` |
| The module of the fields of a component | Each `-` becomes `_`. | `hinge` gives `hinge` |
| A Rust field of `Fields` | Each `-` becomes `_`. | `open-angle` gives `open_angle` |

Three sound blocks and their Rust names:

| `id` | Rust name |
|---|---|
| `slam` | `sound::Slam` |
| `door-slam` | `sound::DoorSlam` |
| `m4-carbine` | `sound::M4Carbine` |

- A type of block with no block in `mod.toml` gives no module.
- Two blocks of different types with one `id` give two names in two modules, for example `model::Door` and `archetype::Door`.
- A name that no declaration gives has no Rust name. Thus the compiler stops code that uses it.
- The rule for an `id` is in [mod.toml keys](/modding/mod/manifest/#declares).

## How the engine finds a declaration

- The Rust name holds the `id` of its block, with no name of the mod. The engine adds the ID of the mod. For the mod `mirren:doors`, the sound `door-slam` is `mirren:doors/sound/door-slam` (refer to [Mod ID and names](/modding/mod/identity/)).
- The engine gives each declaration a number. When a function gets a Rust name that has no number, the Rust name gets its number from the engine. It keeps the number, and the subsequent functions do not get it from the engine again.
- If the engine gives an error, the Rust name keeps no number. Then the subsequent function that gets the Rust name gets the number from the engine.
- The macro reads `mod.toml` on the disk when `cargo` compiles the half. The engine reads the `mod.toml` of the installed mod. If the installed `mod.toml` does not declare the name, the function that gets the name gives the error `ErrorKind::NotDeclared`.

## A component declared in code

A half can declare a component in its code, with no block in `mod.toml`:

```rust
mod protocol {
    ironlark::declares! {
        /// How many times a player knocked on the door.
        component knock {
            count: f32 = 0.0,
        }
    }
}
```

- With a path, the blocks come after the path and a `;`: `ironlark::declares!("../mod.toml"; component knock { count: f32 = 0.0 })`.
- The names are the same as for a block in `mod.toml`: `component::Knock`, `knock::Fields` and `knock::Count`.
- The `id` of the component and of each field is its Rust name, with `-` for each `_`. The Rust name `drop_height` gives the field `drop-height`.
- Above a component or a field, the macro accepts only `///` comments. These comments become the documentation of the names.
- A component has 1 to 64 fields.

| Type of the field | Start value |
|---|---|
| `f32` | A number with a `.`: `1.5`, `-1.5` or `0.5_f32` |
| `bool` | `true` or `false` |
| `String` | A text between two `"` signs. At most 256 bytes, and no control symbol, for example a new line. A text that is not empty contains a symbol that you can see. |
| `Vec3` | A list of three numbers: `[0.0, 1.0, 0.0]` |
| `Quat`, `Rgba` | A list of four numbers |

The macro writes these components into the section `ironlark-components` of the `.wasm` file of the half. When a session starts, the engine reads this section from the files of the two halves. No code of the mod operates for this.

- Write the block in each half that uses its names. A block in one half only is correct. The engine uses it.
- If the two halves contain a block for one component, the two blocks must be the same.

## The errors that stop the compiler

The macro gives these messages, and the compiler stops:

| Cause | Message of the macro |
|---|---|
| No file at the path of `mod.toml` | `cannot read <folder of the half>/../mod.toml: No such file or directory (os error 2)` |
| An incorrect key or value in `mod.toml` | The message starts with `../mod.toml:` and gives the key or the value (refer to [An incorrect manifest](/modding/mod/manifest/#an-incorrect-manifest)). |
| A component in code with the name of a component of the engine: `transform`, `material` or `label` | `a component is named 'label', which is the name of a component the engine gives; choose another id` |
| Two `id` values of one type give one Rust name | ``the sounds `a-1b` and `a1b` both reach the Rust name `A1b`; rename one of them in ../mod.toml`` |
| A component with the name of a module of a type of block | ``the component `model` reaches no module name of its own; rename it in ../mod.toml`` |
| A component in `mod.toml` and in a block of the code | ``the component `hinge` is in ../mod.toml and in this block; declare it in one of the two`` |
| Two blocks for one component | ``the component `knock` has two blocks; write one`` |
| One field two times in a block | ``the component `knock` writes the field `count` two times`` |
| A type of field that is not in the list | ``the type of a field is `f32`, `bool`, `String`, `Vec3`, `Quat` or `Rgba` `` |
| A number with no `.` for `f32` | ``a field of this type starts at a number with a decimal point, such as `1.5` `` |

The compiler gives these messages:

| Cause | Message of the compiler |
|---|---|
| Two `declares!` lines in one Rust module | ``the name `declares_is_written_two_times_in_this_mod` is defined multiple times`` |
| A component with the name `signal` when `protocol.proto` declares a signal | ``the name `signal` is defined multiple times`` |
| A component with the name `request` when `protocol.proto` declares a request | ``the name `request` is defined multiple times`` |

## When the engine does not use a component of the code

The engine finds these conditions when a session starts. It writes a message in its log at the level `ERROR`. The other declarations and the code of the mod continue to operate.

Each line starts with `declarations: the component '<author>:<mod>/component/<id>'`. The remaining text of the line is different for each cause:

| Cause | Result | Remaining text of the log line |
|---|---|---|
| A component in `mod.toml` and in a block of the code | The engine uses the block of `mod.toml`. | ``is in the manifest and in a block of `declares!`; the engine uses the manifest`` |
| One component with different blocks in the two halves | The engine does not use the component. | `of '<author>:<mod>' is not the same in <file> and in <file>; build the two halves again` |

The macro stops the first condition when it compiles a half (refer to [The errors that stop the compiler](#the-errors-that-stop-the-compiler)). Thus the engine finds it only if `mod.toml` changes after `cargo` compiles the half.
