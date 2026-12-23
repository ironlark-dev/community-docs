---
title: "How the engine operates a mod"
description: "This page tells where the code of a mod operates, how the engine finds and loads that code, and which hooks the engine starts in it. It also gives the steps at the start and at the end of a session, and how the engine starts `on_tick`."
kind: explanation
area: modding
sidebar:
  label: "How the engine operates a mod"
  order: 20
---

The code of a mod is in WebAssembly components. Each component is one half of
the mod. A mod can have two halves: a server half and a client half. A mod can
also have only one half, or no half. A mod with no half contains only content,
for example models, maps or sounds.

The server half operates only on the host. The client half operates on the
machine of each player and on the host.

## How the engine finds the code of a mod

The engine finds the file of a half from the name of the mod. The name is the
part of the mod ID after the colon, for example `watchman` in
`ironlark:watchman`. For this mod, the engine examines these two locations for
the file of the server half, in this sequence:

1. `watchman_server.wasm`, in the same folder as `mod.toml`
2. `target/wasm32-wasip2/release/watchman_server.wasm`.

The file of the client half has the name `watchman_client.wasm`. If the name of
the mod contains `-`, the engine changes each `-` to `_` in the file name.

If the two files are available, the engine uses the first file. If the second
file is newer, the engine also writes a message in the log. This message gives
the locations of the two files.

The engine loads a half only if it finds the file of that half. The manifest
does not tell the engine which halves a mod has. If the engine finds no file for
a half, it writes one of these messages in the log:

- If the mod has no `server` folder, the message is `mod <id> has no server
  half`. This message is not an error message.
- If the mod has a `server` folder, the engine writes an error message. This
  error message gives the `cargo` command that makes the file of the half.

For the client half, the engine does the same steps with the `client` folder.

## The imports that the code of a mod can use

From the engine, a half can use only the imports of its `world` declaration
and the WASI interfaces. The contract of the engine has one `world` declaration
for each half: `server-mod` and `client-mod` (refer to
[Interface reference](/reference/)). If an import is not in the `world`
declaration of a half, that half cannot use it.

For some imports, the engine also examines each change that a half tries to
make. For example, the engine can reject a change to an entity of a different
mod (refer to [Who may act on an entity](/modding/world/ownership/)).

| | Server half | Client half |
|---|---|---|
| File | `<name>_server.wasm` | `<name>_client.wasm` |
| Location | The host | The machine of each player, and the host |
| Task | It changes the world. | It writes text on the screen of one player, starts sounds for that player, and sends requests. |
| Imports | `log`, `resolve`, `content`, `event`, `player`, `session`, `audio`, `entity`, `spawn`, `map-api`, `signal`, `signal-to`, `spatial` | `log`, `resolve`, `content`, `event`, `session`, `audio`, `ui`, `signal`, `request` |
| Exports | `server-api` | `client-api` |

The imports of the two halves are not the same:

- Only the server half has the [`entity`](/reference/entity/),
  [`spawn`](/reference/spawn/) and [`spatial`](/reference/spatial/) imports.
  Thus, a client half cannot add an entity to the world, move an entity, or
  find the objects at a position in the world. All the changes that a mod
  makes to the world come from its server half. The engine sends these changes
  to the machines of the players.
- Only the server half has the [`signal-to`](/reference/signal-to/) import.
  With this import, the server half can send a signal to the machine of one
  player.
- Only the client half has the [`request`](/reference/request/) import. With
  this import, a client half can send a request to the server half of the mod
  that declares the request. The mod that declares the request can be a
  different mod from the mod of the client half (refer to
  [Requests: asking the authority](/modding/messaging/requests/)).
- Only the client half has the [`ui`](/reference/ui/) import. With this import,
  a client half can write text on the screen of its machine.
- The two halves have the [`audio`](/reference/audio/) import. All players hear
  a sound that a server half starts. Only the player on the machine of a client
  half hears a sound that the client half starts.
- The two halves have the [`signal`](/reference/signal/) import. The
  declaration of each signal has an `audience`. The `audience` tells the engine
  which half can send the signal and where the engine sends it.

| `audience` | The half that can send the signal | The halves that can receive the signal |
|---|---|---|
| `SERVER_MODS` | A server half | The server halves on the host |
| `CLIENT_MODS` | A client half | The client halves on the same machine |
| `CLIENTS` | A server half | The client halves on each machine |

Thus, a client half cannot send a signal to a different machine (refer to
[Messaging](/modding/messaging/)).

## The Rust traits for the code of a mod

In the Rust SDK, each half has one trait: `ServerMod` for the server half and
`ClientMod` for the client half. In Rust, a half is a type that has an `impl`
block of that trait. The macro `export_server!` or `export_client!` exports
that type. Each hook in the trait has a default body that is empty. Thus, the
`impl` block contains only the hooks that the half uses. This server half uses
only `on_tick`:

