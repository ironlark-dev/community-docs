---
kind: reference
area: reference
title: "session"
description: "A mod gets the list of the players in the session and the body that a player controls."
sidebar:
  order: 22
---

The `session` interface gives a mod the list of the players in the session, and the body that a player controls. A session is the world that one host operates, with the machines that connect to it.

It is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). A mod has two parts. In `host.wit`, each part has a world, the list of the interfaces that the part can use.

| Part of the mod | Where it operates | World |
|---|---|---|
| Server half | On the host | `server-mod` |
| Client half | On each machine of the session, the host too | `client-mod` |

The two worlds import `session`. Thus the two halves can use it. No function of the interface changes the session.

## Functions

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `players: async func() -> result<list<player>, error>` | `session::players() -> Result<Vec<Player>>` | The list of the players on the machine where the half operates |
| `player-by-session-id: async func(session-id: session-id) -> result<player, error>` | `session::player_by_session_id(session_id: SessionId) -> Result<Player>` | The player with this session number |
| `body-of: async func(player: session-id) -> result<option<entity>, error>` | `Player::body(&self) -> Result<Option<Entity>>` | The body that the player controls, or none |

- In Rust, `session` is `ironlark::server::session` in a server half, and `ironlark::client::session` in a client half.
- Each Rust function is `async`. Thus each call has `.await`.
- The crate has no `session::body_of`. The method `body` of a `Player` uses `body-of` with the session number of that player.
- The body of a player is the entity that the player controls. `entity` is the number of the entity, a `u64` (refer to [entity](/reference/entity/)).

## Where the engine reads the data

Each call waits until the engine gives the result. The engine uses the list of players and the bodies on the machine where the half operates.

