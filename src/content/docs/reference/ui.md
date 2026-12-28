---
kind: reference
area: reference
title: "ui"
description: "The client half of a mod shows its text on the screen of its machine."
sidebar:
  order: 28
---

The `ui` interface lets the client half of a mod show a text on the screen. The client half is the part of a mod that operates on each machine of the session, also on the machine that operates the session.

It is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `client-mod` imports it. The block `server-mod` does not import it. Thus only the client half of a mod can use it (for the task, refer to [Show text on screen](/modding/presentation/overlay/)).

## `set-overlay-text`

```wit
set-overlay-text: func(text: string);
```

| Name | Type | Value |
|---|---|---|
| `text` | `string` | The text of this mod. Each `\n` in it starts a new line. An empty text (`""`) removes the text of this mod. |

- The engine keeps one text for each mod. A call replaces only the text of the mod that makes the call.
- When a mod calls the function more than one time before the next frame, the panel shows the text of the last call.
- Each call writes one `debug` line with the full text in the log file of the engine. This occurs also when the text does not change. Thus call the function only when the text changes.
- The text shows on the screen of the machine that makes the call. The engine does not send the text to a different machine.
- The engine does not read tags (for example `<b>`) in the text. It shows them as text.
- A text with only spaces is not empty. It shows as an empty line.

Result: none.

Errors: none. A text that is too long is cut (refer to [Limits](#limits)).

Rust: `ironlark::client::ui::set_overlay_text(text: &str)`. The function is not `async`. Thus the call has no `.await`.

## The panel

The engine shows the texts of all mods in one panel.

| Property | Value |
|---|---|
| Position | The top right corner of the window |
| Text | Bright letters on a dim area |
| Sequence | One text for each mod, in the sequence of the bytes of the ID of the mod (`<author>:<mod>`). The engine puts a `\n` between the texts of two mods. |

- A mod cannot change the position, the colors or the dimensions of the panel.
- When no mod has a text, the panel stays as a small dim area in the top right corner of the window.
- A line that is wider than the window continues on a new line at a space.
- The panel has no button and no field for input. A player can only read it.
- The menu of the engine opens with the Escape key. The menu shows above the panel.

## Limits

| Limit on | Number | Machine | Result for the mod |
|---|---|---|---|
| `char` values in one text | 128 | The machine that makes the call | The engine keeps the first 128 `char` values and discards the remaining values. The log file of the engine gets a `debug` line. |
A Rust `char` is one Unicode value of 1 to 4 bytes. A `\n` and a space are each one `char`. Thus the cut does not divide a `char`.

One letter on the screen can be more than one `char`. An example is a letter with a mark above it, when the mark is a different `char`. The cut can divide such a letter. The message of the line in the log file is:

```text
mod '<author>:<mod>': screen text cut at 128 characters
```

## When the text goes

| Condition | Result |
|---|---|
| The mod gives an empty text | The engine removes the text of the mod. |
| The engine stops the client half after an error in it | The engine removes the text of the mod. When the engine loads the half again, the panel shows no text of the mod until the half writes a text again. When the engine stops the half for the remaining time of the session, the text of the mod does not come back. |
| The engine stops the server half of the mod | The text stays. |
| This machine goes out of the session, or the session ends | The engine removes the panel and all the texts. |

## Example

The mod `mirren:doors` has only a client half. It writes two lines on the screen of each machine (refer to [Mod ID and names](/modding/mod/identity/) and [mod.toml keys](/modding/mod/manifest/)).

`mod.toml`:

```toml
[mod]
version = "0.1.0"
```

`client/Cargo.toml`:

```toml
[package]
name = "doors-client"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
ironlark = "0.3"
```

`client/src/lib.rs`:

```rust
// `ui` comes from this import.
use ironlark::client::prelude::*;

ironlark::client::hooks!(init);

// The engine starts `init` when it loads the client half.
async fn init() {
    // The `\n` starts a second line.
    ui::set_overlay_text("Doors\nThe north door is closed");
}
```

## Related

- [client-api](/reference/client-api/) gives the hooks of a client half.
- [local-player](/reference/local-player/) gives the player who uses the machine.
