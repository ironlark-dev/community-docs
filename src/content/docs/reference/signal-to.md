---
kind: reference
area: reference
title: "signal-to"
description: "This page gives the inputs, result, errors and limits of `signal-to`, which sends a signal from the host to the machine of one player."
sidebar:
  order: 24
---

The `signal-to` interface lets the server half of a mod send a signal to the machine of one player. The other machines do not get it.

- A signal is a message with no reply. A mod declares it in its `protocol.proto` file. Each mod with a subscription to the name of the signal gets it (refer to [Send and get signals](/modding/messaging/signals/)).
- The server half is the part of a mod that operates on the host. The host is the machine that operates the session.
- A client half is the part of a mod that operates on each machine, the host too.

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `server-mod` imports it. The block `client-mod` does not import it. Thus only the server half can use it. To send a signal to all machines, use the interface `signal` (refer to [signal](/reference/signal/)).

## Function

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `signal-to: func(player: session-id, signal: signal-id, payload: list<u8>) -> result<_, error>` | `SendSignalTo::send_to(&self, player: impl Into<SessionId>) -> Result<()>` | The engine has the signal in its queue, or an error |

- `SendSignalTo` is the trait `ironlark::server::SendSignalTo`. It comes from `ironlark::server::prelude`. It gives the method `send_to` to each signal type that `declares!` makes.
- The function is not `async`. Thus the call has no `.await`. The function does not wait for the other machines.
- `ironlark::client::prelude` does not have `SendSignalTo`. The engine gives `signal-to` only to the server half of a mod.

## `signal-to`

```wit
signal-to: func(player: session-id, signal: signal-id, payload: list<u8>) -> result<_, error>;
```

In the crate: `signal.send_to(player)`, where `signal` is a value of a signal type.

| Input | Type | Value | In Rust |
|---|---|---|---|
| `player` | `session-id`, a `u64` | The number of the player in this session | A `Player`, a `&Player` or a `SessionId` |
| `signal` | `signal-id`, a `u32` | The number of the signal in this session | The type of the value |
| `payload` | `list<u8>` | The data of the signal, as Protobuf bytes | The fields of the value |

