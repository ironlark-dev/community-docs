---
kind: reference
area: reference
title: "map-api"
description: "The server half of a mod gets the spawn points of the map of the session with the function of the `map-api` interface."
sidebar:
  order: 18
---

The `map-api` interface gives the spawn points of the map of the session. A spawn point is a position and a direction that the map gives for a new body.

Words of this page:

- The host is the machine that operates the session.
- The server half of a mod is the part of the mod that operates on the host.
- The map is the world of the session. A mod with a file `map.toml` gives it (refer to [Make a map](/modding/maps/)).
- A body is an entity that the engine moves on the ground, or that a player controls (refer to [entity](/reference/entity/)).

The interface is part of the contract between the engine and a mod. The contract is the file [`host.wit`](/host.wit): the functions that the engine and a mod give each other. In `host.wit`, only the block `server-mod` imports this interface. Thus only the server half of a mod can use it.

The type `vec3` comes from the `types` interface (refer to [types](/reference/types/)). It has the three `f32` fields `x`, `y` and `z`. A value of 1 is 1 m, and `y` points up.

## `spawn-point`

```wit
record spawn-point { position: vec3, yaw: f32 }
```

| Field | Type | Value |
|---|---|---|
| `position` | `vec3` | The point in the map |
| `yaw` | `f32` | The turn about `y`, in radians. A value more than 0 turns the body counterclockwise when you look down on it. |

The `entity` interface has a record `spawn-point` with the same fields. The `constructor` of its resource `spawn-plan` accepts that record (refer to [entity](/reference/entity/#spawn)).

## `spawn-points`

```wit
spawn-points: async func() -> list<spawn-point>;
```

The function has no input. It is `async`. Thus the call has `.await`. The host gives the result.

### Result

| Condition | Result |
|---|---|
| `[map] spawn_points` of `map.toml` gives one or more points (refer to [map.toml keys](/modding/mod/map-toml/)). | Each of these points, in the sequence of the file |
| `map.toml` gives no spawn point. | One point, with `position` (0, 5, 0) and `yaw` 0 |
| The host cannot give the points (refer to [Errors](#errors)). | An empty list |

- `map.toml` gives `yaw` in degrees. The result gives it in radians. For example, a `yaw` of 90 in `map.toml` gives `1.5707964`.
- The engine sets the points when it starts to load the map. The engine starts the hook `on-join` only after the map loads. Thus a call in `on-join` gets the points of the map of the session.
- No code sets the sequence of `init` and the start of the map load. Thus a call in `init` can get a list that is not of this map. It can get the one point (0, 5, 0), or the points of the map of a previous session on this machine. To get the points of the map, call the function in `on-join` or after it.
- Each call in one session gets the same list.
- The function moves no body.
- The automatic spawn of the host uses the same list. When it is on, the host puts the body of each new player at a random point of the list (refer to [spawn](/reference/spawn/)).

### Errors

The function gives no error. When the host cannot give the points, the result is an empty list, and the host writes one of these messages in its log:

| Cause | Log line |
|---|---|
| The connection between the mod and the engine is closed. | `the modding bridge is closed; spawn-points -> empty` |
| The engine removed the request before it gave a value. | `spawn-points dropped before result; spawn-points -> empty` |
| The engine gave no value in 10 s. | `spawn-points: the host gave no answer within 10s; spawn-points -> empty` |

### Rust

The function `spawn_points` of the module `ironlark::server::map`:

```rust
pub async fn spawn_points() -> Vec<ironlark::server::SpawnPoint>
```

- `SpawnPoint` has the fields `position: Vec3` and `yaw: f32`. The `yaw` is in radians.
- `map` and `SpawnPoint` come from `ironlark::server::prelude`.
- With `cargo test`, or with a `--target` that is not `wasm32`, the function gives one point, with `position` (0, 0, 0) and `yaw` 0. The Rust crate gives this result, not the engine.

## Example

The server half of the mod `mirren:points` writes each spawn point of the map in the log when a player comes into the session.

- The folder of the mod is `points`, in the folder of the author `mirren`.
- `hooks!` gives the list of the hooks of the server half. The engine starts `on_join` when a player comes into the session.
- `log::info!` comes from the crate `log`. The message goes to the log of the engine.

`mod.toml`:

```toml
[mod]
version = "0.1.0"
```

`Cargo.toml`:

```toml
[workspace]
resolver = "3"
members = ["server"]
```

`server/Cargo.toml`:

```toml
[package]
name = "points-server"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
ironlark = "0.3"
log = "0.4"
```

`server/src/lib.rs`:

```rust
// `Context`, `Player` and `map` come from this import.
use ironlark::server::prelude::*;

ironlark::server::hooks!(on_join);

async fn on_join(_ctx: Context, player: Player) {
    for point in map::spawn_points().await {
        log::info!("{player}: a spawn point at {:?}, yaw {} rad", point.position, point.yaw);
    }
}
```

In the folder of the mod, the command `ironlark-cli mod build` makes the server half. It writes the file `points_server.wasm` in the folder of the mod (refer to [ironlark-cli command line](/reference/cli/)).

A session on a map with two spawn points gives these lines in the log of the host. The time at the start of each line is not shown:

```text
 INFO ironlark::mod: player#1: a spawn point at Vec3 { x: 0.0, y: 2.0, z: 0.0 }, yaw 0 rad mod_id="mirren:points"
 INFO ironlark::mod: player#1: a spawn point at Vec3 { x: 6.0, y: 2.0, z: 6.0 }, yaw 1.5707964 rad mod_id="mirren:points"
```

The `map.toml` of that map gives these points:

```toml
spawn_points = [
    { position = [0.0, 2.0, 0.0], yaw = 0.0 },
    { position = [6.0, 2.0, 6.0], yaw = 90.0 },
]
```
