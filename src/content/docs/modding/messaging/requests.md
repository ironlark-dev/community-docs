---
title: "Send requests to server code"
description: "Tells how the client half of a mod sends a request to the server half of a mod and gets the reply."
kind: explanation
area: modding
sidebar:
  order: 2
---

A request is a message that the client half of a mod sends to the server half of the mod that declares the request. The server half sends a reply or a refusal, and the client half waits for it.

The server half of a mod is its server code. It operates only on the host, the machine that operates the world. The client half is the client code of the mod. It operates on the machine of each player, and on the host too. On each machine, the session starts when that machine goes into the world, and ends when it goes out.

## The path of a request

| Machine | Operation, in this sequence |
|---|---|
| Client | A hook of the client half, a function that the engine starts, starts `send` on the request. The engine examines the bytes and the name of the request. |
| Host | The engine counts the requests of the player. Then it puts the request in the queue of the server half, the list of items that wait for the half. |
| Host | The reply function, which the server half set for this request, gives a reply or a refusal. |
| Client | `send` gives the reply, or an error. |

"Client" is the machine of the client half that sent the request.

- The reply goes only to the machine that sent the request. To tell all machines, the server half sends a signal, a message to many halves (refer to [Send and get signals](/modding/messaging/signals/)).
- The server half cannot send a request (refer to [request](/reference/request/)).
- After a key input of the client half, a request gives a right on the body that the player controls. With it, the server half can play an animation or show a model on that body (refer to [The limits and the errors](#the-limits-and-the-errors)).

## How a mod declares a request

A request is an `rpc` line in a `service Server` block of `protocol.proto`, the file of the requests and signals of the mod (refer to [protocol.proto format](/modding/mod/protocol-schema/)). The line `rpc Switch(SwitchRequest) returns (LightState);` declares the request `switch`. The client half sends a `SwitchRequest`, and the server half replies with a `LightState`. The reply can be a message that declares a signal.

- In the name of the request, each word of the `rpc` name starts with a small letter. A `-` is between the words: `SwitchAll` gives `switch-all`.
- The engine writes the full name in its log and its errors: `mirren:light/request/switch`.

The compiler stops with these messages:

| Cause | Message |
|---|---|
| `service Client` | ``error: `switch` sits in `service Client`, and a request answered by the client half is not served; move it to `service Server` `` |
| A different name, for example `service Light` | ``error: service `Light` names no half; a service is `Server` or `Client`, and its name is what says which half answers the requests inside it`` |
| The data of the request also declares a signal | ``error: the message `SwitchRequest` is the signal `switch-request` and the input of the request `switch`. Each of the two gives the message the method `send`. Give the request a different message`` |

The macro `ironlark::declares!()` in each half makes the `struct` items `protocol::SwitchRequest` and `protocol::LightState` (refer to [mod.toml names in Rust](/modding/mod/declarations/)). `SwitchRequest` has the trait `RequestSpec`, with `NAME` `"switch"` and `Response` `LightState`.

## How the client half sends a request

- `send` is a function of the trait `SendRequest`, from `ironlark::client::prelude`.
- `ask.send().await` gives `Result<LightState, ironlark::Error>`. For an error `e`, `e.kind()` gives its `ErrorKind`, `e.message()` gives its message, and `{e}` writes `host refused (code <number>): <message>`.
- The hook waits for the reply. While it waits, the engine starts no other hook of this client half, also no `on_tick` and no `on_signal`.

## How the server half replies

`SwitchRequest::respond(switch)` makes `switch` the reply function of the request. `respond` is a function of the trait `RequestSpec`, from `ironlark::server::prelude`. The reply function gets a `Context` (refer to [server-api](/reference/server-api/#on-request)), the `Player` of the client half that sent the request, and the request as a `SwitchRequest`. The engine gets the `Player` from the machine that sent the request, not from its data. The function gives `Ok` with the reply, or `Err` with a refusal.

The `respond` line can also contain the function, with no name:

```rust
SwitchRequest::respond(|_ctx, _caller, _ask| async move {
    Ok(LightState { on: true })
});
```

- `ironlark::server::hooks!` does not name requests.
- The server half can start `respond` in `init` or at a different time.
- A second `respond` for the same request replaces the function, and the half writes `request 'switch' is now answered by the handler registered last` at the level `debug`.
- If no mod of the session declares the name, `respond` sets no function, and the half writes `request 'switch' is not answered: <message>` at the level `error`.

| Refusal | Text that the client half gets |
|---|---|
| `Refusal::out_of_range("force", 0..=10)` | `force is out of range 0..=10` |
| `Refusal::no_profile()` | `the caller plays no profile` |
| `Refusal::too_large(max, size)` | `payload of <size> bytes is more than the maximum of <max>` |
| `Refusal::Unknown { message }` | The text of `message` |

The client half gets only the text, not the fields. `Refusal` has `#[non_exhaustive]`, thus a `match` on it must have a `_` line. A refusal is not an error of the server half, and the half continues.

## The limits and the errors

A tick is one step of the time of the world, 64 in each second. The limits of the host count the ticks of the host. In the table, `<mod>` is `mirren:light` and `<request>` is `mirren:light/request/switch`.

| Cause | Limit | Machine | `ErrorKind` and message |
|---|---|---|---|
| The data of the request has too many bytes. The engine does not send it. | 65536 bytes | Client | `TooLarge`, `payload of <number> bytes exceeds the 65536-byte cap` |
| A request from a machine that is not the host is too large for one message between machines. The engine does not send it, and does not tell the client half. | 65536 bytes for the data, the name of the request and the bytes that the engine adds | Client | `Other`, as for no reply in 10 seconds |
| A reply to a machine that is not the host is too large for one message between machines. The engine does not send it. | 65536 bytes for the reply and the bytes that the engine adds. On the host, no limit. | Host | `Other`, as for no reply in 10 seconds |
| No mod of the session declares the name | | Client | `NotDeclared` |
| The queue of the engine on the machine is full | 64 items, for all halves of the machine | Client | None: `send` waits with no time limit |
| No reply after the request is in that queue | 10 seconds | Client | `Other`, `request: the host gave no answer within 10s` |
| The reply is not a `LightState` | | Client | `Other`, `payload does not parse as the declared type: <cause>` |
| The engine closed its connection to the mods | | Client | `Other`, `the modding bridge is closed` |
| The machine could not send the request | | Client | `Refused`, a message that starts with `send failed:` |
| The client half is on a host that has no player | | Host | `Refused`, `this host has no player of its own` |
| The host does not know the player | | Host | `Refused`, `player <number> was never announced this session` |
| The host does not know the name | | Host | `Refused`, `no mod declares the request '<request>'` |
| Too many requests of the player to this mod | 16, and 1 more at each tick | Host | `Refused`, `request refused: <player> sent '<mod>' requests faster than one player's input allows; the extra ones were dropped.` (1) |
| Too many requests of the player to all mods | 32, and 2 more at each tick | Host | `Refused`, `request refused: <player> sent requests to all mods together faster than one player may; this one to '<mod>' was dropped.` (1) |
| The same, and no mod gets this request | The same count | Host | `Refused`, `request refused: <player> sent requests to all mods together faster than one player may; this one was dropped.` (1) |
| The server half does not operate | | Host | `Refused`, `'<request>' is declared by '<mod>', which is not running` |
| The queue of the server half is full | 32 requests | Host | `Refused`, `'<mod>' is overloaded and did not take the call` |
| No `respond` for the request | | Host | `Refused`, `'<mod>' refused '<request>': no handler answers request <number>` |
| The data of the request is not a `SwitchRequest` | | Host | `Refused`, `'<mod>' refused '<request>': payload does not parse as the declared type: <cause>` |
| The reply function gave a refusal | | Host | `Refused`, `'<mod>' refused '<request>': <text of the refusal>` |
| An error in the reply function, for example a `panic!` | The time limit of a hook | Host | `Refused`, `'<mod>' failed '<request>': <cause>` |
| The engine stopped the server half before the reply | | Host | `Refused`, `'<mod>' was retired before it answered '<request>'` |
| The right on the body of the player | 128 ticks after the last key input of the client half | Host | |

(1): the message continues with `Send one request per press or release, or one per tick for a stream.`

- Counts: the host keeps one count for each player and mod, and one for each player and all mods. A count starts full and increases at each tick, up to its maximum. A request decreases the two counts by 1 if the two are 1 or more. If not, the host does not accept it and does not decrease a count. A request with an unknown name or player decreases only the count for all mods. The counts start again for a new player, a new session and a new server half.
- The time limit of `send` starts when the request is in the queue of the engine on the client machine. After it, the reply function can operate and change the state of the mod. A reply that comes after the limit goes to no hook, and the client machine writes `mod: an answer arrived for request <number>, which nothing is waiting for` at the level `warn`.
- The engine starts the reply function in the hook `on-request`. After an error in it, the engine stops the server half (refer to [When mod code runs](/modding/lifecycle/#when-an-error-occurs-in-the-code-of-a-mod)). A new instance, a new copy of the half in memory, does not have the values of `ironlark::state!` of the instance before it.
- The server half gets the requests in the sequence in which they come to the host, after some other items of its queue (refer to [When mod code runs](/modding/lifecycle/#the-sequence-in-which-the-hooks-of-a-mod-operate)).
- The right on the body: while the player holds a key of the client half, the time of the request is the last key input. The request gives no right when the player controls no body, or when the client half got no key input. It also gives no right when the person who operates the host set `disabled-reach` for the mod.

## A full example of a request

In the mod `mirren:light`, a player pushes the key `L`. The server half sets the light to on or off, and replies with the new state. It does not change the light two times in 32 ticks.

`ironlark-cli mod create mirren:light --realms server,client` makes the folder of the mod with its Rust files (refer to [Make your first mod](/modding/first-mod/)). The files that follow replace files of the tool or add to them. Then `ironlark-cli mod build` makes `light_server.wasm` and `light_client.wasm` in the folder of `mod.toml`.

`mod.toml`, the manifest of the mod. It declares the input hook `switch-light`, a function of the client half that the key `L` starts (refer to [Handle key presses](/modding/presentation/input/)):

```toml
[mod]
version = "0.1.0"

[declares.client]
input-hooks = [
  { id = "switch-light", default-bindings = ["key:l"] },
]
```

`protocol.proto`, in the folder of `mod.toml`:

```proto
syntax = "proto3";
package mods.mirren_light;

// The server half replies to the requests in this block.
service Server {
  rpc Switch(SwitchRequest) returns (LightState);
}

// The request has no data. The server half makes the decision.
message SwitchRequest {}

// The state of the light after the decision of the server half.
message LightState {
  bool on = 1;
}
```

`server/Cargo.toml`, as the tool makes it. The client half has the same file with the name `light-client`. The `Cargo.toml` of the mod folder gives `ironlark = "0.3"` and `log = "0.4"`:

```toml
[package]
name = "light-server"
version.workspace = true
edition.workspace = true
rust-version.workspace = true

[lib]
crate-type = ["cdylib"]

[dependencies]
ironlark = { workspace = true }
log = { workspace = true }

[lints]
workspace = true
```

`server/src/lib.rs`:

```rust
// `Context`, `Player`, `Refusal`, `Result`, `RequestSpec` and `Tick` come from the prelude.
use ironlark::server::prelude::*;

// The macro reads `../mod.toml` and `../protocol.proto`.
mod protocol {
    ironlark::declares!();
}

use protocol::{LightState, SwitchRequest};

// The minimum number of ticks between two changes of the light.
const MIN_TICKS: u64 = 32;

// Values that the server half keeps from one hook to the next hook.
ironlark::state! {
    static LIGHT_ON: bool = false;
    static CHANGED_AT: Option<Tick> = None;
}

ironlark::server::hooks!(init);

async fn init() {
    SwitchRequest::respond(switch);
}

// The reply function of the request `switch`.
async fn switch(ctx: Context, caller: Player, _ask: SwitchRequest) -> Result<LightState, Refusal> {
    // Subtraction of two ticks gives a `u64`.
    if let Some(changed_at) = CHANGED_AT.get()
        && ctx.now - changed_at < MIN_TICKS
    {
        return Err(Refusal::Unknown {
            message: "the light changed a short time ago".to_string(),
        });
    }
    let on = !LIGHT_ON.get();
    LIGHT_ON.set(on);
    CHANGED_AT.set(Some(ctx.now));
    log::info!("{} switched the light", caller.name);
    Ok(LightState { on })
}
```

`client/src/lib.rs`:

```rust
// `Context`, `InputEdge`, `ErrorKind`, `SendRequest` and `ui` come from the prelude.
use ironlark::client::prelude::*;

// The macro reads `../mod.toml` and `../protocol.proto`.
mod protocol {
    ironlark::declares!();
}

use protocol::SwitchRequest;

ironlark::client::hooks!(switch_light);

// The input hook `switch-light` of `mod.toml`.
async fn switch_light(_ctx: Context, edge: InputEdge) {
    if edge != InputEdge::Pressed {
        return;
    }
    let ask = SwitchRequest {};
    match ask.send().await {
        // `ui::set_overlay_text` writes the text of the mod on the screen.
        Ok(light) => ui::set_overlay_text(if light.on { "light: on" } else { "light: off" }),
        Err(e) if e.kind() == ErrorKind::Refused => {
            log::info!("the light did not change: {}", e.message());
        }
        Err(e) => log::warn!("the request failed: {e}"),
    }
}
```

`hooks!` gives the hooks of each half (refer to [When mod code runs](/modding/lifecycle/)).
