---
kind: reference
area: reference
title: "entity-reads"
description: "A mod reads the values of the fields of one component of an entity."
sidebar:
  order: 13
---

The `entity-reads` interface lets a mod read the values of the fields of one component of one entity.

An entity is an item in the world of a session, for example a container, a tool or the body of a player. The engine knows each entity by one number. A component is a set of fields that the engine keeps on an entity. Each field has a name and a value. For example, the field `translation` of the component `transform` is the position of the entity.

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). The worlds `server-mod` and `client-mod` import it. Thus the server half of a mod (the part that operates on the host of the session) and the client half (the part that operates on the machine of each player) can use it.

Each mod can read each entity. A mod can read an entity without a permission.

## Function

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `get-component` | `entity.get_component(component)` | All the fields of a component that the mod knows as a Rust type |
| `get-component` | `entity.field(field)` | One field of a component that the mod knows as a Rust type |
| `get-component` | `entity.get_component_by_id(component, fields)` | The given fields of a component that the mod knows by its numbers |

The function is `async`. Thus each Rust call has `.await`. In Rust, `entity` is an `Entity`, and the two `prelude` modules of the crate give `Entity`.

## `get-component`

```wit
get-component: async func(entity: entity, component: component-id, fields: list<field-id>) -> result<list<component-field>, error>;
```

| Name | Type | Value |
|---|---|---|
| `entity` | `entity`, a `u64` | The number of the entity |
| `component` | `component-id`, a `u32` | The number of the component |
| `fields` | `list<field-id>`, each a `u32` | The numbers of the fields to read |

The session does not give one entity number to two entities. 0 is not the number of an entity. A mod gets entity numbers from a spawn (the operation that adds an entity to the world), from the data of a hook (a function of the mod that the engine starts when a given condition occurs), and from the functions that find entities (refer to [entity](/reference/entity/) and [entity-states](/reference/entity-states/)).

The [`resolve`](/reference/resolve/) interface gives the numbers of a component and of its fields:

- `component(name)` gives the `component-id`. The name is `transform`, `material` or `label` for a component of the engine. For a component that the mod declares in its `mod.toml` file, it is the `id` of its block. For a component of a different mod, it is `<author>:<mod>/component/<id>`.
- `field(component, path)` gives the `field-id` of one field of that component.

A `component-id` and a `field-id` are correct only in the session that gave them.

## Result

The result is a `list<component-field>`. It has one item for each item of `fields`, in the same sequence.

```wit
record component-field { field: field-id, value: field-value }
```

| In the contract | In the crate | Value |
|---|---|---|
| `field` | `field: FieldId` | The number of the field, from `fields` |
| `value` | `value: Value` | The value of the field on the entity |

A value has the form that `set-component` of the [entity](/reference/entity/) interface writes. `field-value` has six types:

| In the contract | In the crate | Value |
|---|---|---|
| `number(f32)` | `Value::Number(f32)` | A number |
| `boolean(bool)` | `Value::Boolean(bool)` | `true` or `false` |
| `text(string)` | `Value::Text(String)` | A text |
| `vec3(vec3)` | `Value::Vec3(Vec3)` | `x`, `y` and `z`, for a position or a direction |
| `quat(quat)` | `Value::Quat(Quat)` | `x`, `y`, `z` and `w`, for a turn |
| `rgba(rgba)` | `Value::Rgba(Rgba)` | `r`, `g`, `b` and `a`, for a color |

## Components

| Component | Who declares it | Fields | If the entity does not have the component |
|---|---|---|---|
| `transform` | The engine | `translation`, `rotation`, `scale` | Code 100 |
| `material` | The engine | `base_color` | Code 100. The model of the entity has no material. |
| `label` | The engine | `text`, `offset`, `max_distance`, `fade`, `through_walls` | Code 100. The first write of `label` on the entity adds it. |
| A `[[declares.component]]` block of a mod | That mod | The fields of the block | Each entity has each component that a mod declares. |