- The method `session` of the resource `player` gives the `session-id` of a player (refer to [player](/reference/player/)). The function `players` of the interface `session` gives the `session-id` of each player (refer to [session](/reference/session/)).
- The function `signal` of the interface `resolve` gives the `signal-id` of a name (refer to [resolve](/reference/resolve/#signal)). In Rust, the mod keeps one number for each name of a signal. The first call that must have the number gets it with `resolve.signal`, for example `send`, `send_to` or `observe`. If `resolve.signal` gives an error, the mod keeps no number. Then `send` and `send_to` give the same error, and `observe` writes it in an `error` log message.
- In Rust, `send_to` makes the Protobuf bytes from the value.

Only a signal with the line `option (ironlark.signal) = CLIENTS;` in `protocol.proto` goes to one player. In Rust, `send_to` of a different signal does not compile:

```text
error[E0277]: `send_to` does not send a signal for `<audience>`
```

`<audience>` is `ServerMods` or `ClientMods`.

### Result

A result with no error tells that the engine has the signal in its queue. It does not tell that a machine got the signal.

The engine finds the machine of the player after the function gives its result. Thus the function gives no error for a player who left the session, or for a number that the session did not give. The engine writes a log message subsequently (refer to [Where the signal goes](#where-the-signal-goes)). This page gives the operation of the engine.

## Where the signal goes

| The `session-id` names | The engine |
|---|---|
| The player who uses the host | Gives the signal to the client halves on the host |
| A player on a different machine | Sends the signal to that machine |
| A player who left the session, or a number that the session did not give | Discards the signal |
| A player on a machine with no connection to the host | Discards the signal |

"Discards" tells that the engine does not give the signal to a mod and keeps no copy. For a discarded signal, the engine writes one of these log messages of the type `WARN`:

```text
mod signal-to: session id <number> names nobody (signal '<name>')
mod signal-to: no connection for '<user>' (signal '<name>')
```

- `<number>` is the `session-id`.
- `<user>` is the text that the engine keeps for the player. For a player with an account, it is the `user-id`.
- `<name>` is the full name of the signal, for example `mirren:doors/signal/door-locked`.

On the machine that gets the signal:

- Each client half with a subscription to the name gets the signal. This includes the client halves of other mods. The export `on-signal` of the client half starts (refer to [client-api](/reference/client-api/#on-signal)). In Rust, the function that the client half gave to `observe` starts.
- `on-signal` gets the `source-id` of the mod that sent the signal. The engine writes this number. A mod cannot change it.
- When no client half on that machine has a subscription to the name, the engine writes one `WARN` log message for that name.

With `transit.keep = NEWEST`, the engine does not send a signal again when the other machine does not get it. That machine can also discard a signal (refer to [Send and get signals](/modding/messaging/signals/#only-the-newest-signal)).

## Limits of the engine

The client signal bus is the part of the engine on one machine that gives each signal to the client halves with a subscription.

| Limit | Value | Where | When the limit is not kept |
|---|---|---|---|
| Bytes of data in one signal | 65536 bytes | Host, at the call | Error code 2 |
| Bytes of data in one signal with `transit.keep = NEWEST` | 1024 bytes | Host, at the call | Error code 2 |
| Bytes in the message that sends the signal to a different machine. The message contains the data, the full name of the signal and the `source-id`. It also contains other values and bytes that the engine adds. Thus the data must be smaller than 65536 bytes by the name and these bytes. | 65536 bytes | Host, after the call | The function gave no error. The engine writes no log message. The machine of the player does not get the signal. A player who uses the host gets the signal, because it does not go to a different machine. |
| Queue of the calls of all mods on the host | 64 items | Host, at the call | Error code 4 |
| Queue of the messages that the host sends to the other machines | 128 messages | Host, after the call | The engine discards the signal and writes a `WARN` log message |
| Signals from one mod in one tick, on the client signal bus | 16 signals | Machine that gets the signal | The engine discards the signal and writes a `WARN` log message |
| Signals that wait on the client signal bus before the engine starts to give signals on that machine | 256 signals | Machine that gets the signal | The engine discards the signal and writes one `ERROR` and one `WARN` log message |
| Signals that wait for one mod, on the client signal bus | 64 signals | Machine that gets the signal | That mod does not get the signal. The engine writes an `ERROR` log message |

- For the last five limits, the function gives no error. The engine examines them after the function gives its result.
- The machine that gets the signal counts the 16 signals, in each tick of that machine. The host does not count them. The count includes the signals that the client half of the same mod sends on that machine.
- The queue of 64 items also holds the other calls of the mods that go to the engine.

## Errors

The function gives the `error` record of the contract (refer to [types](/reference/types/#error)). In Rust, the method `kind` of the error gives the `ErrorKind`. The engine examines the call in the sequence of this table. It gives the error of the first row that applies.

| Code | `ErrorKind` | Cause | Message |
|---|---|---|---|
| 3 | `NotDeclared` | `signal` is not a number that this session gave | `the signal id this mod holds names no signal in this session; resolve the signal again` |
| 3 | `NotDeclared` | No mod of this session declares the name of the signal | `'<name>' is declared by no schema this session, so the host cannot say which realm carries it` |
| 1 | `Refused` | The declaration of the signal has `transit.order = ANY`, and the engine did not load the mod that declares it | `'<name>' declares transit.order = ANY, which the host does not serve yet` |
| 1 | `Refused` | The declaration of a `SERVER_MODS` or `CLIENT_MODS` signal has `transit.keep = NEWEST`, and the engine did not load the mod that declares it | `'<name>' declares transit.keep = NEWEST on a signal that stays on a bus, which the host does not serve yet` |
| 2 | `TooLarge` | `payload` is larger than the limit | `payload of <size> bytes exceeds the <limit>-byte cap` |
| 1 | `Refused` | The declaration of the signal has `CLIENT_MODS` | `'<name>' is raised by the client realm, not the server realm` |
| 1 | `Refused` | The declaration of the signal has `SERVER_MODS` | `'<name>' stays on a bus; only a signal that crosses to the clients can be narrowed to one of them` |
| 3 | `NotDeclared` | The session gave no `source-id` to this mod | `'<mod>' carries no source id this session` |
| 4 | `Overloaded` | The queue of the calls of all mods on the host is full | `the host is behind on what mods have asked of it and took nothing` |
| 100 | `Other` | The link between the mods and the engine is closed | `the modding bridge is closed` |

The engine keeps the declarations of a mod that it did not load. `resolve.signal` gives code 1 for such a signal. Thus the two rows with "did not load" apply only to a number that the mod did not get from `resolve.signal`.

`<size>` is the number of bytes in `payload`. `<limit>` is 65536, or 1024 for a signal with `transit.keep = NEWEST`. `<mod>` is the name of the mod, for example `mirren:doors`.

## Example

The mod `mirren:doors` has an entity that players can use. When a player uses it, the server half sends `DoorLocked` only to the machine of that player. The client half on that machine writes the text of `reason` on the screen.

The file `protocol.proto` is in the same folder as the file `mod.toml` of the mod. It declares the signal (refer to [mod.toml names in Rust](/modding/mod/declarations/)):

```proto
syntax = "proto3";
package mods.mirren_doors;
import "ironlark/options.proto";

// The door did not open for this player.
message DoorLocked {
  option (ironlark.signal) = CLIENTS;
  string reason = 1;
}
```

The server half:

- `declares!` reads `protocol.proto` and makes the type `protocol::DoorLocked`.
- `hooks!` gives the list of the hooks of the server half.
- The engine starts `on_interact` when a player uses an entity of an archetype of this mod that players can use (refer to [server-api](/reference/server-api/)).
- `log::warn!` comes from the crate `log`, a dependency of the mod. The message goes to the log of the engine.

```rust
// `Context`, `Player`, `Entity`, `Vec3` and `SendSignalTo` come from this import.
use ironlark::server::prelude::*;

mod protocol {
    ironlark::declares!();
}

ironlark::server::hooks!(on_interact);

async fn on_interact(_ctx: Context, player: Player, _door: Entity, _hit_point: Vec3, _distance: f32) {
    let locked = protocol::DoorLocked {
        reason: String::from("The key is in the tower"),
    };
    // Only the machine of `player` gets the signal.
    if let Err(e) = locked.send_to(&player) {
        log::warn!("the signal did not go out: {e}");
    }
}
```

The client half:

- `observe` makes the subscription to the signal. It gives the function that starts for each signal that the client half gets.
- `ui::set_overlay_text` writes the text of this mod on the screen (refer to [ui](/reference/ui/)).

```rust
// `Context`, `SourceId`, `SignalSpec` and `ui` come from this import.
use ironlark::client::prelude::*;

mod protocol {
    ironlark::declares!();
}

ironlark::client::hooks!(init);

async fn init() {
    protocol::DoorLocked::observe(show);
}

async fn show(_ctx: Context, _from: SourceId, locked: protocol::DoorLocked) {
    ui::set_overlay_text(&locked.reason);
}
```

## Related

- [signal](/reference/signal/) sends a signal to all machines and makes a subscription.
- [client-api](/reference/client-api/) gives the export `on-signal` of a client half.
- [resolve](/reference/resolve/) gives the `signal-id` of a name.
- [Send and get signals](/modding/messaging/signals/) tells how signals operate between the halves of mods.
