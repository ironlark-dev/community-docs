---
kind: reference
area: reference
title: "client-api"
description: "The engine starts these hooks in the client half of a mod."
sidebar:
  order: 40
---

The `client-api` interface gives the hooks of the client half of a mod (the part of the mod that operates on each machine of the session, the host too). A hook is a function of the mod that the engine starts when something occurs.

It is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `client-mod` exports it. The server half of a mod (the part that operates on the host of the session) exports a different interface (refer to [server-api](/reference/server-api/)).

The host is the machine that operates the session for all the players. The engine loads the client halves on each machine of the session, the host too. Each machine has an instance of each client half. An instance is one copy of the half in memory.

## Hook names in Rust

In the Rust crate `ironlark`, the macro `ironlark::client::hooks!` gives the list of the hook functions of the half. The macro writes the names into the section `ironlark-hooks` of the `.wasm` file of the half. The engine reads this section when it loads the half.

- The engine starts `init` and `on-signal` with no name in the list. It starts `on-tick` only when the list has the name `on_tick`.
- The engine does not load a half that has no `ironlark-hooks` section.
- When the list does not name `init`, the crate gives an empty `init`.
- The list does not name `on-signal`. The function `SignalSpec::observe` sets the function for one signal.
- The list can also name the input hooks that `mod.toml` declares. An input hook is a function of the half that a key starts (refer to [Handle key presses](/modding/presentation/input/)). The engine reads the input hooks from `mod.toml`, not from the section.
- When the list does not name an input hook, the engine starts `on-input` for that input hook, but no function of the half starts.
- A name in the list that is not `init`, `on_tick` or an input hook of `mod.toml` is a compile error.

## Hooks

| In the contract | In the Rust crate `ironlark` | The engine starts it when |
|---|---|---|
| `init` | `init` | it loads the half |
| `on-tick` | `on_tick` | a tick starts, 64 times each second |
| `on-signal` | `SignalSpec::observe` | a signal comes that this half has a subscription to |
| `on-input` | the function of each input hook | a push of a key of an input hook of this half starts or ends |

## Rules for all hooks

