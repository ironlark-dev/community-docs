---
title: "Handle key presses"
description: "Steps that make a key start a function of a mod, the value for each push of the key, and the errors."
kind: how-to
area: modding
sidebar:
  order: 40
---

An input hook is a function in the client half of a mod (the part of the mod that operates on the machine of each player). The engine starts it when the player pushes a key of the keyboard. The engine starts it again at the end of that push.

The mod declares each input hook in `mod.toml`, with the keys that start it. The function gets the edge of the push. It does not get the key.

## Play a sound with a key

These steps make the mod `mirren:lamp`. When the player pushes the key L, the mod plays the sound `lamp-click` for that player. Replace `mirren` with your author name.

1. Make the folder `mirren/lamp`. Put a `.wav` file of a click in it, with the name `lamp-click.wav`.
2. In `mirren/lamp`, make the file `mod.toml` with these lines:

   ```toml
   [mod]
   version = "0.1.0"

   [[declares.sound]]
   id = "lamp-click"
   file.path = "lamp-click.wav"

   [declares.client]
   input-hooks = [
     { id = "switch-lamp", default-bindings = ["key:l"] },
   ]
   ```

   | Line | Effect |
   |---|---|
   | `[[declares.sound]]` | The sound `lamp-click`, from the file `lamp-click.wav` (refer to [Play a sound](/modding/presentation/sound/)). |
   | `[declares.client]` | The table of the client half. |
   | `id = "switch-lamp"` | The `id` of the input hook. The name of its function is the `id` with `_` for each `-`: `switch_lamp`. |
   | `default-bindings = ["key:l"]` | The key L starts the function. A value has the form `"<device>:<control>"` (refer to [mod.toml keys](/modding/mod/manifest/)). |

3. In `mirren/lamp/client`, make the file `Cargo.toml` with these lines:

   ```toml
   [package]
   name = "lamp-client"
   version = "0.1.0"
   edition = "2024"

   [lib]
   crate-type = ["cdylib"]

   [dependencies]
   ironlark = "0.3"
   log = "0.4"
   ```

   `crate-type = ["cdylib"]` makes a `.wasm` file. `ironlark` is the Rust SDK. `log` is the Rust library that writes to the log of the engine.

4. In `mirren/lamp/client/src`, make the file `lib.rs` with this code:

   ```rust
   // `declares!()` reads `../mod.toml`. It makes `sound::LampClick`
   // from the sound `lamp-click`.
   mod protocol {
       ironlark::declares!();
   }

   // `Context`, `InputEdge`, `audio` and `SoundBus` come from this import.
   use ironlark::client::prelude::*;

   // `switch_lamp` is the input hook `switch-lamp` of `mod.toml`.
   ironlark::client::hooks!(switch_lamp);

   async fn switch_lamp(_ctx: Context, edge: InputEdge) {
       if edge != InputEdge::Pressed {
           return;
       }
       // Only the player on this machine hears the click.
       if let Err(e) = audio::play(protocol::sound::LampClick, SoundBus::Interface).await {
           log::warn!("the lamp click did not play: {e}");
       }
   }
   ```

   - The macro `ironlark::declares!()` makes a Rust name for each item that `mod.toml` declares.
   - The macro `ironlark::client::hooks!` gives the names of the hook functions of the client half to the engine.
   - The two macros read `../mod.toml`. Thus the folder of the crate is one level below `mod.toml`.
   - The function stops at each edge that is not `InputEdge::Pressed`. Thus the sound plays one time for each push.

5. In `mirren/lamp/client`, compile the client half:

   ```sh
   cargo build --target wasm32-wasip2 --release
   ```

6. Copy `target/wasm32-wasip2/release/lamp_client.wasm` to `mirren/lamp`. The engine loads the file `<mod name>_client.wasm`.
7. Copy `mod.toml`, `lamp-click.wav` and `lamp_client.wasm` to `assets/workshop/mirren/lamp` in the folder of `ironlark-game`.
8. Start a session with the mod (refer to [Load the mod in a session](/modding/first-mod/#load-the-mod-in-a-session)).
9. Push L. You hear the click.

The function operates only on the machine of the player who pushes the key. For a change that all players see, the function must send a request to the server half of the mod (refer to [Send requests to server code](/modding/messaging/requests/)).

## The edges that the function gets

| Edge | In Rust | When the engine gives it |
|---|---|---|
| `pressed` | `InputEdge::Pressed` | The player pushes the key while the menu is closed. |
| `released` | `InputEdge::Released` | The player releases the key while the menu is closed. The client half got a `pressed` edge of this key before. |
| `interrupted` | `InputEdge::Interrupted` | The menu opens, or a different window gets the keyboard, after a `pressed` edge and before the release. |

- After `interrupted`, the release of the key gives no edge.
- The key Esc opens the menu. Thus a hook with the control `key:escape` gets `pressed` and then `interrupted`. It does not get `released`.
- If two hooks have the same key, in one mod or in two mods, each hook gets the edges.
- Each client half has a queue for 8 edges. When the queue is full, the engine does not give the new edge to the hook. Thus a function can get `pressed` and no end. If two hooks of one client half have the same key, a function can also get `released` with no `pressed` before it.
- The engine gives edges only in a session, while the menu is closed. When the player writes in a text field of the menu, the engine gives no edges.
- Only a `key:` control starts the function. The engine accepts a `pad:` or `mouse:` control in `default-bindings`, but it gives no edge for it.
- The engine gives the edge only to the client half on the machine where the player pushes the key. The server half gets no edge.

## Causes of errors

For a name in `hooks!` that `mod.toml` does not declare, the macro gives this error:

```text
error: `switch_light` is not a hook of a client half. The hooks are `init`, `on_tick`, and the input hooks of [declares.client] in ../mod.toml: `switch_lamp`
```

| Result | Cause |
|---|---|
| `hooks!` gives an error when you compile | A name in `hooks!` is not `init`, `on_tick` or the function of an input hook. Or the list of `hooks!` has a name two times. |
| `hooks!` and `declares!()` give an error when you compile, and the engine does not load the mod | An `id` has a different form. The correct form is the letters `a` to `z` and the numbers `0` to `9` in words, with one `-` between two words. The `id` starts with a letter. Or `mod.toml` declares one `id` two times. Or an `id` is the name of a hook of the engine with `-` for `_`, for example `on-tick`. Or `[declares.server]` has an input hook. |
| No error when you compile, but the engine does not load the mod | The `id` is `on-signal` or `on-request`. Or `default-bindings` has an unknown device or control. Refer to [mod.toml keys](/modding/mod/manifest/) for the line in the log. |
| The key gives no edge | `default-bindings` has no `key:` control. Or the configuration file of that machine stops the hook (refer to [Disable parts of a mod](/server/mod-settings/)). |
| The key gives edges, but no function operates | `hooks!` does not name the function of the input hook. |
