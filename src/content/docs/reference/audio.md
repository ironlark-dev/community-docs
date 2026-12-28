---
kind: reference
area: reference
title: "audio"
description: "This page gives the function `play` and the type `bus` of the `audio` interface, with their limits and errors."
sidebar:
  order: 10
---

The `audio` interface lets a mod play a sound one time (refer to [Play a sound](/modding/presentation/sound/)).

It is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). The worlds `server-mod` and `client-mod` import it. Thus the two halves of a mod, the two parts of its code, can use it:

| Half | The machine where it operates | The machines that play the sound |
|---|---|---|
| Server half | The host, the machine that keeps the session | The host and the other machines of the session |
| Client half | Each machine of the session, the host too | The machine of the call |

## `bus`

```wit
enum bus { effects, environment, music, %interface }
```

A `bus` is a group of sounds. On each machine, the configuration file of the player gives a volume for each `bus` (refer to [settings.toml keys](/reference/settings/)).

| In the contract | In the Rust crate `ironlark` |
|---|---|
| `effects` | `SoundBus::Effects` |
| `environment` | `SoundBus::Environment` |
| `music` | `SoundBus::Music` |
| `interface` | `SoundBus::Interface` |

The path of `SoundBus` is `ironlark::SoundBus`. `ironlark::server::prelude` and `ironlark::client::prelude` also give it.

## `play`

```wit
play: async func(sound: sound-id, bus: bus, params: list<tuple<string, field-value>>) -> result<_, error>;
```

| Input | Type | Unit or range | The engine gives an error for |
|---|---|---|---|
| `sound` | [`sound-id`](/reference/types/#sound-id) | The number of a declared sound, from `resolve.sound` (refer to [resolve](/reference/resolve/#sound)) | A number that the session did not give to a sound |
| `bus` | `bus` | One of the four values | No value |
| `params` | A list of names, each with a [`field-value`](/reference/types/#field-value) | The engine reads one name, `volume`. | A value that is not `number`, for each name. Two or more items with the name `volume`. A `volume` that is `NaN`, `inf` or `-inf`. |

The engine multiplies the sound file by `volume`:

- `1.0` plays the file with no change. When `params` has no `volume`, the engine uses `1.0`.
- Each machine that plays the sound changes a value more than `1.0` to `1.0`. It changes a value less than `0.0` to `0.0`, which gives no sound. A sound with the volume `0.0` is in the count of the mod and in the count of its `bus` until its file ends.
- Each machine also multiplies the sound by the volume of the `bus` and by the full volume in the configuration file of its player.

### Result

`ok` tells that the engine accepted the call. It does not tell that a machine plays the sound (refer to [When a machine does not play a sound](#when-a-machine-does-not-play-a-sound)).

### Errors

A call that gets an error for `params`, `sound`, `volume` or the count does not add to the count of the mod.

| Code | When | `message` |
|---|---|---|
| `3` | The session did not give the number `sound` to a sound | `the sound id this mod holds names no sound in this session; resolve the sound again` |
| `100` | An item of `params` has a value that is not `number` | `param '<name>' carries a <type>; audio params are numbers`, with `boolean`, `text`, `vec3`, `quat` or `rgba` for `<type>` |
| `100` | `params` has `volume` two or more times | `'<mod>' names 'volume' more than once` |
| `100` | `volume` is `NaN`, `inf` or `-inf` | `'<mod>' gives 'volume' the value NaN, which is not a number`, with the value that the mod gave |
| `100` | 8 sounds of the mod play on the machine of the call | `'<mod>' audio-quota: 8 of 8 already playing` |
| `100` | The mod started too many sounds in a short time | `'<mod>' audio-quota: too fast, 0.25s until the next one`, with the time in seconds |
| `100` | The engine closed the queue that gets the calls of mods | `the modding bridge is closed` |

`<mod>` is the mod, as `author:mod`. The codes are in the `error` record (refer to [types](/reference/types/#error)).

### Rust

```rust
ironlark::server::audio::play(sound, bus).volume(0.5).await
```

- A client half uses `ironlark::client::audio::play`, with the same inputs.
- `sound` is an `ironlark::SoundId`, or the item that `ironlark::declares!` makes from a `[[declares.sound]]` block of `mod.toml`.
- `.volume(v)` is optional. Without it, `params` is empty.
- The call sends no data to the engine before `.await`. The `.await` gives `ironlark::Result<()>`.

## Limits

| Limit | Number | Machine that applies it | Result for the mod |
|---|---|---|---|
| Sounds of one mod that play at one time | 8 | The machine of the call. On that machine, the server half and the client half of the mod use the same count. | Code `100` |
| Sounds that one mod starts in a short time | 8 together, then 4 each second | The machine of the call, with the same count | Code `100` |
| Sounds that play on one `bus` at one time | 32 | Each machine that plays the sound | `ok`. That machine does not play the sound |
| Calls from all mods that wait for the engine | 64 | The machine of the call | The call waits until the engine accepts it |
| A sound file | `.wav` or `.ogg`, at most 4194304 bytes, 15 seconds, 48000 Hz and 2 `channels`. The machine must read it in at most 5 seconds. | Each machine, when the session starts on it | On the host, the mod goes out of the session. On a machine that is not the host, the mod stays and that machine does not play the sound. |

The count of sounds that play at one time decreases by one when a sound stops on the machine of the call. It also decreases when that machine does not play the sound. When the session ends, the engine removes all counts.

## When a machine does not play a sound

The machine does not play the sound in these conditions, and the mod gets `ok`:

- `enabled` in the `[audio]` table of the configuration file of the player is `false`.
- The mod is in `muted_mods`.
- The full volume or the volume of the `bus` is `0` or less.
- The `bus` has its limit of sounds.
- The machine could not read the sound file when the session started.
- The machine has no sound device.
- A sound of a server half did not get to the machine. The host sends it at most one time. It does not send it again if the sound does not get to the machine.

## When a sound stops

A machine stops a sound in these conditions:

- The sound file ends.
- The session ends on that machine.
- The player selects a different sound device.
- The sound plays for more than 20 seconds. The engine accepts at most 15 seconds of samples in a sound file. Thus this occurs, for example, when the sound device stops.

No function of the contract stops a sound. A sound has no position in the world.

## Example

When a player goes out of the session, the server half of the mod `mirren:bells` plays the sound `bell`. The host plays it and sends it to the machines that stay in the session.

`mod.toml`:

```toml
[mod]
version = "0.1.0"

[[declares.sound]]
id = "bell"
file.path = "bell.ogg"
```

`server/Cargo.toml`:

```toml
[package]
name = "bells-server"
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
// `Context`, `Player`, `LeaveReason`, `SoundBus`, `audio` and `resolve` come from the server prelude.
use ironlark::server::prelude::*;

ironlark::server::hooks!(on_leave);

async fn on_leave(_ctx: Context, _player: Player, _reason: LeaveReason) {
    let bell = match resolve::sound("bell") {
        Ok(id) => id,
        Err(e) => {
            log::warn!("no sound bell: {e}");
            return;
        }
    };
    if let Err(e) = audio::play(bell, SoundBus::Effects).volume(0.5).await {
        log::warn!("the bell did not play: {e}");
    }
}
```

The file `bell.ogg` is in the folder of the mod, adjacent to `mod.toml`. The engine starts `on_leave` when a player goes out of the session (refer to [server-api](/reference/server-api/)).
