---
title: "Mod limits"
description: "This page gives each limit that the engine applies to a mod, and the result for the mod at the limit."
kind: reference
area: modding
sidebar:
  order: 40
---

A mod is a folder of files and code that the engine loads into a session. The engine applies the limits on this page to each mod. The code of a mod has two halves. The server half operates on the host of the session. The client half operates on each machine in the session, the host too.

## The words in the tables

| Word | Meaning |
|---|---|
| Hook | A function of the code of a mod that the engine starts, for example `init` or `on-tick`. |
| Instance | The code of one half as the engine loads it on one machine. |
| Code `<n>` | The function gives an `error` with this code (refer to [types](/reference/types/#error)). |
| An error of the half | The engine stops the instance of the half on that machine. At the first error of the half in a session, the engine loads a new instance one time. At the second error, or at an error in `init`, the half is out of the session (refer to [When mod code runs](/modding/lifecycle/#when-an-error-occurs-in-the-code-of-a-mod)). |
| Out of the session | The half stops on that machine until the session ends. The engine does not load a new instance. |
| No sign | The mod gets no error and no hook start that tells it about the limit. |
| Tick | One step of the time of the world, 64 in each second. Each machine counts the ticks of that machine. |
| Signal bus | The area on one machine where the halves of one side send and get signals. The server halves have one, and the client halves have one. |

## The code of a half

These limits apply to each half (refer to [client-api](/reference/client-api/) and [server-api](/reference/server-api/)).

| Limit | Number | Where the engine applies it | Result for the mod |
|---|---|---|---|
| Time of one start of a hook | 400 parts of time (refer to the list below the table) | The machine of the half, while the hook operates | An error of the half. The log message contains `spent its call budget`. |
| Memory of one instance of the half | 128 MiB, or the value of `memory_mb` | The machine of the half, when the memory becomes larger | Out of the session |
| Items in one table of WebAssembly in one instance | 4096 | The machine of the half, when the table becomes larger | Out of the session |
| Tables of WebAssembly in one instance | 16 | The machine of the half | Out of the session |
| Memories of WebAssembly in one instance | 8 | The machine of the half | Out of the session |
| WebAssembly instances in one instance of the half | 32 | The machine of the half | Out of the session |
| Time that a function waits for the engine, for example `spawn`, `play-animation` or `request` | 10 seconds from when the engine accepts the work | The machine of the half, at the call | Code 100 |
| Ticks that wait for one half | 1 | The machine of the half | No sign. The new tick replaces the tick that waits. The engine does not add the `dt` of the replaced tick to the `dt` of the new tick. |
| Starts of `on-join`, `on-leave` and `on-control-changed` that wait for the server half | 32 | The host | A start of `on-leave` can come while the start of `on-join` for the same player waits. Then the engine removes the two starts. It also removes each start of `on-control-changed` for that player that waits. In other conditions, an error of the half. |
| Pushes and releases of keys that wait for one client half | 8 | The machine of the half | No sign. The engine discards the new push or release. |

The parts of time:

- The engine has a counter that increases by one each 5 ms. Each increase while the hook operates uses one part.
- A wait for the engine uses no parts. When the hook continues after a wait, and the counter increased during the wait, the hook uses one part.
- Thus a hook that does not wait can operate for approximately 2 seconds.
- The load of the half and its `init` use one set of 400 parts together. Each other start of a hook gets a new set of 400 parts.

The memory limit applies to each memory of the instance. The host sets `memory_mb` in the `[limits]` table of the configuration file of its machine (refer to [server.toml keys](/server/configuration/)). Each machine uses the value in its configuration file.

## Messages between halves

A signal is a message that a half sends to each half that started `subscribe` for it. A request is a message from a client half to the server half, and it gets a reply. `SERVER_MODS`, `CLIENT_MODS` and `CLIENTS` are the values that tell which halves get a signal (refer to [signal](/reference/signal/) and [request](/reference/request/)).

| Limit | Number | Where the engine applies it | Result for the mod |
|---|---|---|---|
| Bytes of data in one signal | 65536 bytes | The machine that sends, at the call | Code 2 |
| Bytes of data in one signal with `transit.keep = NEWEST` | 1024 bytes | The machine that sends, at the call | Code 2 |
| Bytes in the full name of a signal | 256 bytes | The machine of the half, at the call | Code 100 from `subscribe`, and from `signal` for `SERVER_MODS` and `CLIENT_MODS` |
| `SERVER_MODS` or `CLIENT_MODS` signals from one mod in one tick, on one signal bus | 16 signals | The machine that sends, at the call | Code 4 |
| `CLIENTS` signals from one mod in one tick | 16 signals | Each machine that gets the signal | No sign. The machine discards the signal and writes a `WARN` log message. On that machine, these signals and the `CLIENT_MODS` signals of the same mod use one count. |
| Signals of all mods that wait on one signal bus before the engine starts to give signals | 256 signals | The machine that sends, at the call | Code 4 and an `ERROR` log message |
| `CLIENTS` signals of all mods that wait before the engine starts to give signals | 256 signals | Each machine that gets the signal | No sign. The machine discards the signal and writes an `ERROR` and a `WARN` log message. |
| Calls of all mods of one machine that wait for the engine, `CLIENTS` signals too | 64 items | The machine of the call | A `CLIENTS` signal gets code 4. A different function that gives work to the engine, for example `play`, waits until the engine accepts the work. |
| Messages that wait to go from one machine to the other machines | 128 messages | The machine that sends, after the call | A signal: no sign. That machine does not get the signal. A `WARN` log message, for example `mod signal '<name>' to conn <n> failed: <cause>`. A request of a client half: code 1. |
| Signals that wait for one half | 64 signals | Each machine | No sign. That half does not get the signal. `ERROR` log message. |
| Bytes in one message to a different machine (refer to the text below the table) | 65536 bytes | The machine that sends | A signal: no sign. A request: code 100 at the end of the 10 seconds of the wait. |
| Bytes of data in one request | 65536 bytes | Each machine, at the call | Code 2 |
| Requests from one player to one mod | 16 at one time. The host adds 1 each tick, to a maximum of 16. | The host, when the request comes | Code 1 |
| Requests from one player to all mods together | 32 at one time. The host adds 2 each tick, to a maximum of 32. | The host, when the request comes | Code 1 |
| Requests that wait for the server half | 32 requests | The host, when the request comes | Code 1 |

A message to a different machine holds a `CLIENTS` signal, a request or a reply, with its name and some bytes that the engine adds. The count of these bytes changes with the values. Thus the data in such a message must be smaller than 65536 bytes by the name and these bytes.

## Entities in the world

An entity is an item in the world of the session. A use is a push of the key `E` by a player who looks at an entity, when the host accepts the push. A touch is a contact between the collider of an entity and a different item (refer to [entity](/reference/entity/)).

| Limit | Number | Where the engine applies it | Result for the mod |
|---|---|---|---|
| Bytes in one text value of a field of a component | 256 bytes | The host, at `set-component` | Code 100 |
| Animations in one `play-animation` | 8 | The host, at the call | Code 2 |
| States in `until` of one `play-animation` | 8 | The host, at the call | Code 2 |
| States in one `in-states` | 256 | The machine of the half, at the call | Code 2 |
| Fields in `fields` of one `in-states` or `row-of` | 64 | The machine of the half, at the call | Code 2 |
| Items in the lists of one `enter-state-of-each` | 256 | The machine of the half, at the call | Code 2 |
| New paths of engine components that `resolve` gives numbers to, for all mods of one machine in one session | 1024 | The machine of the half, at the call | Code 2 |
| Entities in `exclude` of one `raycast` or `intersections` | 1024 | The host, at the call | Code 2 |
| Items that one `intersections` gives | 1024 | The host | No sign. The result has the first 1024 items that the host finds. |
| Uses and touches that wait for the server half | 64 | The host | The host removes the start and the stop of one touch that waits, or the newest use that waits. If it cannot remove one, an error of the half. |
| Uses of one player | 1 in each 100 ms | The host | No sign. The hook does not start. |
| Distance from the body of the player to the point of the use | 3 m | The host | No sign. The hook does not start. |
| Time in which the mod can change the body of a player after the host accepts a use | 128 ticks | The host, at the call | Code 1 (refer to [Who can change entities](/modding/world/ownership/)) |
| Time in which the mod can change the body of a player after the key push that a request of its client half sends | 128 ticks | The host, at the call | Code 1 |
| Time in which the mod can change the body of a player after the start of `on-contact` for a touch | 16 ticks | The host, at the call | Code 1 |

## Sounds

These limits apply to the function `play` and to the sound files of a mod (refer to [audio](/reference/audio/)).

| Limit | Number | Where the engine applies it | Result for the mod |
|---|---|---|---|
| Sounds of one mod that play at one time | 8 | The machine of the call. The server half and the client half of the mod use the same count. | Code 100 |
| Sounds that one mod starts in a short time | 8 together, then 4 each second | The machine of the call, with the same count | Code 100 |
| Sounds that play on one `bus` at one time | 32 | Each machine that plays the sound | No sign. The function gives `ok`, and that machine does not play the sound. |
| Type of a sound file | `.wav` or `.ogg` | Each machine, when the session starts on it | On the host, the mod is out of the session. On a different machine, the mod stays, and that machine does not play the sound. |
| Bytes in one sound file | 4194304 bytes | Each machine, when the session starts on it | As for the type |
| Length of one sound | 15 seconds | Each machine, when the session starts on it | As for the type |
| Sample rate of one sound | 48000 Hz | Each machine, when the session starts on it | As for the type |
| `channels` in one sound file | 2 | Each machine, when the session starts on it | As for the type |
| Time to read one sound file | 5 seconds | Each machine, when the session starts on it | As for the type |

## Text from a mod

These limits apply to the text that a mod shows and writes (refer to [ui](/reference/ui/) and [log](/reference/log/)).

| Limit | Number | Where the engine applies it | Result for the mod |
|---|---|---|---|
| `char` values in the screen text of one mod | 128 | The machine of the call | No sign. The engine keeps the first 128 `char` values and writes a `debug` log message. |
| Calls of `log` in one start of a hook | 64 calls | The machine of the half | No sign. The engine writes the lines of the first 63 calls. For call 64, it writes this `ERROR` line and not the text: `mod '<id>': wrote 64 log lines in one call; dropping the rest`. For each subsequent call in that start of the hook, it writes no line. |
| Bytes in the text of one `log` call | 8192 bytes | The machine of the half | No sign. The engine keeps the first 8192 bytes or less, and does not cut a UTF-8 symbol. First, it writes `mod '<id>': a <n>-byte log line was cut at 8192 bytes` at the level `ERROR`. |
## The files of a mod

The engine examines these numbers in `mod.toml` (refer to [mod.toml keys](/modding/mod/manifest/)).

| Limit | Number | Where the engine applies it | Result for the mod |
|---|---|---|---|
| Fields of one component in `[[declares.component]]` | 64 | Each machine, when it finds the mod | The engine does not load the mod. |
| Bytes in one text `value` of a field in `[[declares.component]]` | 256 bytes | Each machine, when it finds the mod | The engine does not load the mod. |
| Records in `bone-shapes` of one model in `[[declares.model]]` | 16 | Each machine, when it finds the mod | The engine does not load the mod. |
| Different input hooks in `held-inputs` of one archetype in `[[declares.archetype]]` | 16 | Each machine, when it finds the mod | The engine does not load the mod. |
| State machines that the ground step of one archetype reads (refer to the text below the table) | 8 | Each machine, when a session starts | The engine does not use the archetype. |

The ground step of an archetype reads each state machine that `state-factors` names or that `held-inputs` changes. It also reads each state machine that contains one of them.

The limits of a sound file are in the table of the sounds. The platform sets the largest number of bytes for each type of file in an upload (refer to [Publish a mod](/modding/publish/)).
