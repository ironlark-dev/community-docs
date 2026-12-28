---
kind: reference
area: reference
title: "Engine components"
description: "This page gives the fields of each component that the engine gives to entities, and which half of a mod can read and write it."
sidebar:
  order: 4
---

An engine component is a set of fields that the engine keeps on an entity (an item in the world of a session). A mod reads and writes an engine component by its name.

| Name | Data | A write adds it to an entity that does not have it |
|---|---|---|
| `transform` | The position, the turn and the dimensions of the entity | No |
| `material` | The color of the surfaces of the entity | No |
| `label` | One line of text above the entity | Yes |

A mod can also declare components in its `mod.toml` file (refer to [Change entity components](/modding/world/components/)). This page gives only the components of the engine.

## Names of a component and its fields

The contract between the engine and a mod is the file [`host.wit`](/host.wit). In the contract, a mod finds the number of a name with two functions (refer to [resolve](/reference/resolve/)):

- `resolve.component("label")` gives the `component-id` of the component.
- `resolve.field(component, "max_distance")` gives the `field-id` of one field of that component.

The name of an engine component has no `:`. The name of a field has `_`, not `-`.

In the Rust crate `ironlark`, the module `engine` has one item for each engine component. A second module has the fields of that component:

| Name | Item | Fields |
|---|---|---|
| `transform` | `engine::Transform` | `engine::transform` |
| `material` | `engine::Material` | `engine::material` |
| `label` | `engine::Label` | `engine::label` |

`engine` comes from `ironlark::server::prelude` and from `ironlark::client::prelude`. The crate finds the numbers at the first use, and keeps them.

A mod cannot declare a component with the name of an engine component. If it does, the engine does not load the mod.

## Who can read and write an engine component

A mod has two halves of code. The server half operates on the host (the machine that operates the session). The client half operates on each machine of the session.

