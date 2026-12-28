---
title: "What a gamemode does"
description: "This page tells how a mod becomes the gamemode of a session, and which functions only the gamemode can use."
kind: explanation
area: modding
sidebar:
  order: 20
---

A gamemode is the one mod of a session that selects which player gets a body, and which body each player controls.

Words of this page:

- The host is the machine that operates the world of the session. The server half of a mod is the part of the mod that operates on the host.
- An entity is an object in the world. An archetype is a type of entity that a mod declares in its manifest `mod.toml`.
- A body is an entity that the engine moves on the ground, or that a player controls (refer to [entity](/reference/entity/)).
- When a player controls a body, the view and the keys of the player go to that body.
- A spawn point is a position and a direction that the map gives for a new body.

## How a mod becomes a gamemode

A mod can be a gamemode when its manifest has the key `roles` in `[mod]` (refer to [mod.toml keys](/modding/mod/manifest/)):

```toml
[mod]
version = "0.1.0"
roles = ["gamemode"]
```

`"gamemode"` is the only value of `roles`. With a different value, Cargo makes the code of the mod with no error, but the engine does not load the mod. The message in the log starts with `skipping mod <id>: its manifest is invalid:`.

## How the host selects the gamemode

When a session starts, the host selects the gamemode from the mods that the session enables and that have `roles = ["gamemode"]` (refer to [Set mods in server.toml](/server/enabled-mods/)). A machine that connects does not make a selection. It uses the selection of the host.

The selection comes from the key `gamemode` in `[session]` of the server configuration, or from the option `--gamemode` of the engine, which replaces the key. The value is the ID of a mod, `<author>:<mod>` (refer to [server.toml keys](/server/configuration/)).

| Selection | Mods with `roles = ["gamemode"]` in the session | Result |
|---|---|---|
| A mod ID | That mod is one of them | That mod is the gamemode. |
| A mod ID | None | The session does not start. |
| A mod ID | One or more, but not that mod | The session does not start. |
| None | None | The session has no gamemode. |
| None | One | That mod is the gamemode. |
| None | Two or more | The session does not start. |

When the session does not start, the engine on the host writes the cause to the log. Then it stops the session and closes with an error code. This is also correct when a person plays on the host. These are the forms of the three causes in the code of the engine:

```
gamemode '<id>' was selected, but no installed mod fills the gamemode role
gamemode '<id>' is not installed; available: <ids>
several installed mods fill the gamemode role and none was selected; name one of these in [session] gamemode: <ids>
```

The first two causes use the word "installed", but the engine examines only the mods that the session enables and that have `roles = ["gamemode"]`. Thus it also gives them for a mod that is installed but that the session does not enable, and for a mod with no `roles = ["gamemode"]`.

When the session starts, the log gives `gamemode: <id>`, or `gamemode: none installed; the host's default spawn applies`.

The engine loads no part of each other mod with `roles = ["gamemode"]`, on all machines. It does not load its code, its models or its declarations. The log gives `mod <id> fills the gamemode role this session did not select`.

## How a player gets a body

At the start of each session, the automatic spawn of the host is on. While it is on, the host gives a default body to each new player. It puts the body at a random spawn point of the map.

The gamemode turns the automatic spawn off with `gamemode::disable_auto_spawn()`, and on again with `gamemode::enable_auto_spawn()`. `ironlark::server::prelude` contains `gamemode` (refer to [spawn](/reference/spawn/)).

- A change does not move a player who is in the session. After `enable_auto_spawn`, the host gives no default body to a player who came in while the automatic spawn was off.
- The host gives the first body only after the `init` hook of each server half completes, or after the engine cannot load that half. Thus a call in `init` applies before the first player gets a body.
- The engine sets the automatic spawn to on again only at the end of the session.
- In a session with no gamemode, the automatic spawn stays on.

## The functions that only the gamemode can use

The contract is the file [`host.wit`](/host.wit): the functions that the engine and a mod give each other. For these functions, a different mod gets the error `Refused`. In a session with no gamemode, each mod gets `Refused`.

| In Rust | In the contract | Result |
|---|---|---|
| `gamemode::disable_auto_spawn()` and `gamemode::enable_auto_spawn()` | `spawn.disable-auto` and `spawn.enable-auto` | Turns the automatic spawn off or on. |
| `player.control(body)` | `entity.control` | Gives the view and the keys of the player to `body`. |
| `player.release()` | `entity.release` | Stops the control of the body of the player. The body stays in the world. |

`player` is a `Player` from a hook (refer to [player](/reference/player/) for the errors).

