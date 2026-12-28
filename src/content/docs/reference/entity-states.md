---
kind: reference
area: reference
title: "entity-states"
description: "A mod finds the entities in given states, reads the state of one entity and moves many entities to different states."
sidebar:
  order: 14
---

The `entity-states` interface lets a mod read and change the states of the state machines of entities. One call can read or move many entities.

A state machine is a set of states that a mod declares. It has a start state and the permitted changes from one state to a different state. A state is one name in that set, for example `closed` or `open` of a container. An archetype (a type of entity) names its state machines. Each entity of that archetype has an instance of each machine, and that instance is in one state at a time (refer to [`[[declares.state-machine]]`](/modding/mod/manifest/#declaresstate-machine)).

A machine with `inside` operates only while a different machine is in one state. At other times, it is in no state.

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). The worlds `server-mod` and `client-mod` import it. Thus the server half of a mod (the part that operates on the host of the session) and the client half (the part that operates on the machine of each player) can use it, with the limits on this page.

## Functions

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `in-states` | `world::entities_in_states(states)` and `world::entities_in_states_of(machine, states)` | The entities that are in one of the given states |
| `row-of` | `entity.state_row::<M>()`, with `M` the `enum` of the machine | The row of one entity, or none |
| `enter-state-of-each` | `world::enter_state_of_each(moves)` | One result for each move |

The three functions are `async`. Thus each Rust call has `.await`. The two `prelude` modules of the crate give `world`.

## Numbers of a state machine

`state-machine-id` and `state-id` are `u32` numbers. Two machines do not have the same `state-id`. The [`resolve`](/reference/resolve/) interface gives them: `state-machine` gives the `state-machine-id` of a name, and `state` gives the `state-id` of a state of that machine. A number is correct only in the session that gave it.

In Rust, the `declares!` macro reads the `mod.toml` file of the mod. For each `[[declares.state-machine]]` block, it makes one `enum` with one value for each state. The `enum` gets its numbers when the mod uses it the first time. For a machine of a different mod, a server half uses `resolve::state_machine` and `resolve::state`.

## Row of an entity

A row gives the state of one entity and the values that the ground step measured on it. The ground step is the part of the engine that moves a body on the ground, on each tick (refer to [Make an entity walk](/modding/world/walking-bodies/)). A tick is one step of the time of the world, 64 in each second.

| In the contract | In the crate | Value |
|---|---|---|
| `tick` | `InStates::first_tick` and `last_tick`. `state_row` does not give it. | The tick of the read |
| `state` | `state` | The `state-id` of the state that the entity is in |
| `entered-tick` | `entered_tick: Tick` | The tick when the entity went into this state |
| `seconds-in-state` | `seconds_in_state: f32` | `tick` minus `entered-tick`, divided by 64 |
| `vertical-speed` | `vertical_speed: f32` | The speed in `m/s` along the up direction of the ground step. It is less than 0 when the body moves down. |
| `horizontal-speed` | `horizontal_speed: f32` | The speed in `m/s` along the ground |
| `travel` | `travel: Travel` | `asked` if the last ground step got a direction to move the body. If not, `not-asked`. |
| `ground` | `ground: Ground` | `on`, `off(f32)` or `unmeasured` |
| `landing` | `landing: Option<Landing>` | The last time when the body touched the ground, or none |
| `values` | `fields` | The values of the fields in `fields` of the call |

- `off(f32)` gives the distance in `m` below the point where the body went off the ground. It is not less than 0. A body that a mod spawns or puts at a position goes off the ground from that position.
- `unmeasured` is for an entity that no ground step moves. It is also for a body that no ground step moved after its spawn, or after a mod put it at a position.
- `landing` has `drop`, the distance in `m` below the point where the body went off the ground. It has `speed`, the speed down in `m/s` at the start of the step when the body touched the ground. It has `tick`, the tick of that step.
- An entity that no ground step moves, for example a container, has the speeds 0, `not-asked`, `unmeasured` and no `landing`.
- On the host, the ground step moves each body, but not an instance of an archetype with no `ground`. On a machine that is not the host, it moves only the body that the player of that machine controls. That body also does not move if it is an instance of an archetype with no `ground`. On that machine, each other entity has the speeds 0, `not-asked`, `unmeasured` and no `landing`.

In the crate, the row is `StateRow`, and `entity` is one more field of it. `Travel`, `Ground` and `Landing` have the same values as in the contract. `Ground::Off` has the field `below_takeoff`.

## Fields in a row

The value `fields` of a call is `option<asked-fields>`, and `asked-fields` is `{ component: component-id, fields: list<field-id> }`. Each row then gets the values of these fields of the component, in the same sequence. A value is the value of the entity. If the entity has no values of that component, it is the value that the component declares.

- The component must be a component that a mod declares. For a component of the engine, use `get-component` of the `entity-reads` interface (refer to [entity](/reference/entity/)).
- `fields` can have a maximum of 64 fields.

In the crate, `.with(component)` on the read adds all the fields of the component. `component` is a component that `declares!` makes. `row.field(field)` then gives one field with its type.

## `in-states`

```wit
in-states: async func(state-machine: state-machine-id, states: list<state-id>, after: option<entity>, fields: option<asked-fields>) -> result<state-rows, error>;
```

| Name | Type | Value |
|---|---|---|
| `state-machine` | `state-machine-id` | The machine |
| `states` | `list<state-id>` | One or more states of that machine, a maximum of 256 |
| `after` | `option<entity>` | None for the first part. Then the last entity of the part before. |
| `fields` | `option<asked-fields>` | None, or the fields that each row gets |

The result is `state-rows`. It has the entities that have the machine and are in one of `states`, with a number more than `after`, the lowest number first. It has a maximum of 256 entities. If it has 256 entities, more can follow: use the last entity as `after` in the next call. Each list in `state-rows` has one item for each entity, in the same position as in `entities`. `values` has the values of the fields of all the rows, row after row.

All mods can read all machines. The rule of who can change an entity (refer to [Who can change entities](/modding/world/ownership/)) does not apply to a read.

| Half | Result |
|---|---|
| Server half | The rows |
| Client half on the host | The rows |
| Client half on a machine that is not the host | Code 1. Only the host keeps the entities by state. Use `row-of`. |

In the crate, `world::entities_in_states([Lid::Open])` reads a machine that the mod declares, with the values of its `enum`. `world::entities_in_states_of(machine, states)` reads a machine of a different mod, with a `StateMachineId` and `StateId` values. The crate reads all the parts and gives `InStates`, with `rows`, `first_tick` and `last_tick`. If there are more than 256 rows, the parts can come from different ticks, and `first_tick` is then not equal to `last_tick`.

### Refusals of `in-states`

| Code | When |
|---|---|
| 1 | `states` is empty |
| 1 | A state in `states` is a state of a different machine |
| 1 | The client half is not on the host |
| 1 | `fields` names a component of the engine |
| 2 | `states` has more than 256 states, or `fields` has more than 64 fields |
| 3 | The session did not give the `state-machine-id`, a `state-id`, the `component-id` or a `field-id` |
| 3 | A `field-id` is a field of a different component |
| 100 | The session did not start its ticks, or the engine gave no reply. The engine stops the wait for a reply after 10 seconds. |

## `row-of`

```wit
row-of: async func(entity: entity, state-machine: state-machine-id, fields: option<asked-fields>) -> result<option<row>, error>;
```

| Name | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity |
| `state-machine` | `state-machine-id` | The machine |
| `fields` | `option<asked-fields>` | None, or the fields that the row gets |

The result is the `row` of the entity, read on the tick of the machine where the half operates. It is none when the entity does not have the state machine. It is also none when the state machine operates `inside` a state of a different machine, and that machine is not in that state.

The server half and the client half can use it. A client half uses it to read the body that its player controls. On a machine that is not the host, only the row of the body that its player controls has the values of the ground step. Each other entity has the speeds 0, `not-asked`, `unmeasured` and no `landing`.

In the crate, `entity.state_row::<Lid>()` gives `Result<Option<StateRow<Lid>>>`. `Lid` is an `enum` that `declares!` makes from the `mod.toml` file of the mod. `state_row` accepts only such an `enum`.

### Refusals of `row-of`

| Code | When |
|---|---|
| 1 | The session did not give this entity number |
| 1 | `fields` names a component of the engine |
| 2 | `fields` has more than 64 fields |
| 3 | The session did not give the `state-machine-id`, the `component-id` or a `field-id`, or a `field-id` is a field of a different component |
| 8 | The entity is not in the world, and it does not come back. The entity number 0 also gives code 8. |
| 9 | The entity is not on this machine at this time, and it can come back |
| 100 | The session did not start its ticks, or the engine gave no reply. The engine stops the wait for a reply after 10 seconds. |

## `enter-state-of-each`

```wit
enter-state-of-each: async func(entities: list<entity>, states: list<state-id>, decided-from: list<state-id>) -> result<list<result<state-id, error>>, error>;
```

| Name | Type | Value |
|---|---|---|
| `entities` | `list<entity>` | The entities, a maximum of 256 |
| `states` | `list<state-id>` | Item `i` is the state that the machine goes to on entity `i` |
| `decided-from` | `list<state-id>` | Item `i` is the state that the machine must be in for the move. It is a state of the same machine as item `i` of `states`. |

Each item `i` is one move. The machine of `states[i]` on `entities[i]` goes to `states[i]` only if it is in `decided-from[i]`. A mod reads the state, selects a move from it, and gives that state as `decided-from`. If a different mod or the engine moved the machine after the read, the machine does not move.

The result has one item for each move, in the same sequence:

| Item | When |
|---|---|
| The state that the machine left | The machine moved |
| `states[i]` | The machine is in `states[i]`, and `decided-from[i]` is the same state. The machine does not move. |
| An error | The machine did not move. The tables below give the codes. |

### Moves from a server half

The engine examines each move in this sequence:

1. The rule of who can change an entity. The mod must have the permission to change the entity (refer to [Who can change entities](/modding/world/ownership/)). If not, the code is 1. If the entity is not in the world, the code is 8 or 9.
2. A player controls the entity, the ground step moves it, and the ground step reads the machine: code 12. The client half on the machine of that player sets the states of the machines that `held-inputs` does not move. For a machine that `held-inputs` moves, the client half gets code 1, and the keys of the player set its state. The ground step reads each machine that a `state-factors` record names or that `held-inputs` moves, and each machine that one of them operates in (refer to [Make an entity walk](/modding/world/walking-bodies/)).
3. The machine is not in `decided-from[i]`: code 11. `data` is the `state-id` of the state that the machine is in, as 4 bytes with the low byte first. `data` is empty when the machine is in no state.
4. The entity does not have the machine: code 6.
5. The machine has no permitted change from its state to `states[i]`: code 7. `data` is the `state-id` of the state that the machine is in, as 4 bytes with the low byte first.

### Moves from a client half

A client half moves only the machines that the ground step reads on the body that its player controls. Of these, it moves only the machines that `held-inputs` does not move. All other moves give code 1. The other codes are 11 and 7, as for a server half.

On a body that the ground step moves, the move applies before the step of the next input of the player. That step sends the new state to the host. On a body that the engine does not move (refer to [entity](/reference/entity/)), the result tells that the machine moved. But no machine of the session changes the state.

### Refusals of the full call

| Code | When |
|---|---|
| 1 | The three lists do not have the same length |
| 1 | A state in `decided-from` is a state of a different machine than the state in `states` |
| 2 | The lists have more than 256 items |
| 3 | The session did not give a `state-id` of `states` or `decided-from` |
| 3 | The session gave no `source-id` to the mod |
| 100 | The engine gave no reply. The engine stops the wait for a reply after 10 seconds. |

The engine also gives code 100 for one move when the session did not start its ticks.

In the crate, `moves` of `world::enter_state_of_each(moves)` is a list of `StateMove` values. A `StateMove` has `entity`, `to` and `from`, and `from` is the `decided-from` state. The result is `Result<Vec<Result<S>>>`, with one item for each move. If there are more than 256 moves, the crate sends them in more calls, and the calls can be on different ticks.

## Error codes

Each refusal is an `error` with a `code`, a `message` and `data`. In the crate, `error.kind()` gives the `ErrorKind`.

| Code | `ErrorKind` |
|---|---|
| 1 | `Refused` |
| 2 | `TooLarge` |
| 3 | `NotDeclared` |
| 6 | `NotCarried` |
| 7 | `NoTransition` |
| 8 | `Gone` |
| 9 | `Unavailable` |
| 11 | `Stale` |
| 12 | `DecidedByPlayer` |
| 100 | `Other` |

## Example

This server half closes each container that is open for more than 60 seconds.

- The `mod.toml` file of the mod has a `[[declares.state-machine]]` block with `id = "lid"` and `states = ["closed", "open"]`. Its `transitions` let the machine change from `open` to `closed`. An archetype of the mod names `lid` in `state-machines`.
- `declares!` reads `mod.toml` and makes the `enum` `protocol::state_machine::Lid`.
- `hooks!` gives the list of the hooks of the server half. `on_tick` is the tick hook of a server half (refer to [server-api](/reference/server-api/)).

```rust
// `world`, `StateMove`, `Context` and `Result` come from this import.
use ironlark::server::prelude::*;

mod protocol {
    ironlark::declares!();
}
use protocol::state_machine::Lid;

ironlark::server::hooks!(on_tick);

async fn on_tick(_ctx: Context, _dt: f32) {
    let _ = close_old_lids().await;
}

async fn close_old_lids() -> Result<()> {
    let open = world::entities_in_states([Lid::Open]).await?;
    let moves = open
        .rows
        .iter()
        .filter(|row| row.seconds_in_state > 60.0)
        .map(|row| StateMove { entity: row.entity, to: Lid::Closed, from: Lid::Open });
    world::enter_state_of_each(moves).await?;
    Ok(())
}
```

A different mod can open or close a container between the read and the move. Then that move gives `Stale`, and the container stays in its state.

## Related

- [entity](/reference/entity/) has `enter-state` and `current-state`, for one entity.
- [resolve](/reference/resolve/) gives the numbers of machines and states.
- [`[[declares.state-machine]]`](/modding/mod/manifest/#declaresstate-machine) declares a state machine.
- [Make an entity walk](/modding/world/walking-bodies/) tells how the ground step moves a body.
