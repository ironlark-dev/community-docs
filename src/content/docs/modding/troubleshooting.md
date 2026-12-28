---
title: "Problems with a mod"
description: "Find the cause and the correction for a message or a symptom of a mod."
kind: reference
area: modding
sidebar:
  order: 50
---

Each row gives a frequent message or symptom of a mod, its cause and its correction. In a message, a part in `<...>` changes, and `...` is the end of a long message.

A mod has two halves. The server half operates on the host of the session. The client half operates on each machine, also on the host.

## Where to find the messages

`ironlark-game` (the engine) writes its log to the file `logs/<role>.log`. The `<role>` is `host` with `--become-host`, `client` with `--connect-to`, and `game` with no such option.

| How `ironlark-game` starts | The folder `logs` is in | The levels in the file |
|---|---|---|
| From a command line | The folder where you start `ironlark-game` | `DEBUG` and higher, if `RUST_LOG` does not change them |
| From the launcher | The install folder of the launcher, by default `C:\Users\<name>\.ironlark` on Windows and `~/.ironlark` on Linux | The log level that you set in the launcher, by default `INFO` and higher |

- When `ironlark-game` starts, it keeps the 3 previous files. For example, `host.1.log` is the previous `host.log`.
- On Linux, the command line also shows the `INFO`, `WARN` and `ERROR` lines. On Windows, a release of `ironlark-game` shows no lines. Thus read the file.
- The engine adds `mod_id="<author>:<mod>"` to each line that the code of a mod writes. Most lines of the engine about a mod also give its ID. Thus search the file for the ID, for example `mirren:doors`. The line about a `.wasm` file gives the name of the file, for example `doors_server.wasm`.

## When a mod does not compile

`ironlark-cli` (the command-line tool) and `cargo` (the program that compiles Rust) write these messages.

| Message | Cause | Correction |
|---|---|---|
| `error: no code this tool can build: a Rust mod has a Cargo.toml beside its mod.toml`, then `at <folder>` | The folder of `mod.toml` has no `Cargo.toml`. | Make the mod with `ironlark-cli mod create`, which writes the `Cargo.toml` (refer to [Make your first mod](/modding/first-mod/)). |
| `error: the mod does not <task>; cargo said where above` | `cargo` did not complete `<task>`: `compile`, `pass its formatting check` or `pass its lints`. | Correct the code that the output of `cargo` above it names (refer to [ironlark-cli command line](/reference/cli/)). |
| ``<file>: <group> writes `<key>`, which is no key of it; it holds <keys>`` | A group of `mod.toml` has an unknown key. | Use one of `<keys>` (refer to [mod.toml keys](/modding/mod/manifest/)). |
| ``` `<name>` is not a hook of a <half> half. The hooks are <hooks> ``` | In the client half, the `hooks!` line can name only `init`, `on_tick` and its input hooks. | Move the function to the server half, or declare it as an input hook in `mod.toml` (refer to [When mod code runs](/modding/lifecycle/)). |
| `<path>/protocol.proto does not compile: <cause>` | `protocol.proto` has an error. | Correct the part that `<cause>` names (refer to [protocol.proto format](/modding/mod/protocol-schema/)). |

## When the engine does not load a mod

These messages are in the log of the host, and the messages about the mods of the session and about the gamemode also stop `ironlark-game`.

| Message or symptom | Cause | Correction |
|---|---|---|
| `skipping mod <id>: <cause>; none of the mod's content or code will be available (manifest <path>)` | The engine does not accept `mod.toml` (`cargo` can compile it), and the line and the column can point at the first group of a `[[...]]` list. | Correct the key or the value that `<cause>` names (refer to [mod.toml keys](/modding/mod/manifest/)). |
| `this session's mods cannot be resolved:`, then lines such as `'<id>' is not installed`, `'<id>' is installed at <version>`, `'<requirer>' needs '<range>' (<verdict>)` or `<text> is not a mod id` | A mod of the session or a necessary mod is not installed, is not accepted, or has an incorrect version for a `[[needs]]` group. | Correct the `skipping mod <id>` line above it, the version, or the list of the session (refer to [Depend on another mod](/modding/mod/dependencies/)). |
| `mod <id> has a <half> realm that is not built: no component at <path>. ...` | The engine found no `.wasm` file for the server half or the client half. | Start `ironlark-cli mod build` in the folder of the mod (refer to [Make your first mod](/modding/first-mod/)). |
| `mod <file>: using the staged component at <path> while a newer build sits at <path> ...` | The engine uses the `.wasm` file in the folder of `mod.toml`, not the newer file in `target/wasm32-wasip2/release`. | Start `ironlark-cli mod build`, which writes the new file in the folder of `mod.toml` (refer to [ironlark-cli command line](/reference/cli/)). |
| `mod <id> is out for this session: a sound it declares cannot be played` | The line `mod <id> declares the sound '<name>', which <cause>` above it gives the sound file that the engine cannot play. | Correct that sound file or its group in `mod.toml` (refer to [Play a sound](/modding/presentation/sound/)). |
| `several installed mods fill the gamemode role and none was selected; name one of these in [session] gamemode: <ids>` | Two or more mods of the session have `roles = ["gamemode"]`. | Write one of `<ids>` in `[session] gamemode` (refer to [What a gamemode does](/modding/gamemodes/)). |
| `gamemode '<id>' is not installed; available: <ids>` or `gamemode '<id>' was selected, but no installed mod fills the gamemode role` | `[session] gamemode` or `--gamemode` names a mod that the session does not enable or that has no `roles = ["gamemode"]`. | Correct the ID, add the mod to the session, or add `roles = ["gamemode"]` to its `mod.toml` (refer to [What a gamemode does](/modding/gamemodes/)). |
| The session has no map, and the log has `Map: '<id>' failed to load: <cause>` | `--content` or `[content] root` is not a full path, thus the engine loads the model files from the folder of `ironlark-game`. | Give a full path (refer to [ironlark-game command line](/reference/command-line/)). |