- `control` accepts each body, also a body of a different mod. For an entity that is not a body, its archetype must declare a `shape`. Also, the gamemode must have the permission to change it (refer to [the rule of who can change an entity](/reference/entity/#the-rule-of-who-can-change-an-entity)).
- When `control` gives a body that a different player controls, the engine first releases the body from that player.

These are two forms of the refusal messages in the code of the engine:

```
control refused on entity <number>: only the session's gamemode may control; ask the gamemode mod to do it
disable-auto refused: that belongs to the session's gamemode ('<id>'), not to '<mod>'
```

The gamemode can also remove the entities that a different mod added, with `entity.despawn()`. A `[grants]` row of the host can give the same permission to a different mod (refer to [Give mods more rights](/server/grants/)). This permission does not apply to an entity that the engine made, to a body, or to an entity on a body.

For all other functions and hooks, the engine does not examine if the mod is the gamemode. For example, each server half that names `on_control_changed` in its `hooks!` line gets the changes of control, also when it is not the gamemode. The engine does not start this hook for a player that is not in the list of players that the engine keeps for the mods.
## Example of a body for each player

In this example, each new player gets one body at a spawn point. When the player disconnects, the gamemode removes the body.

The manifest `mod.toml`:

```toml
[mod]
version = "0.1.0"
roles = ["gamemode"]

[[declares.archetype]]
id = "walker"
shape.kind = "capsule"
shape.radius = 0.4
shape.height = 1.8
ground.speed = 4.5
ground.acceleration = 40.0
ground.turn-speed = 720.0
ground.jump-height = 1.2
ground.step-height = 0.3
ground.slope-limit = 45.0
```

The archetype `walker` declares `ground` and a `shape`, thus each instance is a body. The `ground` keys let the engine move the body on the ground (refer to [Make an entity walk](/modding/world/walking-bodies/)).

The code of the server half is in `server/src/lib.rs`. The mod uses the Rust libraries `ironlark` 0.3 and `log` 0.4 (refer to [Make your first mod](/modding/first-mod/)). These names come from `ironlark`:

- `ironlark::declares!` reads `mod.toml` when Cargo makes the code. It makes `protocol::archetype::Walker` from the archetype `walker`.
- `ironlark::state!` declares a value that the mod keeps between hooks. `get` and `set` read and change a value that Rust can copy, for example a number. `with_borrow_mut` changes a value, for example a list, in its location.
- `ironlark::server::hooks!` gives the names of the hooks to the engine.
- `map::spawn_points()` gives the spawn points of the map. For a map with no spawn point, the list has one default point. The list is empty only when the engine does not reply.
- `Entity::spawn(archetype, point)` adds an entity of the archetype at the point.

```rust
// `Context`, `Entity`, `Player`, `LeaveReason`, `SessionId`, `gamemode` and `map`
// come from this import.
use ironlark::server::prelude::*;

// `declares!` reads `mod.toml` and makes `protocol::archetype::Walker`
// from the archetype block with `id = "walker"`.
mod protocol {
    ironlark::declares!("../mod.toml");
}

// The body that the gamemode gave to one player.
struct PlayerBody {
    player: SessionId,
    body: Entity,
}

ironlark::state! {
    // The index of the spawn point for the next player.
    static NEXT_POINT: usize = 0;
    // Each body that this mod gave, with its player.
    static BODIES: Vec<PlayerBody> = Vec::new();
}

ironlark::server::hooks!(init, on_join, on_leave);

async fn init() {
    // After this call, the host gives no body to a new player.
    if let Err(e) = gamemode::disable_auto_spawn().await {
        log::error!("this mod is not the gamemode: {e}");
    }
}

async fn on_join(_ctx: Context, player: Player) {
    let points = map::spawn_points().await;
    if points.is_empty() {
        log::error!("the engine gave no spawn point");
        return;
    }
    let index = NEXT_POINT.get();
    NEXT_POINT.set(index + 1);
    let at = points[index % points.len()];

    let body = match Entity::spawn(protocol::archetype::Walker, at).await {
        Ok(body) => body,
        Err(e) => {
            log::error!("no body for {player}: {e}");
            return;
        }
    };
    if let Err(e) = player.control(body).await {
        log::error!("{player} did not get the body: {e}");
        return;
    }
    BODIES.with_borrow_mut(|bodies| {
        bodies.push(PlayerBody {
            player: player.session_id,
            body,
        })
    });
}

async fn on_leave(_ctx: Context, player: Player, _reason: LeaveReason) {
    let body = BODIES.with_borrow_mut(|bodies| {
        let index = bodies
            .iter()
            .position(|row| row.player == player.session_id)?;
        Some(bodies.swap_remove(index).body)
    });
    let Some(body) = body else {
        return;
    };
    if let Err(e) = body.despawn().await {
        log::error!("the body of {player} stays: {e}");
    }
}
```

When a player disconnects, the engine releases the body of that player. It removes a default body, but a body that a mod added stays in the world. Thus `on_leave` removes the body.

## When the code of the gamemode stops with an error

The general rules, and the words "instance" and "out of the session", are on a different page (refer to [When mod code runs](/modding/lifecycle/)). These rules are special for the gamemode:

- When the engine removes the entities of the gamemode after an error, it first releases each player from them. A default body stays.
- After the first error, the engine starts `on_join` of the new instance again for each player who stays in the session. The automatic spawn keeps its value. Thus the example gives a new body to each player.
- The mod stays the gamemode until the end of the session, also when it is out of the session.
- The gamemode can be out of the session while the automatic spawn is off. Then the engine on the host stops the session and closes with an error code. This is the form of the message in the code of the engine:

  ```
  the gamemode <id> is out and it had already taken over spawning, so no player can be given a body
  ```

- When the gamemode is out of the session and the automatic spawn is on, the session continues with default bodies. This is also the result when the gamemode does not load, because then its `init` does not operate.
