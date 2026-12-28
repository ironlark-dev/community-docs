---
title: "When mod code runs"
description: "This page tells when the engine starts each hook of a mod, in which sequence, and when it stops the code of the mod."
kind: explanation
area: modding
sidebar:
  order: 18
---

The engine loads the code of a mod at the start of a session, and then starts the hooks of that code. A hook is a function of the mod that the engine starts at a specified time.

The host is the machine that operates the world. Each player connects to the host from a different machine. On each machine, a session starts when that machine goes into the world. The end of the session on that machine is when the machine goes out of the world. Thus, when a player connects after the host starts the world, the session of that machine starts at the time of the connection.

The code of a mod is in two parts, the halves:

| Half | The machine where it operates |
|---|---|
| The server half | The host only |
| The client half | The machine of each player, and the host |

A mod can have the two halves, one half or no half. The engine loads a half only if the mod has the `.wasm` file of that half. If the mod has the folder `server` or `client` but no `.wasm` file for it, the log gives the `cargo` command that makes the file.

## How the code of a mod names its hooks

In Rust, a server half names its hooks in the line of code `ironlark::server::hooks!(...)`. A client half uses `ironlark::client::hooks!(...)`. Each name in the line is an `async fn` of the half with the same name.

This server half names three hooks:

```rust
// `hooks!`, `Context` and `Player` come from this import.
use ironlark::server::prelude::*;

// The engine starts these three hooks of this half.
ironlark::server::hooks!(init, on_join, on_tick);

async fn init() {
    // `log` is in the `[dependencies]` of the `Cargo.toml` of the mod.
    log::info!("lamp: ready");
}

async fn on_join(_ctx: Context, player: Player) {
    log::info!("lamp: {player} came in");
}

async fn on_tick(_ctx: Context, _dt: f32) {}
```

When Cargo makes the half, the `hooks!` line writes the names into the section `ironlark-hooks` of the `.wasm` file. The engine reads this section when it loads the half. The manifest `mod.toml` has no list of these hooks.

- If the `.wasm` file has no section `ironlark-hooks`, the engine does not load the half. The message in the log tells you to name the hooks with `hooks!`.
- If the section gives a name that is not a hook of that half, the engine does not load the half.

## The hooks that the engine can start

The engine starts each hook only in the conditions of this table:

| Hook | The engine starts it if |
|---|---|
| `init` | It loads the half. This hook has no condition. |
| `on_join` and `on_leave` | The `hooks!` line names one of the two. Then the engine starts the two. |
| `on_tick` and `on_control_changed` | The `hooks!` line names the hook. |
| `on_interact` and `on_contact` | The `hooks!` line names the hook, and an archetype of the mod has `interact = true` or `contact = true`. |
| `on_signal` | The half monitors a signal with `observe`. The `hooks!` line cannot name this hook. |
| `on_request` | The protocol schema of the mod declares a request. The `hooks!` line cannot name this hook. |
| An input hook | The manifest declares the hook, and the key `disabled-hooks` in the configuration file of that machine does not turn it off. Each machine reads the file on that machine, and the host does not send this key to other machines (refer to [Disable parts of a mod](/server/mod-settings/)). |

These words have a special meaning on this page:

- A tick is one step of the time of the world, 64 in each second.
- An entity is an object in the world. An archetype is a type of entity that a mod declares in its manifest.
- A signal is a message that a half sends to the halves that monitor it. A half monitors a signal with the function `observe` of the SDK (refer to [Send and get signals](/modding/messaging/signals/)).
- A request is a message that a client half sends to a server half. The server half gives a result to the client half (refer to [Send requests to server code](/modding/messaging/requests/)).
- The protocol schema of a mod is the file that declares its signals and requests (refer to [protocol.proto format](/modding/mod/protocol-schema/)).
- An input hook is a hook of the client half that a key of the player starts. The manifest declares each input hook in its `input-hooks` list, and the `hooks!` line names its function (refer to [Handle key presses](/modding/presentation/input/)).

When the engine reads the section of a half, it writes one message in the log for that half. The message has three parts:

- `heard` gives the hooks that the engine starts.
- `silent` gives each other hook, with its cause. `on_signal` and `on_request` are always in `silent`, with the condition that starts them: `fires for names this half subscribes to` and `fires when the schema owns a request`.
- `declares` gives the input hooks. After an input hook that the host turned off, it gives `(disabled)`.

The contract between the engine and a mod, [`host.wit`](/host.wit), writes each hook name with `-`, for example `on-join`. The Rust function has `_` in its name, for example `on_join`. Each hook other than `init` gets a `Context` first. In `ctx.raised_at`, the `Context` gives the tick on which the cause of the hook occurred. The full inputs of each hook are on the reference pages (refer to [server-api](/reference/server-api/) and [client-api](/reference/client-api/)).

### Hooks of the server half

