---
kind: reference
area: reference
title: "entity"
description: "The functions with which the server half of a mod adds, finds, changes and removes entities, and gives a player the control of a body."
sidebar:
  order: 12
---

The `entity` interface lets the server half of a mod add an entity to the world, find it, change it and remove it.

An entity is an item in the world of a session, for example a container, a tool or the body of a player. The engine knows each entity by one number. A spawn is the operation that adds an entity to the world. An archetype is a type of entity that a mod declares in its `mod.toml` file (refer to [`[[declares.archetype]]`](/modding/mod/manifest/#declaresarchetype)). A body is an entity that the engine moves on the ground, or that a player controls. It is one of these:

- The body that the engine gives a player. The engine moves it on the ground.
- An instance of an archetype that declares `ground` and a `shape`, from its spawn. The engine moves it on the ground.
- An instance of an archetype with a `shape` and no `ground`, while a player controls it. The engine does not move it.

This page uses the word "body" only for these entities.

The keys of a player move an instance only if its archetype declares `ground` (refer to [Make an entity walk](/modding/world/walking-bodies/)). When a player gets the control of an instance with no `ground`, the engine writes a `WARN` line in the log. The host and each machine of the session write it, with this text:

```
archetype '<kind>' writes no ground group, so nothing moves its body
```

`<kind>` is the archetype, in the form `<author>:<mod>/archetype/<name>`.

The interface is part of the contract between the engine and a mod. The contract is the file [`host.wit`](/host.wit): the functions that the engine and a mod give each other. In `host.wit`, only the block `server-mod` imports this interface. Thus only the server half of a mod can use it. The server half is the part of the mod that operates on the host of the session.

These functions are on different pages:

- `get-component` reads the fields of a component of an entity (refer to [entity-reads](/reference/entity-reads/)).
- The functions of `entity-states` read and move the state machines of many entities in one call (refer to [entity-states](/reference/entity-states/)).
- The components of the engine and their fields are on a different page (refer to [Engine components](/reference/components/)).

## Function groups

| Group | Functions |
|---|---|
| [Add and remove an entity](#add-and-remove-an-entity) | `spawn-plan` (a resource), `spawn`, `despawn` |
| [Find an entity](#find-an-entity) | `set-id`, `id`, `find`, `by-id`, `part` |
| [Write a component](#write-a-component) | `set-component` |
| [Show a model](#show-a-model) | `show-model`, `withdraw-model`, `current-model`, `models` |
| [Play an animation](#play-an-animation) | `play-animation`, `stop-animation`, `animations` |
| [Move a state machine](#move-a-state-machine) | `enter-state`, `current-state` |
| [Control a body](#control-a-body) | `control`, `release`, `set-facing` |

In Rust, `entity` is an `Entity` of the crate `ironlark`. The `prelude` module of `ironlark::server` gives `Entity`, `Player`, `SpawnPoint`, `AtEnd`, `Facing`, `PlayedAnimation`, `ShownModel`, `BodyModels` and `world`. Each function of the contract with `async` has `.await` in Rust. `find` and `by-id` do not have `async`.

## Refusals

Each refusal is an `error` with a `code`, a `message` and `data`. The `message` gives the cause. Only the codes 7 and 10 put a value in `data`. In the crate, `error.kind()` gives the `ErrorKind`.

| Code | `ErrorKind` |
|---|---|
| 1 | `Refused` |
| 2 | `TooLarge` |
| 3 | `NotDeclared` |
| 6 | `NotCarried` |
| 7 | `NoTransition` |
| 8 | `Gone` |
| 9 | `Unavailable` |
| 10 | `AlreadyInState` |
| 12 | `DecidedByPlayer` |
| 100 | `Other` |

### Entity numbers

The session does not give one entity number to two entities. Each function with an `entity` input examines the number, and can give one of these codes:

| Code | When |
|---|---|
| 8 | The number is 0 |
| 8 | The entity is not in the world, and it does not come back |
| 9 | The number is of a part, and the model that the entity of the part shows has no such part. The part can come back when the entity shows a different model. |
| 1 | The session did not give this number |

Each function with `async` also gives code 100 when the engine cannot get the call, or does not reply in 10 seconds.

## The rule of who can change an entity

Each mod can read each entity. The functions in the table below, and `enter-state-of-each` of the interface `entity-states`, examine this rule at each call. The mod can change the entity when one of these conditions is correct:

1. The mod did the spawn of the entity.
2. The mod declares the archetype of the entity, and no player controls the entity.
3. A player controls the entity, and an act of that player in the table of acts gives the mod a time to change it.
4. A player controls the entity, the function is `set-component`, and the list `body-permissions` in `[mod]` of the mod names that component (refer to [Show text above players](/modding/presentation/body-decoration/)).
5. A `[grants]` row of the server gives the mod `write` on the entities that a different mod added. The row gives the name of that mod, or the value for all mods (refer to [Give mods more rights](/server/grants/)). This condition does not apply to a body, and the write does not add a component.

The configuration of the server can stop the conditions 2, 3 and 4 for one mod, on each body that the mod did not spawn. In all other conditions, the function gives code 1 (refer to [Who can change entities](/modding/world/ownership/)).

A tick is one step of the time of the world, 64 in each second. These acts of a player give a mod a time to change the body of that player:

| Act of the player | Time | Functions |
|---|---|---|
| The player uses an entity of the mod | 128 ticks (2 seconds) after the use | `set-component`, `enter-state`, `play-animation`, `show-model` |
| The body of the player touches an entity of the mod | 16 ticks (0.25 seconds) after the mod handles the touch. Before the mod handles it, the touch gives no time. | `set-component`, `enter-state`, `play-animation`, `show-model` |
| The player pushes a key, and the client half of the mod sends it to the server half as a request | 128 ticks (2 seconds) after the tick of the key push | `play-animation`, `show-model` |

The client half is the part of the mod that operates on the machine of each player. No act of a player gives a time for `set-facing`.

This table tells which functions examine the rule:

| Function | Rule | Different condition |
|---|---|---|
| `spawn` | No | Each mod can spawn each archetype |
| `despawn` | No | Refer to `despawn` |
| `set-id` | No | Only the owner of the entity |
| `id`, `find`, `by-id`, `part` | No | A read |
| `set-component` | Yes | |
| `show-model` | Yes | |
| `withdraw-model` | No | Only the mod that shows the model |
| `current-model`, `models` | No | A read |
| `play-animation` | Yes | |
| `stop-animation` | No | Only the mod that started the play |
| `animations` | No | A read |
| `enter-state` | Yes | |
| `current-state` | No | A read |
| `control` | Only for an entity that is not a body | Only the gamemode |
| `release` | Only for an entity that is not a body | Only the gamemode |
| `set-facing` | Yes, with no act of a player | |

## Add and remove an entity

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `spawn-plan` (a resource), its `model` and `id`, then `spawn` | `Entity::spawn(archetype, at)`, `.model(model)`, `.id(id)` | The number of the new entity |
| `despawn` | `entity.despawn()` | None |

### `spawn`

```wit
record spawn-point { position: vec3, yaw: f32 }

resource spawn-plan {
  constructor(archetype: archetype-id, at: spawn-point);
  model: func(model: model-id);
  id: func(id: string);
}

spawn: async func(plan: spawn-plan) -> result<entity, error>;
```

- World: `server-mod`.
- Rule: each mod can spawn each archetype, also an archetype of a different mod. The mod that calls `spawn` is the mod that did the spawn of the entity.
- Rust: `Entity::spawn(archetype, at).model(model).id(id).await` gives `Result<Entity>`. `.model` and `.id` are optional.

| Input | Type | Value |
|---|---|---|
| `archetype` | `archetype-id`, a `u32` | The archetype. The function `archetype` of the [`resolve`](/reference/resolve/) interface gives the number of a name. In Rust, it is an item that `declares!` makes, for example `archetype::Container`, or an `ArchetypeId`. `declares!` is the macro of the crate that reads the `mod.toml` file. |
| `at.position` | `vec3` | The position, in `m` |
| `at.yaw` | `f32` | The turn around the up direction, in `rad` |
| `model` | `model-id`, optional | The spawn model. The entity shows it only when no mod shows a model with `show-model`. |
| `id` | `string`, optional | The `id` of the entity from its first tick, with the rules of `set-id`. |

The result is the number of the new entity. A `rig-spec` is a set of bones, and each model and each animation maps onto one `rig-spec` (refer to [`[[declares.rig-spec]]`](/modding/mod/manifest/#declaresrig-spec)). `spawn` uses the `spawn-plan` one time, also when it gives a refusal. After a refusal, the world has no new entity.

| Code | When |
|---|---|
| 3 | The session did not give the `archetype-id` or the `model-id` |
| 3 | The session has no loaded archetype or model with that name |
| 1 | The archetype has no model, or its model has no bones, and the `spawn-plan` has a `model` |
| 1 | The `model` has no bones |
| 1 | The `model` and the model of the archetype have different `rig-spec` values |
| 1 | The `id` does not have the form of an `id`, or a different entity has it |
| 100 | The session has no more entity numbers, or the engine did not reply |

### `despawn`

```wit
despawn: async func(entity: entity) -> result<_, error>;
```

- World: `server-mod`.
- Rule: the mod that did the spawn can remove the entity. The gamemode is the one mod that the session selects as its gamemode (refer to [What a gamemode does](/modding/gamemodes/)). It can remove each entity that a different mod added, but not a body. A `[grants]` row can give a mod `remove` on the entities of a different mod, or of all mods. Then the mod can remove those entities, but not a body.
- Rust: `entity.despawn().await` gives `Result<()>`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity`, a `u64` | The entity to remove |

The engine removes the entity and its parts from the world. If a player controls the entity, the engine releases it first. Then each function with this number gives code 8.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | No mod did the spawn of the entity, for example an entity of the map |
| 1 | The mod cannot remove the entity with the rule above |
| 1 | The number is of a part |

## Find an entity

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `set-id` | `entity.set_id(id)` | None |
| `id` | `entity.id()` | The full `id`, or none |
| `find` | `world::find_entities(id)` | The entities with this full `id`, or with a longer full `id` that starts with it |
| `by-id` | `world::entity_by_id(id)` | The entity with this full `id`, or none |
| `part` | `entity.part(path)` | The number of a part of the model |

The owner of an entity is the mod that did the spawn. If no mod did the spawn, the owner is the mod that declares its archetype. Each mod can read each `id`.

### `set-id`

```wit
set-id: async func(entity: entity, id: string) -> result<_, error>;
```

- World: `server-mod`.
- Rule: only the owner of the entity can give its `id`. A `[grants]` row and the acts of a player do not change this rule.
- Rust: `entity.set_id(id).await` gives `Result<()>`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity, or a part of it |
| `id` | `string` | One or more names with `/` or `:` between them |

Each name has only the letters `a` to `z`, the numbers `0` to `9` and `-`. A name starts with a letter or a number, does not end with `-` and does not have `--`. The full `id` is `<owner>/entity/<id>`, with the name of the owner mod, for example `author:stores/entity/container/first`. A second `set-id` on the same entity replaces its `id`.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The mod is not the owner of the entity. The `message` gives the owner. |
| 1 | The entity has no owner, for example an entity of the map that is not an instance of an archetype |
| 1 | A name of the `id` does not have the correct form |
| 1 | A different entity has the same full `id` |

### `id`

```wit
id: async func(entity: entity) -> result<option<string>, error>;
```

- World: `server-mod`.
- Rule: each mod can read each `id`.
- Rust: `entity.id().await` gives `Result<Option<String>>`.

The result is the full `id` of the entity or of the part. It is none when the owner gave no `id`.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |

### `find`

```wit
record entity-page { entities: list<entity>, resume: option<string> }

find: func(id: string, resume: option<string>) -> result<entity-page, error>;
```

- World: `server-mod`.
- Rule: each mod can find the entities of each mod.
- Rust: `world::find_entities(id)` gives `Result<Vec<Entity>>`. It reads all the pages.

| Input | Type | Value |
|---|---|---|
| `id` | `string` | A full `id`, for example `author:stores/entity/container` |
| `resume` | `option<string>` | None for the first page. Then the `resume` of the page before. |

The result has the entity with the full `id` that is `id`. It also has each entity with a full `id` that continues after `id` with `/` or `:`. Thus `author:stores/entity/container` finds `author:stores/entity/container/first`, but not `author:stores/entity/container-2`. An empty `id` finds all the entities with an `id`.

The entities are in the sequence of their full `id` text. A page has a maximum of 256 entities. If more entities follow, `resume` is the full `id` where the next page starts.

`find` does not wait for the world, and it gives no refusal in a session.

### `by-id`

```wit
by-id: func(id: string) -> result<option<entity>, error>;
```

- World: `server-mod`.
- Rule: each mod can find the entities of each mod.
- Rust: `world::entity_by_id(id)` gives `Result<Option<Entity>>`.

The result is the entity with the full `id` that is `id`. It is none when no entity has that full `id`. `by-id` does not wait for the world, and it gives no refusal in a session.

### `part`

```wit
part: async func(entity: entity, path: string) -> result<entity, error>;
```

- World: `server-mod`.
- Rule: each mod can find the parts of each entity.
- Rust: `entity.part(path).await` gives `Result<Entity>`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | An entity, or a part |
| `path` | `string` | The path of a part in the file of the model, for example `body/skin` |

The result is the number of the part. The same path gives the same number while the entity stays in the world. An empty `path` gives the number of `entity`. For a part, the path continues from the path of that part.

After a spawn, the model can load in a subsequent tick. Until then, `part` gives code 100. Use `part` again in a subsequent tick.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 100 | The model that the entity shows has no part with this path |
| 100 | The session has no more entity numbers |

## Write a component

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `set-component` | `entity.set_component(component)`, then one method for each field | None |
| `set-component` | `entity.set_field(field, value)` | None |
| `set-component` | `entity.set_component_by_id(component).field(field, value)` | None |
| `set-component` | `set_translation`, `set_rotation`, `set_scale`, `set_label`, `show_label_through_walls`, `hide_label_behind_walls`, `set_base_color` | None |

### `set-component`

```wit
record component-field { field: field-id, value: field-value }

set-component: async func(entity: entity, component: component-id, fields: list<component-field>) -> result<_, error>;
```

- World: `server-mod`.
- Rule: [the rule of who can change an entity](#the-rule-of-who-can-change-an-entity).
- Rust: the calls in the table above. Each gives `Result<()>` after `.await`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity, or a part of it |
| `component` | `component-id`, a `u32` | The component. `resolve.component` gives it. |
| `fields` | `list<component-field>` | The fields to write. `resolve.field` gives each `field-id`. |

`component-field` is the record of the [entity-reads](/reference/entity-reads/) interface. Its `value` is a [`field-value`](/reference/types/#field-value). A write of `label` adds that component to the entity. A write does not add `transform` or `material`.

`label` keeps the mod that wrote it. While its fields do not have their start values, only that mod can change it. Each mod with the rule can do a write that puts all its fields back to their start values.

| Code | When |
|---|---|
| 3 | The session did not give the `component-id` or a `field-id` |
| 3 | A `field-id` is a field of a different component |
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The mod cannot change the entity with the rule |
| 100 | `fields` has the same field two times |
| 100 | A number is `NaN`, `inf` or `-inf` |
| 100 | A text has more than 256 bytes |
| 100 | A text has a control sign, for example a new line |
| 100 | A text has no sign that you can see |
| 100 | A value does not have the type of its field |
| 100 | A field of a component of the engine does not have this name |
| 100 | The entity does not have the component, and a write does not add it |
| 100 | The condition that lets the mod write is a `[grants]` row, and the entity does not have the component |
| 100 | A different mod wrote `label`, and after the write, its fields do not have their start values |
| 100 | The entity has no material, for a write of `material` |

## Show a model

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `show-model` | `entity.show_model(model)` | A `ShownModel` |
| `withdraw-model` | `shown.withdraw()`, with `shown` a `ShownModel` | None |
| `current-model` | `entity.current_model()` | The `ModelId` that the entity shows |
| `models` | `entity.models()` | A `BodyModels` |

These functions operate on an entity with a model, not only on a body. Each mod can show one model on an entity. The entity shows the newest model that a mod shows. If no mod shows a model, the entity shows its spawn model, or the model of its archetype.

### `show-model`

```wit
show-model: async func(entity: entity, model: model-id) -> result<_, error>;
```

- World: `server-mod`.
- Rule: [the rule of who can change an entity](#the-rule-of-who-can-change-an-entity).
- Rust: `entity.show_model(model).await` gives `Result<ShownModel>`. `model` is an item that `declares!` makes, for example `model::Container`, or a `ModelId`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity. Its archetype has a model with bones. |
| `model` | `model-id`, a `u32` | The model. `resolve.model` gives it. |

The model replaces the model that this mod showed on the entity before.

| Code | When |
|---|---|
| 3 | The session did not give the `model-id`, or it has no loaded model with that name |
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The mod cannot change the entity with the rule |
| 1 | The entity shows no model. It is a `shape` only, or it is the body that the engine gives a player. |
| 1 | The model of the archetype has no bones |
| 1 | `model` has no bones |
| 1 | `model` and the model of the archetype have different `rig-spec` values |
| 100 | The session did not start its ticks |

### `withdraw-model`

```wit
withdraw-model: async func(entity: entity, shown-by: source-id, model: model-id) -> result<_, error>;
```

- World: `server-mod`.
- Rule: each mod can remove only the model that it shows. The rule of who can change an entity does not apply.
- Rust: `shown.withdraw().await` gives `Result<()>`. `show_model` and `models` give the `ShownModel`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity |
| `shown-by` | `source-id`, a `u32` | The mod that shows the model. `resolve.own-source` gives the number of this mod. |
| `model` | `model-id` | The model |

The model goes off the entity. The spawn model stays.

| Code | When |
|---|---|
| 3 | The session did not give the `model-id` |
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | `shown-by` is not the mod that calls the function |
| 8 | The mod does not show `model` on the entity. It removed it, or it showed a different model after it. |
| 100 | The session did not start its ticks |

### `current-model`

```wit
current-model: async func(entity: entity) -> result<model-id, error>;
```

- World: `server-mod`.
- Rule: each mod can read each entity.
- Rust: `entity.current_model().await` gives `Result<ModelId>`.

The result is the model that the entity shows.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The entity shows no model. It is a `shape` only, or it is the body that the engine gives a player. |
| 100 | The session did not start its ticks |

### `models`

```wit
record shown-model { model: model-id, shown-by: source-id }
record body-models { %own: model-id, shown: list<shown-model> }

models: async func(entity: entity) -> result<body-models, error>;
```

- World: `server-mod`.
- Rule: each mod can read each entity.
- Rust: `entity.models().await` gives `Result<BodyModels>`, with the fields `own` and `shown`. `.current()` gives the model that the entity shows.

| Field | Value |
|---|---|
| `own` | The spawn model of the entity, or the model of its archetype |
| `shown` | The model that each mod shows on the entity, the newest first. The first one is the model that the entity shows. |

The refusals are the refusals of `current-model`.

## Play an animation

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `play-animation` | `entity.play_animation(animation, at_end)`, optional `.until(states)` | A `PlayedAnimation` |
| `play-animation` | `entity.play_animation_blend(animations)`, optional `.until(states)` | A `PlayedAnimation` of many animations |
| `stop-animation` | `played.stop()`, with `played` a `PlayedAnimation` | None |
| `animations` | `entity.animations()` | A `Vec<PlayedAnimation>` |

### `play-animation`

```wit
enum at-end { finish, loop, stay }

play-animation: async func(entity: entity, animations: list<animation-id>, at-end: at-end, until: list<state-id>) -> result<u64, error>;
```

- World: `server-mod`.
- Rule: [the rule of who can change an entity](#the-rule-of-who-can-change-an-entity).
- Rust: `entity.play_animation(animation, at_end).await` plays one animation. `entity.play_animation_blend(animations).await` plays many animations with `loop`. `.until(states)` before `.await` gives `until`. Each gives `Result<PlayedAnimation>`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity. Its archetype has a model with bones. |
| `animations` | `list<animation-id>` | One animation, or a maximum of 8 animations. `resolve.animation` gives each number. In Rust, it is an item that `declares!` makes, for example `animation::LidUp`. |
| `at-end` | `at-end` | `finish`: the animation stops at its end. `loop`: it starts again. `stay`: it stays on its last frame. |
| `until` | `list<state-id>` | A maximum of 8 states. The play stops when the entity goes into one of them. |

With more than one animation, the engine uses the forward speed of the entity:

- Each animation has a forward speed. It is the `velocity-forward` of its `[[declares.animation]]` block. If the block has no `velocity-forward`, the engine measures the speed. It uses the bones that touch the ground, or the travel in the animation.
- The two animations with the forward speeds nearest below and above the speed of the entity play at the same time. The nearer animation has the larger effect on the bones. The two effects add to 1.
- Below the lowest forward speed, only the slowest animation plays. Above the highest forward speed, only the fastest animation plays.
- For a body that the engine moves on the ground, the animations follow the distance that the body moves. One play of an animation is the distance of its forward speed times its length. The engine measures this speed on the model that the body shows, from the bones that touch the ground or from the travel. If it cannot, it uses `velocity-forward`. Between two forward speeds, the animations do not play faster than the faster animation at its forward speed.
- For an entity that is not a body, each animation plays at the speed of the entity divided by its forward speed. This rate is a maximum of 2. It is a minimum of 0.5, or 0 when the slowest animation has the forward speed 0.
- An animation with the forward speed 0 plays at the rate 1.

The play replaces the play of this mod on the entity. An entity shows only the 2 newest plays. The engine waits for the files of the animations, then gives the result. The result is the tick when the play starts. That tick and the mod identify the play for `stop-animation`.

| Code | When |
|---|---|
| 2 | `animations` or `until` has more than 8 items. The engine examines this first. |
| 3 | The session did not give an `animation-id` or a `state-id`. The `message` gives its position in the list. |
| 3 | An animation did not load in this session |
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The mod cannot change the entity with the rule |
| 1 | The entity has no model, or the model of its archetype has no bones |
| 1 | An animation and the model of the archetype have different `rig-spec` values |
| 1 | `animations` is empty |
| 1 | `animations` has more than one animation, and `at-end` is not `loop` |
| 1 | One of many animations has no forward speed: it has no `velocity-forward`, and the engine cannot measure one |
| 1 | Two of many animations have the same forward speed |
| 1 | A newer play of the same mod came while this play waited for its files |
| 1 | An act of a player let the mod play, and that player stopped the control of the body while this play waited for its files |
| 6 | The entity does not have the state machine of a state in `until` |
| 10 | The entity is in a state of `until`. `data` is the `state-id` of that state, as 4 bytes with the low byte first. In Rust, `error.state()` gives it. |
| 100 | The session did not start its ticks |

### `stop-animation`

```wit
stop-animation: async func(entity: entity, played-by: source-id, start-tick: u64) -> result<_, error>;
```

- World: `server-mod`.
- Rule: each mod can stop only a play that it started. The rule of who can change an entity does not apply.
- Rust: `played.stop().await` gives `Result<()>`. `play_animation` and `animations` give the `PlayedAnimation`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity |
| `played-by` | `source-id` | The mod that plays the animation |
| `start-tick` | `u64` | The tick that `play-animation` gave |

The play stops for all players. A newer play of the same mod continues.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | `played-by` is not the mod that calls the function |
| 8 | The play is not on the entity. It is at its end, it stopped, or a newer play of the mod replaced it. |
| 100 | The session did not start its ticks |

### `animations`

```wit
record played-animation { animations: list<animation-id>, played-by: source-id, start-tick: u64 }

animations: async func(entity: entity) -> result<list<played-animation>, error>;
```

- World: `server-mod`.
- Rule: each mod can read each entity.
- Rust: `entity.animations().await` gives `Result<Vec<PlayedAnimation>>`.

The result has each play on the entity that did not stop and is not at its end, the newest first.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 100 | The session did not start its ticks |

## Move a state machine

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `enter-state` | `entity.enter_state(state)` | The state before the move |
| `current-state` | `entity.current_state::<M>()` or `entity.current_state_of(machine)` | The state, or none |

A state machine is a set of states that a mod declares (refer to [`[[declares.state-machine]]`](/modding/mod/manifest/#declaresstate-machine)). Each entity of an archetype has an instance of each state machine that the archetype names. In Rust, `declares!` makes one `enum` for each state machine, for example `state_machine::Lid` with the values `Lid::Closed` and `Lid::Open`.

### `enter-state`

```wit
enter-state: async func(entity: entity, state: state-id) -> result<state-id, error>;
```

- World: `server-mod`.
- Rule: [the rule of who can change an entity](#the-rule-of-who-can-change-an-entity).
- Rust: `entity.enter_state(state).await` gives `Result<S>`, with `S` the type of `state`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity |
| `state` | `state-id`, a `u32` | The state. `resolve.state` gives it. Its state machine is the state machine that moves. |

The result is the state that the state machine was in before the move. It is `state` when the state machine was in `state` before.

| Code | When |
|---|---|
| 3 | The session did not give the `state-id` |
| 3 | The mod has no `source-id` in this session |
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The mod cannot change the entity with the rule |
| 12 | A player controls the entity, the ground step moves it, and the ground step reads this state machine. The ground step is the part of the engine that moves a body. If `held-inputs` does not move this state machine, the client half of the mod on the machine of that player moves it with `enter-state-of-each`. If `held-inputs` moves it, the client half gets code 1, and the keys of the player move it (refer to [Make an entity walk](/modding/world/walking-bodies/)). |
| 6 | The entity does not have the state machine |
| 7 | The state machine has no permitted change from its state to `state`. `data` is the `state-id` of its state, as 4 bytes with the low byte first. |
| 100 | The state machine has `inside`, and the state machine that `inside` names is not in that state |
| 100 | The session did not start its ticks |

### `current-state`

```wit
current-state: async func(entity: entity, state-machine: state-machine-id) -> result<option<state-id>, error>;
```

- World: `server-mod`.
- Rule: each mod can read each entity.
- Rust: `entity.current_state::<M>().await` gives `Result<Option<M>>`, with `M` an `enum` that `declares!` makes. `entity.current_state_of(machine).await` gives `Result<Option<StateId>>`, for a state machine of a different mod.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The entity |
| `state-machine` | `state-machine-id`, a `u32` | The state machine. `resolve.state-machine` gives it. |

The result is the state of the state machine. It is none when the entity does not have the state machine. It is also none when the state machine has `inside`, and the state machine that `inside` names is not in that state.

| Code | When |
|---|---|
| 3 | The session did not give the `state-machine-id` |
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |

## Control a body

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `control` | `player.control(body)`, with `player` a `Player` | None |
| `release` | `player.release()` | None |
| `set-facing` | `entity.set_facing(facing)` | None |

In Rust, a hook gives the `Player`, for example `on_join` (refer to [server-api](/reference/server-api/)). A player controls one body at a time, and a body has one player at a time. The view of the player follows the body. The keys of the player move the body, but not an instance with no `ground` (refer to the list of bodies at the start of this page). The engine starts the hook `on-control-changed` for each change of control (refer to [server-api](/reference/server-api/#on-control-changed)). It does not start it for a player that is not in the list of players that the engine keeps for the mods.

### `control`

```wit
control: async func(player: session-id, entity: entity) -> result<_, error>;
```

- World: `server-mod`.
- Rule: only the gamemode of the session. It can give each body. It can give an entity that is not a body only with [the rule of who can change an entity](#the-rule-of-who-can-change-an-entity).
- Rust: `player.control(body).await` gives `Result<()>`.

| Input | Type | Value |
|---|---|---|
| `player` | `session-id`, a `u64` | The player |
| `entity` | `entity` | The body, or an instance of an archetype with a `shape` |

If a different player controls `entity`, the engine releases it from that player first. The body that `player` controlled before stays in the world, and no player controls it. If `player` controls `entity` at this time, the control does not change.

| Code | When |
|---|---|
| 1 | The mod is not the gamemode of the session. The engine examines this first. |
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The number is of a part |
| 1 | The entity is not a body, and the gamemode cannot change it with the rule |
| 8 | The player is not in the session |
| 1 | The session did not give this `session-id` |
| 100 | The entity is not a body, and it is not an instance of an archetype with a `shape` |

### `release`

```wit
release: async func(player: session-id) -> result<_, error>;
```

- World: `server-mod`.
- Rule: only the gamemode of the session.
- Rust: `player.release().await` gives `Result<()>`.

| Input | Type | Value |
|---|---|---|
| `player` | `session-id` | The player |

The player stops the control of its body. The body stays in the world with all its components. If the player controls no body, the call changes no item.

| Code | When |
|---|---|
| 1 | The mod is not the gamemode of the session. The engine examines this first. |
| 8 | The player is not in the session |
| 1 | The session did not give this `session-id` |

### `set-facing`

```wit
enum facing { view, travel }

set-facing: async func(entity: entity, facing: facing) -> result<_, error>;
```

- World: `server-mod`.
- Rule: [the rule of who can change an entity](#the-rule-of-who-can-change-an-entity), without the acts of a player.
- Rust: `entity.set_facing(facing).await` gives `Result<()>`, with `Facing::View` or `Facing::Travel`.

| Input | Type | Value |
|---|---|---|
| `entity` | `entity` | The body, or an instance of an archetype with a `shape` |
| `facing` | `facing` | `view`: at each tick, the body turns to the direction of the view of its player. `travel`: the body turns to the direction of its travel, at the `ground.turn-speed` of its archetype. When it does not move, it keeps its direction. |

The value stays when the control of the body changes. If no mod sets a value, a body that a player controls turns with `view`, and each other body turns with `travel`. An instance of an archetype with no `ground` does not turn. When its control stops, the value goes.

| Code | When |
|---|---|
| 1, 8, 9 | The entity number (refer to [Entity numbers](#entity-numbers)) |
| 1 | The mod cannot change the entity with the rule |
| 100 | The entity is not a body, and it is not an instance of an archetype with a `shape` |
| 100 | `facing` is `view`, and no player controls the entity |

## Example

These functions of a server half add a container, open it and close it.

- The `mod.toml` file of the mod `author:stores` has a `[[declares.model]]` block with `id = "container"`, and a `[[declares.animation]]` block with `id = "lid-up"`.
- It has a `[[declares.state-machine]]` block with `id = "lid"` and `states = ["closed", "open"]`.
- It has a `[[declares.archetype]]` block with `id = "container"`, `model = "container"` and `state-machines = ["lid"]`.
- The file of the model has bones, and the animation `lid-up` is in it.
- The `transitions` of `lid` let it change from `closed` to `open` and from `open` to `closed`.
- `declares!` reads `mod.toml` and makes `archetype::Container`, `animation::LidUp` and the `enum` `state_machine::Lid`.

```rust
// `Entity`, `SpawnPoint`, `AtEnd`, `Result` and `world` come from this import.
use ironlark::server::prelude::*;

mod protocol {
    ironlark::declares!();
}
use protocol::animation::LidUp;
use protocol::archetype::Container;
use protocol::state_machine::Lid;

// Adds a container with the `id` "container/first" and a label.
pub async fn add_container(at: SpawnPoint) -> Result<Entity> {
    let container = Entity::spawn(Container, at).id("container/first").await?;
    container.set_label("tools").await?;
    Ok(container)
}

// Opens the lid. The animation stays on its last frame until the lid is closed.
pub async fn open(container: Entity) -> Result<()> {
    container.enter_state(Lid::Open).await?;
    container
        .play_animation(LidUp, AtEnd::Stay)
        .until([Lid::Closed])
        .await?;
    Ok(())
}

// Closes the lid. The engine then stops the animation.
pub async fn close(container: Entity) -> Result<()> {
    container.enter_state(Lid::Closed).await?;
    Ok(())
}

// Finds the container by its full `id`. A different mod can use the same call.
pub fn first_container() -> Result<Option<Entity>> {
    world::entity_by_id("author:stores/entity/container/first")
}
```

## Related

- [entity-reads](/reference/entity-reads/) reads the fields of a component.
- [entity-states](/reference/entity-states/) reads and moves the state machines of many entities.
- [resolve](/reference/resolve/) gives the numbers of archetypes, models, animations, states and components.
- [Who can change entities](/modding/world/ownership/) gives more data about the rule of who can change an entity.
