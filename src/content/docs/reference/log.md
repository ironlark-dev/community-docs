---
kind: reference
area: reference
title: "log"
description: "The code of a mod writes a line of text to the log of the engine with the `log` interface."
sidebar:
  order: 17
---

The `log` interface lets the code of a mod write a line of text to the log of the engine. The log is the file in which `ironlark-game` (the engine) writes messages about its operation on one machine (refer to [Problems with a mod](/modding/troubleshooting/) for the folder of the file and the levels that it keeps).

The interface is part of the contract, the file [`host.wit`](/host.wit). The contract gives the functions that a mod can call in the engine, and the hooks that the engine can start in a mod. A mod can have two halves of code:

- The server half, the part of the mod that operates on the host of the session.
- The client half, the part of the mod that operates on each machine, also on the host.

In `host.wit`, the block `server-mod` gives the interfaces of the server half, and the block `client-mod` gives the interfaces of the client half. The two blocks import `log`. Thus the two halves can use it.

```wit
interface log {
  enum level { trace, debug, info, warn, error }
  log: func(level: level, message: string);
}
```

## level

```wit
enum level { trace, debug, info, warn, error }
```

`level` tells how important a line is. `trace` is the lowest level, and `error` is the highest level.

| In the contract | In Rust | In the log |
|---|---|---|
| `trace` | `log::trace!` | `TRACE` |
| `debug` | `log::debug!` | `DEBUG` |
| `info` | `log::info!` | `INFO` |
| `warn` | `log::warn!` | `WARN` |
| `error` | `log::error!` | `ERROR` |

When you start `ironlark-game` from a command line with no `RUST_LOG`, the file has no `TRACE` line of a mod. With `RUST_LOG=ironlark::mod=trace`, the file also has these lines. When the launcher starts `ironlark-game`, the file keeps the level that you select in the launcher. Select it in "Default log level" or in "log" on the play screen. To get the `TRACE` lines, select `trace`.

## log

```wit
log: func(level: level, message: string);
```

The engine writes `message` at `level` to the log of the machine where the code operates:

- A line from the server half is in the log of the host.
- A line from the client half is in the log of the machine where that client half operates. The host does not get it.

| Name | Type | Value |
|---|---|---|
| `level` | `level` | The level of the line |
| `message` | `string` | The text of the line, in UTF-8 |

The function gives no value. Thus the code of the mod gets no error, also when the engine cuts the text or does not write it.

### How the engine writes the text

- A `\n` in the text goes into the file with no change. The text after it starts a new line of the file, with no time, no level and no `ironlark::mod`. `mod_id` is at the end of the last line.
- The engine writes ESC, BEL, BS, FF, DEL and U+0080 to U+009F as text, for example `\x1b` for ESC.
### Limits

| Item | The maximum | Result for the code of the mod |
|---|---|---|
| The length of the text | 8192 bytes | No error. The engine keeps the first part of the text, up to the limit, and does not cut a UTF-8 symbol into two parts. Before that line, it writes this `ERROR` line: `mod '<id>': a <n>-byte log line was cut at 8192 bytes` |
| The calls of `log` in one start of a hook | 64 calls | No error. The engine writes the lines of the first 63 calls. For call 64, it writes this `ERROR` line and not the text: `mod '<id>': wrote 64 log lines in one call; dropping the rest`. For each subsequent call in that start of the hook, it writes no line. |

- Each start of a hook, also of `init`, starts the count again.
- A call counts also when the file does not keep its level.
- `<id>` is the ID of the mod, `<author>:<mod>`. The two `ERROR` lines of the engine do not have the field `mod_id`. To find them, search for `mod '<id>'`, for example `mod 'mirren:doors'`.

### How a line looks in the log

```text
2026-12-28T07:26:18.486934Z  INFO ironlark::mod: doors: player#1 is in the session mod_id="mirren:doors"
```

| Part | Value |
|---|---|
| `2026-12-28T07:26:18.486934Z` | The time, in UTC |
| `INFO` | The level |
| `ironlark::mod` | The name of the source. Each line of text from a mod has this name. |
| `doors: player#1 is in the session` | The text |
| `mod_id="mirren:doors"` | The ID of the mod. The engine adds it after the text. |

To find the lines of one mod, search for `mod_id="<id>"`. Some lines of the engine about a mod also have this field.

### In Rust

```rust
log::info!("doors: ready");
```

- `log` is the Rust crate `log`. The mod has it in `Cargo.toml` as `log = "0.4"`. The command-line tool `ironlark-cli` adds it when it makes a mod (refer to [Make your first mod](/modding/first-mod/)).
- The crate `ironlark` connects the crate `log` to this function at the start of `init`, before the code of your `init`.
- By default, only `log::info!`, `log::warn!` and `log::error!` go to the engine. To send `log::debug!` or `log::trace!` also, set the level, for example in `init`: `log::set_max_level(log::LevelFilter::Trace)`
- A macro below the level that is set does not call the function. Thus it does not count in the limit of calls.
- The crate `ironlark` sends only the text of the macro. The lines of other crates that use `log` also go to the engine, with the ID of your mod.

## Example

The mod `mirren:doors` has a server half. `ironlark-cli mod create mirren:doors --realms server` makes the mod: `mod.toml`, a `Cargo.toml` with the crates `ironlark` and `log`, and the server half in the folder `server` (refer to [Make your first mod](/modding/first-mod/)). Write this code in `server/src/lib.rs`:

```rust
// `Context` and `Player` come from this import.
use ironlark::server::prelude::*;

// The hooks of the server half that this code gives.
ironlark::server::hooks!(init, on_join);

async fn init() {
    log::set_max_level(log::LevelFilter::Debug);
    log::debug!("doors: ready");
}

async fn on_join(_ctx: Context, player: Player) {
    log::info!("doors: {player} is in the session");
}
```

- The engine starts `init` one time when it loads the server half. It starts `on_join` when a player comes into the session, also for the player of the host (refer to [server-api](/reference/server-api/)).
- `{player}` writes the number of the player in the session, for example `player#1`.

When the log keeps `DEBUG` lines, the log of the host has these two lines, with lines of the engine between them:

```text
2026-12-28T07:26:18.311074Z DEBUG ironlark::mod: doors: ready mod_id="mirren:doors"
2026-12-28T07:26:18.486934Z  INFO ironlark::mod: doors: player#1 is in the session mod_id="mirren:doors"
```
