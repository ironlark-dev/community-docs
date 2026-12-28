---
kind: reference
area: reference
title: "types"
description: "This page gives each type of the `types` interface of the contract, with its Rust type and the codes of the `error` record."
sidebar:
  order: 27
---

The `types` interface gives the types that the other interfaces of the contract use. It has no function.

The contract is the file [`host.wit`](/host.wit). It gives the functions that a mod can use and the hooks that the engine starts in a mod. The server half of a mod operates on the host, the machine that keeps the session. The client half operates on each machine of the session, the host too.

In Rust, a mod uses the crate `ironlark`. A name such as `ironlark::Entity` comes from the top of the crate. `ironlark::server::prelude` and `ironlark::client::prelude` also give most of these names. A section tells when one of them does not give the name.

The types from `signal-id` to `source-id` are numbers (`u32`) that the session gives to items. An item is a name that a mod declares, an enabled mod, the path of a field, or the bones of a model file. For these numbers:

- A function of the `resolve` interface changes a name into its number (refer to [resolve](/reference/resolve/)). `hook-id` and `rig-spec-id` do not have a function there.
- A number is correct only in the session that gave it.
- A number of one type can be equal to a number of a different type.

## `error`

```wit
record error { code: u32, message: string, data: list<u8> }
```

A function gives this record when the engine does not do the call.

| Field | Value |
|---|---|
| `code` | The type of the error, as a number (refer to the table of codes that follows) |
| `message` | A sentence that tells the cause |
| `data` | For codes `7`, `10` and `11`, a `state-id` as the 4 bytes of a `u32`, with the lowest byte first. For code `11`, it is empty when the state machine is in no state. For all other codes, it is empty. |

In Rust, the type is `ironlark::Error`. Its methods `code()`, `message()` and `data()` give the three fields. `kind()` gives the `ironlark::ErrorKind` of the code. `state::<S>()` reads the `state-id` in `data`. `ironlark::Result<T>` is `Result<T, ironlark::Error>`.

A mod makes this record only as the result of the hook `on-request`. The engine sends only its `message` to the client half, with code `1`. In Rust, this result is an `ironlark::Refusal` (refer to [request](/reference/request/)).

### Error codes

| Code | `ErrorKind` | Meaning |
|---|---|---|
| `0` | `Other` | The crate gives this code, not the engine. The crate cannot change data between Rust and bytes, or a read names no field. Or, a reply does not agree with the Rust types of the mod. |
| `1` | `Refused` | A rule of the engine does not let the call occur. The message gives the rule. |
| `2` | `TooLarge` | A value or a list is larger than its limit, or the table of field paths of the session is full. |
| `3` | `NotDeclared` | The session has no item for the name or the number in the call. |
| `4` | `Overloaded` | The engine did not do the call. A queue is full, or the mod sent all the signals that it can send in this tick. |
| `5` | `Other` | The engine does not give this code. |
| `6` | `NotCarried` | The entity does not have the state machine of the state in the call. |
| `7` | `NoTransition` | The state machine does not let its state change to the state in the call. `data` holds its state. |
| `8` | `Gone` | The item that the call names went out of the session, and it does not come back. This item is an entity, a player, a play of an animation or a model that a mod shows. The entity number `0` also gives this code. |
| `9` | `Unavailable` | The number of a part of a body, while the model that the body shows has no such part. The part can come back. |
| `10` | `AlreadyInState` | The body is in a state that the play of an animation names as its end. `data` holds this state. |
| `11` | `Stale` | The state machine is not in the state from which the mod selected the change. `data` holds its state. |
| `12` | `DecidedByPlayer` | A player controls the entity, and the machine of this player sets this state. |
| `100` | `Other` | The engine cannot do the call, or the world does not accept it. The message gives the cause. |

The crate gives `Other` for each code that it does not know, and `code()` gives the number. `ErrorKind` is `#[non_exhaustive]`. Thus a `match` on it must have a `_` arm.

The causes of code `1`:

- The rule of who can change an entity, or a call that only the gamemode can do.
- On the host, a number of an entity or of a player that the session did not give.
- A call that is not for this half or this machine. Examples: a signal of the other half, and `in-states` on a machine that is not the host.
- `signal-to` with a signal that does not go to the client halves.
- A value in the call that is not correct. Examples: an empty list, lists of different lengths, a state of a different state machine, and an `id` that the engine does not accept.
- A name of a request given to `resolve.signal`, or a name of a signal given to `resolve.request`.
- An animation or a model that the body cannot show, or a play or a model of a different mod.
- A play that waits for its animations, when a different play of the mod replaces it or the control of the body changes.
- `cause-of` with an `event-id` that is not the one of the hook.
- A request that the server half does not do. The server half gives an `error`, stops because of an error, does not operate, or cannot accept the request. Also, the player sent requests too quickly.

