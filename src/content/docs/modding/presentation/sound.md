---
title: "Play a sound"
description: "Make a mod that plays a sound file of the mod when a player comes into the session."
kind: how-to
area: modding
sidebar:
  order: 10
---

A mod can contain a sound file and play it in a session. On this page, you make
the mod `mirren:chime`. Each time a player comes into the session, the server
half of the mod plays the sound `chime`. A half is one of the two parts of the
code of a mod. The server half is the part that operates on the host, the
machine that keeps the session (refer to [When mod code runs](/modding/lifecycle/)).

Before you start:

- You have the command-line tool `ironlark-cli`, Rust and `ironlark-game`, the
  program of the engine.
- You have a sound file. The engine accepts a `.wav` file with PCM data or an
  `.ogg` file with Vorbis data. The file has at most 4194304 bytes, 15
  seconds, 48000 Hz and 2 `channels`. The machine must read it in at most 5
  seconds.

## Make the mod

1. In the folder of your mods, make a mod with only a server half. Replace
   `mirren` with your author name:

   ```sh
   ironlark-cli mod create mirren:chime --realms server
   ```

   Push the Enter key to accept. The tool makes the folder `mirren/chime`.

2. Put your sound file into `mirren/chime`, adjacent to `mod.toml`. Give it
   the name `chime.wav`.

3. Add this text at the end of `mirren/chime/mod.toml`:

   ```toml
   [[declares.sound]]
   id = "chime"
   file.path = "chime.wav"
   ```

   `id` is the name of the sound in the mod. `file.path` is the path of the
   file in the folder of the mod (refer to
   [mod.toml keys](/modding/mod/manifest/)).

4. Replace all the text of `mirren/chime/server/src/lib.rs` with this code:

   ```rust
   use ironlark::server::prelude::*;

   mod protocol {
       ironlark::declares!();
   }

   ironlark::server::hooks!(on_join);

   async fn on_join(_ctx: Context, _player: Player) {
       if let Err(e) = audio::play(protocol::sound::Chime, SoundBus::Effects).await {
           log::warn!("the chime did not play: {e}");
       }
   }
   ```

   | Code | Function |
   |---|---|
   | `use ironlark::server::prelude::*;` | Gives `audio`, `SoundBus`, `Context` and `Player`. |
   | `ironlark::declares!();` | Reads `mod.toml` in the folder above `server`. It makes the name `protocol::sound::Chime` from `id = "chime"`. The macro removes each `-` and starts each part with a capital letter: `door-open` gives `DoorOpen`. |
   | `ironlark::server::hooks!(on_join);` | The engine starts `on_join` each time a player comes into the session. This includes the player on the host. |
   | `audio::play(...)` | Plays the sound. `SoundBus::Effects` is one of the four groups of sounds in `SoundBus`. |
   | `.await` | Sends the call to the engine. |
   | `log::warn!` | Writes the error to the log. The library `log` is in the `Cargo.toml` that the tool wrote. |

5. Go into `mirren/chime` and make the mod:

   ```sh
   cd mirren/chime
   ironlark-cli mod build
   ```

   The tool puts the file `chime_server.wasm` adjacent to `mod.toml`.

6. Put a copy of `mod.toml`, `chime.wav` and `chime_server.wasm` into
   `assets/workshop/mirren/chime` in the folder of `ironlark-game`.

7. If `config/server.toml` in the folder of `ironlark-game` has the list
   `mods`, add `"mirren:chime"` to it.

8. Start `ironlark-game` from a command line, as the host of a session (refer
   to [Make your first mod](/modding/first-mod/#load-the-mod-in-a-session)).

9. When the configuration file of your player has the default values for
   sound, your machine plays the sound when your
   player comes into the session. The log `logs/host.log`, in the folder where
   you start `ironlark-game`, has these lines (refer to
   [Problems with a mod](/modding/troubleshooting/)). The time at the start of
   each line is not shown here:

   ```text
   DEBUG ironlark::audio: decoded stage="decode" sound=mirren:chime/sound/chime held=Sound { 44100 Hz, 44100 frames }
   INFO ironlark::audio: the first sound of this session started stage="start" bus=effects sound="mirren:chime/sound/chime" volume=1.0 carrying=1
   ```

   The `decoded` line tells that the engine accepted the file. The second line tells that this machine started the sound. The
   first sound after `ironlark-game` starts gives this `INFO` message. The
   first sound after the player selects a different device in the **Sound**
   tab of the menu also gives it. Each other sound, also in a different
   session, gives a `DEBUG` message with the text `started`.

## The machines that play the sound

| The half that starts `audio::play` | The machines that play the sound |
|---|---|
| Server half | The host. The engine also sends the sound one time to each other machine in the session at that time. |
| Client half | Only the machine where that client half operates |

- The machine of a player who comes in can continue to load the session.
  Then it does not play the sound.
- The client half is the part of a mod that operates on each machine of the
  session, the host too. In the client half, write
  `use ironlark::client::prelude::*;` and the same `audio::play` call. The
  client half has no `on_join`. A key can start the call (refer to
  [Handle key presses](/modding/presentation/input/)).

## When the engine does not accept the sound file

`ironlark-cli mod build` does not examine the sound file. Each machine
examines it when the session starts:

- On the host, the engine removes the full mod from the session. The log has
  the cause, for example a file of 16 seconds:

  ```text
  ERROR ironlark_game::plugins::modding::plugin::audio: mod mirren:chime declares the sound 'chime', which decodes past MAX_DECODED_SECONDS (15) at 44100 Hz
  ERROR ironlark_game::plugins::modding::plugin::audio: mod mirren:chime is out for this session: a sound it declares cannot be played
  ```

- On a machine that is not the host, the mod stays in the session. That
  machine does not play the sound.

## When a machine does not play the sound

`audio::play` gives `Ok` also when a machine does not play the sound. For
example, when the configuration file of the player has the mod in
`muted_mods`, the log of that machine has this message one time. It is a `DEBUG`
line. The file has it only when `ironlark-game` starts from a command line.

```text
DEBUG ironlark::audio: dropped stage="gate" bus=effects writer="mirren:chime" sound="mirren:chime/sound/chime" reason='mirren:chime' is muted here
```

For each cause, each limit and each error, refer to
[audio](/reference/audio/). In a test of the code, `audio::play` always gives
`Ok` (refer to
[Test your mod code](/modding/testing/)).
