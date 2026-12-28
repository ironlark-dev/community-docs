---
title: "protocol.proto format"
description: "Lists the lines of protocol.proto that declare signals and requests, each option and value, the names, and the errors."
kind: reference
area: modding
sidebar:
  order: 40
---

`protocol.proto` is the file that declares the signals and the requests of a mod. It is in the folder of `mod.toml`, and it uses the rules of Protocol Buffers.

- A mod has two halves of code. The server half operates only on the host, the machine that operates the world. The client half operates on each machine, the host too.
- A session is the world that one host operates, with the machines that connect to it.
- A signal is data that a half sends to each half with a subscription to its name (refer to [Send and get signals](/modding/messaging/signals/)).
- A request is data that the client half sends to the server half of the mod that declares the request, which gives one reply (refer to [Send requests to server code](/modding/messaging/requests/)).
- `ironlark-cli mod build` compiles `protocol.proto` with the Protocol Buffers compiler. Then it starts `cargo`, which compiles the halves. In each half, the macro `ironlark::declares!` reads `protocol.proto` again.

## An example file

The mod `mirren:gates` declares three signals and one request.

```proto
syntax = "proto3";
package mods.mirren_gates;
import "ironlark/options.proto";

// The server half tells the server halves on the host that a gate is locked.
message GateLocked {
  option (ironlark.signal) = SERVER_MODS;
  ironlark.Entity gate = 1;
}

// The client half tells the client halves of its machine that the player selected a gate.
message GateSelected {
  option (ironlark.signal) = CLIENT_MODS;
  ironlark.Entity gate = 1;
}

// The server half tells the client halves on each machine the angle of a gate.
message GateAngle {
  option (ironlark.signal) = CLIENTS;
  option (ironlark.transit.keep) = NEWEST;
  ironlark.Entity gate = 1;
  float degrees = 2;
}

// The requests that the server half replies to.
service Server {
  rpc OpenGate(OpenRequest) returns (GateState);
}

// The data of the request.
message OpenRequest {
  ironlark.Entity gate = 1;
}

// The data of the reply.
message GateState {
  bool open = 1;
}
```

## The lines of the file