| Operation | Function in the contract | Half of the mod | Rule |
|---|---|---|---|
| Read | `get-component` of the interface `entity-reads` | Server half and client half | The entity must be in the world of that machine. A read is possible with no permission (refer to [entity-reads](/reference/entity-reads/)). |
| Write | `set-component` of the interface `entity` | Server half only | The rule of who can change an entity (refer to [entity](/reference/entity/)). For `label` on a body that a player controls, `body-permissions` also gives permission (refer to [Labels on the body of a player](#labels-on-the-body-of-a-player)). |

The Rust crate lets the code of a client half call `set_component`, and `cargo build` gives no error. The engine does not load a client half that uses the interface `entity`.

## Value types

| Type in the contract | Type in Rust | Value |
|---|---|---|
| `number` | `f32` | A number |
| `boolean` | `bool` | `true` or `false` |
| `text` | `String` | Text of 256 bytes or less |
| `vec3` | `Vec3` | `x`, `y` and `z` |
| `quat` | `Quat` | A turn: `x`, `y`, `z` and `w` |
| `rgba` | `Rgba` | A color in sRGB: `r`, `g`, `b` and `a` |

A write gives an `error` result with the `code` 100 in these conditions:

- A number is `NaN`, `f32::INFINITY` or `f32::NEG_INFINITY`. This also applies to each number in a `vec3`, a `quat` and an `rgba`.
- A text has more than 256 bytes, or has a control code (for example, the code that starts a new line).
- A text is not empty, but it has only spaces or other signs that do not show on the screen.
- The value has a different type from the field.
- The write has the same field two times.

## `transform`

| Field | Type | Value |
|---|---|---|
| `translation` | `vec3` | The position. A value of `1` is 1 m. |
| `rotation` | `quat` | The turn |
| `scale` | `vec3` | The dimensions on each of `x`, `y` and `z`. `1` on the three keeps the dimensions that the author of the model gave it. |

The values are different for the two types of entity:

| Entity | Values | Paths |
|---|---|---|
| A body (an entity that the engine moves on the ground, or that a player controls, refer to [entity](/reference/entity/)) | `translation` and `rotation` are the position and the turn of the body in the world. `scale` is the dimensions of the model that the engine shows. | Only `translation`, `rotation` and `scale`. A different path gives code 100. |
| A different entity | If the entity is a part of a model (refer to `part` in [entity](/reference/entity/)), the values are measured from the entity directly above it. If not, the values are in the world. | Also a path into a field, for example `translation.y`. It gives a `number`. |

A write does not add `transform`. A read or a write on an entity with no `transform` gives code 100.

## `material`

| Field | Type | Value |
|---|---|---|
| `base_color` | `rgba` | The color of the surface |

- A write changes only `base_color`, with its `a`. The other values of the material stay the same.
- A write changes the color of the entity and of all the entities attached below it. Thus a write on a part of a model changes only that part.
- The first write makes a copy of each material that it changes. Thus the other entities of the same archetype keep their color.
- A read gives the color of the first material that the engine finds, from the entity down.
- An entity with no material, and no material below it, gives code 100.
- A write does not add `material`.

## `label`

A label is one line of text above an entity. The engine shows the label on each machine that shows the world on a screen. A host with no screen shows no label. Each machine shows the world from one point. The distances below start at that point.

| Field | Type | Start value | Value |
|---|---|---|---|
| `text` | `text` | `""` | The line. An empty text shows no line. |
| `offset` | `vec3` | `(0, 1.2, 0)` | The position of the text from the position of the entity, along `x`, `y` and `z` of the world. A value of `1` is 1 m. The text does not turn with the entity. |
| `max_distance` | `number` | `30` | The distance from that point after which the text does not show. A value of `1` is 1 m. |
| `fade` | `number` | `5` | The distance before `max_distance` in which the text becomes transparent. A value of `1` is 1 m. |
| `through_walls` | `boolean` | `false` | `true` shows the text also when a solid object is between that point and the text. |

The engine shows the text with the value `clamp((max_distance - distance) / fade, 0, 1)`. `distance` is the distance from that point to the position of the text. At `1` the text shows fully, and at `0` it does not show. If `fade` is `0`, the text shows fully before `max_distance` and does not show after it.

When `through_walls` is `false`, a collider of the world between that point and the text prevents the text from view. These items do not prevent it:

- A collider that is not solid (an archetype with `solid = false`).
- The collider that the engine gives a body.
- The entity of the label.

A solid collider of an instance prevents the text, also when the instance is a body. Such a collider is on an instance with `interact` or `contact`, and on an instance with a `solid` `shape` and no `ground`.

A model with no collider does not prevent the text from view. `through_walls` changes only the text on the screen. It does not change which machines get the label.

The label on the body that the player of a machine controls does not show on that machine.

### Who can change a label

- The first write adds `label` to the entity: the fields of the write, and the start values for the other fields.
- If the only permission of a mod for the entity is a line in `[grants]` of the server configuration, its write does not add `label`. It gives code 100.
- Before the first write, a read gives code 100.
- While a field has a value that is not its start value, only the mod that wrote the label last can change it. A different mod with the rule of who can change the entity can only write values that give each field its start value. A different write gives code 100.
- When each field has its start value again, each mod with that rule can write the label. The label stays on the entity, and a read gives the start values.
- To keep the label and show no text, write `0` to `max_distance`.
- The server half of a mod can stop with an error. Then the engine starts it again or stops it. In the two conditions, the engine removes the entities of the mod from the world. Each label that this mod wrote on a different entity gets its start values again.

### Labels on the body of a player

A mod can write `label` on a body that a player controls when its `mod.toml` has this line in `[mod]` (refer to [`[mod]`](/modding/mod/manifest/#mod)):

```toml
body-permissions = ["label"]
```

- In a session, only one mod gets this permission: the first in the load sequence of the session (refer to [Set mods in server.toml](/server/enabled-mods/)). The log of the server gives the name of each other mod that declares it.
- The configuration of the server can stop this permission for one mod (refer to [entity](/reference/entity/)).
- `label` is the only name that `body-permissions` accepts. With a different name, the engine does not load the mod.

Refer to [Show text above players](/modding/presentation/body-decoration/) for the full procedure.

## Example

The server half of a mod writes a color and a label on a container. A second function writes the start value to each field of the label:

```rust
// `Entity`, `Result`, `Rgba`, `Vec3` and `engine` come from this import.
use ironlark::server::prelude::*;

// A container gets a red color and a label that a player sees through walls.
pub async fn mark_container(container: Entity) -> Result<()> {
    container.set_component(engine::Material)
        .base_color(Rgba { r: 1.0, g: 0.2, b: 0.1, a: 1.0 })
        .await?;
    container.set_component(engine::Label)
        .text(String::from("Supplies"))
        .through_walls(true)
        .await
}

// Each field of the label gets its start value again. Then a different mod can write it.
pub async fn unmark_container(container: Entity) -> Result<()> {
    container.set_component(engine::Label)
        .text(String::new())
        .offset(Vec3::new(0.0, 1.2, 0.0))
        .max_distance(30.0)
        .fade(5.0)
        .through_walls(false)
        .await
}
```

`set_component` writes only the fields that the methods give. The client half of a mod reads the position of the same container on its machine:

```rust
// `Entity`, `Result` and `engine` come from this import.
use ironlark::client::prelude::*;

// The client half reads the height of the container on this machine.
pub async fn container_height(container: Entity) -> Result<f32> {
    let transform = container.get_component(engine::Transform).await?;
    Ok(transform.translation.y)
}
```

`get_component` reads all the fields of the component.

## Related

- [entity-reads](/reference/entity-reads/) reads a component.
- [entity](/reference/entity/) writes a component, and gives the rule of who can change an entity.
- [resolve](/reference/resolve/) finds the numbers of a component and of a field.
- [Change entity components](/modding/world/components/) gives the components that a mod declares.
