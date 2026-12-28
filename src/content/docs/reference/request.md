---
kind: reference
area: reference
title: "request"
description: "The function that a mod uses to send data from a machine to the host, with its limits and its errors."
sidebar:
  order: 20
---

The `request` interface lets the client half of a mod send data to the server half of a mod and wait for the reply.

A session is the world that one host operates, with the machines that connect to it. The host is the machine that operates the session. The client half is the part of a mod that operates on each machine in the session, also on the host. The server half is the part of a mod that operates only on the host.

The interface is part of the contract between the engine and a mod, in [`host.wit`](/host.wit). In `host.wit`, the block `client-mod` imports it. The block `server-mod` does not import it. Thus only the client half can send a request.

## Function

| In the contract | In the Rust crate `ironlark` | Result |
|---|---|---|
| `request: async func(request: request-id, payload: list<u8>) -> result<list<u8>, error>` | `SendRequest::send(&self) -> impl Future<Output = Result<Self::Response>>` | The reply of the server half, or an error |

- The function is `async`. Thus in Rust the call has `.await`.
- A mod declares each request name as an `rpc` in the block `service Server` of its file `protocol.proto` (refer to [protocol.proto format](/modding/mod/protocol-schema/)).
- The macro `ironlark::declares!` reads this file and makes a Rust type for each message. The input message of each `rpc` is a request type. The message after `returns` is its `Response` type.
- `SendRequest` comes from `ironlark::client::prelude`. It gives the method `send` to each request type.

## Values