| Hook | The engine starts it when |
|---|---|
| `init` | The half loads. It is the first hook of the half. |
| `on_join` | A player comes into the session. |
| `on_leave` | A player disconnects from the host. |
| `on_tick` | A tick occurs. |
| `on_interact` | A player uses an entity of an archetype that this mod declares with `interact = true`. |
| `on_contact` | At the start and at the end of a touch. One side of the touch is an entity of an archetype that this mod declares with `contact = true`. |
| `on_control_changed` | The body that a player controls changes. |
| `on_signal` | The half gets a signal that it monitors. |
| `on_request` | A client half sends a request that the protocol schema of this mod declares. |

The engine starts `on_interact` and `on_contact` in the mod that declares the archetype, also when a different mod added the entity to the world.

In the contract, `on-join` also gives `arrival`. The engine always gives `fresh`, and the Rust function `on_join` does not get this value. `on-leave` gives `reason`, and the engine always gives `quit`.

### Hooks of the client half

| Hook | The engine starts it when |
|---|---|
| `init` | The half loads. It is the first hook of the half. |
| `on_tick` | A tick occurs. |
| `on_signal` | The half gets a signal that it monitors. |
| An input hook | The player pushes or releases a key of the hook, or the engine cancels a push. |

The engine cancels a push when a menu opens or when the keys go to a different window. While a menu is open, a key starts no input hook.

### Hooks that the engine does not start

The `server-api` of the contract also has these hooks. The engine does not start them, and a `hooks!` line cannot name them:

`on-body-spawned`, `on-body-despawned`, `on-entity-spawned`, `on-entity-despawned`, `on-component-changed`, `on-map-loaded`, `on-map-unloaded`, `on-session-started`, `on-session-ended`, `on-profile-swapped`, `body-spawn-requested`.

## How the code of a mod starts in a session

On the host, the engine does these steps in this sequence:

1. It selects the mods of the session and puts them in the load sequence. A mod comes after each mod that is necessary for it (refer to [Depend on another mod](/modding/mod/dependencies/)).
2. After it loads the 3D models of the mods of the session, it loads the server halves, one at a time, in the load sequence. It starts the `init` of a half, and loads the next half only after that `init` completes.
3. Then it loads the client halves with the same procedure.

When each server half is loaded or out of the session, the engine starts the ticks of all halves and opens the signals. The code of the engine sets no sequence between this and step 3. Thus the ticks and the signals can start before the engine loads all client halves.

When the ticks start and the map is loaded, the engine starts `on_join` for each player in the session. On a host where a person plays, it also starts `on_join` for that person.

On the machine of a player, the engine loads the client halves one at a time. It does this after it loads the 3D models of the mods of the session.

These rules come from the code of the engine:

- In a half, `init` completes before the engine starts a different hook of that half.
- `init` and `on_tick` can start before the map is loaded. `on_join` starts only after the map is loaded.
- On the host, a signal that a half sends in `init` waits until the engine opens the signals.

## The sequence in which the hooks of a mod operate

The engine starts one hook of a half at a time. It starts the next hook of that half only after the hook before it completes. The world does not wait for a hook.

The engine keeps a queue for each half. It gets the items from the queue of a server half in this sequence:

1. `on_join`, `on_leave` and `on_control_changed`, in the sequence in which the engine adds them
2. `on_interact` and `on_contact`
3. `on_request`
4. `on_tick`.

For a client half, the sequence is the input hooks, then `on_tick`. In the two halves, the engine starts one `on_signal`, then one item of the queue, and then one `on_signal` again. After the engine starts 8 items of the queue with no `on_tick` between them, a tick that waits goes first.

### How the engine counts ticks

The engine adds a tick to the queue of each half that names `on_tick`, 64 times each second. A maximum of one tick waits in the queue. If a new tick occurs while a tick waits, the new tick replaces it.

- `dt` is the time of one tick, 1/64 second. The engine does not add the `dt` of a replaced tick to the next tick.
- `ctx.raised_at` is the number of the tick. The replaced ticks also have numbers. Thus the difference of two numbers is the number of all ticks between them.
- Each machine counts its ticks independently.

### When a queue is full

| Items in the queue | Maximum | When the queue is full |
|---|---|---|
| `on_join`, `on_leave` and `on_control_changed` | 32 | The new item can be `on_leave` for a player with an `on_join` in the queue. Then the engine removes the two items and each `on_control_changed` of that player. In all other conditions, the result is the same as for an error in a hook. |
| `on_interact` and `on_contact` | 64 | The engine removes the start and the end of one touch from the queue. If it cannot, it removes the newest `on_interact`. If it cannot do this too, the result is the same as for an error in a hook. |
| `on_request` | 32 | The new request gets a refusal. The half continues. |
| Input hooks | 8 | The engine discards the new item. The half continues. |
| `on_tick` | 1 | The new tick replaces the tick in the queue. |

## When an error occurs in the code of a mod