The causes of code `3`:

- No enabled mod declares the name, or no enabled mod has the name.
- The session did not give the number.
- A `field-id` of a different component.
- An animation, if the engine could not prepare its file.
- The session gave no `source-id` to the mod.

The causes of code `100`:

- No reply in 10 seconds, the reply did not come back, or the link to the engine is closed.
- The session did not start its count of ticks.
- The world does not accept a write. Examples: a number that is `NaN`, `inf` or `-inf`, a component that the entity does not have, and a value of a different type.
- A path of a part that the model of the body does not have.
- For `audio.play`: an item of `params` that is not correct, or a mod with too many sounds at one time or in a short time.
- A spawn that the engine cannot do.
- For `signal` and `subscribe`: a full name of a signal that is longer than 256 bytes.

## `uuid`

```wit
record uuid { high: u64, low: u64 }
```

A 128-bit value, for example a UUID. `high` holds the high 64 bits, and `low` holds the low 64 bits.

In Rust, the crate has no type for `uuid`. `ironlark::UserId`, `ironlark::ProfileId` and `ironlark::EventId` each hold one. Each of these has `new(value: u128)`. Its `to_string()` gives the usual text of a UUID, `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`.

## `user-id`

```wit
type user-id = uuid;
```

The account of a player on the platform. A player with no account has no `user-id`.

In Rust, the type is `ironlark::UserId`.

Interfaces that use it: `player` and `session` (refer to [player](/reference/player/) and [session](/reference/session/)).

## `profile-id`

```wit
type profile-id = uuid;
```

The value that the function `profile` of the `player` interface gives. The engine gives none for each player.

In Rust, the type is `ironlark::ProfileId`.

Interfaces that use it: `player`.

## `session-id`

```wit
type session-id = u64;
```

The session number: the number that the session gives a player when the player comes into the session.

- The host gives the numbers. It starts at `1`, and each new number is 1 more than the number before it. A new session starts again at `1`.
- A player who goes out of the session and comes back gets a new number.
- A call with the number of a player who went out gives code `8`.
- On the host, a number that the session did not give (`0`, or more than the last number) gives code `1`. On a machine that is not the host, it gives code `8`.

In Rust, the type is `ironlark::SessionId`. `u64::from(id)` gives the number.

Interfaces that use it: `player`, `session`, `signal-to` and `entity` (refer to [signal-to](/reference/signal-to/)).

## `entity`

```wit
type entity = u64;
```

The entity number: the number of one entity (one item in the world) for all of the session.

- The host gives the numbers. It starts at `1`, and each new number is 1 more than the number before it. A new session starts again at `1`.
- An entity has the same number on each machine of the session.
- The number gives no permission. Each call examines again the rule of who can change the entity (refer to [entity](/reference/entity/)).
- The number `0` gives code `8`.
- On the host, the number of an entity that went out of the world gives code `8`. A number that the session did not give gives code `1`.
- On a machine that is not the host, a number of no entity on that machine gives code `1`. This is also correct for an entity that went out of the world.

In Rust, the type is `ironlark::Entity`.

Interfaces that use it: `session`, `entity-reads`, `entity`, `entity-states`, `spatial` and `server-api` (refer to [entity-reads](/reference/entity-reads/), [entity-states](/reference/entity-states/) and [spatial](/reference/spatial/)).

## `signal-id`

```wit
type signal-id = u32;
```

The number of a declared signal. `resolve.signal` gives it.

In Rust, the crate gives no type for this number. The crate finds the number from the message type of the signal.

Interfaces that use it: `resolve`, `signal`, `signal-to`, `server-api` and `client-api` (refer to [signal](/reference/signal/)).

## `request-id`

```wit
type request-id = u32;
```

The number of a declared request. `resolve.request` gives it.

In Rust, the crate gives no type for this number. The crate finds the number from the message type of the request.

Interfaces that use it: `resolve`, `request` and `server-api`.

## `hook-id`

```wit
type hook-id = u32;
```

