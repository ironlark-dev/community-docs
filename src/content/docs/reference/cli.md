---
kind: reference
area: reference
title: "ironlark-cli command line"
description: "This page gives the commands of the command-line tool `ironlark-cli` for mods, accounts, authors and tokens, with their options, output and exit codes."
sidebar:
  order: 2
---

`ironlark-cli` is the command-line tool of Ironlark. It makes and compiles mods, sends them to the platform and gets them from the platform. The platform is the Ironlark servers that keep the accounts, the releases of Ironlark and the mods of authors. To install the tool, refer to [Install ironlark-cli](/modding/cli/).

```text
ironlark-cli [OPTIONS] <COMMAND>
```

`ironlark-cli <command> --help` shows how to use one command. The last line of that text is the address of the entry of that command on this page.

## Words on this page

| Word | Meaning |
|---|---|
| account | Your account on the platform. |
| author | The name that the mods of an account have on the platform, for example `mirren` in `mirren:door`. An account has one author. |
| session | The record of a sign-in that `account signin` keeps on this machine. Commands send it to the platform. |
| token | A text that the platform makes for your author with `token create`. The tool reads it from the environment variable `IRONLARK_AUTHOR_TOKEN`. |
| upload | One operation of `mod publish` on the platform, from the first file to its result. |
| version | One version of a mod that the platform keeps after it accepts an upload. |
| ID of a mod | `<author>:<name>`, for example `mirren:door` (refer to [Names](#names)). |
| standard output | The result of a command. A script can read it. |
| standard error | The messages of a command. |

## The list of commands

| Command | Effect | Necessary |
|---|---|---|
| [`account signin`](#account-signin) | Signs in to the platform and keeps the session. | A command window |
| [`account signout`](#account-signout) | Stops the session and removes it from this machine. | A session |
| [`account show`](#account-show) | Shows your account and its author, or the author of the token. | A session or a token |
| [`author create`](#author-create) | Gives your account an author handle. | A session |
| [`token create`](#token-create) | Makes a token for your author. | A session |
| [`token list`](#token-list) | Shows the live tokens of your author. | A session |
| [`token delete`](#token-delete) | Stops a token. | A session |
| [`config show`](#config-show) | Shows the configuration that the tool uses. | None |
| [`mod create`](#mod-create) | Makes the folder and the first files of a new mod. | None |
| [`mod build`](#mod-build) | Compiles a mod and puts its `.wasm` files in the folder of the mod. | Rust |
| [`mod check`](#mod-check) | Examines a mod and changes no file. | Rust |
| [`mod publish`](#mod-publish) | Sends the mod in this folder to the platform as a new version. | A session or a token |
| [`mod fetch`](#mod-fetch) | Gets versions of mods from the platform into a content folder. | A session or a token |
| [`mod files`](#mod-files) | Shows the files that `mod publish` sends, and sends no file. | A session or a token |
| [`mod offer`](#mod-offer) | Lets `mod fetch` without a version number get a version of your author again. | A session |
| [`mod stop-offering`](#mod-stop-offering) | Makes `mod fetch` without a version number not get a version of your author. | A session |
| [`mod cache show`](#mod-cache-show) | Shows the `mod-files` folder, with the number of its files and bytes. | None |
| [`mod cache clear`](#mod-cache-clear) | Removes all files from the `mod-files` folder. | None |
| [`upload cancel`](#upload-cancel) | Stops an open upload of a version. | A session or a token |
| [`self update`](#self-update) | Replaces this copy of the tool with the newest release. | The copy at the install path |
| [`self completion`](#self-completion) | Writes the script that completes commands when you push Tab. | None |
| [`self manual`](#self-manual) | Writes a manual page for each command. | None |

"A session or a token": when the environment variable `IRONLARK_AUTHOR_TOKEN` is set, the command uses the token. If it is not set, the command uses the session. "A session": the command uses the session also when `IRONLARK_AUTHOR_TOKEN` is set, and does not accept only the token (refer to [Commands that use only a session](#commands-that-use-only-a-session)).

## Options of all commands

| Option | Effect |
|---|---|
| `--config <PATH>` | Reads this configuration file, not the default file. The file must be on the disk. |
| `--no-input` | The tool does not get a missing value from you. If the command cannot continue without the value, it stops with exit code `1`. `mod create` uses `server` for `--realms`. `mod create` and `self update` continue without your approval. |
| `-v`, `--verbose` | Writes more on standard error. `-v` gives each step, `-vv` also each value, `-vvv` all items. |
| `-q`, `--quiet` | Writes only errors on standard error. The tool does not accept `-q` together with `-v`. |
| `-h`, `--help` | Shows how to use the command. `ironlark-cli help <COMMAND>` does the same. |
| `-V`, `--version` | Writes `ironlark-cli <version>`. It operates only directly after `ironlark-cli`. |

The tool gets a missing value from you only when standard input and standard error are connected to a command window. With `--no-input`, it does not. `mod create`, `account signin` and `self update` can get a value from you.

## Exit codes

All commands use these exit codes:

| Code | Meaning |
|---|---|
| `0` | The command is completed. |
| `1` | The tool or the platform did not accept the command. The cause is one that you can correct, and the message gives it. An option or a value that the tool does not accept also gives `1`. |
| `2` | The tool stopped because of an error in the tool or on this machine, for example a file that it cannot read. `self update` also gives `2` in two other conditions. A file that it gets does not agree with its value in `B3SUMS`, or it cannot read the list of releases. |
| `3` | The command is not completed. You can complete it if you do it again after some time. For example, the platform is at a limit, a server did not reply, or the reply did not tell if the change occurred. |

An error message has this form on standard error:

```text
error: <what is not correct>
  at <where the cause is>
```

The line with `at` comes only when the tool knows where the cause is. After exit code `3`, the last line of the message is `  a retry may succeed`. When the platform does not accept a call, it can give a code that the tool knows. Then the first line is from the tool, and the next line is the text of the platform. With no such code, the message is only the text of the platform.

Example:

```text
error: 'door-' is not a usable name: a name cannot end with `-`
  at the command line
```

### The last line of a command that changes something

`mod publish`, `mod offer`, `mod stop-offering` and `upload cancel` change something on the platform. Each of them writes one last line on standard output. The last line agrees with the exit code:

| Code | Last line |
|---|---|
| `0` | The line for a completed change. The entry of each command gives it. |
| `1` | The line for a change that the tool or the platform did not accept. The entry of each command gives it. |
| `2` | `unfinished <subject>` |
| `3` | `retry <subject>`: the platform did not do the change, and gives no cause that you must correct. Do the same command again after some time. |
| `3` | `unfinished <subject>`: no reply came. Thus, it is possible that the change occurred. The message tells how to find it. |

`<subject>` is the item that the command changes, for example `mirren:door@0.1.2`.

## Names

A name of an author or of a mod contains the letters `a` to `z`, the numbers `0` to `9` and `-`. It starts with a letter or a number. It does not end with `-`, and it does not contain `--`.

| Name | The tool accepts it | Message |
|---|---|---|
| `door`, `door-lock`, `2d-lamp` | Yes | None |
| `door-` | No | ``a name cannot end with `-` `` |
| `door--lock` | No | ``a name cannot hold `--` `` |
| `Door` | No | `a name is lowercase` |
| `door_lock` | No | ``a name is letters, digits and `-` after the first`` |

The ID of a mod is `<author>:<name>`, for example `mirren:door`. One version of a mod is `<author>:<name>@<version>`, for example `mirren:door@0.1.2`.

## Commands for the account

### `account signin`

```text
ironlark-cli account signin
```

Signs in to the platform and keeps the session in the session file (refer to [Files](#files)). For the procedure, refer to [Sign in to publish](/modding/publish/account/).

The tool shows the address of the sign-in server. Then it gets `Email` and `Password` from you. The password does not show when you type it.

Form of the output:

```text
signed in to https://api.dev.ironlark.ywa.red
```

A sign-in replaces the session of the same platform address and stops the replaced session. If the replaced session does not stop, standard error shows `the session this sign-in replaced may still be live at the identity service: <cause>`. The exit code stays `0`.

| Code | Cause |
|---|---|
| `0` | The sign-in is completed. |
| `1` | No command window, or `--no-input`: `signing in asks for a password at a terminal; a pipeline sets IRONLARK_AUTHOR_TOKEN instead`. |
| `1` | `the email or the password is wrong` |
| `1` | Other accounts of the machine can open the session file, or its contents are not correct: `the sign-in file is not usable: <cause>` (refer to [Files](#files)). |
| `2` | The tool cannot open or read the session file. |
| `3` | The tool cannot connect to the platform or to the sign-in server. |

### `account signout`

```text
ironlark-cli account signout
```

Stops the session at the sign-in server. Then the tool removes the session from the session file. When the file contains no session, the tool removes the file.

Form of the output:

```text
signed out of https://api.dev.ironlark.ywa.red
```

| Code | Cause |
|---|---|
| `0` | The session is stopped and removed. |
| `1` | No session for this platform: `not signed in to <address>`. |
| `3` | The session did not stop, and the tool keeps it: ``the session was not ended, so it stays on this machine; run `ironlark-cli account signout` again``. |

### `account show`

```text
ironlark-cli account show
```

Shows the account and the author that the platform gives for the session. When `IRONLARK_AUTHOR_TOKEN` is set, it shows the author and the token. This occurs also when the tool has a session.

Form of the output with a session:

```text
account  <name> <<email>>
author   <handle>
```

With no author, the second line is ``author   none yet; claim one with `ironlark-cli author create <handle>` ``.

Form of the output with a token:

```text
author   <handle>
token    <label>, ends <time>
```

| Code | Cause |
|---|---|
| `0` | The lines are shown. |
| `1` | No session and no token: ``not signed in to <address>; sign in with `ironlark-cli account signin` ``. |
| `1` | The platform does not accept the session or the token. The message gives the cause. |
| `3` | The platform did not reply. |

## Commands for the author

### `author create`

```text
ironlark-cli author create <HANDLE>
```

Gives the account of the session an author with this handle. An account has one author. A handle is the handle of one account only. For the procedure, refer to [Get an author handle](/modding/publish/#get-an-author-handle).

| Value | Contents |
|---|---|
| `<HANDLE>` | A name by the rule of [Names](#names), with 3 to 32 symbols. |

Form of the output:

```text
author <handle> created
```

| Code | Cause |
|---|---|
| `0` | The account has the author. |
| `1` | The handle is not by the rule, for example `'ab' is not a usable handle: a handle is 3 to 32 characters`. The tool does not send it. |
| `1` | The platform keeps the handle: `the platform keeps that handle; ...` |
| `1` | A different account has the handle: `another account holds that handle; ...` |
| `1` | The account has an author: `this account already holds an author; ...` |
| `1` | No session (refer to [Commands that use only a session](#commands-that-use-only-a-session)). |
| `3` | The platform did not reply. |

## Commands for tokens

A token operates for your author. With a token, the tool can do `mod publish`, `mod files`, `mod fetch`, `upload cancel` and `account show`. The token commands use only a session. For the procedure, refer to [Publish automatically](/modding/publish/pipeline/).

### `token create`

```text
ironlark-cli token create --label <TEXT>
```

Makes a token for the author of the session.

| Option | Value | Default | Effect |
|---|---|---|---|
| `--label <TEXT>` | 1 to 40 of the letters `a` to `z`, the numbers `0` to `9` and `-` | None, the option is necessary | The name of the token. Two live tokens of your author cannot have the same label. |

The output is only the token, one time. The platform cannot show it again. Form of the output:

```text
ilk_author_<handle>_<64 hex digits>
```

Form of standard error:

```text
token <label> ends <time>; it is shown once, so keep it now
```

| Code | Cause |
|---|---|
| `0` | The token is made. |
| `1` | The label is not by the rule, for example ``'CI' is not a usable label: a label is lowercase letters, digits and `-` ``. |
| `1` | A live token has this label: `a live token already has that label; ...` |
| `1` | The account has no author, or the tool has no session. |
| `3` | Your author has the maximum number of live tokens: `your author holds as many live tokens as it may; ...` |
| `3` | The platform did not reply. |

### `token list`

```text
ironlark-cli token list
```

Shows the live tokens of your author, one line for each token.

Form of the output:

```text
LABEL  LAST FOUR  MADE    ENDS    LAST USED
<label>  <last four symbols>  <time>  <time>  <time or never>
```

The tool aligns the columns. With no live token, the output is only the line of headings, and standard error shows `no live tokens`.

| Code | Cause |
|---|---|
| `0` | The list is shown. |
| `1` | No session. |
| `3` | The platform did not reply. |

### `token delete`

```text
ironlark-cli token delete <LABEL>
```

Stops a live token. After this, the platform does not accept a call with that token.

| Value | Contents |
|---|---|
| `<LABEL>` | The label of the token. |

Form of the output:

```text
token <label> deleted
```

| Code | Cause |
|---|---|
| `0` | The token is stopped. |
| `1` | No live token has this label: ``no live token has that label; list them with `ironlark-cli token list` ``. |
| `1` | The label is not by the rule of `token create`, or the tool has no session. |
| `3` | The platform did not reply. |

### Commands that use only a session

These commands on this page use only a session: `author create`, `token create`, `token list`, `token delete`, `mod offer` and `mod stop-offering`. With no session and no token, the message is ``not signed in to <address>; sign in with `ironlark-cli account signin` ``. The exit code is `1`.

With a token and no session, `author create` and the token commands give this message:

```text
error: IRONLARK_AUTHOR_TOKEN acts for an author but cannot manage authors or tokens; sign in to https://api.dev.ironlark.ywa.red with `ironlark-cli account signin`
```

With a token and no session, `mod offer` and `mod stop-offering` give this message. `<command>` is `mod offer` or `mod stop-offering`. Form:

```text
error: `ironlark-cli <command>` needs a signed-in account; a token may only publish and fetch; sign in with `ironlark-cli account signin`
```

## Commands for the configuration

### `config show`

```text
ironlark-cli config show
```

Shows the configuration that the tool uses, after it applies the file and the environment variables (refer to [The configuration file](#the-configuration-file)). The first line is the path of the file. When the file does not set `platform`, the line of `platform` ends with `# built in`.

Example with no configuration file:

```text
# no configuration file; defaults and the environment only
platform = "https://api.dev.ironlark.ywa.red" # built in

[logging]

[update]
check = true
```

| Code | Cause |
|---|---|
| `0` | The configuration is shown. |
| `1` | The file of `--config` is not on the disk, or the configuration has an error (refer to [The configuration file](#the-configuration-file)). An incorrect value of `platform` does not give an error here: `config show` shows it and gives `0`. |

## Commands for mods

### `mod create`

```text
ironlark-cli mod create [[AUTHOR:]NAME] [--realms <REALMS>] [--workshop <PATH>]
```

Makes the folder `<author>/<name>/` of a new mod and writes its first files. For the procedure, refer to [Make your first mod](/modding/first-mod/).

| Value or option | Value | Default | Effect |
|---|---|---|---|
| `[AUTHOR:]NAME` | `<author>:<name>` or `<name>`, by the rule of [Names](#names) | In a command window, the tool gets it from you | The ID of the mod. If it has no author, the author comes from the configuration key `author`. If the key has no value, the tool gets the author from you in a command window. |
| `--realms <REALMS>` | `server`, `client`, `server,client` or `client,server` | In a command window, the tool gets it from you. If not, `server`. | The code folders that the tool writes: `server/` for the server code, `client/` for the client code. |
| `--workshop <PATH>` | A folder | The folder where you start the command | The tool makes `<author>/<name>/` in this folder. |

When you type the author in a command window, the tool shows `remember this author in <path>`. If you agree, it writes the key `author` in the configuration file.

The tool writes these files in `<author>/<name>/`:

| File | Contents |
|---|---|
| `mod.toml` | `[mod]` and `version = "0.1.0"` |
| `Cargo.toml` | The Cargo file of the code folders, with the crate `ironlark` as a dependency |
| `.cargo/config.toml` | The value `wasm32-wasip2` for `cargo build` |
| `server/Cargo.toml`, `server/src/lib.rs` | The server code, with an `init` hook that writes one line to the log |
| `client/Cargo.toml`, `client/src/lib.rs` | The client code, with an `init` hook that writes one line to the log |

The tool writes all the files or no file. The output is the full path of the new folder. Example:

```text
/home/mirren/mods/mirren/door-lock
```

In a command window, standard error also shows the new files and these two lines. `<folder>` is the path of the new folder from the folder where you start the command. When the new folder is not below that folder, it is the full path. Form:

```text
next, inside <folder>: ironlark-cli mod build
a walkthrough: https://docs.ironlark.net/modding/first-mod/
```

| Code | Cause |
|---|---|
| `0` | The mod is made. |
| `1` | A name is not by the rule, for example ``'door-' is not a usable name: a name cannot end with `-` ``. |
| `1` | The ID of the mod has two `:`, for example `'mirren:a:b' is not a mod id: ...` |
| `1` | The value of `--realms` is not one of the values in the table: `'both' is not a set of realms: ...` |
| `1` | No author on the command line, in the configuration or in a command window: ``no author: write `<author>:<name>`, or set `author` in the configuration``. The tool reads the author before the name. Thus, with no author and no name, it gives this message. |
| `1` | An author, but no name and no command window: ``no name: write `<author>:<name>`, or just `<name>` ``. |
| `1` | The folder is on the disk and is not empty: `a directory is already here, and it is not empty`. |
| `1` | A file that is not a folder has that path: `something that is not a directory is already here`. |
| `1` | In a command window, you did not agree to `create <path>`: `cancelled; nothing was written`. |

### `mod build`

```text
ironlark-cli mod build [--path <DIR>]
```

Compiles the code of a mod and puts each `.wasm` file in the folder of `mod.toml`. For the procedure, refer to [Make your first mod](/modding/first-mod/).

| Option | Value | Default | Effect |
|---|---|---|---|
| `--path <DIR>` | A folder | The folder where you start the command | The tool finds the mod in this folder, or in the nearest folder above it that contains `mod.toml`. |

The folder of the mod must be `<author>/<name>/`. The tool gets the ID of the mod from the two folder names. The tool does these steps:

1. It makes sure that Rust is installed with `wasm32-wasip2`.
2. If the mod has `protocol.proto`, it compiles it into `protocol.pb` in the folder of `mod.toml`. If the mod has no `protocol.proto`, it removes `protocol.pb`.
3. It starts `cargo build --release --target wasm32-wasip2`. Cargo writes its messages on standard error.
4. For each of the folders `server/` and `client/` that is in the mod, it puts `<name>_server.wasm` or `<name>_client.wasm` in the folder of `mod.toml`. A `-` in the name changes to `_`.

The output is the path of each `.wasm` file. Example:

```text
/home/mirren/mods/mirren/door-lock/door_lock_server.wasm
/home/mirren/mods/mirren/door-lock/door_lock_client.wasm
```

| Code | Cause |
|---|---|
| `0` | The `.wasm` files are in the folder of the mod. |
| `1` | No `mod.toml` in the folder or in a folder above it. |
| `1` | The two folder names are not names by the rule of [Names](#names). |
| `1` | No `Cargo.toml` in the folder of `mod.toml`: `no code this tool can build: a Rust mod has a Cargo.toml beside its mod.toml`. |
| `1` | `Rust is not installed: see https://rustup.rs` |
| `1` | ``the `wasm32-wasip2` target is not installed: run `rustup target add wasm32-wasip2` `` |
| `1` | `protocol.proto` has an error: `<path> does not compile: <cause>`. |
| `1` | Cargo did not compile the code: `the mod does not compile; cargo said where above`. |

### `mod check`

```text
ironlark-cli mod check [--path <DIR>]
```

Examines a mod and changes no file. The option `--path` and the search for `mod.toml` are the same as for `mod build`. The tool does these checks:

1. It makes sure that Rust is installed with `wasm32-wasip2`.
2. It compiles `protocol.proto` and compares the result with `protocol.pb`.
3. It starts `cargo fmt --all --check`.
4. It starts `cargo clippy --target wasm32-wasip2 -- -D warnings`.

Example of the output:

```text
mirren:door-lock is ready
```

| Code | Cause |
|---|---|
| `0` | All checks are satisfactory. |
| `1` | ``protocol.pb does not match protocol.proto: run `ironlark-cli mod build` ``. This also occurs when the mod has `protocol.pb` and no `protocol.proto`. |
| `1` | `the mod does not pass its formatting check; cargo said where above` |
| `1` | `the mod does not pass its lints; cargo said where above` |
| `1` | A cause of `mod build` that comes before its step 3. |

### `mod publish`

```text
ironlark-cli mod publish
```

Sends the mod in this folder to the platform as a new version. Then it waits until the platform accepts the upload or does not accept it. For the procedure, refer to [Publish a mod](/modding/publish/).

The platform lets `mod fetch` get an accepted version immediately. The tool gets the version from these items:

| Item | Source |
|---|---|
| The mod | The folder where you start the command, or the nearest folder above it that contains `mod.toml` |
| The name of the mod | The name of that folder, by the rule of [Names](#names) |
| The author | The author that the platform gives for the token or the session |
| The version number | `[mod] version` in `mod.toml`, for example `0.1.2`, with no `+` part |

The tool sends only the files of the types that the platform accepts. `mod files` shows these files (refer to [`mod files`](#mod-files)).

Form of standard error:

```text
<n> files, <size>; sending <n> files, <size> (<n> already stored)
not sent: <files and folders that the tool does not send>
checking
passed
storing
```

The tool writes the first two lines only when it opens a new upload. It writes `passed` and `storing` when the upload goes into that state.

The last line is on standard output (refer to [The last line of a command that changes something](#the-last-line-of-a-command-that-changes-something)):

| Code | Last line |
|---|---|
| `0` | `accepted <author>:<name>@<version>` |
| `1` | `refused <author>:<name>@<version>` |
| `2` | `unfinished <author>:<name>@<version>` |
| `3` | `retry <author>:<name>@<version>` or `unfinished <author>:<name>@<version>` |

When the tool stops before it knows the author and the version, it writes no last line. This occurs for the first five causes in this table:

| Code | Cause |
|---|---|
| `1` | No `mod.toml` in this folder or in a folder above it. The message names the option `--path`, but `mod publish` and `mod files` do not have this option. Start the command in the folder of the mod or in a folder below it. |
| `1` | The name of the folder is not by the rule of [Names](#names). |
| `1` | No session and no token, or a token that is not correct. |
| `1` | The account has no author: ``this account has no author; create one with `ironlark-cli author create <handle>` ``. |
| `1` | No `[mod] version`, a version that is not in the form `1.2.3`, a version with a `+` part, or a `mod.toml` that is a link. |
| `1` | A file of a type that the platform accepts has a path that the platform does not accept. The message gives the path and the rule. |
| `1` | A file is larger than the platform accepts for its type: `<path> is <size>, more than the <limit> its kind takes`. |
| `1` | The platform keeps this version: ``this version is published and is never replaced; raise `version` in `mod.toml` and publish again``. |
| `1` | The version has an open upload: `an upload of this version is in flight; ...` (refer to [`upload cancel`](#upload-cancel)). |
| `1` | The platform did not accept the upload. The message is `the platform's checks refused it`, with one line for each cause that the platform gives. |
| `1` | `the upload was abandoned before it was checked` |
| `1` | The session or the token stopped while the tool waited. |
| `3` | Your author is at a limit of the platform: open uploads, versions in one day, or the space for the files of your author. |
| `3` | The platform did not reply. The message tells you to do the same command again. The command then continues the same upload. |

### `mod fetch`

```text
ironlark-cli mod fetch <ID>... --content <FOLDER>
```

Gets versions of mods from the platform and puts them in a content folder. The tool first gets each file into the `mod-files` folder (refer to [Files](#files)). It calculates a BLAKE3 value from each file, and makes sure that this value agrees with the value that the platform gives. For the procedure, refer to [Set mods in server.toml](/server/enabled-mods/).

| Value or option | Value | Default | Effect |
|---|---|---|---|
| `<ID>...` | One or more of `<author>:<name>` or `<author>:<name>@<version>` | None, a value is necessary | The mods. With a version number, the tool gets that version. Without a version number, it gets the version that the platform gives for that mod. |
| `--content <FOLDER>` | A folder | None, the option is necessary | The content folder. If the folder is not on the disk, the tool makes it. |

The tool puts each mod in `workshop/<author>/<name>/` in the content folder. It writes the versions in `placed-mods.toml` in the content folder. When a second `mod fetch` uses the same content folder, it waits until the first is completed.

Forms of standard error:

```text
<author>:<name>: taking <version>
fetching <n> files, <size> (<n> already here)
<author>:<name>@<version> is not offered by its author; it is fetched because its number was asked
<author>:<name> needs <author>:<name> <versions>, which is not in this folder; fetch it too: ironlark-cli mod fetch <author>:<name> --content <FOLDER>
```

The output is one line, `<n> mods in place (<k> placed now)`, or `nothing placed`. After the tool starts to get the files, it writes this line also after an error.

| Code | Cause |
|---|---|
| `0` | All mods are in the content folder. |
| `1` | An ID of a mod has no author: `an id names its author: <author>:<name>`. |
| `1` | An ID of a mod or a version number is not in the correct form, or one mod is two times on the command line. |
| `1` | The platform has no such mod or version, or does not give it: `<id>: unavailable (no such mod or version, or taken down)`. The tool puts no mod in the folder. |
| `1` | A folder in `workshop/` that `mod fetch` did not put there, a link in the content folder, or a record that the tool cannot read. |
| `1` | No session and no token. |
| `2` | An error of the tool. |
| `3` | A limit of the platform. The platform or its file server did not reply. A file did not agree with its hash two times. A mod is not completed because `mod fetch` stopped before. A program that operates uses a folder of a mod. |

After code `3`, do the same command again.

### `mod files`

```text
ironlark-cli mod files
```

Shows the files that `mod publish` sends for the mod in this folder, and sends no file. The tool gets from the platform only the list of the file types that it accepts. The tool finds the mod with the same procedure as `mod publish`.

Form of standard error:

```text
would send <n> files, <size>:
  <path>  <size>  <hash>
not sent: <files and folders that the tool does not send>
```

The output is only the hash of the list of files. A script can compare it with the hash of a version on the platform.

| Code | Cause |
|---|---|
| `0` | The files are shown. |
| `1` | No `mod.toml`, a folder name that is not by the rule, no session and no token, or a file that the platform does not accept. The causes and the messages are the same as for `mod publish`. |
| `2` | An error of the tool. |
| `3` | The platform did not reply. |

### `mod offer`

```text
ironlark-cli mod offer <MOD_ID@VERSION>
```

Lets `mod fetch` get a version of your author again when the ID of the mod on its command line has no version number. For the procedure, refer to [Publish a mod](/modding/publish/).

| Value | Contents |
|---|---|
| `<MOD_ID@VERSION>` | The version, `<author>:<name>@<version>`, for example `mirren:door@0.1.2`. |

Standard error shows which version `mod fetch` without a version number gets after the change. Forms:

```text
a fetch without a number now takes <version>
a fetch without a number now finds no version of <author>:<name>
```

If the persons who operate the platform stopped `mod fetch` of the version for all persons, standard error also shows `<author>:<name>@<version> is withdrawn by staff; nobody can fetch it, whatever its offering`.

| Code | Last line | Cause |
|---|---|---|
| `0` | `offered <author>:<name>@<version>` | The change is completed. |
| `1` | `nothing changed` | The version is in that condition before the command: `the version is already as asked; nothing to change`. |
| `1` | `nothing changed` | Your author has no such version: `your author has no such version; check the id and the version`. |
| `1` | `nothing changed` | The persons who operate the platform stopped your author: `staff ended your author; its versions can no longer be changed`. |
| `1` | `nothing changed` | The value has no version number (`name the version: <author:name@version>`), the value is not in the correct form, or the tool has no session. |
| `2` | `unfinished <MOD_ID@VERSION>` | An error of the tool. |
| `3` | `retry <MOD_ID@VERSION>` | The platform is at a limit. |
| `3` | `unfinished <MOD_ID@VERSION>` | No reply came. Do the same command again. If its message tells that the version is in that condition before the command, the change occurred. |

### `mod stop-offering`

```text
ironlark-cli mod stop-offering <MOD_ID@VERSION>
```

Makes `mod fetch` not get a version of your author when the ID of the mod on its command line has no version number. `mod fetch` with this version number on its command line continues to get it. The value, standard error and the exit codes are the same as for [`mod offer`](#mod-offer). The last line for code `0` is `stopped offering <author>:<name>@<version>`.

### `mod cache show`

```text
ironlark-cli mod cache show
```

Shows the path of the `mod-files` folder, the number of its files and their bytes. `mod fetch` keeps the files that it gets in this folder. All content folders use the same `mod-files` folder (refer to [Files](#files)).

Example on Linux:

```text
/home/mirren/.cache/ironlark/mod-files: 0 files, 0 B
```

| Code | Cause |
|---|---|
| `0` | The line is shown. |
| `1` | The system gives no folder for the `mod-files` folder: `this system names no cache folder for the user; set XDG_CACHE_HOME`. |
| `2` | The tool cannot read or write the folder. |

### `mod cache clear`

```text
ironlark-cli mod cache clear
```

Removes all files from the `mod-files` folder. While `mod fetch` uses the folder, the tool waits and shows `waiting for a fetch that uses the cache` on standard error. No other command removes files from this folder.

Form of the output:

```text
cleared <path of the mod-files folder>
```

The exit codes are the same as for `mod cache show`.

## Commands for uploads

### `upload cancel`

```text
ironlark-cli upload cancel [MOD_ID@VERSION]
```

Stops the open upload of a version. Then you can send the version again with different files.

| Value | Default | Contents |
|---|---|---|
| `[MOD_ID@VERSION]` | The mod in this folder, with the version in its `mod.toml` | The version, `<author>:<name>@<version>`. |

| Code | Last line | Cause |
|---|---|---|
| `0` | `cancelled <author>:<name>@<version>` | The upload is stopped. |
| `0` | `nothing to cancel for <author>:<name>@<version>` | The version has no open upload. |
| `1` | `refused <author>:<name>@<version>` | The platform completed the upload before the command: `the upload is <state>; only an open upload can be cancelled`. |
| `1` | None | The value is not a version, the tool has no session and no token, or a cause of `mod publish` that comes before its last line. |
| `2` | `unfinished <author>:<name>@<version>` | An error of the tool. |
| `3` | `retry <author>:<name>@<version>` | The platform examines the upload. Do the command again when the platform completes the check. |
| `3` | `unfinished <author>:<name>@<version>` | No reply came. Do the same command again: the line `nothing to cancel for ...` tells that the upload stopped. |

## Commands for the tool

### `self update`

```text
ironlark-cli self update
```

Replaces this copy of the tool with the newest release from [the releases of ironlark-cli](https://github.com/ironlark-dev/ironlark-cli/releases). The tool replaces only the copy at the install path:

| System | Install path |
|---|---|
| Windows | `%LOCALAPPDATA%\Programs\ironlark-cli\ironlark-cli.exe` |
| Linux, macOS | `~/.local/bin/ironlark-cli` |

A link at the install path that goes to a different file is not the copy at the install path. The tool does these steps:

1. It gets the number of the newest release. If this copy has that number, it writes `ironlark-cli <version> is the newest release` and stops with code `0`.
2. In a command window, it shows `update <version> to <version>`, and continues only if you agree. With `--no-input` or with no command window, it continues.
3. It gets the program and the file `B3SUMS` of the release, and compares the BLAKE3 hash.
4. It puts the new copy at the install path and starts it with `--version`. If the new copy does not reply with the correct version, the tool puts the previous copy back.

Form of the output:

```text
ironlark-cli updated to <version>
```

For a copy at a different path, the message tells how to replace it:

| The path of the copy contains | The message |
|---|---|
| `/Cellar/`, `/opt/homebrew/` or `/home/linuxbrew/` | `Homebrew installed this copy; update it with: brew upgrade ironlark-cli` |
| `/scoop/apps/` | `Scoop installed this copy; update it with: scoop update ironlark-cli` |
| `/Microsoft/WinGet/` | `winget installed this copy; update it with: winget upgrade Ironlark.IronlarkCli` |
| `/nix/store/` | `Nix built this copy; update it through the flake or profile that holds it` |
| `/.cargo/bin/` | `cargo installed this copy; update it with the same cargo install` |
| `/mise/installs/` | `mise installed this copy; update it with: mise upgrade` |
| `/usr/` (not `/usr/local/`), `/bin/`, `/sbin/`, `/opt/`, `/snap/` or `Program Files` | `a system package installed this copy; update it with the package manager that installed it, or install the newer package from the release page` |
| A different path | `self update replaces only the copy at <install path>, so nothing another tool installed is overwritten; move this copy there, or replace it by hand` |

| Code | Cause |
|---|---|
| `0` | The copy is replaced, or it is the newest release. |
| `1` | The copy is not at the install path (refer to the table above). |
| `1` | The tool cannot write in the folder of the copy, or a different account of the machine is the owner of the copy: `another user owns this copy; run the update as that user`. |
| `1` | The release has no program for this system, or you did not agree: `cancelled; nothing was changed`. |
| `2` | The program does not agree with its value in `B3SUMS`. The tool cannot read the list of releases. The tool cannot replace the copy. If the tool cannot put the previous copy back, the message gives its path. |
| `3` | The tool cannot connect to the releases. |

### The message about a newer release

After the output of a command, the tool can show an empty line and this line on standard error:

```text

ironlark-cli <newest> is available (this is <version>); update with: ironlark-cli self update
```

The tool looks for a newer release one time in 24 h. If a look does not end before the command ends, the tool looks again after 1 h. It keeps the result in `cli-update.toml` (refer to [Files](#files)). It shows the line after each command while it knows a newer release. It shows the line only in these conditions:

- Standard error is connected to a command window.
- The configuration key `[update] check` is `true`.
- The copy is at the install path of `self update`.
- The command is not a `self` command.

### `self completion`

```text
ironlark-cli self completion <SHELL>
```

Writes a script for a shell on standard output. With this script, the shell completes the commands, the options and their values when you push Tab.

| Value | Contents |
|---|---|
| `<SHELL>` | `bash`, `elvish`, `fish`, `powershell` or `zsh` |

| Code | Cause |
|---|---|
| `0` | The script is written. |
| `1` | The tool does not know the shell. |

### `self manual`

```text
ironlark-cli self manual <DIR>
```

Writes manual pages into a folder: one page for the tool, one for each group of commands and one for each command. If the folder is not on the disk, the tool makes it. The output is the path of each page. The names of the pages are `ironlark-cli.1` and `ironlark-cli-<command>.1`, for example `ironlark-cli-mod-build.1`.

| Value | Contents |
|---|---|
| `<DIR>` | The folder for the pages. |

```sh
ironlark-cli self manual ~/.local/share/man/man1
man ironlark-cli-mod-build
```

| Code | Cause |
|---|---|
| `0` | The pages are written. |
| `2` | The tool cannot make the folder or write a page, for example when `<DIR>` is a file. |

## The configuration file

The configuration file is not necessary. Without it, each key has its default value.

| System | Path |
|---|---|
| Windows | `%APPDATA%\ironlark\config.toml` |
| Linux | `~/.config/ironlark/config.toml`, or `$XDG_CONFIG_HOME/ironlark/config.toml` when `XDG_CONFIG_HOME` starts with `/` |
| macOS | `~/Library/Application Support/ironlark/config.toml` |

`--config <PATH>` gives a different file.

| Key | Value | Default | Effect | Environment variable |
|---|---|---|---|---|
| `author` | A name by the rule of [Names](#names) | No value | The author for `mod create` when the ID of the mod has no author. | `IRONLARK_AUTHOR` |
| `platform` | An address that starts with `https://`, or with `http://` for this machine only: `localhost`, or an IP address of this machine from `127.0.0.0/8` or `::1`. No `?`. | `https://api.dev.ironlark.ywa.red` | The address of the platform. The tool removes a `/` at the end. | None |
| `[logging] filter` | A value in the form of `RUST_LOG` | `warn` | The messages that the tool shows on standard error. | `IRONLARK_LOGGING__FILTER` |
| `[update] check` | `true` or `false` | `true` | With `false`, the tool does not look for a newer release (refer to [The message about a newer release](#the-message-about-a-newer-release)). | None |

Example:

```toml
author = "mirren"

[update]
check = false
```

When an environment variable of the table is set, the tool uses it, not the key in the file. For the messages, the tool uses `-v` or `-q` first, then `RUST_LOG`, then `[logging] filter`.

An error in the configuration file stops all commands on this page with exit code `1`. The tool does not accept a key that it does not know. Example for the key `platfrom`:

```text
error: configuration is not usable: TOML parse error at line 2, column 1
  |
2 | platfrom = "x"
  | ^^^^^^^^
unknown field `platfrom`, expected one of `author`, `platform`, `logging`, `update`

  at /home/mirren/.config/ironlark/config.toml
```

An incorrect value of `platform` stops only the commands that use the platform. Form of the message:

```text
error: `platform` in <path> is not usable: <cause>; write an address such as `https://api.dev.ironlark.ywa.red`, or remove the key
```

The tool writes in the configuration file only when `mod create` writes the key `author` after you agree.

## Environment variables

| Variable | Effect |
|---|---|
| `IRONLARK_AUTHOR_TOKEN` | The token for the commands that accept a token. The value must start with `ilk_author_`. When the variable is set, also to an empty value, the tool uses it. The tool does not write the token to a file. |
| `IRONLARK_AUTHOR` | The value of the key `author`. |
| `IRONLARK_LOGGING__FILTER` | The value of the key `[logging] filter`. |
| `RUST_LOG` | The messages that the tool shows on standard error. |
| `XDG_CONFIG_HOME`, `XDG_CACHE_HOME` | On Linux, the folder of `config.toml` and the folder of `mod-files`, when the value starts with `/`. |
| `COMPLETE` | The script of `self completion` sets it. When it is set, the tool writes the values that the shell can complete, and does no command. |

## Files

| File | Windows | Linux | macOS | Contents |
|---|---|---|---|---|
| Session file | `%APPDATA%\ironlark\signin.toml` | `~/.config/ironlark/signin.toml` | `~/Library/Application Support/ironlark/signin.toml` | One session for each platform address |
| `mod-files` folder | `%LOCALAPPDATA%\ironlark\mod-files\` | `~/.cache/ironlark/mod-files/` | `~/Library/Caches/ironlark/mod-files/` | The files that `mod fetch` got, and the records and lock files of the folder |
| Release record | `%LOCALAPPDATA%\ironlark\cli-update.toml` | `~/.cache/ironlark/cli-update.toml` | `~/Library/Caches/ironlark/cli-update.toml` | The time of the last look for a newer release, and its number |

On Linux, `~/.config` and `~/.cache` change with `XDG_CONFIG_HOME` and `XDG_CACHE_HOME` (refer to [Environment variables](#environment-variables)).

The session file is in the folder of the default configuration file, also when `--config` gives a different file. On Linux and macOS, only you can read and write it. When other accounts of the machine can open it, the tool stops with exit code `1`. Form of the message:

```text
error: other users can open the sign-in file; make it yours alone with `chmod 600 <path>`
```

On Windows, the tool does not change or examine the permissions of the session file.

`mod fetch` writes these items in the content folder:

| Item | Contents |
|---|---|
| `workshop/<author>/<name>/` | The files of a version of a mod |
| `placed-mods.toml` | The versions in the folder |
| `placed-mods.lock` | The lock that makes a second `mod fetch` wait |
| `placing/` | The files of a version before they go into `workshop/` |