| Machine | The list of players and the bodies |
|---|---|
| The host | The data of the host. The host adds its player when the session starts. For each player who comes into the session, it adds or changes the entry of the account of that player (refer to [`players`](#players)). |
| A machine that is not the host | The copy that the host sends to that machine. |

When a player goes out of the session, the host removes the entry with the session number of that player. It tells each machine to do the same.

## Player record

```wit
record user { id: user-id }
record player { session-id: session-id, name: string, user: option<user> }
```

| In the contract | In the crate | Value |
|---|---|---|
| `session-id` | `session_id: SessionId` | The session number of the player, a `u64` |
| `name` | `name: String` | The name of the player. It is not empty |
| `user` | `user: Option<User>` | The account of the player, or none for a player with no account |

- The session numbers start at 1 in each session. A session gives each number to one player only. A number from a different session can be the number of a different player.
- Two players can have the same name. Two players do not have the same session number.
- The list keeps the account of each entry as text. When this text is a UUID, `user` has it as `user-id`, a 128-bit value. When this text is not a UUID, `user` is none.
- When the name is empty or has only spaces, the engine uses the account of the player, as text, for the name.

In the crate, `User` has one field, `id: UserId`. The crate has two `Player` types, `ironlark::server::Player` and `ironlark::client::Player`. Each has the three fields of the record. `session`, `Player`, `User`, `SessionId`, `UserId`, `Entity` and `ErrorKind` come from `ironlark::server::prelude` and from `ironlark::client::prelude`.

## `players`

The result is the list of players of the machine, from the lowest session number to the highest. A player can come into the session or go out before the mod uses the list.

- The list has one entry for each account. When two machines use one account, the entry has the session number and the name of the player of the machine that connected last.
- On a machine that is not the host, the engine does not wait for the list from the host before it starts the client half. Thus the first result can be empty, or it can have only some of the players.

## `player-by-session-id`

The result is the player with the session number `session-id`.

| Condition | Result |
|---|---|
| A player in the list of the machine has the number | The player |
| On the host, the session did not give the number (0, or a number above the last number that it gave) | Error code 1 |
| On the host, the session gave the number, but no player in the list of the host has it at this time (for example, the player went out of the session) | Error code 8 |
| On a machine that is not the host, no player in the list of the machine has the number | Error code 8 |

## `body-of`

The result is the body that the player with the session number `player` controls.

| Condition | Result |
|---|---|
| The player controls a body | The `entity` number of the body |
| The player controls no body | None |
| The body has no `entity` number at this time | None |
| No player in the list of the machine has the number | The errors of `player-by-session-id`, in the same conditions |

## Errors

Each function gives the `error` record of the contract (refer to [types](/reference/types/)). In Rust, the method `kind` of the error gives the `ErrorKind`.

| Code | `ErrorKind` | Function | Cause |
|---|---|---|---|
| 1 | `Refused` | `player-by-session-id`, `body-of` | On the host, the session did not give the session number |
| 8 | `Gone` | `player-by-session-id`, `body-of` | No player in the list of the machine has the session number |
| 100 | `Other` | All three | The engine gave no result in 10 seconds, the result did not come back, or the link between the mod and the engine is closed |

## Find a player by account

A server half can find a player from the `user-id` of an account. The function for this is not in `session`. It is in the interface `player` (refer to [player](/reference/player/#player-by-user-id)).

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `player-by-user-id: async func(user-id: user-id) -> result<option<session-player>, error>` | `ironlark::server::session::player_by_user_id(user_id: UserId) -> Result<Option<Player>>` | The player with this account, or none |

- `session-player` is the record `player` of this page.
- In the crate, the function is in `session`, but it uses `player-by-user-id` of the interface `player`.
- In `host.wit`, only the block `server-mod` imports the interface `player`. Thus `ironlark::client::session` has no `player_by_user_id`.
- The result is none when no player in the list of the host has the account. A player with no account is not found.
- The only error is code 100, for the causes in the table above.

## Example

This client half writes a line for each player in the list on the screen. The line gives the name of the player, and the body that the player controls or the error.

- `hooks!` gives the list of the hooks of the client half.
- `on_tick` is the tick hook of a client half (refer to [client-api](/reference/client-api/)).
- `ui::set_overlay_text` writes the text of this mod on the screen (refer to [ui](/reference/ui/)).

```rust
// `Context`, `session` and `ui` come from this import.
use ironlark::client::prelude::*;

ironlark::client::hooks!(on_tick);

async fn on_tick(_ctx: Context, _dt: f32) {
    let players = match session::players().await {
        Ok(players) => players,
        Err(e) => {
            ui::set_overlay_text(&format!("No list of players: {e}"));
            return;
        }
    };
    let mut text = String::new();
    for player in players {
        let line = match player.body().await {
            Ok(Some(body)) => format!("{} controls {body}\n", player.name),
            Ok(None) => format!("{} controls no body\n", player.name),
            Err(e) => format!("{}: {e}\n", player.name),
        };
        text.push_str(&line);
    }
    ui::set_overlay_text(&text);
}
```

These two functions of a server half find one player. The first gives the name of the player with a session number. The second tells if a player with an account is in the list of the host.

```rust
// `SessionId`, `UserId`, `ErrorKind` and `session` come from this import.
use ironlark::server::prelude::*;

async fn name_of(number: SessionId) -> String {
    match session::player_by_session_id(number).await {
        Ok(player) => player.name,
        Err(e) if e.kind() == ErrorKind::Gone => String::from("no player with this number"),
        Err(e) => format!("no player: {e}"),
    }
}

async fn is_in_the_session(account: UserId) -> bool {
    matches!(session::player_by_user_id(account).await, Ok(Some(_)))
}
```

## Related

- [player](/reference/player/) gives the player of a hook, and the function [`player-by-user-id`](/reference/player/#player-by-user-id).
- [local-player](/reference/local-player/) gives the player who uses the machine of a client half.
- [server-api](/reference/server-api/) gives the hooks of a server half when a player comes into the session and goes out.
- [signal-to](/reference/signal-to/) sends a signal to one player by the session number.
