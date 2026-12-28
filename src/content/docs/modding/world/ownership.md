---
title: "Who can change entities"
description: "This page tells which mod can change, remove or control an entity, and which refusal a mod gets."
kind: explanation
area: modding
sidebar:
  order: 3
---

The engine examines each call with which the server half of a mod changes, removes or controls an entity. If this rule does not let the mod do it, the engine gives a refusal. The server half is the part of a mod that operates on the host of the session.

Words of this page:

- An entity is an item in the world of a session, with one number. A spawn adds an entity. The engine records the mod that added it, and no call changes that record. An archetype is a type of entity that a mod declares in `mod.toml`.
- A body is an entity that the engine moves on the ground, or that a player controls (refer to [entity](/reference/entity/)). An instance of an archetype with a `shape` and no `ground` is a body only while a player controls it.
- A write is a call of `set-component`, `show-model`, `play-animation`, `enter-state` or `set-facing` of the interface `entity`, or of `enter-state-of-each` of the interface `entity-states`. `enter-state-of-each` examines the rule for each entity of its list, and gives a result for each entity. `control` of an entity that is not a body also examines the rule.
- An act is a use, a touch or a key input of a player. An act gives a mod a time to write the body of that player.

A part of an entity has the rule of its entity. A read examines only that the entity is in the world. Thus each mod can read each entity (refer to the table in [entity](/reference/entity/#the-rule-of-who-can-change-an-entity)).

## The refusals of a write

Each refusal of this rule has the code 1. In Rust, `error.kind()` gives `ErrorKind::Refused`, and `error.message()` gives the message. In the messages, `<function>` is the name of the function, and `<number>` is the entity number of the call. `<mod>` is the mod that writes, and `<owner>` is the mod that added the entity. `<player>` is `'<user-id>'`, or `player <session-id>` when the engine does not know the `user-id`. `<ticks>` is a count with its word, for example `1 tick` or `40 ticks`.

In the column "Added by", "The mod" is the mod that starts the function. "Not the mod" is a different mod or the engine.

| Added by | A body | The condition | Result |
|---|---|---|---|
| The mod | Yes or no | None | The engine does the write |
| A different mod | No, or yes and no player controls it | The mod declares its archetype | The engine does the write |
| A different mod | No | A `write` row of `[grants]` names the mod, and names the mod that added the entity or all mods | The engine does the write. A write that adds a component to the entity gets the code 100. |
| A different mod | No | None of the two conditions above | `<function> refused on entity <number>: it is owned by '<owner>'; a mod reaches what it spawned or an instance of an archetype it declares<end>, and anything else needs a [grants] row naming it` |
| The engine | No | None | `<function> refused on entity <number>: it belongs to the host, which owns map content and its own bodies; a mod acts on what it spawned` |
| Not the mod | Yes, and no player controls it | The mod does not declare its archetype | `<function> refused: entity <number> is a body nobody controls, and '<mod>' neither spawned it nor declares its archetype. Spawn it, or raise a signal the mod that did listens to.` |
| Not the mod | Yes, and a player controls it | An act of that player gives the mod a time, and the time did not stop | The engine does the write |
| Not the mod | Yes, and a player controls it | The function is `set-component` of `label`, and the mod is the first mod of the session that declares `body-permissions = ["label"]` | The engine does the write |
| Not the mod | Yes, and a player controls it | No act of that player gives the mod a time | `<function> refused: '<mod>' has no reach on entity <number>, the body of <player>: that player has not pressed a key of this mod, used or touched its entities shortly before. A key press reaches only the presser's own body, shortly after the press; another player's body is written by the mod that spawned it: raise a signal that mod listens to.` |
| Not the mod | Yes, and a player controls it | The time from a use stopped | `<function> refused: the reach '<mod>' had on entity <number>, the body of <player>, from their use of its entity ended <ticks> ago. Act on the body soon after the use, and read anything slow beforehand, for example when the player joins.` |
| Not the mod | Yes, and a player controls it | The mod did not get the touch in its hook `on_contact` | `<function> refused: the contact of <player> with '<mod>' gives reach on entity <number> only once this mod handles it, and this mod has not handled it yet. Write the body in the contact's handler.` |
| Not the mod | Yes, and a player controls it | The time from a touch stopped | `<function> refused: the contact of <player> with '<mod>' gave reach on entity <number> for 16 ticks after this mod first handled it, and this write came <ticks> after. Write the body early in the contact's handler, before other calls.` |
| Not the mod | Yes, and a player controls it | The time from a key input stopped | `<function> refused: the reach '<mod>' had on entity <number>, the body of <player>, from their key press ended <ticks> ago. Act on the body soon after the press, and read anything slow beforehand, for example when the player joins.` |
| Not the mod | Yes, and a player controls it | The request came after the time that its key input gives | `<function> refused: the request <player> sent '<mod>' arrived <ticks> after their key press, too late to give reach on entity <number>. The request was late, not this handler: this mod was busy, or its client half sent the request long after the press. Send the request from the press's hook or while the key is held, and keep this mod's handlers short.` |
| Not the mod | Yes, and a player controls it | The request had no key input | `<function> refused: the request <player> sent '<mod>' carried no key press of theirs, because its client half had received none, so it gave no reach on entity <number>. Send it from a half whose own hook the player pressed.` |
| Not the mod | Yes, and a player controls it | Only a time from a key input did not stop, and the function is `set-component` of `transform` | `<function> refused: a key press gives '<mod>' reach on entity <number> to play animations and show models, not to move the body. Moving a player's body from a key press waits for position as a protected place; until then raise a signal the body's spawner listens to.` |
| Not the mod | Yes, and a player controls it | Only a time from a key input did not stop, and the function is `set-component` of a different component, or `enter-state-of-each` | `<function> refused: a key press gives '<mod>' reach on entity <number> to play animations and show models; a tint or a label from a key press waits for those places and their protection. Raise a signal the body's spawner listens to.` |
| Not the mod | Yes, and a player controls it | Only a time from a key input did not stop, and the function is `enter-state` | `<function> refused: a key press gives '<mod>' reach on entity <number> to play animations and show models, not to change machine states; a machine's state on a player's body from a key press waits for that place and its protection. Raise a signal the body's spawner listens to.` |
| Not the mod | Yes, and a player controls it | The function is `set-facing` | `<function> refused: entity <number> is the body of <player>, which this mod did not spawn, and no act of that player lets another mod <function> it. Only the mod that spawned the body may.` |
| Not the mod | Yes | The host stopped the access of the mod to these bodies | `<function> refused: the operator disabled reach on bodies spawned by other mods for '<mod>' (disabled-reach in its [mods] table), so it may not write entity <number>, <body>. Spawn the body, or ask the operator.` |

Parts of the messages:

- `<end>` is `, or a player's body shortly after that player pressed a key of it, used or touched its entities` for `show-model` and `play-animation`. It is `, or a player's body shortly after that player used or touched its entities` for `set-component`, `enter-state` and `enter-state-of-each`. For `set-facing` and `control`, it is empty.
- `<body>` is `the body of <player>`, or `a body nobody controls`.
- For `set-component` of `label`, the messages for no act, for a time that stopped, for a touch and for a request add this sentence: ` A mod whose [mod] body-permissions names 'label' may write that row on any player's body.`
- For `play-animation`, the message for a time from a key input that stopped can add a sentence. It adds it when one of the animations is in the `state-animations` of the body: ` Walking and running come from how the body moves and are never played; a pose meant to last is played once, with a loop or a stay.`

The mod that added the entity comes before each other condition. The last row comes next, on a body. For a body that a player controls, the message is about one act. A key input with a time that did not stop comes first. Then a touch that the mod did not get. Then the last time that stopped.

## The acts of a player that give a time

An act gives a time on the body that the player controls. A tick is one step of the time of the world, 64 in each second. The client half is the part of a mod that operates on the machine of each player.

| Act | The mod that gets the time | Time | Functions |
|---|---|---|---|
| The player uses an entity (refer to [Let players use entities](/modding/world/interaction/)) | The mod that declares its archetype with `interact = true` | 128 ticks (approximately 2 seconds) from the tick when the host accepts the use. The mod gets this time also when the use does not get to its hook `on_interact`. | `set-component`, `enter-state`, `enter-state-of-each`, `play-animation`, `show-model` |
| The body of the player touches an entity (refer to [React when entities touch](/modding/world/contact/)) | The mod that declares its archetype with `contact = true` | 16 ticks (approximately 0.25 seconds) from the tick when the engine gives the touch to `on_contact` of the mod | `set-component`, `enter-state`, `enter-state-of-each`, `play-animation`, `show-model` |
| The client half of the mod sends a request after a key input of the player (refer to [Send requests to server code](/modding/messaging/requests/)) | The mod that declares the request | 128 ticks (approximately 2 seconds) from the last key input that a hook of that client half got. While the player holds a key of that client half, the time starts when the request goes. | `play-animation`, `show-model` |

- The engine examines the time at each write. A body number that a mod keeps gives no time.
- A new act can make a time longer. It does not make a time shorter.
- All times on a body stop when the player stops the control of that body.

## The label on the body of each player

With this declaration in `mod.toml`, a mod can write the component `label` with `set-component` on each body that a player controls, with no act. The host can stop this (refer to [The configuration of the host](#the-configuration-of-the-host)).

```toml
[mod]
version = "0.1.0"
body-permissions = ["label"]
```

`label` is the only component that `body-permissions` accepts. In one session, only the first mod that declares it in the load sequence gets it (refer to [Set mods in server.toml](/server/enabled-mods/)). For each other mod, the host writes this message at the level `warn` when the session starts:

```text
decoration: '<mod>' also declares 'label', which '<first mod>' already holds; the earlier of the two in the enabled order decorates
```

[Show text above players](/modding/presentation/body-decoration/) gives a full mod that writes a label.

## The removal of an entity

These mods can remove an entity with `despawn`:

- The mod that added it.
- A mod that a `remove` row of `[grants]` names, for the entities of the mod that the row names, or of all mods.
- The gamemode, for the entities of all mods (refer to [What a gamemode does](/modding/gamemodes/)).

No mod can remove a body that it did not add, an entity that the engine made, or a part of an entity. The refusals of a `despawn` that are not in the table above:

```text
<function> refused on entity <number>: '<owner>' spawned it; only its spawner, or a mod a [grants] row lets remove it, may <function> it
<function> refused on entity <number>: it is a player's body, and no grant reaches one; only the mod that spawned it may <function> it
```

The second message is for each body that a mod added.

## The configuration of the host

A `[grants]` row of the host lets a mod write or remove the entities that a different mod added. A row does not apply to a body, to a part of a body, or to an entity that the engine made. A `write` row also lets the gamemode use `control` on those entities. No row lets a different mod use `control` (refer to [Give mods more rights](/server/grants/)).

`disabled-reach = ["bodies-spawned-by-others"]` in the table of one mod in `[mods]` stops each write of that mod on the bodies that it did not add (refer to [Disable parts of a mod](/server/mod-settings/)). Then the acts of the players, `body-permissions` and its archetypes give it no write on those bodies. The mod can read those bodies. If the mod is the gamemode, it can control and release them.

## A complete example of a refusal

In the mod `mirren:titles`, a player uses a panel. The server half writes the label `visitor` on the body of that player. Then, 192 ticks after the use, it writes the label `old visitor` on the same body.

`ironlark-cli mod create mirren:titles --realms server` makes the folder of the mod with its Rust files (refer to [Make your first mod](/modding/first-mod/)). The files that follow replace files of the tool. Then `ironlark-cli mod build` makes `titles_server.wasm` in the folder of `mod.toml`.

`mod.toml`. `interact = true` sends each use of a panel to `on_interact` of this mod:

```toml
[mod]
version = "0.1.0"

[[declares.archetype]]
id = "title-panel"
shape = { kind = "box", size = [1.0, 1.0, 0.1] }
interact = true
```

`server/Cargo.toml`, as the tool makes it. The `Cargo.toml` of the mod folder gives `ironlark = "0.3"` and `log = "0.4"`:

```toml
[package]
name = "titles-server"
version.workspace = true
edition.workspace = true
rust-version.workspace = true

[lib]
crate-type = ["cdylib"]

[dependencies]
ironlark = { workspace = true }
log = { workspace = true }

[lints]
workspace = true
```

`server/src/lib.rs`:

```rust
// `Context`, `Entity`, `ErrorKind`, `Player`, `SpawnPoint`, `Tick` and `Vec3` come from the prelude.
use ironlark::server::prelude::*;

// The macro reads `../mod.toml` and makes `protocol::archetype::TitlePanel`.
mod protocol {
    ironlark::declares!();
}

// The number of ticks from the use to the second write.
const LATER: u64 = 192;

// Values that the server half keeps from one hook to the next hook.
ironlark::state! {
    static BODY: Option<Entity> = None;
    static USED_AT: Option<Tick> = None;
}

ironlark::server::hooks!(init, on_tick, on_interact);

// The server half puts one panel in the world when it starts.
async fn init() {
    let at = SpawnPoint {
        position: Vec3::new(0.0, 0.5, 4.0),
        yaw: 0.0,
    };
    if let Err(e) = Entity::spawn(protocol::archetype::TitlePanel, at).await {
        log::error!("no panel: {e}");
    }
}

// A player uses the panel. The first write is in the time that the use gives.
async fn on_interact(ctx: Context, player: Player, _panel: Entity, _hit_point: Vec3, _distance: f32) {
    let body = match player.body().await {
        Ok(Some(body)) => body,
        Ok(None) => return,
        Err(e) => {
            log::warn!("no body: {e}");
            return;
        }
    };
    if let Err(e) = body.set_label("visitor").await {
        log::warn!("no label: {e}");
        return;
    }
    BODY.set(Some(body));
    USED_AT.set(Some(ctx.now));
}

// The second write is after the time that the use gives.
async fn on_tick(ctx: Context, _dt: f32) {
    let Some(used_at) = USED_AT.get() else {
        return;
    };
    if ctx.now - used_at < LATER {
        return;
    }
    let Some(body) = BODY.get() else {
        return;
    };
    BODY.set(None);
    USED_AT.set(None);
    match body.set_label("old visitor").await {
        Ok(()) => log::info!("the label changed"),
        Err(e) if e.kind() == ErrorKind::Refused => log::info!("{}", e.message()),
        Err(e) => log::warn!("{e}"),
    }
}
```

- The engine does the first write if it comes in the time that the use gives (refer to [The acts of a player that give a time](#the-acts-of-a-player-that-give-a-time)).
- The second write comes after that time. The engine gives the refusal for a time from a use that stopped (refer to [The refusals of a write](#the-refusals-of-a-write)). This is correct if the player did not use a panel again and controls the same body. The message ends with the sentence about `body-permissions`.
- With `body-permissions = ["label"]` in `[mod]`, the engine also does the second write. This is correct if the mod is the first mod of the session with this declaration, and the host did not stop it.
- In Rust, `{e}` of a refusal writes `host refused (code 1): <message>`.