The number of a hook that a mod declares. The engine gives it to the hook `on-input` of a client half.

In Rust, the type is `ironlark::HookId`. `ironlark::server::prelude` and `ironlark::client::prelude` do not give it.

Interfaces that use it: `client-api` (refer to [client-api](/reference/client-api/)).

## `sound-id`

```wit
type sound-id = u32;
```

The number of a declared sound. `resolve.sound` gives it.

In Rust, the type is `ironlark::SoundId`.

Interfaces that use it: `resolve` and `audio` (refer to [audio](/reference/audio/)).

## `model-id`

```wit
type model-id = u32;
```

The number of a declared model. `resolve.model` and the `content` interface give it.

In Rust, the type is `ironlark::ModelId`.

Interfaces that use it: `resolve`, `content` and `entity` (refer to [content](/reference/content/)).

## `rig-spec-id`

```wit
type rig-spec-id = u32;
```

The number of a `rig-spec`: a `rig-spec` that a mod declares, or the bones of one model file. The `content` interface gives it.

In Rust, the type is `ironlark::RigSpecId`.

Interfaces that use it: `content`.

## `archetype-id`

```wit
type archetype-id = u32;
```

The number of a declared archetype. `resolve.archetype` gives it.

In Rust, the type is `ironlark::ArchetypeId`. `ironlark::client::prelude` does not give it.

Interfaces that use it: `resolve` and `entity`.

## `animation-id`

```wit
type animation-id = u32;
```

The number of a declared animation. `resolve.animation` gives it.

In Rust, the type is `ironlark::AnimationId`. `ironlark::client::prelude` does not give it.

Interfaces that use it: `resolve` and `entity`.

## `state-machine-id`

```wit
type state-machine-id = u32;
```

The number of a declared state machine. `resolve.state-machine` gives it.

In Rust, the type is `ironlark::StateMachineId`. `ironlark::client::prelude` does not give it.

Interfaces that use it: `resolve`, `entity` and `entity-states`.

## `state-id`

```wit
type state-id = u32;
```

The number of one state of a declared state machine. Each state of each state machine has a different number. `resolve.state` gives it from a `state-machine-id` and the name of the state.

In Rust, the type is `ironlark::StateId`. `ironlark::client::prelude` does not give it.

Interfaces that use it: `resolve`, `entity` and `entity-states`.

## `component-id`

```wit
type component-id = u32;
```

The number of a component: a group of fields of an entity (refer to [Engine components](/reference/components/)). `resolve.component` gives it.

In Rust, the type is `ironlark::ComponentId`.

Interfaces that use it: `resolve`, `entity-reads`, `entity` and `entity-states`.

## `field-id`

```wit
type field-id = u32;
```

The number of one path of a field in one component. `resolve.field` gives it from a `component-id` and the path.

In Rust, the type is `ironlark::FieldId`.

Interfaces that use it: `resolve`, `entity-reads` and `entity-states`.

## `source-id`

```wit
type source-id = u32;
```

The number of an enabled mod. `resolve.source` gives it from the name of a mod. `resolve.own-source` gives the number of the mod that uses the function.

In Rust, the type is `ironlark::SourceId`.

Interfaces that use it: `resolve`, `content`, `entity`, `server-api` and `client-api` (refer to [server-api](/reference/server-api/)).

## `event-id`

```wit
type event-id = uuid;
```

The number of one `event`. An `event` is one item that starts hooks, for example a tick or a signal. The engine makes the number one time, where the `event` starts, as a UUID of version 7. All the mods that get one `event` get the same number.

- When a signal goes to a different machine, its `event` keeps its number.
- For a request, the host makes a new number for the `event` of `on-request`.

In Rust, the type is `ironlark::EventId`.

Interfaces that use it: `event` (refer to [event](/reference/event/)).

## `cause`

```wit
variant cause {
  engine,
  player(session-id),
  mod(source-id),
  operator,
  platform,
}
```

Who caused an `event`. The function `cause-of` of the `event` interface gives it. It gives none for an input on a client half.

| In the contract | Meaning |
|---|---|
| `engine` | The engine, for example a tick |
| `player(session-id)` | A player. Examples: the player comes into the session, the player sends a request, or the body of the player touches an entity. |
| `mod(source-id)` | A mod. Examples: a signal from the mod, or a change of control that the mod makes. |
| `operator` | The engine gives no `event` with this cause. |
| `platform` | The engine gives no `event` with this cause. |

