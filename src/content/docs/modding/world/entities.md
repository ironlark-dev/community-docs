---
title: "Add and remove entities"
description: "The server half of a mod adds, finds and removes entities, and the gamemode gives a player the control of an entity."
kind: explanation
area: modding
sidebar:
  order: 2
---

An entity is an item in the world of a session, for example a block, a container or the body of a player.

Words of this page:

- The host is the machine that operates the world of the session. The server half of a mod is the part of the mod that operates on the host. Only the server half can use the functions of this page.
- An archetype is a type of entity that a mod declares in its `mod.toml` file (refer to [Declare an entity type](/modding/world/archetypes/)).
- When a player controls an entity, the input of the player goes to it. The machine of the player shows the world from that entity. The keys of the player move it, but not an instance of an archetype with no `ground` (refer to [Make an entity walk](/modding/world/walking-bodies/)). A release stops the control.
- A body is an entity that the engine moves on the ground, or that a player controls (refer to [entity](/reference/entity/)).

## The entity in the code of a mod

- In the contract between the engine and a mod, [`host.wit`](/host.wit), an entity is a number. In Rust, it is an `Entity`, which the code can keep between hooks.
- The number is the same on each machine of the session. The session does not give it to a different entity.
- The number gives no permission. A function that reads an entity examines only that the entity is in the world. A function that changes an entity also examines which mod can change it (refer to [Who can change entities](/modding/world/ownership/)).
- After the entity goes out of the world, each function with its number gives the error `Gone`.

## How the server half adds an entity

