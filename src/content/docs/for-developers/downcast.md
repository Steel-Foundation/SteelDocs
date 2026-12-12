---
title: DowncastType Keys
description: Why Steel uses keyed downcasting instead of Any/TypeId, and how to use and implement DowncastType.
---

Steel uses keyed downcasting (`steel_utils::{Downcast, DowncastType, DowncastTypeKey}`) instead of `std::any::Any` / `TypeId` across erased trait boundaries. You will see it on entities, entity components, block entities, containers, menus, slots, and command arguments.

## Why Not `Any` / `TypeId`?

`TypeId` is only guaranteed to match within a single statically linked build. Its value is not deterministic across builds or separate compilation units.

Because Steel is designed with future plugin extensibility in mind, erased foundations use explicit, owner-scoped string keys (`DowncastTypeKey`) instead.

## Using `Downcast`

Import `steel_utils::Downcast` to check or recover a concrete type from any erased trait object (such as `&dyn Entity`, `&dyn Component`, `&dyn BlockEntity`, or `&dyn Menu`):

```rust
use steel_utils::Downcast as _;

if let Some(player) = entity.downcast_ref::<Player>() {
    // Concrete `Player` access
}
```

The available methods are `.is::<T>()`, `.downcast_ref::<T>()`, and `.downcast_mut::<T>()`.

### When to Downcast vs Use Views or Capabilities

Only downcast to a concrete type when you genuinely need that exact implementation. Prefer higher-level checks when possible:

- **Layer behavior**: use views (`entity.as_living_entity()`, `entity.as_mob()`, `Animal::of(entity)`, `entity.as_projectile()`).
- **Vanilla interfaces**: use capability traits (`entity.as_shearable()`, `entity.as_enemy()`, `entity.as_leashable()`).
- **Optional entity state**: use `entity.query::<MyComponent>()`.

## Implementing `DowncastType`

For **entity structs**, `#[derive(Entity)]` implements `DowncastType` for you automatically.

For other erased types (components, block entities, menus, containers, etc.), add `unsafe impl DowncastType` with a unique key and a short `// SAFETY:` comment:

```rust
use steel_utils::{DowncastType, DowncastTypeKey};

// SAFETY: This key is owned by Steel and uniquely identifies `Breeding`.
unsafe impl DowncastType for Breeding {
    const TYPE_KEY: DowncastTypeKey = DowncastTypeKey::new("steel:entity_component/breeding");
}
```

### Key Convention & Rules

Keys follow the format `<owner>:<kind>/<name>` (for example `steel:entity_component/age` or `steel:block_entity/chest`):

- **Uniqueness (safety requirement)**: No two different concrete Rust types that can coexist in the same process may share a key, even if their memory layouts match.
- **Rust types, not game IDs**: Keys identify concrete Rust implementations, not Minecraft registry entries or translation keys.
- **Ownership**: Steel owns the `steel:` namespace, and plugins own their own namespace. A key does **not** make a type ABI-stable. Steel downcasts Steel types, and a plugin downcasts its own types.

If you want to see how the type erasure and pointer casts work under the hood, check `steel-utils/src/downcast.rs`.
