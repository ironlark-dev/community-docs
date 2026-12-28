---
kind: reference
area: reference
title: "player"
description: "The server half of a mod reads the data of one player and finds a player from an account."
sidebar:
  order: 19
---

The `player` interface gives the server half of a mod the data of one player in the session.

It is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `server-mod` imports it. The block `client-mod` does not import it. Thus only the server half can use it. The server half is the part of the mod that operates on the host. The host is the machine that operates the session.

## Functions

The session gives each player a number, the session number. A resource is a value that the engine keeps for a mod, and that the mod uses only with its methods.

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `user: func() -> option<user-id>`, a method of the resource `player` | The field `user: Option<User>` of `Player` | The account of the player, or none |
| `session: func() -> session-id`, a method of the resource `player` | The field `session_id: SessionId` of `Player` | The session number of the player |
| `name: func() -> string`, a method of the resource `player` | The field `name: String` of `Player` | The name of the player |
| `player-by-user-id: async func(user-id: user-id) -> result<option<session-player>, error>` | `session::player_by_user_id(user_id: UserId) -> Result<Option<Player>>` | The player with this account, or none |
| `profile: async func(player: session-id) -> result<option<profile-id>, error>` | `Player::profile(&self) -> Result<Option<ProfileId>>` | None for each player in the session. The engine does not make a `profile` |

- In Rust, `session` is `ironlark::server::session`, and `Player` is `ironlark::server::Player`. They come from `ironlark::server::prelude`, with `User`, `SessionId`, `UserId` and `ProfileId`.
- `session::player_by_user_id` and `Player::profile` are `async`. Thus each call has `.await`. A field of `Player` is not a call.
- In Rust, `Player` also has the methods `body`, `control` and `release`. `body` uses the function `body-of` of the interface `session` (refer to [session](/reference/session/)). `control` and `release` use the functions `control` and `release` of the interface `entity` (refer to [entity](/reference/entity/)).
- The `Player` of a client half is a different type. It has the same three fields, and only the method `body`.

## Player of a hook

These hooks of the server half get the player of the hook as `borrow<player>`: `on-join`, `on-leave`, `on-interact`, `on-request` and `on-control-changed` (refer to [server-api](/reference/server-api/)).

The mod reads the `player` resource with three methods. The engine makes the resource for each hook and removes it when the hook stops.

```wit
resource player {
  user: func() -> option<user-id>;
  session: func() -> session-id;
  name: func() -> string;
}
```

| Method | In the crate | Value |
|---|---|---|
| `session` | `session_id: SessionId` | The session number of the player, a `u64` |
| `name` | `name: String` | The name of the player. It is not empty |
| `user` | `user: Option<User>` | The account of the player, or none for a player with no account |

- The methods are not `async`. Each method reads a value in the resource and does not wait. A method gives no error.
- `user-id` is a UUID, a 128-bit value (refer to [types](/reference/types/#user-id)).
- The same three values are the record `player` of the interface `session`. The rules of each value are in that record (refer to [session](/reference/session/)).

In the crate, a hook gets a `Player`, not the resource. The crate reads the three methods and puts the values into the three fields of the `Player`. `User` has one field, `id: UserId`.

A mod can keep a `Player` after the hook, for example in a `State` value (`ironlark::State`, also in `ironlark::server::prelude`). The fields of a kept `Player` do not change. Each method of a `Player` sends its session number to the engine. After the player goes out of the session, `profile` and `body` give `Gone`.

## `player-by-user-id`

```wit
player-by-user-id: async func(user-id: user-id) -> result<option<session-player>, error>;
```

In the crate: `ironlark::server::session::player_by_user_id(user_id: UserId) -> Result<Option<Player>>`.

- `session-player` is the record `player` of the interface `session` (refer to [session](/reference/session/)).
- The engine reads the list of the players on the host.
- The result is the player who has the account `user-id`. It is none when no player in the session has that account. Thus a player with no account is not found.
- The only error is code 100 (refer to [Errors](#errors)).

## `profile`

```wit
profile: async func(player: session-id) -> result<option<profile-id>, error>;
```

In the crate: `Player::profile(&self) -> Result<Option<ProfileId>>`. The method sends the session number of the `Player`.

- `player` is the session number of the player.
- `profile-id` is a UUID, a 128-bit value.
- The engine does not make a `profile`. For each player in the session, the result is none.
- Errors: code 8 when the player is not in the session. Code 1 when the session did not give the session number. Code 100 for the causes in [Errors](#errors).

## Errors

Each `async` function gives the `error` record of the contract (refer to [types](/reference/types/#error)). In Rust, the method `kind` of the error gives the `ErrorKind`. The three methods of the resource give no error.

| Code | `ErrorKind` | Function | Cause |
|---|---|---|---|
| 1 | `Refused` | `profile` | The session did not give the session number |
| 8 | `Gone` | `profile` | The player is not in the session |
| 100 | `Other` | `player-by-user-id`, `profile` | The engine gave no result in 10 seconds, the result did not come back, or the link between the mod and the engine is closed |

## Example

This server half keeps the name of each player who comes into the session. It also keeps the account of one player in `LEADER`. The next player with an account goes into `LEADER` when `LEADER` is none. It also goes in when the player of `LEADER` is not in the session.

- `hooks!` gives the list of the hooks of the server half.
- `on_join` is the hook that the engine starts when a player comes into the session (refer to [server-api](/reference/server-api/)).
- `state!` declares the values that the mod keeps from one hook to the next.

```rust
// `Context`, `Player`, `UserId` and `session` come from this import.
use ironlark::server::prelude::*;

ironlark::server::hooks!(on_join);

// `ironlark::state!` declares the values that the mod keeps from one hook to the next.
ironlark::state! {
    // The account of the leader of the session.
    static LEADER: Option<UserId> = None;
    // The name of each player who came into the session.
    static NAMES: Vec<String> = Vec::new();
}

async fn on_join(_ctx: Context, player: Player) {
    NAMES.with_borrow_mut(|names| names.push(player.name));
    // A player with no account does not become the leader.
    let Some(user) = player.user else {
        return;
    };
    if let Some(leader) = LEADER.get() {
        // The leader stays when `player_by_user_id` finds a player with the account of the leader.
        if let Ok(Some(_)) = session::player_by_user_id(leader).await {
            return;
        }
    }
    LEADER.set(Some(user.id));
}
```

## Related

- [session](/reference/session/) gives the players in the session, the record `player`, and `body-of`.
- [server-api](/reference/server-api/) gives the hooks that get a player.
- [entity](/reference/entity/) gives `control` and `release`, which give a body to a player and release it.