```rust
use ironlark::server::prelude::*;

struct Mode;

#[ironlark::hooks("../mod.toml")]
impl ServerMod for Mode {
    async fn on_tick(_ctx: Context, _dt: f32) {}
}

ironlark::export_server!(Mode);
```

The manifest of this mod declares `on_tick` in its `[declares.server]`
section. The manifest of `ironlark:watchman` has the same section:

```toml
[declares.server]
hooks = ["on_tick"]
```

The engine starts `init` each time that it loads a half. The manifest must not
declare `init`. The `impl` block contains `init` only if the half must do work
when it starts.

The attribute `#[ironlark::hooks("../mod.toml")]` reads the manifest when Cargo
makes the half. Each of these conditions causes a compile error:

- The manifest has no section for the half of the `impl` block.
- The manifest declares a hook, but the `impl` block does not contain that
  hook.
- The `impl` block contains a hook, but the manifest does not declare that
  hook.

## The hooks that the engine starts

The manifest tells the engine which hooks to start in each half. The manifest
has a different section for each half. One list for the two halves is not
sufficient, because the two traits have a hook with the same name, `on_tick`.
This is the declaration of the `ironlark:freeroam` gamemode, from its manifest,
without the comments:

```toml
[declares.server]
hooks = ["on_join", "on_leave", "on_tick", "on_interact"]

[declares.client]
input-hooks = [
  { id = "dance", default-bindings = ["key:z"] },
  { id = "belly-dance", default-bindings = ["key:c"] },
  { id = "switch-facing", default-bindings = ["key:v"] },
]
```

A `hooks` list of `[declares.server]` can contain `on_join`, `on_leave`,
`on_tick`, `on_interact`, `on_contact` and `on_control_changed`. A `hooks` list
of `[declares.client]` can contain only `on_tick`. The engine uses the sections
as follows:

- If a hook of the trait is not in the `hooks` list, the engine does not start
  that hook. For example, if the list does not contain `on_tick`, the half gets
  no ticks.
- But `on_join` and `on_leave` are one pair. If the list contains one of them,
  the engine starts the two hooks.
- The engine starts `on_interact` only if an archetype of the mod has
  `interact = true`. The engine starts `on_contact` only if an archetype of the
  mod has `contact = true`.
- Each item in the `input-hooks` list is a hook of the client half. The engine
  starts this hook when a player pushes its key (refer to
  [Input hooks](/modding/presentation/input/)). The engine starts the hook
  again when the player releases the key, or when the engine cancels the input
  from the key, for example when a menu opens.

The configuration of the host can disable an input hook for the session with
the `disabled-hooks` key (refer to [Per-mod settings](/server/mod-settings/)).

If a half has a file but its manifest has no section for that half, the engine
loads the half and starts only its `init`. But the Rust SDK cannot make a half
if the manifest has no section for that half.

The contract also has the exports `on_signal` and `on_request`. They are not
hooks of the Rust traits, and a `hooks` list cannot contain them. The engine
starts them in these conditions:

- To receive a signal, a half uses `observe`, usually in its `init`. With
  `observe`, the half makes a subscription to that signal (refer to
  [Signals: announcing facts](/modding/messaging/signals/)).
- To send the result of a request, a server half uses `respond` in its `init`.
  A server half can use `respond` only for a request that its mod declares in
  `service Server` of the protocol schema (refer to
  [The protocol schema](/modding/mod/protocol-schema/)).

Before the engine loads a half, it writes a line in the log. This line gives
the hooks that the engine starts in the half and the cause for each other hook.
For `on_signal` and `on_request`, the line gives the condition that starts
them.

The engine rejects a manifest in these conditions, and in the conditions for
input hooks (refer to [Input hooks](/modding/presentation/input/)):

- A `hooks` list contains `init`, `on_signal` or `on_request`.
- A `hooks` list contains a name that is not a hook of the trait of that half.
- A `hooks` list contains the same hook two times.
- The `[declares.server]` section has an `input-hooks` list.

If the engine rejects the manifest of a mod, it does not use that mod in the
session. It writes the cause in the log (refer to
[mod.toml reference](/modding/mod/manifest/)).

## How the engine starts a session

The engine selects the mods when a session starts. The engine does not select
the mods when you start the engine. Thus, if you install a mod while the menu
is on the screen, the engine loads that mod in the next session.

When a session starts, the engine does these steps in this sequence. On each
machine, each step uses the results of the steps before it:

1. The engine reads the manifest of each mod in the `workshop/` folder. If the
   engine cannot read a manifest, or if a manifest contains an error, the engine
   does not use that mod. The engine writes an error message in the log.
2. On the host, the engine selects the baseline mods and the mods in the
   `[session] mods` list of the configuration. If there is no list, it selects
   all the installed mods. Then it adds all the mods that these mods must have,
   and finds the sequence in which it loads the mods (refer to
   [Dependencies](/modding/mod/dependencies/)).
3. On the host, the engine selects one gamemode. If a different mod is also a
   gamemode, the engine removes that mod from the session.
