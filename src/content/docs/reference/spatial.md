---
kind: reference
area: reference
title: "spatial"
description: "The functions and types of `spatial`, with which a server half finds the map and the entities that a line or a shape touches."
sidebar:
  order: 25
---

The `spatial` interface lets the server half of a mod find the items in the world that a line or a shape touches. An item is the map or an entity. An entity is an object in the world that the engine knows by one number (refer to [Find ground and entities](/modding/world/spatial/)).

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). The host is the machine that operates the session. The server half is the part of a mod that operates only on the host.

The block `server-mod` of `host.wit` is the list of the interfaces that the server half can use. It imports `spatial`. The block `client-mod` does not import it. Thus only the server half can use the interface.

The two functions do not change the world. The engine finds a touch with colliders. A collider is the shape with which the engine finds the touch of an item.

## Functions

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `raycast: async func(origin: vec3, direction: vec3, max-distance: f32, exclude: exclude) -> result<option<ray-hit>, error>` | `spatial::raycast(origin: Vec3, direction: Vec3, max_distance: f32) -> Raycast` | The item that the line touches first, or none |
| `intersections: async func(shape: shape, at: vec3, rotation: quat, exclude: exclude) -> result<list<physics-object>, error>` | `spatial::intersections(shape: Shape, at: Vec3, rotation: Quat) -> Intersections` | Each item that the shape touches |

- In Rust, `spatial` is `ironlark::server::spatial`. `ironlark::server::prelude` gives `spatial`, `Shape`, `PhysicsObject`, `Vec3`, `Quat`, `Entity` and `ErrorKind`. `RayHit` is `spatial::RayHit`.
- The Rust function gives an operation. `.await` on the operation sends the call. `Raycast` gives `Result<Option<RayHit>>`. `Intersections` gives `Result<Vec<PhysicsObject>>`.
- In Rust, the value `exclude` is a method of the operation, before `.await`: `.exclude(&[Entity])` or `.exclude_every_entity()`. With no method, the operation sends an empty list.
- `entity` is the number of an entity, a `u64` (refer to [entity](/reference/entity/)). In Rust, it is `Entity`.
- `vec3` is a point or a direction in the world, with the fields `x`, `y` and `z`. The field `y` is up. The unit of length is 1 m. In Rust, it is `Vec3`.
- `quat` turns a shape. It has the fields `x`, `y`, `z` and `w`. In Rust, it is `Quat`. `Quat::IDENTITY` does not turn the shape.

## `ray-hit`

```wit
record ray-hit {
  object: physics-object,
  position: vec3,
  normal: vec3,
  distance: f32,
}
```

| In the contract | In the crate | Value |
|---|---|---|
| `object` | `object: PhysicsObject` | The item that the line touches first |
| `position` | `position: Vec3` | The point where the line touches the item. It is `origin` plus `distance` along the direction |
| `normal` | `normal: Vec3` | The direction that is perpendicular to the surface of the item at `position`. When `distance` is 0, the direction is not always perpendicular to the surface |
| `distance` | `distance: f32` | The distance from `origin` to `position` |

## `physics-object`

`object` of a `ray-hit`, and each item in the result of `intersections`, is a `physics-object` of the interface `types`.

```wit
variant physics-object {
  player(player-body),
  entity(entity),
  map-geometry,
}
record player-body { player: session-id, body: entity }
```

| In the contract | In the crate | Item |
|---|---|---|
| `player` | `PhysicsObject::Player { player: SessionId, body: Entity }` | A body that a player controls. `player` is the session number of the player |
| `entity` | `PhysicsObject::Entity(Entity)` | A different entity: an instance of an archetype, or a body that no player controls |
| `map-geometry` | `PhysicsObject::MapGeometry` | The map. It is not an entity |

- A body is an entity that the engine moves on the ground, or that a player controls (refer to [entity](/reference/entity/)).
- An archetype is a type of entity that a mod declares in its `mod.toml` file. An instance is an entity of an archetype.
- In Rust, `PhysicsObject` has `#[non_exhaustive]`. Thus a `match` on it must have the arm `_`.
- A result can give an entity of each mod. The number gives no permission to change the entity (refer to [Who can change entities](/modding/world/ownership/)).

## `shape`

```wit
variant shape {
  %box(vec3),
  sphere(f32),
  capsule(tuple<f32, f32>),
  cylinder(tuple<f32, f32>),
}
```

| In the contract | In the crate | Values |
|---|---|---|
| `box` | `Shape::Box(Vec3)` | The full length of the shape along `x`, `y` and `z` |
| `sphere` | `Shape::Sphere(f32)` | The distance from the middle to the surface |
| `capsule` | `Shape::Capsule(f32, f32)` | The distance from the middle line to the surface, then the length of the straight part. The length does not include the two ends |
| `cylinder` | `Shape::Cylinder(f32, f32)` | The distance from the middle line to the surface, then the full height |