In Rust, the type is `ironlark::Cause`, with `Engine`, `Player(SessionId)`, `Mod(SourceId)`, `Operator` and `Platform`. `Context::cause()` gives a `Result<Option<Cause>>`.

## `context`

```wit
record context {
  id: event-id,
  raised-at: u64,
  now: u64,
}
```

Each hook but `init` gets this record first.

| Field | Value |
|---|---|
| `id` | The `event-id` of the `event` |
| `raised-at` | The tick of the `event` |
| `now` | The tick when the hook operates. It is more than `raised-at` when the `event` waits in a queue. |

A tick is one step of the time of the world, 64 in each second. Each machine counts the ticks of that machine.

In Rust, the type is `ironlark::Context`, with the fields `id: EventId`, `raised_at: Tick` and `now: Tick`. `ctx.now - ctx.raised_at` gives the number of ticks as a `u64`.

Interfaces that use it: `server-api` and `client-api`.

## `vec3`

```wit
record vec3 { x: f32, y: f32, z: f32 }
```

A point or a direction in the world. A value of `1.0` is 1 m. `y` is vertical, and a larger `y` is higher. `x` and `z` are horizontal.

In Rust, the type is `ironlark::Vec3`. `Vec3::new(x, y, z)` is a `const` function.

Interfaces that use it: `entity`, `spatial`, `map-api` and `server-api` (refer to [map-api](/reference/map-api/)).

## `quat`

```wit
record quat { x: f32, y: f32, z: f32, w: f32 }
```

A turn in the world. For a turn of `angle_rad` around a direction `(dx, dy, dz)` with a length of 1, the four fields are these values:

| Field | Value |
|---|---|
| `x` | `dx * sin(angle_rad / 2)` |
| `y` | `dy * sin(angle_rad / 2)` |
| `z` | `dz * sin(angle_rad / 2)` |
| `w` | `cos(angle_rad / 2)` |

No turn is `x = 0`, `y = 0`, `z = 0`, `w = 1`. Give a value with a length of 1. The engine does not examine the length.

- For an entity with a rigid body that moves (`RigidBody::Dynamic` or `RigidBody::Kinematic`, with no `Sleeping` component), the engine changes the length to approximately 1 at each tick.
- For all other entities, the engine keeps the value.

In Rust, the type is `ironlark::Quat`. `Quat::IDENTITY` is no turn.

Interfaces that use it: `spatial`.

## `rgba`

```wit
record rgba { r: f32, g: f32, b: f32, a: f32 }
```

A color in the sRGB color space. `r`, `g` and `b` are the `red`, `green` and `blue` values, and `a` is the `alpha` value. For each field, `1.0` is the full value. The engine does not limit the range.

In Rust, the type is `ironlark::Rgba`.

## `physics-object`

```wit
variant physics-object {
  player(player-body),
  entity(entity),
  map-geometry,
}
```

An item that the functions `raycast` and `intersections` of the `spatial` interface find. The hook `on-contact` of a server half also gets one.

| In the contract | Meaning |
|---|---|
| `player(player-body)` | An entity that a player controls, with the player |
| `entity(entity)` | All other entities |
| `map-geometry` | The map. It is not an entity. |

In Rust, the type is `ironlark::PhysicsObject`, with `Player { player: SessionId, body: Entity }`, `Entity(Entity)` and `MapGeometry`. It is `#[non_exhaustive]`. Thus a `match` on it must have a `_` arm. `ironlark::client::prelude` does not give it.

## `player-body`

```wit
record player-body { player: session-id, body: entity }
```

A player and the entity that the player controls.

In Rust, the crate has no type for `player-body`. `PhysicsObject::Player` has its two fields.

## `field-value`

```wit
variant field-value {
  number(f32),
  boolean(bool),
  text(string),
  vec3(vec3),
  quat(quat),
  rgba(rgba),
}
```

A value of a field of a component, or a value that a mod gives with a sound. Each field of a component accepts values of one of these types (refer to [Engine components](/reference/components/)).

In Rust, the type is `ironlark::server::Value`, with `Number(f32)`, `Boolean(bool)`, `Text(String)`, `Vec3(Vec3)`, `Quat(Quat)` and `Rgba(Rgba)`. It is `#[non_exhaustive]`. `ironlark::server::prelude` and `ironlark::client::prelude` give it as `Value`.

Interfaces that use it: `entity-reads`, `entity-states` and `audio`.