For a component that a mod declares, each field gives the last value that a write put on the entity. If no write occurred, it gives the start value that the archetype (the type of the entity) has for that field. If the archetype has no start value, it gives the `value` of the field in the block (refer to [`[[declares.component]]`](/modding/mod/manifest/#declarescomponent)).

`resolve.field` gives a `field-id` for each name of a field of a component of the engine. Thus an incorrect name of an engine field gets code 100 from `get-component`. The session keeps a maximum of 1024 of these names for all the mods. After that, `resolve.field` gives code 2 for a new name. For a component that a mod declares, `resolve.field` gives code 3 for a field that the block does not declare.

## Paths of engine fields

| Component | Paths that `get-component` accepts |
|---|---|
| `transform` on an entity that has a collider or a rigid body | `translation`, `rotation` and `scale` only |
| `transform` on a different entity | `translation`, `rotation`, `scale`, and a path into them, for example `translation.y` |
| `material` | `base_color` only |
| `label` | `text`, `offset`, `max_distance`, `fade`, `through_walls`, and a path into `offset`, for example `offset.y` |

A path into a `vec3` or a `quat` field gives a `number`. Each other path gives code 100.

## Values on each machine

Each half reads the entities on the machine where it operates. The server half reads the world of the host. A client half reads the world on the machine of its player.

The host sends each write of a component to the other machines, and they apply it after an interval. A machine that connects to the session after the write also gets it. The host does not send two types of write:

- A write on an entity that is not an instance of an archetype and is not in one.
- A write on a part that has no name.

The host keeps a count of the entity numbers that it gave. The other machines do not keep this count. Thus on a machine that is not the host, a number other than 0 that no entity on that machine has gives code 1. This is also correct when the entity went out of the session.

## Refusals

The engine examines the call in this sequence: the `component-id` and the `field-id` values, then the entity number, then the component on the entity. It gives the refusal of the first item that is not correct.

| Code | When |
|---|---|
| 3 | The session did not give the `component-id`. This is also the code after the session removes the mod that declares the component. |
| 3 | The session did not give a `field-id` |
| 3 | A `field-id` is a field of a different component |
| 8 | The entity number is 0 |
| 8 | On the host: the entity is not in the world, and it does not come back |
| 9 | The number is the number of a part of the model of an entity, and the model that the entity shows has no such part. The part can come back when the entity shows a different model. |
| 1 | The session did not give this entity number. On a machine that is not the host: no entity on that machine has this number. |
| 100 | The entity does not have the component of the engine (refer to the table of components) |
| 100 | A `field-id` is the number of a name that the component of the engine does not have |
| 100 | The type of the field of the engine is not one of the six types of `field-value` |
| 100 | The engine did not reply in 10 seconds, or it stopped the operation before the reply |

Each refusal is an `error` with a `code`, a `message` and `data`. The `message` gives the cause. For this function, `data` is empty. In the crate, `error.kind()` gives the `ErrorKind`.

| Code | `ErrorKind` |
|---|---|
| 1 | `Refused` |
| 2 | `TooLarge` |
| 3 | `NotDeclared` |
| 8 | `Gone` |
| 9 | `Unavailable` |
| 100 | `Other` |

## Rust calls

`declares!` is the macro of the crate that reads the `mod.toml` file of the mod.

| Call | `component` or `field` | Result |
|---|---|---|
| `entity.get_component(component)` | An item that `declares!` makes for a `[[declares.component]]` block, for example `component::Cargo`. Or `engine::Transform`, `engine::Material` or `engine::Label`. | `Result<Fields>`, a `struct` with one Rust field for each field of the component |
| `entity.field(field)` | A constant that `declares!` makes for one field, for example `cargo::Mass`. Or a constant of an engine field, for example `engine::transform::Translation`. | `Result<V>`, with `V` the Rust type of the field |
| `entity.get_component_by_id(component, fields)` | A `ComponentId` and a `&[FieldId]` | `Result<Vec<Field>>`, with one `Field` for each number in `fields` |

`get_component` and `field` get the `component-id` and the `field-id` values from `resolve` the first time that the mod reads that component, and keep them. Thus these two calls can also give `NotDeclared` or `TooLarge` from `resolve`.

In a client half, `get_component` and `field` operate with no change. To read by name, a client half uses `component` and `field` of the module `ironlark::server::resolve`, because the module `ironlark::client::resolve` does not have them:

```rust
use ironlark::server::resolve::{component, field};
```

## Example

These functions of a server half read a container.

- The `mod.toml` file of the mod has a `[[declares.component]]` block with `id = "cargo"` and the field `{ id = "mass", value = 1.0 }`.
- `declares!` reads `mod.toml` and makes the module `cargo`, with the constant `cargo::Mass` for the field.
- `container` is an entity number that the mod got from a spawn or from a hook.
- A different mod, `author:signs`, declares the component `board` with the field `text`.

```rust
// `Entity`, `ErrorKind`, `Result`, `Value`, `engine` and `resolve` come from this import.
use ironlark::server::prelude::*;

mod protocol {
    ironlark::declares!();
}
// `declares!` makes the module `cargo` from the block with `id = "cargo"`.
use protocol::cargo;

// The mass of the cargo of a container, or none when the container is not in the world.
pub async fn cargo_mass(container: Entity) -> Result<Option<f32>> {
    match container.field(cargo::Mass).await {
        Ok(value) => Ok(Some(value)),
        Err(e) if e.kind() == ErrorKind::Gone => Ok(None),
        Err(e) => Err(e),
    }
}

// The height of a container in the world, in metres.
pub async fn height(container: Entity) -> Result<f32> {
    let transform = container.get_component(engine::Transform).await?;
    Ok(transform.translation.y)
}

// The text of the component `board` of a sign of the mod `author:signs`.
pub async fn sign_text(sign: Entity) -> Result<Option<String>> {
    let board = resolve::component("author:signs/component/board")?;
    let text = resolve::field(board, "text")?;
    let fields = sign.get_component_by_id(board, &[text]).await?;
    match fields.into_iter().next().map(|field| field.value) {
        Some(Value::Text(line)) => Ok(Some(line)),
        _ => Ok(None),
    }
}
```

## Related

- [entity](/reference/entity/) writes components, and finds entities by their `id`.
- [entity-states](/reference/entity-states/) finds the entities in given states, and reads fields of many entities in one call.
- [resolve](/reference/resolve/) gives the numbers of components and fields.
- [`[[declares.component]]`](/modding/mod/manifest/#declarescomponent) declares a component.
