---
title: Command Permissions
description: How SteelMC command permissions are declared and evaluated.
---

This tutorial will teach you how permissions are defined and how to create custom permissions.

## Permissions

By default, a registration derives this permission from its ID, which is defined as `<namespace>:command.<path>`.

For example, `minecraft:give` uses `minecraft:command.give`, while `steel:fly` uses `steel:command.fly`.

The permission for a command can be modified in the command registration function.

### Using a Permission Expression

Permissions are denied unless a group grants them. To make a command available to a set of players, declare the [collection](#permission-collections) that should grant its derived permission:

```rust ins={3}
pub(super) fn registration() -> CommandRegistration<CommandSource> {
    CommandRegistration::new(Identifier::new("example", "example"), |_| command())
        .permission_collection(ALL_COLLECTION)
}
```

:::note
Declaring `minecraft:all` grants the command to every player in the default `all` group. An explicit `deny` still overrides it.
:::

The vanilla collection identifiers are generated as constants (`ALL_COLLECTION`, `GAMEMASTERS_COLLECTION`, `ADMINS_COLLECTION`, `MODERATORS_COLLECTION`, `OWNERS_COLLECTION`) so their IDs are not written by hand. They are exported from `steel_core::permission`.

For a custom permission expression, use the `permission` method with a concrete `Identifier`:

```rust ins={3,4}
pub(super) fn registration() -> CommandRegistration<CommandSource> {
    let permission = PermissionExpr::key(Identifier::new("example", "command.custom"));
    CommandRegistration::new(Identifier::new("example", "example"), |_| command())
        .permission(permission)
}
```

`PermissionKey` parses rule text from configuration and `/perms`; `PermissionExpr::key` takes an `Identifier`.

:::note
You can also use `PermissionExpr::scoped_key(parent, key)` for a permission of `key`. It is automatically granted if `parent` is granted,
but only if no specific permission is set for `key`.
:::

A custom expression will completely override the derived permissions, so they cannot be mixed together.

### Subcommand Permissions

Use the `subcommand_permission` method to define specific subcommand permissions. They must match the literal nodes for the corresponding subcommands:

```rust ins={3,4,5}
pub(super) fn registration() -> CommandRegistration<CommandSource> {
        CommandRegistration::new(Identifier::vanilla_static("tick"), |_| command())
            .subcommand_permission(["rate"])
            .subcommand_permission(["step"])
            .subcommand_permission(["freeze"])
}
```

The above defines the permissions `minecraft:command.tick.rate`, `minecraft:command.tick.step`, and `minecraft:command.tick.freeze`. **A user may either have the root permission or the relevant child permission to be able to use the command.**

:::note
If a child permission is denied, it takes over the parent one. In other words, if a subcommand permission is denied while the main command permission is allowed,
the command will still be denied for the user.
:::

### Compound Permission Expressions

Compound `PermissionExpr`s can also be written.

There are two operators defined for these expressions. These are:
- The `&` (bitwise AND) operator to combine two different permissions, where both are required.
- The `|` (bitwise OR) operator to combine two different permissions, where either is required.

Here's an example:

```rust ins={2,3,4,6}
pub(super) fn registration() -> CommandRegistration<CommandSource> {
    // This permission requires both example:command.example.a and example:command.example.b.
    let permission =
        PermissionExpr::key(Identifier::new("example", "command.example.a")) &
            PermissionExpr::key(Identifier::new("example", "command.example.b"));
    CommandRegistration::new(Identifier::new("example", "example"), |_| command())
        .permission(permission)
}
```

:::note
Permission expressions in rule arguments in the server configuration and in the `/perms` command are not compound expressions. Instead, they contain one permission key and an optional *context selector*, like `minecraft:command.gamemode{domain=lobby}`.
:::

## Permission Collections

Each command can declare the code-owned [collection](../../../configuration/permissions#collections) that receives its derived permission:

```rust ins={3}
pub(super) fn registration() -> CommandRegistration<CommandSource> {
    CommandRegistration::new(Identifier::from_steel("fly"), |_| command())
        .permission_collection(GAMEMASTERS_COLLECTION)
}
```

Commands that declare no collection contribute to `minecraft:owners`. Because the vanilla groups inherit one another, a command declared for `minecraft:gamemasters` is also received by `admins` and `owners`. This controls only which collection grants the command; it does not change the derived permission key.

### Declaring extra permissions

A command can declare additional permissions that should be granted alongside it. For example, `/invsee` grants read access through its command permission and adds a separate edit permission to the same collection:

```rust
pub(super) fn registration() -> CommandRegistration<CommandSource> {
    let id = Identifier::from_steel("invsee");
    let (access_permission, modify_permission) = invsee_permissions();
    CommandRegistration::new(id, move |_| command(modify_permission))
        .permission(access_permission)
        .collection_permission(MODIFY_PERMISSION)
}
```

`collection_permission` adds a permission to the command's collection (or to `minecraft:owners` when no collection is declared). The matching `steel:permission.manage.<namespace>.<path>` authority is added alongside it.

For permissions that are not tied to a command, declare them on the `PermissionManager` during the declaration phase and add them to a collection explicitly:

```rust
permissions.declare_permission(Identifier::new("myplugin", "moderation.kick"))?;
permissions
    .collection_mut(&GAMEMASTERS_COLLECTION)?
    .expect("gamemasters collection should exist")
    .push_managed_permission(Identifier::new("myplugin", "moderation.kick"));
```

These declarations are rebuilt at every startup and are never persisted. A collection with the same id in `config/permission/collections.toml` replaces the code-declared collection entirely, so configuration has final say.