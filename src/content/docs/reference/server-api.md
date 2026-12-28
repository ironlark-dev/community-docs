---
kind: reference
area: reference
title: "server-api"
description: "The engine starts these hooks in the server half of a mod."
sidebar:
  order: 41
---

The `server-api` interface gives the hooks of the server half of a mod (the part of the mod that operates on the host of the session). A hook is a function of the mod that the engine starts when something occurs.

It is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `server-mod` exports it. The client half of a mod (the part that operates on each machine of the session, the host too) exports a different interface (refer to [client-api](/reference/client-api/)).

The engine loads the server halves only on the host of the session. The host is the machine that operates the session for all the players. Thus each hook on this page operates on the host.

## Hook names in Rust

In the Rust crate `ironlark`, the macro `ironlark::server::hooks!` gives the list of the hook functions of the half. The macro writes the names into the section `ironlark-hooks` of the `.wasm` file of the half. The engine reads this section when it loads the half.

- The engine starts `init`, `on-request` and `on-signal` with no name in the list. It starts a different hook only when the list has its name.
- The engine does not load a half that has no `ironlark-hooks` section.
- When the list has `on_join` or `on_leave`, the engine starts the two hooks. The crate gives an empty function for the hook that the list does not name.
- The list does not name `on-request` and `on-signal`. The functions `RequestSpec::respond` and `SignalSpec::observe` set the function for one request or one signal.
- The list cannot name the hooks that the engine does not start. The crate gives them.
- A name in the list that is not a hook of a server half is a compile error.

## Hooks

