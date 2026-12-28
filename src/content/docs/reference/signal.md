---
kind: reference
area: reference
title: "signal"
description: "This page gives the inputs, results, errors and limits of `signal`, which sends a signal and makes a subscription to a signal."
sidebar:
  order: 23
---

The `signal` interface lets a mod send a signal, and lets a mod get the signals with a name.

- A signal is a message with no reply. A mod declares it in its `protocol.proto` file. Each mod with a subscription to the name of the signal gets it (refer to [Send and get signals](/modding/messaging/signals/)).
- The server half is the part of a mod that operates on the host. The host is the machine that operates the session.
- A client half is the part of a mod that operates on each machine, the host too.
- A subscription is the record in the engine that a half gets the signals with a name.
- A signal bus is the part of the engine on one machine that gives each signal to the halves with a subscription. Each machine has one signal bus for server halves and one for client halves.

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). The worlds `server-mod` and `client-mod` import it. To send a signal to the machine of one player, use the interface `signal-to` (refer to [signal-to](/reference/signal-to/)).

## Functions

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `signal: func(signal: signal-id, payload: list<u8>) -> result<_, error>` | `SendSignal::send(&self) -> Result<()>` | The engine has the signal, or an error |
| `subscribe: func(signal: signal-id) -> result<_, error>` | `SignalSpec::observe(handler)` | The engine has the subscription, or an error |

- The traits are `ironlark::server::SendSignal`, `ironlark::client::SendSignal` and `ironlark::protocol::SignalSpec`, from the `prelude` of each half. They give `send` and `observe` to each signal type that `declares!` makes (refer to [protocol.proto format](/modding/mod/protocol-schema/)).
- The two functions are not `async`. Thus a call has no `.await`.

## `signal`

```wit
signal: func(signal: signal-id, payload: list<u8>) -> result<_, error>;
```

In the crate: `signal.send()`, where `signal` is a value of a signal type.

| Input | Type | Value | In Rust |
|---|---|---|---|
| `signal` | `signal-id`, a `u32` | The number of the signal in this session | The type of the value |
| `payload` | `list<u8>` | The data of the signal, as Protobuf bytes | The fields of the value |

