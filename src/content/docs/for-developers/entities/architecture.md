---
title: Entity Architecture & Design Choices
description: Design choices behind Steel's entity system, what they protect against, and alternatives we tried.
sidebar:
  order: 1
---

Designing an entity system for a 1:1 Minecraft server in Rust is a constant tradeoff between four things:

1. **Performance**: A server may tick thousands of entities every tick, so extra locks, `Arc` clones, and overhead add up quickly.
2. **Avoiding inheritance hell**: Vanilla entities sit 6+ classes deep and call `super` everywhere.
3. **Catching mistakes at compile time**: Forgetting parent NBT fields, using the wrong parent defaults, or skipping a `super` call causes subtle parity bugs.
4. **DevEx**: New entities should be easy to read, write, and navigate in an IDE.

Here is how the current design handles that tradeoff, what each piece protects against, and what we tried before landing here.

---

## Key Design Choices

### Components Own Their Own Persistence

Shared state lives in components (`LivingEntityBase`, `MobBase`, `Age`, `Breeding`, `ProjectileBase`, ...). Each component implements `Component::save` and `Component::load`, and `#[derive(Entity)]` wires them up automatically for every `#[entity(component)]` field.

- **No forgotten parent NBT**: `Component` has no default `save` or `load`, so every component must explicitly save its state (or leave an empty body on purpose), and `#[derive(Entity)]` always calls them all.
- **No half-written persistence**: `#[derive(Entity)]` rejects specifying `save` without `load` (or vice versa), and won't let `no_save_data` be mixed with either.
- **Safe to reload**: `load` resets missing fields to defaults, since live entities can be loaded more than once (like a player switching domains).

### Layer-Typed `const` Property Tables

Overridable vanilla methods live as `fn(&E, ..)` entries in a `const` table for the vanilla class that declares them (`EntityProps`, `LivingProps`, `MobProps`, `AgeableProps`, `AnimalProps`, `ProjectileProps`, ...). Every entity declares its vanilla parent once (`type Layer = AnimalLayer;`) and builds each table on that layer's preset.

```rust
impl EntityTable for ChickenEntity {
    type Layer = AnimalLayer;
    const ENTITY: EntityProps<Self> = EntityProps {
        play_step_sound: Self::entity_play_step_sound,
        ..animal::entity_props()
    };
}
```

- **Wrong presets don't compile**: Using `..mob::living_props()` on an `AnimalLayer` entity, or implementing `AnimalTable` on a `MobLayer` entity, is a compile error.
- **No skipped layers**: Layer presets only chain from their direct parent via `.inherited()`, so a layer cannot accidentally bypass an ancestor.
- **Fast and concrete**: Entries receive `&E` directly (no downcasting needed), and calls through `dyn Entity` take a single virtual call.

### Explicit `super` Calls via Layer Functions

Each layer exposes a plain function for every method its vanilla class overrides (`entity::tick`, `living_entity::ai_step`, `mob::tick`, `animal::ai_step`, ...). Overrides call the nearest ancestor function directly:

```rust
fn entity_tick(&self) {
    self.living().set_y_body_rot(self.rotation().0);
    mob::tick(self);
}
```

- **Handles any vanilla shape**: Calling `super` first, last, in the middle, or conditionally is just normal Rust code.
- **Easy to follow**: Jump-to-definition walks straight up the `super` chain.

:::caution[When a layer gains a new override]
Because subtypes call the nearest ancestor that overrides a method, adding a new override to an intermediate layer means checking subtypes below it that previously called past it.
:::

### Views, Capabilities, and Extension Traits

- **Borrowed views (`Living`, `Mob`, `Ageable`, `Animal`, `Projectile`, `Display`)**: Lightweight `Copy` handles that `Deref` up the hierarchy, giving callers a clean API without downcasting.
- **Capabilities (`Shearable`, `Leashable`, `Enemy`, `ItemSteerable`, ...)**: Vanilla interfaces checked with `entity.as_shearable()`, `entity.as_enemy()`, etc.
- **Extension traits (`EntityMotion`, `EntityCombat`, ...)**: Non-overridable behavior shared by all entities lives in per-concern traits imported through `crate::entity::prelude::*`, keeping `Entity` itself small.

### Lifetime, Locking, and Hot-Path Rules

- **Self-handles (`WeakSelf`)**: Entities hold a weak handle to themselves instead of taking `Arc<Self>` receivers, avoiding per-tick `Arc` clones while still allowing `self.shared()` when a handle is actually stored.
- **Fixed world per entity**: Every entity (including players) keeps an immutable `Weak<World>`, so `entity.level()` never locks. When a player changes worlds, the `Player` entity is rebuilt while persistent session state stays on `PlayerSession`.
- **Short locks (`SyncMutex`)**: Related fields are grouped behind a `SyncMutex`. Never hold a guard across a call to another entity or the world, since vanilla logic re-enters entities constantly and will deadlock.
- **Hot-path opt-ins**: Atomic flags skip locks in the common case (for example, checking `is_removed()` or riding links), and `uses_default_push` enables batched pushing. Any entity that overrides pushing or cramming must set `uses_default_push: |_| false`.

---

## Alternatives We Tried

| Approach | Goal | Why we moved on |
| --- | --- | --- |
| **Deep trait hierarchy** (`LivingEntity`, `Mob`, `Animal` traits) | Mirror vanilla classes directly. | Inheritance hell, awkward `super` calls, and easy to forget parent NBT or leak subclass checks into `Entity`. |
| **Declarative `Pipeline` / `Definition` chains** | Make missing a `super` call impossible by composing ordered stages. | Too much machinery for a static call graph. Conditional and mid-body `super` calls were awkward to express and hurt DevEx. |
| **`CheckedMutex`** (panicking on same-thread re-lock) | Catch re-entrant lock deadlocks immediately. | Cost ~4% of world-tick time at 10k entities, and release builds already have `parking_lot` deadlock detection. |
| **`final_associated_functions`** (nightly Rust) | Prevent overriding non-property methods on `Entity`. | `rust-analyzer` does not understand `final` trait methods, hurting IDE support. |
| **`Arc<Self>` receivers** on entity methods | Always have a `SharedEntity` handle available. | Forced per-tick `Arc` clones and noisy signatures everywhere. Replaced by `WeakSelf`. |
| **Swappable world** behind a lock / `ArcSwap` | Move players between worlds in place. | Made `level()` lock on hot paths and complicated player lifecycle. Rebuilding players with `PlayerSession` was cleaner and faster. |