An instance is one copy of a half in memory. A new instance does not have the data of the instance before it.

| Condition | Result |
|---|---|
| The engine cannot load the half, or an error occurs in its `init`. | The half is out of the session. The engine does not try again. |
| An error occurs in a hook, for example a `panic!`. | The first time, the engine loads a new instance of the half one time. The new instance gets only some hooks. The second time, the half is out of the session. |
| A hook uses all of its parts of time. | The same as for an error. |
| A queue of the half is full, and the engine cannot remove an item. | The same as for an error. |
| The half tries to use more memory, tables or instances than the limits of the engine. | The half is out of the session. The engine does not load a new instance. |
| `on_request` gives a refusal. | This is not an error. The refusal goes to the client half that sent the request. |

The engine counts the work of a hook in parts of time. A hook can use 400 parts. The engine has a counter that increases by one each 5 ms:

- Each time that the counter increases while the hook operates, the hook uses one part.
- When the hook continues after a wait for the engine, and the counter increased during the wait, the hook also uses one part.
- The time of a wait does not use parts.

Thus a hook that does not wait for the engine can operate for approximately 2 seconds. A hook that waits for the engine many times can use all its parts in a shorter time. The start of the half and its `init` have one set of 400 parts together.

The engine counts the errors of each half in each session. After the second error, the half is out of the session.

When an error occurs in a hook, the engine discards the items in the queue of the half. The engine sends a refusal with code 1 for each request in the queue.

If the cause is a full queue of the half, each refusal gets to the client half that sent the request. The other causes are a different error, the end of the session and a half that the engine cannot load. For these causes, the host discards a refusal if its queue for the operations of all mods is full. Then the client half gets code 100 at the end of the 10 seconds of the wait.

Then, if the engine loads a new instance:

- For a server half, the engine removes the entities of the mod from the world. Then it loads the new instance and starts its `init`.
- For a client half, the engine removes the text that the half wrote on the screen, and loads the new instance on that machine only. Then it starts its `init`.

The new instance gets only some hooks:

| Half | The engine starts | The engine does not start |
|---|---|---|
| Server | `init`, `on_request`, `on_signal` | `on_tick`, `on_join`, `on_leave`, `on_interact`, `on_contact`, `on_control_changed` |
| Client | `init`, `on_signal`, the input hooks | `on_tick` |

The engine loads a new instance only one time for each half in a session.

When a server half is out of the session after an error, the engine removes the entities of the mod from the world. When a server half is out of the session, a player who connects after that does not load the client half of that mod.

This is not correct in two conditions. In the first condition, the engine does not find the `.wasm` file of the server half. In the second condition, the engine does not load the server half because of its section `ironlark-hooks`. In these two conditions, a player who connects loads the client half.

When a client half is out of the session, it is out only on that machine.

The log shows these messages:

- If the engine cannot load a half: `<half>-mod <mod ID> is out for this session: <cause>`.
- If an error occurs in a hook: `<half>-mod <mod ID> was retired: <cause>`. For a `panic!`, the log first shows the message of the `panic!`.

`<half>` is `server` or `client`. These are the forms of the messages in the code of the engine.

## How the engine stops the code at the end of a session

At the end of the session on a machine, the engine stops the code of each half on that machine:

- It starts no hook to tell the half about the end of the session.
- It discards the items in the queue of each half. It sends a refusal with code 1 for each request in a queue.

In the next session, the engine loads a new instance of each half and starts its `init` again. The count of errors starts again from zero.

## How the code of a mod keeps values between hooks

The macro `ironlark::state!` of the SDK declares values that the code of a half keeps from one hook to the next hook. Each value is a `static` of the type `ironlark::State<T>`.

```rust
ironlark::state! {
    static OPENED: u32 = 0;
    static WAITING: Vec<ironlark::SessionId> = Vec::new();
}

fn record_opening(player: ironlark::SessionId) {
    OPENED.update(|opened| opened + 1);
    WAITING.with_borrow_mut(|waiting| waiting.push(player));
}
```

- `T` can be each type with `T: 'static` in Rust, for example a number or a `Vec`.
- `get` gives a copy of the value. `update` gives the value to a function and keeps the result of the function. These two functions are only for a type that Rust can copy (`Copy`).
- `set` replaces the value. `with_borrow_mut` lets a function change the value in its location. These two functions are for all types.
- The code after `=` gives the start value. The half calculates it at the first use of the value, not when the engine loads the half.
- Each instance of a half has its values. Thus the client half on each machine has different values.
- A new instance has no values. The engine loads a new instance in the next session, and after some errors. Then each value gets its start value again at its first use (refer to [When an error occurs in the code of a mod](#when-an-error-occurs-in-the-code-of-a-mod)).
- A `panic!` occurs when the code uses a value in the function that it gives to `update` or `with_borrow_mut` of that same value. This is an error in a hook.
