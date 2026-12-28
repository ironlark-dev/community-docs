---
title: "Send and get signals"
description: "Tells how the code of a mod sends a signal to other code, and how that code gets the signal."
kind: explanation
area: modding
sidebar:
  order: 1
---

A signal is a message from the code of a mod that tells other code that something occurred.

A mod has two halves. The server half operates only on the host, the primary machine of the session. The client half operates on each machine in the session, the host too.

A signal has no address and no reply. A subscription is a record in the engine that a mod gets the subsequent signals with a name. The mods with a subscription get the signal, but not in all conditions (refer to [Limits for signals](#limits-for-signals)).

## Who gets a signal

A signal goes to a different machine only from a server half to client halves.

| The half that sends | The halves that get it | `option (ironlark.signal)` | The method that sends |
|---|---|---|---|
| A server half | The server halves with a subscription, on the host | `SERVER_MODS` | `send` |
| A server half | The client halves with a subscription, on each machine, also the client half of the same mod | `CLIENTS` | `send` for each machine, `send_to` for one player |
| A client half | The client halves with a subscription, on the same machine | `CLIENT_MODS` | `send` |
| A client half | A server half | Not possible | Use a request (refer to [Send requests to server code](/modding/messaging/requests/)). |
| A client half | A client half on a different machine | Not possible | None |

## The declaration of a signal

A mod declares its signals in the file `protocol.proto`, in the folder of its manifest `mod.toml`. A signal is a `message` with the line `option (ironlark.signal) = <value>;` (refer to [A complete example mod](#a-complete-example-mod)).

- `package` is `mods.`, then the ID of the mod with `_` for each `:` and `-`: `mirren:doors` gives `mods.mirren_doors` (refer to [protocol.proto format](/modding/mod/protocol-schema/)).
- `import "ironlark/options.proto";` gives the option. The SDK and `ironlark-cli` contain this file.
- The fields of the `message` are the data of the signal. A `message` with no option is not a signal.
- `ironlark-cli mod build` compiles `protocol.proto` into `protocol.pb`, in the same folder. The engine reads `protocol.pb`.
- `mod protocol { ironlark::declares!(); }` in a half makes one Rust type for each `message`, for example `protocol::DoorOpened` with the field `by: String` (refer to [mod.toml names in Rust](/modding/mod/declarations/)).

### The name of a signal

The name of a signal comes from the name of the `message`. Each capital letter becomes a small letter, with a `-` before it when it is not the first letter. `DoorOpened` gives `door-opened`, and the full name is `mirren:doors/signal/door-opened`.

Do not put two capital letters together. Then the SDK and the engine make different names: `NPCSpawned` gives `n-p-c-spawned` in the SDK and `npc-spawned` in the engine. `cargo` compiles the half with no error, but `send` gives `ErrorKind::NotDeclared`. Write `NpcSpawned`: the two give `npc-spawned`.

## Sending a signal

The method `send` of the Rust type sends the signal, for example `opened.send()` in [A complete example mod](#a-complete-example-mod). The trait `SendSignal` in `ironlark::server::prelude` and `ironlark::client::prelude` gives it.

- `send` does not wait, thus there is no `.await`. `Ok(())` tells that the engine accepted the signal, not that a mod got it.
- In a server half, `send` accepts only `SERVER_MODS` and `CLIENTS`. In a client half, it accepts only `CLIENT_MODS`. For a different value, the compiler gives an error, for example `` a client half does not send a signal for `Clients` ``.
- `ErrorKind::TooLarge` and `ErrorKind::Overloaded`: a limit stops the signal (refer to [Limits for signals](#limits-for-signals)). After `Overloaded`, a subsequent tick can give `Ok(())`. A tick is one step of the time of the world.
- `ErrorKind::NotDeclared`: no mod of the session declares the name.
- `ErrorKind::Refused`: the engine has a different `option` value for the signal than the mod had when `cargo` compiled it.
- `ErrorKind::Other`: an error occurred in the engine.

In the contract of the engine, the function is `signal` (refer to [signal](/reference/signal/)).

## Sending a signal to one player

The method `send_to` sends a `CLIENTS` signal only to the machine of one player:

```rust
let opened = DoorOpened { by: player.name.clone() };
if let Err(e) = opened.send_to(&player) {
    log::warn!("the signal did not go out: {e}");
}
```

- Only the server half has it: the trait `SendSignalTo` in `ironlark::server::prelude`, and `signal-to` in the contract (refer to [signal-to](/reference/signal-to/)).
- `send_to` accepts a `Player`, a `&Player` or a `SessionId`.
- For a value that is not `CLIENTS`, the compiler gives an error, for example `` `send_to` does not send a signal for `ServerMods` ``.
- When the player uses the host, the client halves on the host get the signal.
- The errors are the same as for `send`. For a player that is not in the session, or that has no connection, the result is `Ok(())`.

## Getting a signal

A half gets a signal with `observe` on the Rust type, for example `DoorOpened::observe(show)` in [A complete example mod](#a-complete-example-mod). The trait `SignalSpec` in `ironlark::server::prelude` and `ironlark::client::prelude` gives it.

- The function gets the `Context` of this call, the `SourceId` of the mod that sent the signal, and the signal.
- `observe` also accepts the function in the call: `DoorOpened::observe(|_ctx, _from, opened| async move { ... })`.
- `observe` makes the subscription. The half gets each signal that the engine gives after the subscription. A signal that waits until the engine starts to give signals goes to the subscriptions of that time. A mod that sends a signal also gets it, if it has a subscription.
- `init` is the usual position for `observe`, but a different time is also correct. A second `observe` for the same signal replaces the function.
- Do not write `on_signal` in `hooks!` (refer to [Where the hooks are](/modding/mod/manifest/#where-the-hooks-are)). The engine starts `on_signal` of the half, and the SDK gives the signal to the function of `observe`.

`observe` gives no `Result`, and the compiler does not find `observe` in the incorrect half. When the session has no signal with the name, or the signal is not for this half, the function does not start. Then the SDK writes an `error` message that starts with `signal '<name>' is not observed:`.

The engine writes the `SourceId`, and the mod that sends cannot change it. In a server half, `resolve::source("<author>:<mod>")` gives the `SourceId` of a mod, or `ErrorKind::NotDeclared` when the mod is not in the session.

When the session ends, or when the engine stops a mod, the engine removes the subscriptions. In each session, `init` makes them again.

## Signals of a different mod

A mod can send and get a signal that a different mod declares. The engine examines only that a mod in the session declares it.

- The `protocol.proto` of the other mod must be in `<root>/<author>/<mod>`, with `<root>` two folders above your mod. For `mods/mirren/doors`, the file of `acme:lamps` is `mods/acme/lamps/protocol.proto`.
- Your `protocol.proto` imports it: `import "acme/lamps/protocol.proto";`
- The Rust type is in the module of the other mod, for example `protocol::acme_lamps::LampLit`.

`mirren:doors/signal/opened` and `acme:lamps/signal/opened` are two different signals.

## The sequence of signals

- A half of a mod gets its signals one at a time, in the sequence in which the engine accepted them. The function for a signal starts when the function before it ends.
- The sequence in which different mods get one signal is not set.
- A `CLIENTS` signal with no `NEWEST` goes on a connection that keeps the sequence. It sends a part again when the other machine does not get it. Thus the signals that a machine gets come in the sequence in which the host sent them.
- The sequence of a signal and of the other changes of the mod, for example to an entity, is not set. Put in the signal all the data that the function must have.

## Limits for signals

In each row with no `ErrorKind`, the mod that sends gets `Ok(())`, and the engine writes a message in its log.

| Limit or condition | Number | Machine | Result |
|---|---|---|---|
| Bytes in one signal | 65536, or 1024 with `NEWEST` | The machine that sends | `ErrorKind::TooLarge` |
| Bytes in the message that sends a `CLIENTS` signal to a different machine. The message contains the data, the full name of the signal and the `SourceId`. It also contains other values and bytes that the engine adds. Thus the data must be smaller than 65536 bytes by the name and these bytes. | 65536 | The host | The machines that are not the host do not get the signal. The client halves on the host get it. The engine writes no message in its log. |
| `SERVER_MODS` or `CLIENT_MODS` signals that one mod sends for one type of half in one tick | 16 | The machine that sends | `ErrorKind::Overloaded` |
| Signals that wait for one type of half until the engine starts to give signals | 256 | The machine that sends | `ErrorKind::Overloaded` |
| `CLIENTS` signals and other operations of all mods, in one queue | 64 | The host | `ErrorKind::Overloaded` |
| All the data to other machines, in one queue | 128 | The host | That machine does not get the signal. `WARN`: `mod signal '<name>' to conn <n> failed: <cause>`, or `mod signal-to conn <n> failed: <cause>` |
| Signals that a machine accepts from one mod for its client halves in one tick, with the `CLIENT_MODS` signals of that mod | 16 | Each machine that gets `CLIENTS` signals | That machine does not get the signal. `WARN`: `mod: the signal '<name>' from '<mod>' was refused on arrival: <cause>` |
| `CLIENTS` signals that wait on a machine until the engine starts to give signals there | 256 | Each machine that gets `CLIENTS` signals | The same as the row above |
| Signals that wait for one half of one mod | 64 | Each machine | That half does not get the signal. `ERROR`: `inbox full; delivery shed` |
| `send_to` for a `SessionId` of no player in the session | None | The host | No machine gets the signal. `WARN`: `mod signal-to: session id <id> names nobody (signal '<name>')` |
| `send_to` for a player with no connection | None | The host | No machine gets the signal. `WARN`: `mod signal-to: no connection for '<user>' (signal '<name>')` |
| The machine does not know the `SourceId` of the mod that sent the signal | None | Each machine that gets `CLIENTS` signals | That machine does not get the signal. The `WARN` ends with `which this session never numbered; dropping it` |
| No mod has a subscription | None | Each machine | One `WARN` for each name, type of half and session: `raise reaches nobody: no mod on this bus subscribes to this name` |
| The data is not a correct `message` of the type | None | The machine that gets | The function does not start. The SDK writes `warn`: `signal <name> dropped: <cause>` |
| A `NEWEST` signal that the machine does not get, or gets after a signal with a higher number | None | Each machine that gets `CLIENTS` signals | That machine does not get the signal |

On the host, the engine starts to give signals when each server half of the session loads or does not load. It also waits for the models of the session. On a different machine, it starts when the machine goes into the session, and it does not wait for the client halves. Then it gives the signals that wait, in the sequence in which they came.

## A machine that connects after a signal

The engine keeps no copy of a signal after it gives the signal. A machine that connects to a session does not get the signals that the host sent before.

Thus send the full state, not only the change. Then a machine that did not get a signal has the correct state after the subsequent signal that it gets.

## Only the newest signal

For a value that changes frequently, a `CLIENTS` signal can have a second option:

```proto
// The angle of the door.
message DoorAngle {
  option (ironlark.signal) = CLIENTS;
  option (ironlark.transit.keep) = NEWEST;
  float degrees = 1;
}
```

- The host sends this signal on a connection that does not keep the sequence. It does not send the signal again when the other machine does not get it.
- The host gives each of these signals a number for its name. A machine discards a signal when its number is not more than the number of a signal with that name that the machine accepted before.

`cargo` compiles a mod with `NEWEST` on a `SERVER_MODS` or `CLIENT_MODS` signal, but the engine does not load the mod. Its message contains `declares transit.keep = NEWEST on a signal that stays on a bus`. The same occurs for `option (ironlark.transit.order) = ANY`, with `declares transit.order = ANY`.

## A complete example mod

When a player uses the `door` entity, the screen of each player that gets the signal shows a text. The mod is `mirren:doors` (refer to [ui](/reference/ui/) and [mod.toml keys](/modding/mod/manifest/)).

`mod.toml`:

```toml
[mod]
version = "0.1.0"

[[declares.archetype]]
id = "door"
shape = { kind = "box", size = [1.0, 2.0, 0.1] }
interact = true
```

`protocol.proto`:

```proto
syntax = "proto3";
package mods.mirren_doors;
import "ironlark/options.proto";

// A player opened the door.
message DoorOpened {
  option (ironlark.signal) = CLIENTS;
  string by = 1;
}
```

`server/Cargo.toml`:

```toml
[package]
name = "doors-server"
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
// `Context`, `Player`, `Entity`, `SpawnPoint`, `Vec3` and `SendSignal`
// come from the server prelude.
use ironlark::server::prelude::*;

// The macro reads `../mod.toml` and `../protocol.proto`.
mod protocol {
    ironlark::declares!();
}

use protocol::DoorOpened;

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

// A player uses the door: send the name of the player to each machine.
async fn on_interact(_ctx: Context, player: Player, _door: Entity, _hit_point: Vec3, _distance: f32) {
    let opened = DoorOpened { by: player.name };
    if let Err(e) = opened.send() {
        log::warn!("the signal did not go out: {e}");
    }
}
```

`client/Cargo.toml`:

```toml
[package]
name = "doors-client"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
ironlark = "0.3"
log = "0.4"
```

`client/src/lib.rs`:

```rust
// `Context`, `SourceId`, `SignalSpec` and `ui` come from the client prelude.
use ironlark::client::prelude::*;

// The same macro reads the same two files.
mod protocol {
    ironlark::declares!();
}

use protocol::DoorOpened;

ironlark::client::hooks!(init);

// The subscription starts when the client half starts.
async fn init() {
    DoorOpened::observe(show);
}

// Each machine that gets the signal shows the text.
async fn show(_ctx: Context, _from: SourceId, opened: DoorOpened) {
    ui::set_overlay_text(&format!("{} opened the door", opened.by));
}
```