## When a hook does not start

A hook is a function that the engine starts. When the engine loads the server half or the client half, it writes `heard: <hooks>; silent: <hook> (<cause>), ...; declares: <input hooks>` and starts only the hooks in `heard`.

| Message | Cause | Correction |
|---|---|---|
| `silent: <hook> (not implemented)` | The `hooks!` line of that code does not name the function. | Write the function in the `hooks!` line (refer to [When mod code runs](/modding/lifecycle/)). |
| `on_interact (no archetype declares interact)` or `on_contact (no archetype declares contact)` | No archetype (a type of entity) of the mod has `interact = true` or `contact = true`. | Set that key in an archetype of the mod (refer to [Declare an entity type](/modding/world/archetypes/)). |
| `on_signal (fires for names this half subscribes to)` or `on_request (fires when the schema owns a request)` | These two hooks are always in `silent` (`on_request` only in the server code), and this is not an error. | No correction is necessary (refer to [Send and get signals](/modding/messaging/signals/)). |
| `<half>-mod <id> was retired: <cause>` | An error occurred in a hook, for example a `panic!`, and the lines above give its message. | Correct the code, because after the second error the code stays out for the session (refer to [When mod code runs](/modding/lifecycle/)). |
| The hooks of a mod do not start after one error. The log has `<half>-mod <id> was retired: <cause>`, then `reloading '<id>' with a fresh instance`. | The engine starts `init` of the new instance, but not the other hooks of its `hooks!` line (refer to [When mod code runs](/modding/lifecycle/#when-an-error-occurs-in-the-code-of-a-mod)). | Correct the cause of the error, then start a new session. |

## When a call gives an error

When the code writes an `ironlark::Error` as text, for example with `log::error!("{e}")`, the text is `host refused (code <code>): <message>`.

| Code | Frequent cause |
|---|---|
| `1` | A rule, for example a change of an entity of a different mod (refer to [Who can change entities](/modding/world/ownership/)). |
| `3` | No mod of the session declares the name. For example, the mod of a signal is not in the session. |
| `4` | A queue is full, or the mod sent all its signals for this tick. |
| `8` | The entity or the player went out of the session. |
| `100` | The engine cannot do the call. For example, a request got no reply in 10 seconds. |

For all the codes, refer to [`error`](/reference/types/#error).

## When an entity does not show or bodies go through it

A body is an entity that the engine moves on the ground, or that a player controls. An example is the body of a player.

| Symptom | Cause | Correction |
|---|---|---|
| Bodies go through an entity | The archetype has a `model` and no `shape`, `interact` or `contact`, or it has `solid = false` and no `ground`. | Declare a `shape`, and remove `solid = false` (refer to [Declare an entity type](/modding/world/archetypes/)). |
| An entity does not show | The engine did not load the archetype, or the spawn (the operation that adds the entity) gave an error. | Find the lines `registry: indexed archetype '<author>:<mod>/archetype/<id>'` and `spawn: spawned '<author>:<mod>/archetype/<id>'` (refer to [Add and remove entities](/modding/world/entities/)). |

## When a test does not compile

| Message | Cause | Correction |
|---|---|---|
| `error[E0432]` with ``could not find `testing` in `ironlark` `` after `cargo test` | The tool sets `wasm32-wasip2` in `.cargo/config.toml`, and `ironlark::testing` is not in WebAssembly code. | Start `cargo test --target host-tuple` (refer to [Test your mod code](/modding/testing/)). |
| ``error: failed to run `rustc` to learn about target-specific information`` | `host-tuple` is in Rust 1.91 and higher versions only. | Start `rustup update`. |