4. On each machine that is not the host, the engine uses the list of mods from
   the host.
5. The engine examines the file of each sound that the mods declare. On the
   host, if the engine cannot use the file of a sound, it removes the mod of
   that sound from the session. On a different machine, the mod stays, and that
   sound is not available (refer to
   [Playing a sound](/modding/presentation/sound/)).
6. The engine reads the declarations of the mods and gives a number to each
   declared name. If a declaration is not correct, the engine does not use that
   declaration and writes an error message in the log.
7. The engine puts the archetypes of the selected mods in the archetype
   registry. Thus, the engine does not load the scenes of a mod that it did not
   select.
8. The engine loads the models and the animations that the mods declare. It
   waits until it gets a result for each file. If it cannot load a model or an
   animation, it removes that model or animation from the session.
9. On the host, the engine loads the server halves.
10. The engine loads the client halves on the machine of each player and on the
    host.

When the engine loads a half, it starts the `init` of that half immediately. If
`init` stops with an error, the engine cannot load the half.

On the host, the engine waits until each server half is loaded, or until the
engine knows that it cannot load that half. Until the engine gets these
results, it does not start `on_join`, does not start ticks and does not send
signals. A signal that a half sends in `init` waits until the engine gets all
these results.

In each of these conditions, the engine stops the session on the machine where
the condition occurs:

- A mod in the `[session] mods` list, or a mod that a different mod must have,
  is not installed, or the engine did not use it in step 1.
- The version of a mod is not in the range that a different mod must have.
- The configuration selects a gamemode that the engine did not select in step
  2.
- Two or more selected mods are gamemodes, and the configuration does not
  select one of them.
- The ownership grants in the configuration are not correct.
- On a machine that is not the host, a mod of the host is not installed, or
  its version is not the same. The error message gives each of these mods.

When a host stops a session for one of these conditions, the engine on the host
also stops with an error.

## What `init` can use

When `init` starts, the models and the animations of the session are loaded.
But the map is possibly not loaded. Thus, when `init` starts, the colliders of
the map are possibly not available. A mod must do the work that uses the map in
a subsequent hook. The engine starts `on_join` only after the map is loaded. In
`on_tick`, the map is possibly not loaded. Thus, if the map is not available,
the mod must do the work again on the next tick.

The `ironlark:watchman` mod uses this method to put its statue and its wall on
the ground.

## When the engine cannot load or operate the code of a mod

If the engine cannot load a half, it writes this message in the log:
`<realm>-mod <id> is out for this session: <reason>`. The engine removes that
half from the session, and the session continues.

If the engine removes the server half of a mod from the session, the engine
does not tell the machine of a player who connects subsequently to load that
mod. The engine also removes the models of that mod from the session. If the
engine removes a client half, it removes it only on the machine of that client
half. The other machines do not change.

If a loaded half stops because of an error, the engine loads that half again.
Before it loads a server half again, the engine removes the entities of that
mod. Then the engine starts `on_join` again for each player in the session. If
the half stops a second time in the session, the engine removes it from the
session.

If a half uses all of its call budget, or if its queue is full, the engine also
loads it again. If a half needs more memory, tables or instances than the
limits of the engine, the engine does not load it again.

If the engine removes the gamemode after the gamemode used `disable-auto` of
the `spawn` import, the engine stops the session. In this condition, no part of
the session can put a player in the world.

## The end of a session

When a session stops, the engine unloads all the halves. The engine also
removes the data of the session, for example these items:

- The archetype registry
- The index of entity IDs
- The signal buses and their counters
- The declarations of the mods
- The sound quota.

A mod cannot keep data from one session to the next session (refer to
[The boundary today](/boundary/)). In the next session, the engine loads each
half again, and `init` starts with no data.

## How the engine starts `on_tick`

The engine starts `on_tick(ctx, dt)` 64 times each second. This rate is not
related to the frames on the screen. `dt` is the time of one tick in seconds.

`ctx.raised_at` identifies the tick. You can compare two values of
`ctx.raised_at`. If you subtract one value from the other, you get the number
of ticks between them.

The engine does not wait for a slow `on_tick`. For each half, the engine keeps
a maximum of one tick in a queue. If a new tick occurs before the engine starts
`on_tick` for the tick in the queue, the engine replaces that tick with the new
tick. The engine does not add the `dt` of the replaced tick to the `dt` of the
new tick.

Thus, the total of the `dt` values can be less than the time from the first
tick to the newest tick. This occurs if the engine replaced a tick. Also, the
number of ticks that the half got can be less than the difference of the tick
numbers.

The time from one tick to a subsequent tick is the difference of their
`ctx.raised_at`, multiplied by `dt`. Each machine counts its ticks
independently. Thus, the tick numbers of two different machines are not
related.

If many items wait in the queue of a half, the engine starts `on_tick` after a
maximum of 8 of these items (refer to [Limits and pacing](/modding/limits/)).