| Line | Function |
|---|---|
| `syntax = "proto3";` | The version of Protocol Buffers. |
| `package mods.<author>_<mod>;` | Necessary. The ID of the mod with `_` for each `:` and `-`: `mirren:gates` gives `mods.mirren_gates` (refer to [Mod ID and names](/modding/mod/identity/)). |
| `import "ironlark/options.proto";` | Gives the options and the types `ironlark.Entity` and `ironlark.SessionId`. The SDK and `ironlark-cli` contain this file. |
| `import "<author>/<mod>/protocol.proto";` | Gives the `message` blocks of a different mod (refer to [The signals of a different mod](#the-signals-of-a-different-mod)). |
| `message <Name> { option (ironlark.signal) = <value>; ... }` | Declares a signal. The fields are its data. |
| `message <Name> { ... }` with no `ironlark.signal` line | Declares no signal. It is the data of a request, of a reply or of a field. |
| `service Server { rpc <Name>(<Data>) returns (<Reply>); }` | Each `rpc` line declares a request. `<Data>` and `<Reply>` are `message` blocks. The reply can be a signal. |

## The options

| Option | Values | Default | Function | Machine that applies it |
|---|---|---|---|---|
| `ironlark.signal` | `SERVER_MODS`: from a server half to the server halves on the host. `CLIENT_MODS`: from a client half to the client halves on the same machine. `CLIENTS`: from a server half to the client halves on each machine. | None. With no line, the `message` is not a signal. | Declares a signal. | The machine that sends |
| `ironlark.transit.keep` | `KEEP_ALL`, `NEWEST` | `KEEP_ALL` | `KEEP_ALL`: a `CLIENTS` signal goes on a connection that keeps the sequence. `NEWEST`: refer to [Only the newest signal](/modding/messaging/signals/#only-the-newest-signal). Only for `CLIENTS`. | The host and the machine that gets it |
| `ironlark.transit.order` | `IN_ORDER`, `ANY` | `IN_ORDER` | The engine accepts only `IN_ORDER`. | The engine, when it loads a half |

In a signal, a `transit` line with the default value has no effect. The limits of the data are in [Limits for signals](/modding/messaging/signals/#limits-for-signals) and [request](/reference/request/#length-limits).

`options.proto` also contains two types for fields:

| Type | Rust type | Contents |
|---|---|---|
| `ironlark.Entity` | `ironlark::Entity` | An entity of the world (refer to [entity](/reference/entity/)) |
| `ironlark.SessionId` | `ironlark::SessionId` | The number of a player in the session |

In Rust, a field of one of these two types is not an `Option`. A field of a different `message` type is an `Option`.

## The names

| Item | Result | Rule | Examples |
|---|---|---|---|
| A `message` with `ironlark.signal`, or an `rpc` | The name of the signal or the request | Each capital letter becomes a small letter, with a `-` before it when it is not the first letter. | `GateAngle` gives `gate-angle`. `Door2Open` gives `door2-open`. `OpenGate` gives `open-gate`. |
| The name of a signal or a request | The full name | `<author>:<mod>/signal/<name>` or `<author>:<mod>/request/<name>` | `mirren:gates/signal/gate-angle` |
| A `message` | The Rust type | Each word starts with a capital letter, and its other letters are small. | `NPCSpawned` gives `NpcSpawned`. |

- Do not put two capital letters together. The SDK and the engine then make different names: `NPCSpawned` gives `n-p-c-spawned` in the SDK and `npc-spawned` in the engine. `cargo` compiles the half with no error, but `send` gives `ErrorKind::NotDeclared`. Write `NpcSpawned`.

## The signals of a different mod

- `ironlark-cli mod build` and the macro find `<author>/<mod>/protocol.proto` in the folder two levels above the folder of your mod. For the mod in `mods/mirren/gates`, the file of `acme:doors` is `mods/acme/doors/protocol.proto`.
- `import "acme/doors/protocol.proto";` gives the `message` blocks and the signals of `acme:doors`. It gives no request.
- Put the other mod in a `[[needs]]` block of `mod.toml`. Then the session enables it with your mod (refer to [mod.toml keys](/modding/mod/manifest/#needs)). If the session does not enable it, `send` gives `ErrorKind::NotDeclared` for its signal.

| Item of `acme:doors` | Name in your mod |
|---|---|
| `message DoorOpened` | `protocol::acme_doors::DoorOpened` |
| The signal of `DoorOpened` | `protocol::signal::acme_doors::DoorOpened`, full name `acme:doors/signal/door-opened` |

## The file protocol.pb

- `ironlark-cli mod build` writes `protocol.pb` in the folder of `mod.toml`. It contains the compiled `protocol.proto` and the files of its `import` lines. `cargo build` does not write it.
- The engine does not read `protocol.proto`. It reads `protocol.pb`, and in it only the file with the package of the mod.
- With no `protocol.proto`, `ironlark-cli mod build` removes `protocol.pb`. With no `protocol.pb`, the engine declares no signal and no request for the mod.

## The Rust names from protocol.proto

The line `mod protocol { ironlark::declares!(); }` in each half reads `protocol.proto` and makes these Rust names (refer to [mod.toml names in Rust](/modding/mod/declarations/)):

| Rust name | Description |
|---|---|
| `protocol::<Type>` | One type for each `message` |
| `protocol::signal::<Type>` | The same type as `protocol::<Type>`, for each signal, with the trait `SignalSpec` |
| `protocol::request::<Type>` | The same type as `protocol::<Type>`, for the data of each request, with the trait `RequestSpec` |
| `protocol::<author>_<mod>::<Type>` | One type for each `message` of the file of an `import` line |
| `protocol::signal::<author>_<mod>::<Type>` | The same type as `protocol::<author>_<mod>::<Type>`, for each signal of that file |

Only a type with `SignalSpec` or `RequestSpec` has the method `send`.

## The errors of `ironlark-cli mod build`

The macro `ironlark::declares!` stops `cargo` with these errors. Each text is the output for `mirren:gates` with that cause. Then `ironlark-cli mod build` also writes `the mod does not compile; cargo said where above`.

| Cause | Error text |
|---|---|
| No `package` line, or a package that does not have the form `mods.<author>_<mod>` | ``package mods.mirren.gates is not `mods.<author>_<mod>`; the segment after `mods.` is one flat name, holding lowercase letters, digits and `_`, with the `-` of a manifest name written as `_` `` |
| A `_` or a small first letter in the name of a signal or a request | `` `Gate_Locked` declares, so its name has to reach a declared name: an initial capital, then ASCII letters and digits, a capital opening each further word, as `PlayerPositions` reaches `player-positions` `` |
| A `service` that is not `Server` or `Client` | ``service `Gates` names no half; a service is `Server` or `Client`, and its name is what says which half answers the requests inside it`` |
| `service Client` | `` `open-gate` sits in `service Client`, and a request answered by the client half is not served; move it to `service Server` `` |
| A signal and a request with one name | ``two declarations reach the declared name `open-gate`; the host publishes a name once, so rename one of them`` |
| The data of a request is a signal | ``the message `GateAngle` is the signal `gate-angle` and the input of the request `open-gate`. Each of the two gives the message the method `send`. Give the request a different message`` |
| An `import` line of a mod with a `-` in its author or its name | ``package mods.acme_big_doors is imported, so its declarations are borrowed and each one needs the owner's `author:mod` id, which this package holds more than one `_` to read back from; a borrowed schema's owner needs no `-` in its author or its name`` |
| A field with a type of `google/protobuf/`, for example `google.protobuf.Timestamp` | `proc macro panicked`, with ``message: called `Option::unwrap()` on a `None` value`` |

A field cannot have a type of `google/protobuf/`. For a time, use a number type, for example `int64`.

When the Protocol Buffers compiler does not accept the file, `ironlark-cli mod build` writes `<folder of the mod>/protocol.proto does not compile: <cause>`. Three causes:

| Cause | `<cause>` |
|---|---|
| An `import` line of a file that is not there | `import 'acme/lifts/protocol.proto' not found` |
| A value that the option does not have | `expected a value of type 'ironlark.Audience' for option '(ironlark.signal)', but found '5'` |
| Two `message` blocks with one name | `name 'mods.mirren_gates.GateLocked' is defined twice` |

## The errors of the engine

In the error text, `<...>` is a value.

An error in the file: when the engine reads the files of the enabled mods, it writes `declarations: the schema of '<author>:<mod>' <cause>` in its log. It declares no signal and no request of that mod. The other parts of the mod operate.

| Cause | `ironlark-cli mod build` accepts it | `<cause>` |
|---|---|---|
| The engine cannot read `protocol.pb` | Not applicable | `could not be read: <error>` |
| `protocol.pb` is not a compiled file | Not applicable | `is not a descriptor set: <error>` |
| The package is not the package of the mod | Yes | `carries no file packaged '<package of the mod>', which is what its install path derives; it packages <packages in protocol.pb>` |
| A `.` after `mods.` in the package | No | `packages '<name of the package>' hierarchically; a mod's package is one flat segment under 'mods.', because proto resolves names from the innermost scope outward and a nested author segment shadows the platform's own package` |
| An option in a `message` that is in a different `message` | Yes | `declares '<name of the inner message>' inside '<name of the message>'; a declaration is a top-level message` |
| A `transit` line in a `message` with no `ironlark.signal` | Yes | `sets a transit option on '<name of the message>', which declares no audience; only a signal is carried` |
| An incorrect name of a signal or a request | No | `names '<name>', which cannot be declared: '<text>': <reason>` |
| A `service` that is not `Server` or `Client` | No | `names the service '<name of the service>'; a request is answered by 'Server' or 'Client'` |
| A value that `options.proto` does not have | No | `gives '<name>' the <option> value <number>, which the platform schema does not define` |

A value that the engine does not accept: the engine does not load the two halves of the mod. The other mods of the session load. The engine writes `server-mod <author>:<mod> is out for this session: '<author>:<mod>' <cause>: '<full name>'` in its log, and `client-mod` for the client half.

| Cause | `ironlark-cli mod build` accepts it | `<cause>` |
|---|---|---|
| `NEWEST` with `SERVER_MODS` or `CLIENT_MODS` | Yes | `declares transit.keep = NEWEST on a signal that stays on a bus, which the host does not serve yet` |
| `ANY` | Yes | `declares transit.order = ANY, which the host does not serve yet` |
| `service Client` | No | `declares a request its Client half answers, which the host does not serve yet` |