- `request` is a `request-id`, a `u32`. The function `request` of the interface `resolve` gives it for a request name (refer to [resolve](/reference/resolve/#request)). A `request-id` is correct only in the session that gave it.
- In Rust, the first `send` of a type gets the `request-id` for the name `RequestSpec::NAME` and keeps it. Thus the errors of `resolve` can also come from this first `send`.
- `payload` is the data of the request. In Rust, `send` writes the value as bytes with Protocol Buffers.
- The `ok` value is the bytes of the reply. In Rust, `send` reads these bytes as the `Response` type.

## Length limits

| Data | Limit |
|---|---|
| The data of a request | 65536 bytes or less. The engine examines this limit on each machine |
| A request from a machine that is not the host | The engine sends the data, the full request name and some more bytes together on the connection. Together they must be 65536 bytes or less |
| A reply to a machine that is not the host | The engine sends the reply and some more bytes together on the connection. Together they must be 65536 bytes or less |
| A request and a reply of a client half on the host | Only the limit of the data. The request and the reply do not go on a connection |

- The engine writes the request and the reply for the connection with the Rust crate `bitcode`. The count of the bytes that `bitcode` adds changes with the values. Thus this page gives no maximum count of bytes for the data from a different machine. The data must be smaller than 65536 bytes by the length of the full request name and by some more bytes.
- When the request or the reply is larger than the limit of the connection, the engine does not send it. The engine does not tell the mod. The call waits for the reply and then gives code 100.
- The contract gives no maximum length for the reply.

## Steps of a request

The engine does these steps in this sequence:

1. On the machine of the client half, the engine counts the bytes of the data. When the data is larger than 65536 bytes, the engine does not send the request and gives code 2.
2. On the same machine, the engine examines the request name of the `request-id`. The codes 1 and 3 in the table of errors give the results (refer to [Errors](#errors)).
3. The engine puts the request in a queue of 64 items on that machine. All mods on that machine use this queue for their requests and other items to the engine.
4. When the client half is on the host, the request does not go on a connection. When the client half is on a different machine, the engine sends the request to the host.
5. The host examines the player, the request name and the request limits (refer to [Request limits](#request-limits)).
6. The host gives the request to the server half of the mod that declares the request name. The server half gets it in the hook `on-request` (refer to [server-api](/reference/server-api/#on-request)).
7. The reply goes back only to the machine that sent the request.

The server half gets the player of the machine that sent the request. The host gets this player from the connection of that machine, not from the data of the mod.

## Time limit of the reply

- When the queue of step 3 is full, the call waits for space in the queue. This wait has no time limit.
- When the request is in the queue, the call waits for the reply for 10 seconds at most. After 10 seconds, the call gives code 100.
- While the call waits, the engine starts no other hook of that client half.
- The end of the wait does not stop the server half. Thus the server half can do its change after the call gave code 100. A reply that comes after the wait goes to no call.

## Request limits

The host counts the requests of each player. A host tick is one step of the time of the world on the host.

| Limit | Maximum count | Added in each host tick |
|---|---|---|
| One player to one mod | 16 requests | 1 request |
| One player to all mods together | 32 requests | 2 requests |

- Each request that goes to a mod counts in the two limits.
- A request that no mod gets counts in the limit for all mods.
- When a request goes above a limit, the host does not give it to the server half. The call gives code 1.

The server half keeps at most 32 requests that wait for it. When this queue is full, the host does not add the request, and the call gives code 1.

## Errors

The function gives the `error` record of the contract (refer to [types](/reference/types/#error)). In Rust, the method `kind` of the error gives the `ErrorKind`.

| Code | `ErrorKind` | Cause | Message |
|---|---|---|---|
| 2 | `TooLarge` | The data is larger than 65536 bytes | `payload of <bytes> bytes exceeds the 65536-byte cap` |
| 3 | `NotDeclared` | Only in Rust, at the first `send` of a type. No mod declares the name `RequestSpec::NAME` | The message of `resolve` (refer to [resolve](/reference/resolve/#request)) |
| 3 | `NotDeclared` | The session did not give this `request-id` | `the request id this mod holds names no request in this session; resolve the request again` |
| 3 | `NotDeclared` | No file `protocol.proto` of the session declares the name of this `request-id` | `'<name>' is declared by no schema this session, so the host cannot say which realm carries it` |
| 1 | `Refused` | The name is in the block `service Client`. The engine does not send such a request | `'<name>' declares a request its Client half answers, which the host does not serve yet` |
| 1 | `Refused` | The client half is on a host that has no player | `this host has no player of its own` |
| 1 | `Refused` | The queue of the messages to the host on this machine is full or closed | `send failed: Session queue full: <queue-error>` |
| 1 | `Refused` | The host does not know the player | `player <session-number> was never announced this session` |
| 1 | `Refused` | No mod on the host declares the name | `no mod declares the request '<name>'` |
| 1 | `Refused` | The player went above the limit for one mod | `request refused: <player> sent '<mod>' requests faster than one player's input allows; the extra ones were dropped. Send one request per press or release, or one per tick for a stream.` |
| 1 | `Refused` | The player went above the limit for all mods | `request refused: <player> sent requests to all mods together faster than one player may; this one to '<mod>' was dropped. Send one request per press or release, or one per tick for a stream.` When no mod gets the request, the text has `this one was dropped` |
| 1 | `Refused` | The server half does not operate | `'<name>' is declared by '<mod>', which is not running` |
| 1 | `Refused` | The queue of the server half is full | `'<mod>' is overloaded and did not take the call` |
| 1 | `Refused` | The engine stopped the server half before it gave the reply | `'<mod>' was retired before it answered '<name>'` |
| 1 | `Refused` | The server half has no `request-id` for the name | `'<mod>' refused '<name>': '<name>' carries no id this session` |
| 1 | `Refused` | The server half gave an error | `'<mod>' refused '<name>': <message>` |
| 1 | `Refused` | The hook `on-request` of the server half did not complete | `'<mod>' failed '<name>': <hook-error>` |
| 100 | `Other` | No reply came in 10 seconds | `request: the host gave no answer within 10s` |
| 100 | `Other` | The engine removed the wait before a reply came | `request dropped before result` |
| 100 | `Other` | The link between the mod and the engine is closed | `the modding bridge is closed` |
| 0 | `Other` | Only in Rust. The reply is not the `Response` type | `payload does not parse as the declared type: <decode-error>` |

The code 100 with `no answer within 10s` also comes from these causes, because the engine does not tell the mod about them:

- The request or the reply is larger than the limit of the connection (refer to [Length limits](#length-limits)).
- The machine of the client half has no active connection to the host.
- The host did not send the reply to the machine.
- The host did not find the player of the connection.

The text in the messages:

- `<mod>` is the name of a mod with its author, for example `mirren:door`.
- `<name>` is the full request name, for example `mirren:door/request/open`.
- `<bytes>` is the length of the data in bytes.
- `<session-number>` is the number that the session gave to the player.
- `<player>` is the account of the player as text in quotation marks. For a player with no account, it is `player` and the number that the session gave to the player.
- `<queue-error>` is `no available capacity` or `channel closed`.
- `<message>` is the message of the error of the server half. In Rust, the server half gives this message with a `Refusal`. When the server half gives no reply function for the request, the message is `no handler answers request <request-id>`, with the number of the `request-id`.
- `<hook-error>` is the text of the error of the engine that stopped the hook.
- `<decode-error>` is the text of the error of Protocol Buffers.

The code of an error that the server half gives does not come back. The client half gets code 1, and the message of the server half after the text `refused '<name>':`.

## Example

This client half sends the request `open` when the player pushes the key of the input hook `open-door`. The default key is E. Then the client half shows the reply on the screen.

The file `protocol.proto` of the mod declares the request `open`, its input `OpenRequest` and its reply `DoorState`:

```proto
syntax = "proto3";
package mods.mirren_door;

service Server {
  rpc Open(OpenRequest) returns (DoorState);
}

message OpenRequest {
  bool open = 1;
}

message DoorState {
  bool open = 1;
}
```

The file `mod.toml` of the mod declares the input hook `open-door` and its key:

```toml
[mod]
version = "0.1.0"

[declares.client]
input-hooks = [
  { id = "open-door", default-bindings = ["key:e"] },
]
```

- `hooks!` gives the list of the hooks of the client half.
- The engine starts the function `open_door` for each change of the key of the input hook `open-door`. `InputEdge::Pressed` is the change when the key goes down.
- `ui::set_overlay_text` writes the text of this mod on the screen (refer to [ui](/reference/ui/)).
- The server half of the same mod replies with `OpenRequest::respond` (refer to [server-api](/reference/server-api/#on-request)).

```rust
// `Context`, `InputEdge`, `SendRequest`, `ErrorKind` and `ui` come from this import.
use ironlark::client::prelude::*;

// `declares!` reads `mod.toml` and `protocol.proto` in the folder above the folder of `Cargo.toml`.
mod protocol {
    ironlark::declares!();
}

use protocol::OpenRequest;

ironlark::client::hooks!(open_door);

// The function of the input hook `open-door` of `mod.toml`.
async fn open_door(_ctx: Context, edge: InputEdge) {
    if edge != InputEdge::Pressed {
        return;
    }
    match (OpenRequest { open: true }).send().await {
        Ok(door) if door.open => ui::set_overlay_text("door: open"),
        Ok(_) => ui::set_overlay_text("door: closed"),
        Err(error) if error.kind() == ErrorKind::Refused => ui::set_overlay_text(error.message()),
        Err(_) => ui::set_overlay_text("door: the request failed"),
    }
}
```

## Related

- [Send requests to server code](/modding/messaging/requests/) tells how the two halves of a mod use a request.
- [server-api](/reference/server-api/#on-request) gives the hook `on-request`, which gets the request.
- [resolve](/reference/resolve/#request) gives the `request-id` for a name.
- [protocol.proto format](/modding/mod/protocol-schema/) tells how to declare a request name.
- [types](/reference/types/#error) gives the `error` record.
