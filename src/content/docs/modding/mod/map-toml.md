---
title: "map.toml keys"
description: "This page gives each key of the map.toml file with its type and its effect."
kind: reference
area: modding
sidebar:
  order: 45
---

`map.toml` is the file that makes a mod a map mod. It is in the folder of the mod, in the same folder as `mod.toml`. A map mod gives the world of a session: the ground, the objects and the light (refer to [Make a map](/modding/maps/)).

- The engine reads `map.toml` of each mod in the content folder when a session starts. The content folder is the folder that contains the folder `workshop`.
- The engine reads `map.toml` only in a folder that also has a `mod.toml`.
- In `mod.toml`, a map has the same keys as other mods. The key `roles` has no value `map`.
- The host selects the map of a session with `--map <author>:<mod>` (refer to [ironlark-game command line](/reference/command-line/)) or with `map` in `[session]` (refer to [server.toml keys](/server/configuration/)).

This page uses three words for the parts of the file:

| Word | Part of the file |
|---|---|
| table | A group that starts with `[name]`, for example `[map]` |
| key | A line `key = value` |
| record | A value `{ ... }` in a list |

## An example

```toml
[map]
gltf = "meadow.glb"
spawn_points = [
    { position = [0.0, 2.0, 0.0], yaw = 0.0 },
    { position = [6.0, 2.0, 6.0], yaw = 90.0 },
]

[environment]
sun_direction = [-0.8, -0.4, 0.0]
sun_illuminance = 10000.0
shadows = true
```

## `[map]`

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `gltf` | text | yes | The path of the map file, from the folder of the mod. The map file is a glTF file: `.glb`, or `.gltf` with its other files (refer to [The map file](#the-map-file)). |
| `spawn_points` | list of records | no | The spawn points of the map. A spawn point is a position and a direction that the map gives for a new body. With no list or an empty list, the engine uses one point, with `position` `[0.0, 5.0, 0.0]` and `yaw` 0. Default `[]`. |

When the automatic spawn of the host is on, the host puts the body of each new player at a random spawn point (refer to [spawn](/reference/spawn/)). The server half of a mod gets the spawn points with the function `spawn-points` (refer to [map-api](/reference/map-api/)).

### A spawn point

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `position` | three numbers, `[x, y, z]` | no | The position (`m`). `y` points up. Default `[0.0, 0.0, 0.0]`. |
| `yaw` | number | no | The turn about `y` (`degrees`). With `yaw` 0, the body looks to `-z`. A value more than 0 turns the body counterclockwise when you look down on it. Default `0.0`. |

## `[environment]`

This table gives the light of the map that comes from one direction. The table and each key in it are optional.

| Key | Type | Necessary | Effect |
|---|---|---|---|
| `sun_direction` | three numbers, `[x, y, z]` | no | The direction in which the light goes. A value with a length of zero gives the default direction. Default `[-0.8, -0.4, 0.0]`. |
| `sun_illuminance` | number | no | The quantity of light that falls on a surface that is turned to the light (`lux`). Default `10000.0`. |
| `shadows` | `true` or `false` | no | `true`: objects stop this light. `false`: this light goes through objects. With each value, objects stop this light in small areas near the points where they touch. Default `true`. |

## A key or value that is not correct

| Defect | Effect |
|---|---|
| A key that this page does not give, in `[map]` or at the top level of the file | The file is not correct. |
| A value of a different type, in each table | The file is not correct. |
| No `[map]`, or no `gltf` in it | The file is not correct. |
| A TOML error | The file is not correct. |
| A key that this page does not give, in a spawn point or in `[environment]` | The engine ignores the key and writes no message in the log. |

When the file is not correct, the engine writes the cause in the log, and the map is not in the list of maps. A session on that map ends (refer to [The messages of the engine](#the-messages-of-the-engine)).

## The map file

- The engine loads only the first scene of the file.
- A value of 1 in the file is 1 m in the session. `y` points up.
- An object or a shape with a name that starts with `col_` becomes a collider, and the engine does not show it. Capital letters in `col_` have no effect. A collider is a shape that the engine uses to find a contact.
- The collider has the position, the turn and the dimensions of the file. The shapes of the child objects of a `col_` object also become colliders.
- The other objects have no collider. A body does not touch them, and a search does not find them (refer to [Find ground and entities](/modding/world/spatial/)).
- A shape of a collider must have an index list with 3 or more values, and `NORMAL` values. If it does not have them, the engine cannot make the collider.
- Objects do not stop the light that comes from a light source of the type `directional` in the map file.

## The messages of the engine

When a session starts, the engine writes these lines in the log:

| When | Level | Log line |
|---|---|---|
| The engine cannot read `map.toml`. The map is not in the list of maps. | `WARN` | `map discovery: cannot read <path of map.toml>` |
| `map.toml` is not correct. The map is not in the list of maps. | `WARN` | `map discovery: invalid <path of map.toml>: <cause>` |
| The engine found the maps. | `INFO` | `map discovery: <author>:<mod>, <author>:<mod>` |
| The engine found no map. | `INFO` | `map discovery: no maps under <path of the folder workshop>` |
| The session is on a map that is not in the list of maps. | `ERROR` | `Map: '<author>:<mod>' not in registry; available: ["<author>:<mod>", "<author>:<mod>"]` |
| The engine starts to load the map. | `INFO` | `Map: loading '<author>:<mod>' (gltf=<value of gltf>)` |
| The engine cannot load the map file. | `ERROR` | `Map: '<author>:<mod>' failed to load: <cause>` |
| The engine read the map file. | `INFO` | `Map: scene ready, <number> col_* node(s)` |
| A shape of a collider has no index list, less than 3 values in its index list, or no `NORMAL` values. | `ERROR` | `Map: '<author>:<mod>' collider '<shape>' cannot be built: its mesh has no triangles` |
| The shape of a collider is not available. | `ERROR` | `Map: '<author>:<mod>' collider '<shape>' cannot be built: its mesh is gone` |
| The map loaded. | `INFO` | `Map: loaded` |

- In the line `map discovery: invalid`, `<cause>` starts with the line and the column in the file. The text of the error is on the last line. For a key in `[map]`, an example is ``unknown field `spawns`, expected `gltf` or `spawn_points` ``. For a table at the top level, an example is ``unknown field `extra`, expected `map` or `environment` ``.
- `<number>` is the number of objects and shapes with a `col_` name.
- `<shape>` is the name of the shape. If the shape has a material with a name, the engine adds `.` and the name of the material.

When the session ends for one of these causes, the program stays open. The engine writes a message that starts with `State transition: GameLoop` and ends with `Disconnecting (<text>)`:

| Cause | `<text>` |
|---|---|
| The map is not in the list of maps. | `Map '<author>:<mod>' is not installed` |
| The engine cannot load the map file. | `Map '<author>:<mod>' failed to load` |
| The engine cannot make a collider. | `Map '<author>:<mod>' has a collision mesh '<shape>' that cannot be built: <cause>` |
| A machine that connects has no map mod with the ID of the map of the host. | `this session is on the map <author>:<mod>, which is not installed here` |

A machine that connects compares only the ID of the map. It loads the map mod with that ID from its content folder.