`Entity::spawn(archetype, at).await` adds an entity to the world and gives its `Entity` (refer to [`spawn`](/reference/entity/#spawn)).

- `archetype` is an item that the macro `ironlark::declares!` makes from `mod.toml`, or an `ArchetypeId`.
- `at` is a `SpawnPoint`, with a position and a turn. `map::spawn_points().await` gives the spawn points of the map (refer to [`spawn-points`](/reference/map-api/#spawn-points)).
- `.id(id)` before `.await` gives the entity an `id`.

The engine puts the entity at the position of `at`. An entity of an archetype with no `ground` does not move after the spawn.

Each mod can add an instance of each archetype. The hooks of the instance go to the mod that declares the archetype.

### How the server half removes an entity

`entity.despawn().await` removes the entity (refer to [`despawn`](/reference/entity/#despawn)). The mod that added the entity can remove it. The gamemode and a mod with a `remove` row in `[grants]` of the server configuration can also remove it, but not a body. If a player controls the entity, the engine releases it first.

## How the server half finds an entity again

The code keeps the `Entity` in a value between hooks (refer to [Example of a body for each player](/modding/gamemodes/#example-of-a-body-for-each-player)). Or it gives the entity an `id`, and finds it by that text in a subsequent hook.

- `.id(id)` at the spawn, or `entity.set_id(id).await` after it, gives the `id` (refer to [`set-id`](/reference/entity/#set-id)). Only the owner can give it. The owner is the mod that added the entity. If no mod added it, the owner is the mod that declares its archetype.
- The full `id` is the name of the owner mod, then `/entity/`, then the `id`. Thus the `id` `block/7` of the mod `mirren:blocks` has the full `id` `mirren:blocks/entity/block/7`. Two entities cannot have the same full `id`.
- `world::entity_by_id(full_id)` gives the entity with this full `id`, or `None` (refer to [`by-id`](/reference/entity/#by-id)).
- `world::find_entities(full_id)` gives that entity, and each entity with a full `id` that starts with this text and then `/` or `:` (refer to [`find`](/reference/entity/#find)).

These two functions have no `.await`, because the host finds the text in an index and does not wait for the world. They find the entities of each mod. When an entity goes out of the world, its `id` goes out of the index.

## How the control of an entity starts

A player controls one entity at a time, and an entity has one player at a time. A player gets the control from one of these:

- The automatic spawn of the host. While it is on, the host gives a default body to each new player. It is on at the start of each session (refer to [spawn](/reference/spawn/)).
- The gamemode, with `player.control(entity).await`. `player` is the `Player` that a hook gives. The entity must be a body, or an instance of an archetype with a `shape` (refer to [`control`](/reference/entity/#control)). For an entity that is not a body, the gamemode must also have the permission to change it (refer to [Who can change entities](/modding/world/ownership/)).

The gamemode is the one mod of a session that selects which body each player controls (refer to [What a gamemode does](/modding/gamemodes/)). Only the gamemode can use `player.control`, `player.release` and the functions that turn the automatic spawn off and on. Each other mod gets the error `Refused`. In a session with no gamemode, each mod gets `Refused`, and the automatic spawn stays on. `player.control` also gives an error for a part of a body and for a player that is not in the session. It also gives an error for a `session-id` that the session did not give (refer to [`control`](/reference/entity/#control)).

## How the control of an entity stops

| Cause | Result for the entity |
|---|---|
| The gamemode uses `player.release().await` (refer to [`release`](/reference/entity/#release)) | It stays in the world with all its components. No player controls it. |
| The gamemode gives the player a different entity | It stays in the world. No player controls it. |
| The gamemode gives the entity to a different player | The different player controls it. |
| A mod removes the entity with `despawn` | The engine releases it, then removes it. |
| The player goes out of the session | The engine releases it. The engine removes a default body. An entity that a mod added stays in the world. |

When the control of an instance with no `ground` stops, the instance is not a body after that. It keeps the components of its archetype.

## How the server half knows of a change of control

- Each server half that names `on_control_changed` in its `ironlark::server::hooks!` line gets each change of control after it occurs. The hook gives the player, the entity before the change and the entity after it (refer to [`on-control-changed`](/reference/server-api/#on-control-changed)).
- No hook comes when the gamemode gives a player the entity that the player controls at that time.
- The hook for a player comes after `on_join` for that player. A change of control before the engine records the player for `on_join` gives no hook.
- `player.body().await` gives the entity that the player controls at this time, or `None` (refer to [`body-of`](/reference/session/#body-of)).

## Full example of an entity that no player controls

The mod `mirren:blocks` adds one block for each player who comes into the session. No player controls a block. When the player goes out, the mod finds the block by its full `id` and removes it. The mod keeps no value between hooks.

The folder of the mod is `mirren/blocks`, with the author name `mirren` and the mod name `blocks` (refer to [Make your first mod](/modding/first-mod/)).

The manifest `mod.toml`. The archetype `block` has a `shape` and no model, thus the engine makes the shape `box`, 0.5 m on each side:

```toml
[mod]
version = "0.1.0"

[[declares.archetype]]
id = "block"
shape.kind = "box"
shape.size = [0.5, 0.5, 0.5]
```

The Rust packages of the mod, in `Cargo.toml`:

```toml
[workspace]
resolver = "3"
members = ["server"]
```

The package of the server half, in `server/Cargo.toml`:

```toml
[package]
name = "blocks-server"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
ironlark = "0.3"
log = "0.4"
```

The code of the server half, in `server/src/lib.rs`. `ironlark::server::hooks!` gives the names of the hooks to the engine. The engine starts `on_join` when a player comes into the session, and `on_leave` when a player goes out. `{player}` writes `player#<n>`, and `{block}` writes `entity <n>`.

```rust
//! The server half of `mirren:blocks`.

// This import gives `Context`, `Player`, `LeaveReason`, `Entity`, `SpawnPoint`, `Vec3`, `map` and `world`.
use ironlark::server::prelude::*;

// `declares!` reads `mod.toml` and makes `protocol::archetype::Block` from the archetype `block`.
mod protocol {
    ironlark::declares!("../mod.toml");
}

ironlark::server::hooks!(on_join, on_leave);

async fn on_join(_ctx: Context, player: Player) {
    let points = map::spawn_points().await;
    let Some(first) = points.first() else {
        log::error!("the engine gave no spawn point");
        return;
    };
    // Each player has a different session number, thus each block has a different place.
    let number = u64::from(player.session_id) as f32;
    // The block is 2 m plus the session number in metres from the first spawn point, on the x axis.
    let at = SpawnPoint {
        position: Vec3::new(
            first.position.x + 2.0 + number,
            first.position.y,
            first.position.z,
        ),
        yaw: 0.0,
    };
    // The `id` is "block/7" for the player with the session number 7.
    let id = format!("block/{}", player.session_id);
    match Entity::spawn(protocol::archetype::Block, at).id(&id).await {
        Ok(block) => log::info!("{block} is the block of {player}"),
        Err(e) => log::error!("no block for {player}: {e}"),
    }
    // The full `id` of each block of this mod starts with this text.
    match world::find_entities("mirren:blocks/entity/block") {
        Ok(blocks) => log::info!("the world has {} blocks", blocks.len()),
        Err(e) => log::error!("the blocks cannot be found: {e}"),
    }
}

async fn on_leave(_ctx: Context, player: Player, _reason: LeaveReason) {
    // The full `id` is the mod, then `/entity/`, then the `id` of the spawn.
    let full_id = format!("mirren:blocks/entity/block/{}", player.session_id);
    let block = match world::entity_by_id(&full_id) {
        Ok(Some(block)) => block,
        Ok(None) => return,
        Err(e) => {
            log::error!("the block of {player} cannot be found: {e}");
            return;
        }
    };
    if let Err(e) = block.despawn().await {
        log::error!("the block of {player} stays: {e}");
    }
}
```

The command `ironlark-cli mod build` in the folder `mirren/blocks` makes the file `blocks_server.wasm` in the same folder as `mod.toml` (refer to [Make your first mod](/modding/first-mod/)).
