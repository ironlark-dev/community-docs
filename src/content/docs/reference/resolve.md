---
kind: reference
area: reference
title: "resolve"
description: "The 12 functions that change the name of a declared item into its number, the forms of a name, and the error codes."
sidebar:
  order: 21
---

The `resolve` interface gives a mod the number of a declared item from the name of the item.

A mod declares items in its `mod.toml` file and in its protocol schema (refer to [protocol.proto format](/modding/mod/protocol-schema/)): sounds, models, animations, archetypes, state machines, components, signals and requests. The functions of the other interfaces use the number of an item, not its name.

A number is correct only on the machine and in the session that gave it. To tell a different machine about an item, send the name of the item, not its number. The statements on this page come from the code of the engine.

This interface is for a mod that has the name as text, for example the name of an item of a different mod. For an item that the mod declares, a mod usually gets the number from the Rust names that the macro `ironlark::declares!` makes (refer to [mod.toml names in Rust](/modding/mod/declarations/)).

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). The two blocks `server-mod` and `client-mod` of the contract import it. Each block is the set of interfaces that one half of a mod can use:

- `server-mod`, for the server half of a mod (the part of the mod that operates on the host). The host is the machine that operates the session for all the players.
- `client-mod`, for the client half of a mod (the part of the mod that operates on each machine of the session, the host too).