| In the contract | In the Rust crate `ironlark` | The engine starts it when |
|---|---|---|
| `init` | `init` | it loads the half |
| `on-join` | `on_join` | a player comes into the session |
| `on-leave` | `on_leave` | a player goes out of the session |
| `on-tick` | `on_tick` | a tick starts, 64 times each second |
| `on-interact` | `on_interact` | a player uses an entity of this mod |
| `on-contact` | `on_contact` | a touch on an entity of this mod starts or stops |
| `on-request` | `RequestSpec::respond` | a client half sends a request of this mod |
| `on-signal` | `SignalSpec::observe` | a signal comes that this half has a subscription to |
| `on-control-changed` | `on_control_changed` | the body that a player controls changes |
| 11 hooks with the result `verdict` | none | the engine does not start them (refer to [Hooks that the engine does not start](#hooks-that-the-engine-does-not-start)) |

## Rules for all hooks

- Each hook but `init` gets the record `context` first (refer to [types](/reference/types/#context)). The record has three fields:
  - `id` is an `event-id`. The functions of the [event](/reference/event/) interface use it.
  - `raised-at` is the tick when the cause of the hook occurred.
  - `now` is the tick when the hook starts.
- In Rust, the record is `Context`, with the fields `id`, `raised_at` and `now`, and the method `cause`.
- The hooks of one half operate one at a time. The next hook starts when the hook before it stops.
- `borrow<player>` gives the resource `player` only for the time of the hook (refer to [player](/reference/player/)). The Rust `Player` keeps a copy of the player, and the copy stays correct after the hook, while the player is in the session.
- An error in a hook stops the instance of the half (refer to [When mod code runs](/modding/lifecycle/#when-an-error-occurs-in-the-code-of-a-mod)).
- After the first error in a hook that is not `init`, the engine loads a new instance of the half one time. It starts its `init`. The engine starts `on-request` and `on-signal` of the new instance. It does not start `on-tick`, `on-join`, `on-leave`, `on-interact`, `on-contact` and `on-control-changed` of the new instance.
- After the second error, or after an error at a limit of memory, tables or instances, the half is out of the session.

## `init`

| In the contract | In the Rust crate |
|---|---|
| `init: async func()` | `async fn init()` |

- **Inputs**: none.
- **Result**: none.
- **Start**: one time, when the engine loads the half, before all the other hooks of the half. After an error in `init`, the half is out of the session.
- **Machine**: the host of the session.

Usually, a half uses `RequestSpec::respond` and `SignalSpec::observe` in `init`. A half can also use them at a different time.

## `on-join`

| In the contract | In the Rust crate |
|---|---|
| `on-join: async func(ctx: context, player: borrow<player>, arrival: arrival)` | `async fn on_join(ctx: Context, player: Player)` |

```wit
variant arrival { fresh, migrated(list<u8>) }
```

| Input | Value |
|---|---|
| `player` | The player who came in |
| `arrival` | Always `fresh`. The crate does not give it to the Rust function |

- **Result**: none.
- **Start**: the host lets a player into the session. The engine also starts it one time for the player at the host machine, if there is one. The engine keeps these starts in a queue until all the server halves of the session are loaded. The engine does not start `on-join` of a new instance that it loads after an error (refer to [Rules for all hooks](#rules-for-all-hooks)).
- **Machine**: the host of the session.

## `on-leave`

| In the contract | In the Rust crate |
|---|---|
| `on-leave: async func(ctx: context, player: borrow<player>, reason: leave-reason)` | `async fn on_leave(ctx: Context, player: Player, reason: LeaveReason)` |

```wit
variant leave-reason { quit, kicked, timeout }
```

| Input | Value |
|---|---|
| `player` | The player who went out |
| `reason` | Always `quit`. The host gets only the information that the connection stopped |

- **Result**: none.
- **Start**: the connection of a player to the host stops. For this hook, `cause-of` gives `engine` (refer to [event](/reference/event/#cause-of)). When the player controls a body, `on-control-changed` with no `current` comes before `on-leave`.
- **Machine**: the host of the session.

## `on-tick`

| In the contract | In the Rust crate |
|---|---|
| `on-tick: async func(ctx: context, dt: f32)` | `async fn on_tick(ctx: Context, dt: f32)` |

| Input | Value |
|---|---|
| `dt` | The time of one tick in seconds, 1/64 |

- **Result**: none.
- **Start**: one time for each tick, 64 ticks each second. `ctx.raised-at` is the number of the tick. When a tick is in the queue of the half and a new tick starts, the new tick replaces the tick in the queue. The `dt` of the replaced tick is not added to the next `dt`.
- **Machine**: the host of the session.

## `on-interact`

| In the contract | In the Rust crate |
|---|---|
| `on-interact: async func(ctx: context, player: borrow<player>, target: entity, hit-point: vec3, distance: f32)` | `async fn on_interact(ctx: Context, player: Player, entity: Entity, hit_point: Vec3, distance: f32)` |

| Input | Value |
|---|---|
| `player` | The player who used the entity |
| `target` (`entity` in Rust) | The entity that the player used |
| `hit-point` | The point on the entity that the player pointed at |
| `distance` | The distance from the body of the player to `hit-point`, 3 m or less |

- **Result**: none.
- **Start**: a player uses an entity of an archetype with `interact = true` (refer to [Let players use entities](/modding/world/interaction/)). Only the mod that declares the archetype gets the hook.
- **Machine**: the host of the session.

The mod can change the body of that player for 128 ticks (approximately 2 seconds). The time starts when the host accepts the use (refer to [Who can change entities](/modding/world/ownership/#the-acts-of-a-player-that-give-a-time)). If the entity is not in the world when the hook uses it, the function gets the error code 8.

## `on-contact`

| In the contract | In the Rust crate |
|---|---|
| `on-contact: async func(ctx: context, target: entity, other: physics-object, point: vec3, edge: contact-edge)` | `async fn on_contact(ctx: Context, entity: Entity, other: PhysicsObject, point: Vec3, edge: ContactEdge)` |

```wit
enum contact-edge { started, ended }
```

| Input | Value |
|---|---|
| `target` (`entity` in Rust) | The entity of this mod that has the touch |
| `other` | The item that touches it: a body that a player controls, a different entity, or the map (refer to [types](/reference/types/#physics-object)) |
| `point` | For `started`, the deepest point of the touch. For `ended`, the position of `other`. When `other` has no position, the position of the entity |
| `edge` | `started` or `ended` |

- **Result**: none.
- **Start**: a touch starts or stops on an entity of an archetype with `contact = true` (refer to [React when entities touch](/modding/world/contact/)). Only the mod that declares the archetype gets the hook, also when the spawn of the entity came from a different mod. The hook comes one time at the start and one time at the end of each touch, not for each frame.
- **Machine**: the host of the session.

When the entity of this mod is not in the world at the end of the touch, no `ended` comes.

## `on-request`

| In the contract | In the Rust crate |
|---|---|
| `on-request: async func(ctx: context, player: borrow<player>, request: request-id, payload: list<u8>) -> result<list<u8>, error>` | `R::respond(handler)`, with `async fn handler(ctx: Context, caller: Player, ask: R) -> Result<R::Response, Refusal>` |

`R` is the type of one request, from the schema of the mod (refer to [Send requests to server code](/modding/messaging/requests/)). The author gives `handler` and its inputs their names.

| Input | Value |
|---|---|
| `player` (`caller` in Rust) | The player of the client half that sent the request |
| `request` | A request that this mod declares |
| `payload` (`ask` in Rust) | The data of the request, 65536 bytes or less. From a machine that is not the host, the engine sends the data, the full request name and some more bytes together. Together they must be 65536 bytes or less. The engine does not send a larger request, and no error comes (refer to [request](/reference/request/)) |

- **Result**: data for the client half, or an `error`. The data or the `error` goes back to the client half that sent the request, as the result of its `request` function (refer to [request](/reference/request/)). In Rust, the crate gives a refusal also when the data is not an `R`, and when no function is set for the request.
- **Start**: the client half of a player sends a request that this mod declares. When a player sends too many requests in a short time, the engine does not start the hook for them. `ctx.raised-at` comes from the tick of the last input of that player. It can be before `ctx.now`.
- **Machine**: the host of the session.

## `on-signal`

| In the contract | In the Rust crate |
|---|---|
| `on-signal: async func(ctx: context, signal: signal-id, source: source-id, payload: list<u8>)` | `S::observe(handler)`, with `async fn handler(ctx: Context, from: SourceId, fact: S)` |

`S` is the type of one signal, from the schema of a mod (refer to [Send and get signals](/modding/messaging/signals/)). The author gives `handler` and its inputs their names.

| Input | Value |
|---|---|
| `signal` | The signal |
| `source` (`from` in Rust) | The mod that sent the signal. The engine sets it, and a mod cannot change it. Compare it with the result of `resolve.source` (refer to [resolve](/reference/resolve/#source)) |
| `payload` (`fact` in Rust) | The data of the signal, 65536 bytes or less |

- **Result**: none. In Rust, when the data is not an `S`, the crate does not start the function. It writes a message with the level `warn` in the log.
- **Start**: a mod on the host sends a signal (refer to [signal](/reference/signal/)), and this half has a subscription to it. The mod that sent the signal also gets it, if it has a subscription. Only server halves send the signals that come to this hook. A signal from a client half does not come to a server half.
- **Machine**: the host of the session.

## `on-control-changed`

| In the contract | In the Rust crate |
|---|---|
| `on-control-changed: async func(ctx: context, player: borrow<player>, previous: option<entity>, current: option<entity>)` | `async fn on_control_changed(ctx: Context, player: Player, previous: Option<Entity>, current: Option<Entity>)` |

| Input | Value |
|---|---|
| `player` | The player with the change of control |
| `previous` | The entity that the player controlled before the change, or none |
| `current` | The entity that the player controls after the change, or none |

- **Result**: none. The change occurred before the hook starts, and the hook cannot stop it.
- **Start**: the body that a player controls changes. The engine starts the hook in each server half that names `on_control_changed` in its list.
- **Machine**: the host of the session.

| Change | `previous` | `current` |
|---|---|---|
| The player gets control, and did not control an entity before | none | the new entity |
| The player goes from one entity to a different entity | the previous entity | the new entity |
| The control of the player stops | the previous entity | none |
| A different player gets the body of this player | the previous entity | none |

When a mod gives a player control of the entity that the player controls at that time, no change occurs. No hook comes.

The cause of the change comes from `cause-of` on `ctx.id` (refer to [event](/reference/event/#cause-of)):

| Cause | The change came from |
|---|---|
| `mod` | the [`control`](/reference/entity/#control), [`release`](/reference/entity/#release) or [`despawn`](/reference/entity/#despawn) function of that mod |
| `engine` | the default body of the host (refer to [spawn](/reference/spawn/)), a player who went out, or the entities of a mod that stopped |

## Hooks that the engine does not start

The contract has these hooks, but the engine does not start them. The Rust crate gives each of them, with the result `allow`. A Rust half cannot name them in `hooks!`.

```wit
variant verdict { allow, deny, mutate(list<u8>) }
```

Each of them is `async func(ctx: context) -> verdict`:

- `on-body-spawned`
- `on-body-despawned`
- `on-entity-spawned`
- `on-entity-despawned`
- `on-component-changed`
- `on-map-loaded`
- `on-map-unloaded`
- `on-session-started`
- `on-session-ended`
- `on-profile-swapped`
- `body-spawn-requested`

## Example

A mod has a container that players can use. Its server half writes a message in the log when a player comes in, goes out, or uses the container.

- `hooks!` gives the list of the hooks of the server half.
- `log::info!` comes from the crate `log`. The `Cargo.toml` file of the half has it as a dependency.

```rust
// `Context`, `Player`, `LeaveReason`, `Entity` and `Vec3` come from this import.
use ironlark::server::prelude::*;

ironlark::server::hooks!(on_join, on_leave, on_interact);

async fn on_join(ctx: Context, player: Player) {
    log::info!("{player} came in on tick {}", ctx.raised_at);
}

async fn on_leave(_ctx: Context, player: Player, reason: LeaveReason) {
    log::info!("{player} went out: {reason:?}");
}

async fn on_interact(_ctx: Context, player: Player, _entity: Entity, _hit_point: Vec3, distance: f32) {
    log::info!("{player} used the container from a distance of {distance}");
}
```

## Related

- [client-api](/reference/client-api/) gives the hooks of the client half.
- [When mod code runs](/modding/lifecycle/) tells when a mod loads, stops and loads again.
- [player](/reference/player/) gives the functions of the `player` resource.
- [event](/reference/event/) tells the cause of a hook.