- The function `signal` of the interface `resolve` gives the `signal-id` of a name (refer to [resolve](/reference/resolve/#signal)).
- In Rust, the mod keeps one number for each name. The first `send` or `observe` gets it with `resolve.signal`. If `resolve.signal` gives an error, the mod keeps no number, and `send` gives the same error.

The line `option (ironlark.signal) = <value>;` in `protocol.proto` tells which half can send the signal, which half can make a subscription to it, and where it goes:

| `<value>` | The half that sends | The half that makes a subscription | Where the signal goes |
|---|---|---|---|
| `SERVER_MODS` | The server half | The server half | The server halves on the host |
| `CLIENT_MODS` | A client half | A client half | The client halves on the same machine |
| `CLIENTS` | The server half | A client half | The client halves on the host and on each machine with a connection to it |

In Rust, `send` in a different half does not compile:

```text
error[E0277]: a server half does not send a signal for `ClientMods`
error[E0277]: a client half does not send a signal for `<audience>`
```

`<audience>` is `ServerMods` or `Clients`.

### Result of `signal`

A result with no error tells that the engine has the signal. For `CLIENTS`, the signal is in the queue of the calls on the host. The result does not tell that a mod got the signal.

## `subscribe`

```wit
subscribe: func(signal: signal-id) -> result<_, error>;
```

In the crate: `T::observe(handler)`, where `T` is a signal type. `handler` is a function that gets a `Context`, a `SourceId` and a value of `T`.

| Input | Type | Value | In Rust |
|---|---|---|---|
| `signal` | `signal-id`, a `u32` | The number of the signal in this session | The type `T` |

- The half gets each signal that the signal bus gives after the subscription. A signal that waits on the signal bus goes to the subscriptions that are on the signal bus when the engine starts to give signals. The engine keeps no copy of a signal after it gives it.
- A second subscription to the same name does not change the first.
- The engine removes the subscriptions of a half when it unloads the half, and all the subscriptions when the session ends.

In Rust, `observe` gives no `Result`. A second `observe` of the same type replaces `handler`. `observe` compiles in the two halves for each `<value>`. If the engine gives an error, the SDK keeps no `handler` and writes an `error` log message, where `<message>` is the message of the error:

```text
signal '<name>' is not observed: <message>
```

### Result of `subscribe`

A result with no error tells that the subscription is on the signal bus of the half.

## Where the signal goes

On each machine that gets the signal:

- Each half with a subscription to the name gets the signal, also the halves of other mods and the half that sent it. The export `on-signal` of the half starts (refer to [server-api](/reference/server-api/#on-signal) and [client-api](/reference/client-api/#on-signal)). In Rust, `handler` starts.
- In Rust, if the data is not a correct value of the signal type, the SDK does not start `handler`. It writes a `warn` log message: `signal <name> dropped: <message>`.
- `on-signal` gets the `source-id` of the mod that sent the signal. The engine writes this number. A mod cannot change it. The `context` has the same `event-id` on each machine.
- One half gets its signals one at a time, in the sequence in which they came onto the signal bus. The sequence in which different mods get one signal is not set.

A signal waits on the signal bus until the engine starts to give signals on that machine. On the host, the engine starts when each server half of the session loads or does not load. It also waits for the models of the session. On a different machine, it starts when the machine goes into the session.

| Condition | The engine |
|---|---|
| No half on the signal bus has a subscription to the name | Discards the signal. One `WARN` log message for each name: `raise reaches nobody: no mod on this bus subscribes to this name` |
| The machine does not know the `source-id` in a `CLIENTS` signal | Discards the signal. `WARN` log message that ends with `which this session never numbered; dropping it` |
| A `CLIENTS` signal with `transit.keep = NEWEST` that the host sent before a signal with that name that the machine accepted | Discards the signal |

"Discards" tells that the engine does not give the signal to a mod and keeps no copy.

## Limits of the engine

The client signal bus is the signal bus for client halves on one machine.

| Limit | Value | Where | When the limit is not kept |
|---|---|---|---|
| Bytes of data in one signal | 65536 bytes | The machine that sends, at the call | Error code 2 |
| Bytes of data in one signal with `transit.keep = NEWEST` | 1024 bytes | The machine that sends, at the call | Error code 2 |
| Bytes in the full name of a signal, for example `mirren:doors/signal/door-opened` | 256 bytes | The machine of the half, at the call | Error code 100 from `subscribe`, and from `signal` for `SERVER_MODS` and `CLIENT_MODS` |
| `SERVER_MODS` or `CLIENT_MODS` signals from one mod in one tick, on one signal bus | 16 signals | The machine that sends, at the call | Error code 4 |
| Signals that wait on one signal bus before the engine starts to give signals | 256 signals | The machine that sends, at the call | Error code 4 and an `ERROR` log message |
| Queue of the calls of all mods on the host | 64 items | The host, at the call | Error code 4 |
| Bytes in the message that sends a `CLIENTS` signal to a different machine. The message also contains the full name, the `source-id` and other bytes of the engine. | 65536 bytes | The host, after the call | The other machines do not get the signal. The client halves on the host get it. No log message |
| Queue of the messages that the host sends to the other machines | 128 messages | The host, after the call | That machine does not get the signal. `WARN` log message: `mod signal '<name>' to conn <n> failed: <cause>` |
| `CLIENTS` signals from one mod in one tick, on the client signal bus | 16 signals | Each machine that gets the signal | Discards the signal. `WARN` log message |
| `CLIENTS` signals that wait on the client signal bus before the engine starts to give signals | 256 signals | Each machine that gets the signal | Discards the signal. One `ERROR` and one `WARN` log message |
| Signals that wait for one half of one mod, on one signal bus | 64 signals | Each machine | That half does not get the signal. `ERROR` log message |

- For the last five limits, the function gives no error.
- Each machine counts the 16 signals in each of its ticks. On the client signal bus, the count for a mod includes its `CLIENT_MODS` signals and the `CLIENTS` signals of its server half.
- The queue of 64 items also holds the other calls of the mods.

## Errors

The two functions give the `error` record of the contract (refer to [types](/reference/types/#error)). In Rust, the method `kind` of the error gives the `ErrorKind`. For each function, the engine gives the error of the first row that applies.

| Code | `ErrorKind` | Function | Cause | Message |
|---|---|---|---|---|
| 3 | `NotDeclared` | The two | `signal` is not a number that this session gave | `the signal id this mod holds names no signal in this session; resolve the signal again` |
| 3 | `NotDeclared` | The two | No mod of this session declares the name of the signal | `'<name>' is declared by no schema this session, so the host cannot say which realm carries it` |
| 1 | `Refused` | The two | The declaration of the signal has `transit.order = ANY`, and the engine did not load the mod that declares it | `'<name>' declares transit.order = ANY, which the host does not serve yet` |
| 1 | `Refused` | The two | The declaration of a `SERVER_MODS` or `CLIENT_MODS` signal has `transit.keep = NEWEST`, and the engine did not load the mod that declares it | `'<name>' declares transit.keep = NEWEST on a signal that stays on a bus, which the host does not serve yet` |
| 2 | `TooLarge` | `signal` | `payload` is larger than the limit | `payload of <size> bytes exceeds the <limit>-byte cap` |
| 1 | `Refused` | `signal` | This half cannot send the signal | `'<name>' is raised by the <half> realm, not the <this> realm` |
| 1 | `Refused` | `subscribe` | This half cannot get the signal | `'<name>' is heard by the <half> realm, not the <this> realm` |
| 3 | `NotDeclared` | `signal` | The session gave no `source-id` to this mod | `'<mod>' carries no source id this session` |
| 100 | `Other` | The two | The full name of the signal is longer than the limit | `signal-bus: a name of <bytes> bytes exceeds 256` |
| 4 | `Overloaded` | `signal` | The mod sent all the `SERVER_MODS` or `CLIENT_MODS` signals that it can send on this signal bus in this tick | `signal-bus: 16 raises already made this tick` |
| 4 | `Overloaded` | `signal` | The queue of the signals that wait on this signal bus is full | `signal-bus: the realm's mods are still loading and the queue holds 256` |
| 4 | `Overloaded` | `signal` | For `CLIENTS`: the queue of the calls of all mods on the host is full | `the host is behind on what mods have asked of it and took nothing` |
| 100 | `Other` | `signal` | For `CLIENTS`: the link between the mods and the engine is closed | `the modding bridge is closed` |

The engine keeps the declarations of a mod that it did not load, and `resolve.signal` gives code 1 for such a signal. Thus the two rows with "did not load" apply only to a number that the mod did not get from `resolve.signal`.

In the messages, `<name>` is the full name of the signal and `<mod>` is the name of the mod, for example `mirren:doors`. `<size>` and `<bytes>` are counts of bytes. `<half>` is the half of the declaration, `server` or `client`, and `<this>` is the half that made the call.

## Example

When a player uses an entity of the mod `mirren:doors`, each machine shows the name of that player. The files `mod.toml`, `server/Cargo.toml` and `client/Cargo.toml` of this mod are on the page [Send and get signals](/modding/messaging/signals/#a-complete-example-mod).

`protocol.proto`, in the folder of `mod.toml`:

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

`server/src/lib.rs`. The engine starts `on_interact` when a player uses an entity of this mod that players can use (refer to [server-api](/reference/server-api/)):

```rust
// `Context`, `Player`, `Entity`, `Vec3` and `SendSignal` come from this import.
use ironlark::server::prelude::*;

// `declares!` reads `protocol.proto` and makes `protocol::DoorOpened`.
mod protocol {
    ironlark::declares!();
}

ironlark::server::hooks!(on_interact);

async fn on_interact(_ctx: Context, player: Player, _door: Entity, _hit_point: Vec3, _distance: f32) {
    let opened = protocol::DoorOpened { by: player.name };
    // Each machine of the session gets the signal.
    if let Err(e) = opened.send() {
        log::warn!("the signal did not go out: {e}");
    }
}
```

`client/src/lib.rs`. `ui::set_overlay_text` writes the text of this mod on the screen (refer to [ui](/reference/ui/)):

```rust
// `Context`, `SourceId`, `SignalSpec` and `ui` come from this import.
use ironlark::client::prelude::*;

mod protocol {
    ironlark::declares!();
}

ironlark::client::hooks!(init);

async fn init() {
    protocol::DoorOpened::observe(show);
}

async fn show(_ctx: Context, _from: SourceId, opened: protocol::DoorOpened) {
    ui::set_overlay_text(&format!("{} opened the door", opened.by));
}
```

## Related

- [signal-to](/reference/signal-to/) sends a signal to the machine of one player.
- [request](/reference/request/) sends a request from a client half to the server half and gets a reply.