## Functions

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `signal` | No function. The crate starts it (refer to [Functions that the Rust crate starts](#functions-that-the-rust-crate-starts)). | `signal-id` |
| `request` | No function. The crate starts it. | `request-id` |
| `sound` | `resolve::sound(name)` | `SoundId` |
| `model` | `resolve::model(name)` | `ModelId` |
| `animation` | `resolve::animation(name)` | `AnimationId` |
| `archetype` | `resolve::archetype(name)` | `ArchetypeId` |
| `state-machine` | `resolve::state_machine(name)` | `StateMachineId` |
| `state` | `resolve::state(state_machine, name)` | `StateId` |
| `component` | `resolve::component(name)` | `ComponentId` |
| `field` | `resolve::field(component, path)` | `FieldId` |
| `source` | `resolve::source(name)` | `SourceId` |
| `own-source` | `SourceId::own()` | `SourceId` |

- In the contract, each result is a `u32` in a `result` with the [`error`](/reference/types/) record. In Rust, each result is an `ironlark::Result` of the type in the table.
- The functions are not `async`. Thus a Rust call has no `.await`.
- `ironlark::server::resolve` has the nine functions with the name `resolve::` in the table. `ironlark::client::resolve` has only `sound`. A client half can use each function of `ironlark::server::resolve`, because the world `client-mod` imports the full interface.
- `resolve`, `Result`, `SoundId`, `ModelId`, `ComponentId`, `FieldId` and `SourceId` come from `ironlark::server::prelude` and from `ironlark::client::prelude`. `AnimationId`, `ArchetypeId`, `StateMachineId` and `StateId` come only from `ironlark::server::prelude`. The crate also gives each type with no module in its path, for example `ironlark::StateId`.
- The interface has no function for a hook. A hook is a function of the mod that the engine starts. The number of a hook comes with the call of the hook.

## When the engine examines a name

The engine examines a name when the mod starts the function. A mod can start the functions in each hook, not only in `init` (the hook that the engine starts when it loads the half). Thus an incorrect name gives a refusal from the function that gets it, at that time.

Each machine makes its numbers when the session starts. The numbers of the fields of a component of the engine come in the sequence of the first calls of `field` on each machine. At the end of a session, the engine removes all the names and numbers of that session on that machine. Do not write a number into data that a subsequent session reads.

## The form of a name

A name has one of two forms. The functions `state`, `field`, `source` and `own-source` get a different name (refer to their sections).

| Form | Example | The name that the engine looks for |
|---|---|---|
| Short name, with no `:` | `door` | `<author>:<mod>/<type>/door`, where `<author>:<mod>` is the ID of the mod that starts the function |
| Full name, with a `:` | `author:doors/state-machine/door` | The name with no change |

`<author>:<mod>` is the ID of a mod (refer to [Mod ID and names](/modding/mod/identity/)). `<type>` is the word for the function:

| Function | `<type>` | The last part of the name |
|---|---|---|
| `signal` | `signal` | The name of the `message` in the protocol schema, in the form of an `id`. The message `SwapLivery` gives `swap-livery`. |
| `request` | `request` | The name of the `rpc` in the protocol schema, in the form of an `id` |
| `sound` | `sound` | The `id` of the [`[[declares.sound]]`](/modding/mod/manifest/#declaressound) block |
| `model` | `model` | The `id` of the [`[[declares.model]]`](/modding/mod/manifest/#declaresmodel) block |
| `animation` | `animation` | The `id` of the [`[[declares.animation]]`](/modding/mod/manifest/#declaresanimation) block |
| `archetype` | `archetype` | The `id` of the [`[[declares.archetype]]`](/modding/mod/manifest/#declaresarchetype) block |
| `state-machine` | `state-machine` | The `id` of the [`[[declares.state-machine]]`](/modding/mod/manifest/#declaresstate-machine) block |
| `component` | `component` | The `id` of the [`[[declares.component]]`](/modding/mod/manifest/#declarescomponent) block |

The engine looks for the name only in the items of the mods of this session. Thus each of these names gives the error code 3:

- A name that no mod of the session declares.
- A name of a mod that the host did not put in the session.
- A short name that the mod does not declare.
- A full name with a `<type>` that is not the word of the function.

## A mod that goes out of the session

The host removes a mod from the session when its server half does not load. It also removes a mod when it stops the server half for the remaining time of the session. Then the engine removes only some names of that mod:

| Function | For a name or a number of the mod that went out |
|---|---|
| `signal`, `request`, `sound`, `animation`, `archetype`, `state-machine`, `state`, `source`, `own-source` | The function gives the same number until the end of the session. |
| `model` | Error code 3 |
| `component` | Error code 3 |
| `field` | Error code 3 for the number of a component of that mod |

## Error codes

| Code | `ErrorKind` in Rust | Meaning |
|---|---|---|
| 1 | `Refused` | The session has the item, but the engine does not give its number to this half. |
| 2 | `TooLarge` | A table of the session is full. Only `field` gives it. |
| 3 | `NotDeclared` | The session has no item with that name or number. |

The `message` of the error tells the cause. The functions give no other error code.

## `signal`

```wit
signal: func(name: string) -> result<signal-id, error>;
```

The number of a signal, for the interfaces [signal](/reference/signal/) and [signal-to](/reference/signal-to/). The hook `on-signal` gets this number (refer to [server-api](/reference/server-api/) and [client-api](/reference/client-api/)).

| Code | Cause |
|---|---|
| 3 | No mod of the session declares the signal. |
| 1 | The half does not send and does not receive the signal. A server half gets this code for a signal with `(ironlark.signal) = CLIENT_MODS`. A client half gets it for a signal with `(ironlark.signal) = SERVER_MODS`. The two halves get a number for a signal with `(ironlark.signal) = CLIENTS`. |
| 1 | The declaration has `transit.order = ANY`. Or it has `transit.keep = NEWEST` and a value of `ironlark.signal` that is not `CLIENTS`. The engine does not send such a signal. |

The engine does not load a mod that declares a signal or a request that it does not send (refer to [protocol.proto format](/modding/mod/protocol-schema/)). But the session keeps the declaration. Thus a different mod gets the error code 1 for the full name of such a signal or request.

## `request`

```wit
request: func(name: string) -> result<request-id, error>;
```

The number of a request, for the interface [request](/reference/request/). The hook `on-request` gets this number (refer to [server-api](/reference/server-api/)). The server half and the client half each get a number for a request.

| Code | Cause |
|---|---|
| 3 | No mod of the session declares the request. |
| 1 | The request is an `rpc` in `service Client`. The engine does not send such a request. |

## `sound`

```wit
sound: func(name: string) -> result<sound-id, error>;
```

The number of a sound, for the interface [audio](/reference/audio/).

| Code | Cause |
|---|---|
| 3 | No mod of the session declares the sound. |

## `model`

```wit
model: func(name: string) -> result<model-id, error>;
```

The number of a model, for the interfaces [entity](/reference/entity/) and [content](/reference/content/).

| Code | Cause |
|---|---|
| 3 | No mod of the session declares the model. |
| 3 | The engine cannot show the model in this session. Refer to the list below this table. |

The engine cannot show a model in these conditions:

- The file of the model did not load.
- The file of the model has no bones.
- The engine cannot use the `rig-spec` of the model (the set of bones of the model).
- The mod of the model went out of the session.

## `animation`

```wit
animation: func(name: string) -> result<animation-id, error>;
```

The number of an animation, for the interface [entity](/reference/entity/).

| Code | Cause |
|---|---|
| 3 | No mod of the session declares the animation. |

## `archetype`

```wit
archetype: func(name: string) -> result<archetype-id, error>;
```

The number of an archetype, for the interface [entity](/reference/entity/).

| Code | Cause |
|---|---|
| 3 | No mod of the session declares the archetype. An archetype with an `id` that does not obey the rule for an `id` is not in the session (refer to [mod.toml keys](/modding/mod/manifest/)). |

## `state-machine`

```wit
state-machine: func(name: string) -> result<state-machine-id, error>;
```

The number of a state machine, for the interfaces [entity-states](/reference/entity-states/) and [entity](/reference/entity/), and for the function `state`.

| Code | Cause |
|---|---|
| 3 | No mod of the session declares the state machine. |
| 3 | The `inside` key of the state machine names a state machine that the session does not have. |
| 3 | The `inside` key of the state machine names a state machine that has an `inside` key. |
| 3 | The `inside` key of the state machine names a state that the other state machine does not have. |

## `state`

```wit
state: func(state-machine: state-machine-id, name: string) -> result<state-id, error>;
```

The number of one state of a state machine, for the interfaces [entity-states](/reference/entity-states/) and [entity](/reference/entity/). `state-machine` is the number from the function `state-machine`. `name` is the name of the state in the list `states` of the block of the state machine, for example `open`. It has no `<author>:<mod>` part.

| Code | Cause |
|---|---|
| 3 | The session did not give the number `state-machine`. |
| 3 | The state machine has no state with that name. The message gives the names of the states. |

## `component`

```wit
component: func(name: string) -> result<component-id, error>;
```

The number of a component, for the interfaces [entity-reads](/reference/entity-reads/), [entity](/reference/entity/) and [entity-states](/reference/entity-states/), and for the function `field`. A component is a set of fields that the engine keeps on an entity (an object in the world of the session, for example a container).

The engine first looks for the name with no change. Thus a short name is first a component of the engine: `transform`, `material` or `label` (refer to [Engine components](/reference/components/)). Then it is a component that the mod declares.

| Code | Cause |
|---|---|
| 3 | The name is not a component of the engine, and no mod of the session declares it. |

## `field`

```wit
field: func(component: component-id, path: string) -> result<field-id, error>;
```

The number of one field of a component, for the interfaces [entity-reads](/reference/entity-reads/), [entity](/reference/entity/) and [entity-states](/reference/entity-states/). `component` is the number from the function `component`.

- For a component that a mod declares, `path` is the `id` of one of its fields.
- For a component of the engine, `path` is a field name or a path of names with `.` between them, for example `translation`. The function does not examine the path. It gives a number to each new path, and the same number again for the same path.

| Code | Cause |
|---|---|
| 3 | `component` is not the number of a component of the session. The number is incorrect, or the mod of the component went out of the session. |
| 3 | A component that a mod declares has no field with that `id`. The message gives the names of the fields. |
| 2 | The path is new, and the engine gave numbers to 1024 paths of components of the engine on this machine in this session. The count is for all the mods of the machine together. The engine writes an error in its log. |

## `source`

```wit
source: func(name: string) -> result<source-id, error>;
```

The number of a mod. `name` is the ID of the mod, `<author>:<mod>`, with no other part. Each signal comes with the number of the mod that sent it, in the hook `on-signal` (refer to [server-api](/reference/server-api/) and [client-api](/reference/client-api/)). The interfaces [content](/reference/content/) and [entity](/reference/entity/) also give the number of a mod.

| Code | Cause |
|---|---|
| 3 | The mod is not in the session. |

## `own-source`

```wit
own-source: func() -> result<source-id, error>;
```

The number of the mod that starts the function. It is the number that `source` gives for the ID of that mod.

| Code | Cause |
|---|---|
| 3 | The session gave the mod no number. |

## Functions that the Rust crate starts

The modules `ironlark::server::resolve` and `ironlark::client::resolve` do not have `signal`, `request` and `own-source`. The crate starts them:

- `signal`, with the `NAME` of the Rust type that `ironlark::declares!` makes for the signal, at the first `send`, `send_to` or `observe` of that type.
- `request`, with the `NAME` of the Rust type that `ironlark::declares!` makes for the request, at the first `send` or `respond` of that type.
- `own-source`, at the first call of `SourceId::own()`.

The crate keeps each number for the subsequent calls. It does not keep a refusal. After a refusal, the crate starts the function again at the next call. A refusal comes back from `send`, `send_to` and `SourceId::own()`. For `observe` and `respond`, the crate writes an error in the log. Then the function of the mod does not get the signal or the request (refer to [signal](/reference/signal/) and [request](/reference/request/)).

## Examples

This function of a server half gets the number of the state `open` of the state machine `door`. The mod `author:doors` declares the state machine in a `[[declares.state-machine]]` block with `id = "door"` and `open` in `states`.

```rust
// `resolve`, `Result` and `StateId` come from this import.
use ironlark::server::prelude::*;

fn door_open_state() -> Result<StateId> {
    let door = resolve::state_machine("author:doors/state-machine/door")?;
    resolve::state(door, "open")
}
```

This function of a client half gets the number of the field `translation` of the component `transform` of the engine. `ironlark::client::resolve` has no `component` and no `field`, thus the function uses `ironlark::server::resolve`.

```rust
// `Result` and `FieldId` come from this import.
use ironlark::client::prelude::*;

fn translation() -> Result<FieldId> {
    let transform = ironlark::server::resolve::component("transform")?;
    ironlark::server::resolve::field(transform, "translation")
}
```

## Related

- [mod.toml names in Rust](/modding/mod/declarations/) gives the numbers of the items that a mod declares, with no text name.
- [mod.toml keys](/modding/mod/manifest/) gives the blocks that declare each item.
- [protocol.proto format](/modding/mod/protocol-schema/) declares the signals and the requests.
- [types](/reference/types/) gives the `error` record and the number types.