- The middle of the shape is at `at`. The middle line of a `capsule` and of a `cylinder` is parallel to `y` before `rotation` turns the shape.
- These are the four types of the key `shape` of an archetype (refer to [`[[declares.archetype]]`](/modding/mod/manifest/#declaresarchetype)).
- A value of a `shape` that is not above 0 is not permitted. Give values above 0.

## `exclude`

```wit
variant exclude {
  entities(list<entity>),
  every-entity,
}
```

| In the contract | In the crate | The line or the shape goes through |
|---|---|---|
| `entities` | `.exclude(&[Entity])` | The entities in the list. With an empty list, no item |
| `every-entity` | `.exclude_every_entity()` | All entities. Thus only the map stays |

- The host does not examine the numbers in the list. A number of no entity gives no error.
- The limit of the list counts each number in the list, also a number that is in it two times.
- The line or the shape goes through all the colliders of an entity in the list.
- A line or a shape does not touch a part of an entity (refer to [`part`](/reference/entity/#part)). Thus the number of a part in the list does not remove an item. Put the number of the entity in the list.

## Items that a line or a shape touches

| Item | Collider | `raycast` | `intersections` |
|---|---|---|---|
| The map | Colliders of the surfaces of the map | Touches it | Gives it |
| A body | The collider that the engine gives a body. It can also have the collider of an instance, from the rows below | Touches it | Gives it |
| An instance that is not a body, of an archetype with a `shape` | One collider of the `shape`, if `solid`, `interact` or `contact` is `true` | Touches it. It goes through when `solid` and `interact` are `false` | Gives it |
| An instance of an archetype with a `model` and no `shape` | Colliders of the surfaces of its model, if `interact` or `contact` is `true` | Touches it. It goes through when `solid` and `interact` are `false` | Gives it |
| An instance with no collider | None | Goes through it | Does not give it |

- `solid` is `true` when the archetype does not give it.
- The collider of an instance keeps its dimensions when the `scale` of the entity changes. The collider that the engine gives a body changes with its `scale`.
- When a body has the two colliders, a line touches the nearer collider.
- The colliders of the map and of a model are surfaces. A shape that is fully in such a collider, and touches none of its surfaces, does not touch it.

## `raycast`

The line starts at `origin` and goes along `direction`.

- The host makes the length of `direction` 1. A `direction` with a length that is 0, `NaN` or `inf` gives none.
- The line touches an item only at a distance below `max-distance`. A `max-distance` that is not above 0 gives none. The host sets no largest value.
- The result is the item with the smallest distance from `origin`.
- A line that starts in the collider of a `shape` or of a body touches that collider at `origin`, with `distance` 0. Thus a line that starts in the body of the mod must have that body in `exclude`.

## `intersections`

The shape has its middle at `at`, and `rotation` turns it.

- The host does not change the length of `rotation`. Give a `quat` with the length 1.
- The shape touches an item when the two have one or more points in the same position. The item does not have to be fully in the shape.
- The shape is not in the world. It does not stop an item.
- The result gives each item one time. It gives the map one time, and an entity with many colliders one time.
- No rule sets the sequence of the items in the result.

## Limits

Each function gives the `error` record of the contract (refer to [types](/reference/types/)). In Rust, the method `kind` of the error gives the `ErrorKind`. The host applies each limit.

| Limit or cause | Function | Result |
|---|---|---|
| More than 1024 numbers in the list of `exclude` | The two | Code 2, `TooLarge`. The message is `<function> refused: <count> entities to leave out, past the cap of 1024; name fewer, or leave out every entity to meet the map alone` |
| More than 1024 items touch the shape | `intersections` | The first 1024 items that the host finds, with no error. Thus a result of 1024 items possibly does not give all the items |
| A value of a `shape` that is not above 0 | `intersections` | Not permitted. Give values above 0 |
| The engine gives no result in 10 seconds | The two | Code 100, `Other`. The message is `<function>: the host gave no answer within 10s` |
| The result does not come back from the engine | The two | Code 100, `Other`. The message is `<function> dropped before result` |
| The link between the mod and the engine is closed | The two | Code 100, `Other`. The message is `the modding bridge is closed` |

## Example

These two functions are code of a server half.

- `ground_height` finds the height of the map at the point (`x`, `z`). The line starts at the height 100 m and goes down. It goes through all entities. Thus it can touch only the map.
- `entities_near` finds the entities that touch a `Shape::Sphere` with a distance of 5 m from its middle to its surface. The body `own_body` is not in the result.
- `Result` is the `Result` type of the crate `ironlark`, with the error of the contract.

```rust
// `Vec3`, `Quat`, `Entity`, `PhysicsObject`, `Shape`, `Result` and `spatial` come from this import.
use ironlark::server::prelude::*;

/// The height of the map at the point (x, z), or none when the line touches no map.
pub async fn ground_height(x: f32, z: f32) -> Result<Option<f32>> {
    let origin = Vec3::new(x, 100.0, z);
    let down = Vec3::new(0.0, -1.0, 0.0);
    let hit = spatial::raycast(origin, down, 200.0)
        .exclude_every_entity()
        .await?;
    Ok(hit.map(|hit| hit.position.y))
}

/// The entities that touch a sphere with a radius of 5 m at `centre`, but not `own_body`.
pub async fn entities_near(centre: Vec3, own_body: Entity) -> Result<Vec<Entity>> {
    let found = spatial::intersections(Shape::Sphere(5.0), centre, Quat::IDENTITY)
        .exclude(&[own_body])
        .await?;
    let mut entities = Vec::new();
    for object in found {
        match object {
            PhysicsObject::Player { body, .. } => entities.push(body),
            PhysicsObject::Entity(entity) => entities.push(entity),
            PhysicsObject::MapGeometry => {}
            // `PhysicsObject` is `#[non_exhaustive]`. Thus a `match` on it must have this arm.
            _ => {}
        }
    }
    Ok(entities)
}
```

## Related

- [entity](/reference/entity/) gives the functions that read and change an entity of a result.
- [types](/reference/types/) gives the `error` record and the other values that all interfaces use.
