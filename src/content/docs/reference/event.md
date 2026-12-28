---
kind: reference
area: reference
title: "event"
description: "A hook of a mod gets the cause of the `event` that started the hook."
sidebar:
  order: 15
---

The `event` interface tells a hook of a mod the cause of the `event` of that hook. A hook is a function of a mod that the engine starts. An `event` is one item that starts hooks, for example a tick or a signal.

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `server-mod` and the block `client-mod` import it. Thus the two halves of a mod can use it:

- The server half is the part of a mod that operates on the host. The host is the machine that operates the session.
- A client half is the part of a mod that operates on each machine, the host too.

The types `event-id`, `cause` and `error` come from the `types` interface (refer to [types](/reference/types/)):

- `event-id` is the number of one `event`, a UUID.
- `cause` has five values: `engine`, `player(session-id)`, `mod(source-id)`, `operator` and `platform`. A `session-id` is the number of a player in the session. A `source-id` is the number of a mod in the session.
- `error` is the record that a function gives when the engine does not do the call: `code`, `message` and `data`.

## `cause-of`

```wit
cause-of: func(event: event-id) -> result<option<cause>, error>;
```

| Input | Type | Value |
|---|---|---|
| `event` | `event-id` | The number of the `event` of the hook that operates. The hook gets it in the field `id` of its `context`. |

The function is not `async`. Thus the call has no `.await`. The engine on the machine of the hook gives the result. The call sends no message to a different machine.

### Result

The result is the cause of the `event`, or none. The result changes with the hook. Each hook is on the page of its half (refer to [server-api](/reference/server-api/) and [client-api](/reference/client-api/)).

| Hook | Half | Result |
|---|---|---|
| `on-join` | server | `player`, with the `session-id` of the player who comes into the session |
| `on-leave` | server | `engine` |
| `on-control-changed` | server | `mod`, with the `source-id` of the mod that changed the control, or `engine`. For the cause of each change, refer to [server-api](/reference/server-api/#on-control-changed). |
| `on-tick` | server and client | `engine` |
| `on-interact` | server | `player`, with the `session-id` of the player who uses the entity |
| `on-contact` | server | `player`, with the `session-id` of the player, when the other item is a body that this player controls. For a different item, `engine`. |
| `on-request` | server | `player`, with the `session-id` of the player who sent the request |
| `on-signal` | server and client | `mod`, with the `source-id` of the mod that sent the signal. Each machine that gets the signal gives the same result. |
| `on-input` | client | none |

The engine does not start the other hooks of `server-api` (refer to [server-api](/reference/server-api/#hooks-that-the-engine-does-not-start)).

The engine gives no `event` with the cause `operator` or `platform`.

### Errors

| Code | `ErrorKind` | Cause | Message |
|---|---|---|---|
| `1` | `Refused` | `event` is not the number of the `event` of the hook that operates | `that event is not the one this hook is handling` |
| `1` | `Refused` | The call is in `init`. `init` has no `event`. | `that event is not the one this hook is handling` |
| `1` | `Refused` | The call is in work that the hook started and that continues after the hook stops. Code that uses only the Rust crate `ironlark` does not do this. | `that event is not the one this hook is handling` |
| `1` | `Refused` | The Rust crate gives this error, not the engine. The mod operates in `cargo test`, or with a `--target` that is not `wasm32`. | `the native double holds no event; only a session answers about one` |

The function has no other error.

### Rust

The method `cause` of `ironlark::Context`:

```rust
pub fn cause(&self) -> ironlark::Result<Option<ironlark::Cause>>
```

- The method sends the field `id` of the `Context`. A `Context` that a mod keeps from a different hook gives code `1`.
- `Cause` has the values `Engine`, `Player(SessionId)`, `Mod(SourceId)`, `Operator` and `Platform`.
- `Context` and `Cause` come from `ironlark::server::prelude` and from `ironlark::client::prelude`.

## Example

The server half of the mod `mirren:watch` writes a line in the log when the body that a player controls changes. The line tells who caused the change.

- The folder of the mod is `watch`, in the folder of the author `mirren`.
- `hooks!` gives the list of the hooks of the server half.
- The engine starts `on_control_changed` when the body that a player controls changes.
- `log::info!` and `log::warn!` come from the crate `log`. The message goes to the log of the engine.

`mod.toml`:

```toml
[mod]
version = "0.1.0"
```

`server/Cargo.toml`:

```toml
[package]
name = "watch-server"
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
// `Context`, `Player`, `Entity` and `Cause` come from this import.
use ironlark::server::prelude::*;

ironlark::server::hooks!(on_control_changed);

async fn on_control_changed(ctx: Context, player: Player, _previous: Option<Entity>, _current: Option<Entity>) {
    match ctx.cause() {
        Ok(Some(Cause::Mod(source))) => log::info!("the mod {source} changed the body of {player}"),
        Ok(Some(Cause::Engine)) => log::info!("the engine changed the body of {player}"),
        Ok(other) => log::info!("{other:?} changed the body of {player}"),
        Err(e) => log::warn!("no cause: {e}"),
    }
}
```

When a player who controls a body goes out of the session, the engine stops the control of the body of that player. The hook then writes the line with the engine as the cause.
