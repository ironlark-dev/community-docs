---
kind: reference
area: reference
title: "local-player"
description: "The client half of a mod gets the player who uses its machine."
sidebar:
  order: 16
---

The `local-player` interface tells the client half of a mod (the part of the mod that operates on the machine of each player) which player uses that machine.

It is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `client-mod` imports it. The block `server-mod` does not import it. Thus only the client half of a mod can use it.

## Function

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `player: func() -> option<session-player>` | `ironlark::client::session::local_player() -> Option<Player>` | The player who uses this machine, or none |

The function gets no value from the mod. It is not `async`. Thus the call has no `.await`. The engine keeps a copy of the player in memory. The call reads this copy and does not wait.

## Player record

`session-player` is the record `player` of the [session](/reference/session/) interface.

```wit
record player { session-id: session-id, name: string, user: option<user> }
record user { id: user-id }
```

| In the contract | In the crate | Value |
|---|---|---|
| `session-id` | `session_id: SessionId` | The number of the player in this session, a `u64` |
| `name` | `name: String` | The name of the player |
| `user` | `user: Option<User>` | The account of the player, or none for a player with no account |

`user-id` is a UUID, a 128-bit value. The name is not empty. When the name is empty or has only spaces, the engine uses the `user-id` of the player, as text, for the name.

In the crate, the record is `Player` and the account is `User`, with one field `id: UserId`. `Player`, `User`, `SessionId` and `UserId` come from `ironlark::client::prelude`.

## Result on each machine

| Machine | The result is none until | Then the result is |
|---|---|---|
| A machine that connects to a session | the host lets the machine into the session and sends it the data of its player | the player |
| The host of the session | the session starts | the player |

Thus a client half can get none in a hook, and then get the player in a subsequent hook.

When the machine disconnects from the session, the engine removes all the players from its list, and the result is none. When the machine connects again, the result is none until the host lets the machine in again.

## Refusals

The function has no refusal. The contract gives it the type `option`, not the type `result`. When the function gives none, this is not an error.

## Example

This client half writes the name of the player who uses the machine on the screen.

- `hooks!` gives the list of the hooks of the client half.
- `on_tick` is the tick hook of a client half (refer to [client-api](/reference/client-api/)).
- `ui::set_overlay_text` writes the text of this mod on the screen (refer to [ui](/reference/ui/)).

```rust
// `Context`, `session` and `ui` come from this import.
use ironlark::client::prelude::*;

ironlark::client::hooks!(on_tick);

async fn on_tick(_ctx: Context, _dt: f32) {
    let text = match session::local_player() {
        Some(me) => format!("You are {}", me.name),
        None => String::from("No player yet"),
    };
    ui::set_overlay_text(&text);
}
```

## Related

- [session](/reference/session/) gives each player in the session.
- [client-api](/reference/client-api/) gives the hooks of a client half.
- [ui](/reference/ui/) sets the line of text of the mod on the screen.
