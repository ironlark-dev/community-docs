---
kind: reference
area: reference
title: "spawn"
description: "The gamemode of a session sets the automatic spawn of the host to on or off with the two functions of the spawn interface."
sidebar:
  order: 26
---

The `spawn` interface lets the gamemode of a session set the automatic spawn of the host to on or off. While the automatic spawn is on, the host gives a default body to each new player.

Words of this page:

- The host is the machine that operates the world of the session.
- An entity is an item in the world of a session. A body is an entity that the engine moves on the ground, or that a player controls (refer to [entity](/reference/entity/)). The default body is the body that the host gives a player.
- A spawn point is a position and a direction that the map gives for a new body.
- The gamemode is the one mod of a session that selects which player gets a body (refer to [What a gamemode does](/modding/gamemodes/)).
- A new player is a player who comes into the session.

The interface is part of the contract between the engine and a mod. The contract is the file [`host.wit`](/host.wit): the functions that the engine and a mod give each other. The server half of a mod is the part of the mod that operates on the host. In `host.wit`, only the block `server-mod` imports this interface, thus only the server half can use it.

## States of the automatic spawn

| State | When a new player comes into the session |
|---|---|
| on | The host puts a default body at a random spawn point of the map and gives the player the control of that body. For a map with no spawn point, the host uses the default point of the engine. |
| off | The host gives no body to the player. |

| Cause | State after it |
|---|---|
| A session starts. | on |
| The gamemode starts `enable-auto`. | on |
| The gamemode starts `disable-auto`. | off |
| The host loads the gamemode again after an error. | No change |
| The host cannot load the gamemode, or removes it from the session after errors, while the state is on. | No change. The session continues. |
| The host cannot load the gamemode, or removes it from the session after errors, while the state is off. | The host ends the session, and the engine on the host closes with an error code. The players on other machines are disconnected from the session. |

- A change applies only to the new players after it. It removes no body and moves no player.
- After `enable-auto`, a player who came in while the state was off gets no body from the host.
- A call in a hook that the engine starts when a player comes into the session does not change the body of that player. The host gives that body before the hook operates.
- The host gives no body before it loads each server half of the session, or finds that it cannot load it. The engine starts the function `init` of a server half during the load of the half. Thus a call in `init` with `.await` applies before the first body.

## `enable-auto`

```wit
enable-auto: async func() -> result<_, error>;
```

Sets the automatic spawn to on.

- The function gets no value.
- It gives `ok` after the host sets the state to on. When the state is on before the call, the call gives `ok` and does not change the state.
- Only the gamemode can start the function (refer to [Errors](#errors)).
- The function in the Rust crate `ironlark`: `ironlark::server::gamemode::enable_auto_spawn().await`, which gives `ironlark::Result<()>`.

## `disable-auto`

```wit
disable-auto: async func() -> result<_, error>;
```

Sets the automatic spawn to off.

- The function gets no value.
- It gives `ok` after the host sets the state to off. When the state is off before the call, the call gives `ok` and does not change the state.
- Only the gamemode can start the function (refer to [Errors](#errors)).
- The function in the Rust crate `ironlark`: `ironlark::server::gamemode::disable_auto_spawn().await`, which gives `ironlark::Result<()>`.

## Errors

The two functions give the `error` record of the contract (refer to [types](/reference/types/#error)). The host examines if the mod that starts the function is the gamemode. The crate does not examine it.

| Code | `ErrorKind` in the crate | When | Message |
|---|---|---|---|
| 1 | `Refused` | The session has a gamemode, and a different mod starts the function. | `<function> refused: that belongs to the session's gamemode ('<gamemode-id>'), not to '<mod-id>'` |
| 1 | `Refused` | The session has no gamemode. | `<function> refused: '<mod-id>' is not the session's gamemode, and this session has none installed` |
| 100 | `Other` | The connection between the mod and the engine on the host is closed. | `the modding bridge is closed` |
| 100 | `Other` | The engine on the host did not send the result. | `set-auto-spawn dropped before result` |
| 100 | `Other` | The engine on the host did not send the result in 10 seconds. | `set-auto-spawn: the host gave no answer within 10s` |

- `<function>` is `enable-auto` or `disable-auto`.
- `<mod-id>` is the ID of the mod that started the function, as `author:mod`. `<gamemode-id>` is the ID of the gamemode.
- The host also writes the message of a code 1 error to its log, at the level `WARN`.

## Example

The mod `mirren:arena` (author `mirren`, mod `arena`) is the gamemode of the session. In `init`, its server half sets the automatic spawn to off.

`mod.toml`:

```toml
[mod]
version = "0.1.0"
roles = ["gamemode"]
```

`roles = ["gamemode"]` lets the session select the mod as its gamemode.

`server/Cargo.toml`:

```toml
[package]
name = "arena-server"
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
// `ErrorKind` and `gamemode` come from the server prelude.
use ironlark::server::prelude::*;

ironlark::server::hooks!(init);

async fn init() {
    match gamemode::disable_auto_spawn().await {
        Ok(()) => log::info!("the host gives no default body to a new player"),
        Err(e) => match e.kind() {
            ErrorKind::Refused => log::warn!("this mod is not the gamemode: {e}"),
            _ => log::error!("no result from the host: {e}"),
        },
    }
}
```

`hooks!` gives the engine the names of the hooks of the server half. `ErrorKind` has more values than `Refused`, thus the `match` has a `_` arm.

When the session did not select `mirren:arena` as its gamemode, the call gives code 1. Then the log shows `this mod is not the gamemode:` and the message.

After this call, the host gives no body to a new player, and the gamemode must give it (refer to [Example of a body for each player](/modding/gamemodes/#example-of-a-body-for-each-player)).