- Each hook but `init` gets the record `context` first (refer to [types](/reference/types/#context)). The record has three fields:
  - `id` is an `event-id`. The functions of the [event](/reference/event/) interface use it.
  - `raised-at` is the tick when the cause of the hook occurred.
  - `now` is the tick when the hook starts.
- In Rust, the record is `Context`, with the fields `id`, `raised_at` and `now`, and the method `cause`.
- `cause-of` gives `engine` for `on-tick`, `mod` for `on-signal`, and none for `on-input` (refer to [event](/reference/event/#cause-of)).
- The hooks of one half operate one at a time. The next hook starts when the hook before it stops.
- The time of one start of a hook has a limit (refer to [Limits](#limits)). An error in a hook stops the instance of the half on that machine (refer to [Errors in a hook](#errors-in-a-hook)).

## `init`

| In the contract | In the Rust crate |
|---|---|
| `init: async func()` | `async fn init()` |

- **Inputs**: none.
- **Result**: none.
- **Start**: one time, when the engine loads the half on a machine, before all the other hooks of the half. The engine also starts it in the new instance after the first error (refer to [Errors in a hook](#errors-in-a-hook)).
- **Machine**: each machine of the session, the host too.

Usually, a half uses `SignalSpec::observe` in `init`. A half can also use it at a different time.

## `on-tick`

| In the contract | In the Rust crate |
|---|---|
| `on-tick: async func(ctx: context, dt: f32)` | `async fn on_tick(ctx: Context, dt: f32)` |

| Input | Value |
|---|---|
| `dt` | The time of one tick in seconds, 1/64 |

- **Result**: none.
- **Start**: one time for each tick, 64 ticks each second. `ctx.raised-at` is the number of the tick. When a tick is in the queue of the half and a new tick starts, the new tick replaces the tick in the queue. The `dt` of the replaced tick is not added to the next `dt`.
- **Machine**: each machine of the session, the host too.

Each machine counts its ticks independently. On the host, the client halves and the server halves get the same number for one tick. On the host, the first tick comes after the engine tries to load each server half.

## `on-signal`

| In the contract | In the Rust crate |
|---|---|
| `on-signal: async func(ctx: context, signal: signal-id, source: source-id, payload: list<u8>)` | `S::observe(handler)`, with `async fn handler(ctx: Context, from: SourceId, fact: S)` |

`S` is the type of one signal, from the schema of a mod (refer to [Send and get signals](/modding/messaging/signals/)). The author gives `handler` and its inputs their names.

| Input | Value |
|---|---|
| `signal` | The signal |
| `source` (`from` in Rust) | The mod that sent the signal. The engine sets it, and a mod cannot change it. Compare it with the result of `resolve.source` (refer to [resolve](/reference/resolve/#source)) |
| `payload` (`fact` in Rust) | The data of the signal (refer to [signal](/reference/signal/) for its limits) |

- **Result**: none. In Rust, when the data is not an `S`, the crate does not start the function. It writes a message with the level `warn` in the log.
- **Start**: a mod sends a signal (refer to [signal](/reference/signal/)), and this half has a subscription to it. The mod that sent the signal also gets it, if it has a subscription.
- **Machine**: each machine that gets the signal.

| The signal | The half that sends it | The machines that get it |
|---|---|---|
| `CLIENT_MODS` | A client half | The same machine |
| `CLIENTS`, sent with `signal` | The server half | The host and each machine with a connection to it |
| `CLIENTS`, sent with `signal-to` | The server half | The machine of one player (refer to [signal-to](/reference/signal-to/)) |

## `on-input`

| In the contract | In the Rust crate |
|---|---|
| `on-input: async func(ctx: context, hook: hook-id, edge: input-edge)` | `async fn <id>(ctx: Context, edge: InputEdge)`, one function for each input hook |

```wit
enum input-edge { pressed, released, interrupted }
```

`<id>` is the `id` of the input hook in `mod.toml`, with `_` for each `-`. The crate starts the function of the input hook that `hook` gives.

| Input | Value |
|---|---|
| `hook` | The number of an input hook of this half. The engine puts the `id` values of the input hooks of the half in the sequence of their bytes. The number is the position in this sequence, from 0 |
| `edge` | `pressed`, `released` or `interrupted`. In Rust, `InputEdge::Pressed`, `InputEdge::Released` or `InputEdge::Interrupted` |

| Edge | The engine gives it when |
|---|---|
| `pressed` | The player pushes the key while the menu is closed. |
| `released` | The player releases the key while the menu is closed. The client half got a `pressed` edge of this key before. |
| `interrupted` | The menu opens, or a different window gets the keyboard, after a `pressed` edge and before the release. After it, the release of the key gives no edge. |

- **Result**: none.
- **Start**: the player pushes or releases a key that `default-bindings` of an input hook of this half gives (refer to [Handle key presses](/modding/presentation/input/)). Only a `key:` control starts the hook. The engine does not start the hook when the configuration file of that machine disables the input hook (refer to [Disable parts of a mod](/server/mod-settings/)). `ctx.raised-at` is the tick of the edge.
- **Machine**: only the machine where the player pushes the key.

## Limits

| Limit on | Number | Machine | Result |
|---|---|---|---|
| Time of one start of a hook | 400 parts of time (refer to the list below the table) | The machine of the half | An error in the hook |
| Messages in the log from one start of a hook | 63 | The machine of the half | The engine discards the next messages of that start. It writes one `ERROR` message: `mod '<author>:<mod>': wrote 64 log lines in one call; dropping the rest` |
| Signals in the queue of one client half | 64 | The machine of the half | The engine discards the new signal for that half. It writes an `ERROR` message that ends with `inbox full; delivery shed` (refer to [signal](/reference/signal/)). The half continues |
| Memory of one instance of the half | 128 MiB, or `memory_mb` in `[limits]` of the configuration file of that machine. The limit applies to each memory of the instance | The machine of the half | The half is out of the session on that machine (refer to [Errors in a hook](#errors-in-a-hook)) |
| Items in one table of WebAssembly in the instance | 4096 | The machine of the half | The half is out of the session on that machine |
| Tables, memories and instances of WebAssembly in one instance of the half | 16 tables, 8 memories, 32 instances | The machine of the half | The half is out of the session on that machine |
| Edges in the queue of one client half | 8 | The machine of the half | The engine discards the new edge. The half continues |
| Ticks in the queue of one client half | 1 | The machine of the half | The new tick replaces the tick in the queue |

The engine has a counter that increases by one each 5 ms:

- Each time that the counter increases while the hook operates, the hook uses one part.
- When the hook continues after a wait for the engine, and the counter increased during the wait, the hook also uses one part.
- The time of a wait does not use parts. Thus a hook that does not wait for the engine can operate for approximately 2 seconds.
- The load of the half and its `init` have one set of 400 parts together.

## Errors in a hook

An error is, for example, a `panic!` in the code of the half. The engine stops the instance of the half only on the machine of the error. The client halves on the other machines and the server half continue. The engine writes the messages of this table in the log of the machine of the error (refer to [Problems with a mod](/modding/troubleshooting/#where-to-find-the-messages)).

| Condition | Result | Messages in the log |
|---|---|---|
| An error occurs in `init`, or `init` uses all its time | The half is out of the session on that machine | `ERROR` `client-mod <author>:<mod> is out for this session: <cause>` |
| An error occurs in `on-tick`, `on-signal` or `on-input`, or the hook uses all its time. It is the first error of the half in the session | The engine removes the text of the mod from the screen of that machine (refer to [ui](/reference/ui/)). It discards the queue of the half. It loads a new instance of the half on that machine one time and starts its `init`. The engine starts `on-signal` and `on-input` of the new instance. It does not start `on-tick` of the new instance | `ERROR` `client-mod <author>:<mod> was retired: <hook>: <cause>`, then `INFO` `reloading '<author>:<mod>' with a fresh instance` |
| The same error, and it is the second error of the half in the session | The engine removes the text of the mod from the screen of that machine. The half is out of the session on that machine | `ERROR` `client-mod <author>:<mod> was retired: <hook>: <cause>`, then `WARN` `'<author>:<mod>' is quarantined for the session, its 2 chances spent` |
| The half tries to use more memory, tables or instances than the limits of the engine | The engine removes the text of the mod from the screen of that machine. The half is out of the session on that machine at the first error | `ERROR` `client-mod <author>:<mod> was retired: <hook>: <cause>`, then `WARN` `'<author>:<mod>' is quarantined for the session: a fresh instance would hit the same cap` |

- `<hook>` is `on-tick`, `on-signal` or `on-input`. When the hook used all its time, `<cause>` contains `spent its call budget`.
- The engine shows no message to the player. The texts of the other mods stay on the screen.
- In the next session, the engine loads a new instance of the half, and the count of errors starts again from zero.

## Interfaces that the client half of a mod can use

The block `client-mod` imports these interfaces. The engine gives a client half these interfaces and the WASI interfaces (refer to [Programming languages for mods](/modding/languages/)). It does not load a client half that imports a different interface.

| Interface | The client half uses it to |
|---|---|
| [log](/reference/log/) | write a message in the log of its machine |
| [resolve](/reference/resolve/) | get the number of a declared name |
| [content](/reference/content/) | get the models and the sets of bones of the mods of the session |
| [event](/reference/event/) | get the cause of the `event` of a hook |
| [session](/reference/session/) | get the players in the session and the body that a player controls |
| [entity-reads](/reference/entity-reads/) | read the values of the fields of a component of an entity |
| [entity-states](/reference/entity-states/) | read and change the states of entities, with the limits of a client half |
| [local-player](/reference/local-player/) | get the player who uses its machine |
| [audio](/reference/audio/) | play a sound |
| [ui](/reference/ui/) | show the text of the mod on the screen of its machine |
| [signal](/reference/signal/) | send a signal and make a subscription to a signal |
| [request](/reference/request/) | send data to the server half on the host and get the reply |

The types `context`, `signal-id`, `source-id` and `hook-id` of the hooks come from the `types` interface (refer to [types](/reference/types/)).

## Example

The client half of the mod `mirren:doorbell` shows a text on the screen of its machine. When the player pushes B, the half sends a signal to the client halves of its machine. The half has a subscription to that signal. It shows a different text for 128 ticks, approximately 2 seconds.

- `hooks!` gives the list of the hooks of the client half: `init`, `on_tick` and the input hook `ring`.
- `ironlark::declares!` makes the type `Rang` from `protocol.proto`.
- `ironlark::state!` keeps a value from one hook to the next hook (refer to [When mod code runs](/modding/lifecycle/#how-the-code-of-a-mod-keeps-values-between-hooks)).
- `log::warn!` comes from the crate `log`.

`mod.toml`:

```toml
[mod]
version = "0.1.0"

[declares.client]
input-hooks = [
  { id = "ring", default-bindings = ["key:b"] },
]
```

`protocol.proto`:

```proto
syntax = "proto3";
package mods.mirren_doorbell;
import "ironlark/options.proto";

// The bell rang on this machine.
message Rang {
  option (ironlark.signal) = CLIENT_MODS;
}
```

`client/Cargo.toml`:

```toml
[package]
name = "doorbell-client"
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
// `Context`, `InputEdge`, `SourceId`, `SendSignal`, `SignalSpec` and `ui`
// come from the client prelude.
use ironlark::client::prelude::*;

// The macro reads `../mod.toml` and `../protocol.proto`.
mod protocol {
    ironlark::declares!();
}

use protocol::Rang;

// `ring` is the input hook that `mod.toml` declares.
ironlark::client::hooks!(init, on_tick, ring);

const READY: &str = "Push B to ring the bell";

ironlark::state! {
    static TICKS_LEFT: u32 = 0;
}

async fn init() {
    Rang::observe(on_rang);
    ui::set_overlay_text(READY);
}

async fn ring(_ctx: Context, edge: InputEdge) {
    if edge != InputEdge::Pressed {
        return;
    }
    let rang = Rang {};
    if let Err(e) = rang.send() {
        log::warn!("the bell did not ring: {e}");
    }
}

async fn on_rang(_ctx: Context, _from: SourceId, _rang: Rang) {
    ui::set_overlay_text("The bell rang");
    TICKS_LEFT.set(128);
}

async fn on_tick(_ctx: Context, _dt: f32) {
    match TICKS_LEFT.get() {
        0 => {}
        1 => {
            TICKS_LEFT.set(0);
            ui::set_overlay_text(READY);
        }
        left => TICKS_LEFT.set(left - 1),
    }
}
```

## Related

- [server-api](/reference/server-api/) gives the hooks of the server half.
- [When mod code runs](/modding/lifecycle/) tells when a mod loads, stops and loads again.
- [Handle key presses](/modding/presentation/input/) tells how to declare an input hook.
- [event](/reference/event/) tells the cause of a hook.
